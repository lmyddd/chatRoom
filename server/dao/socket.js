// @ts-nocheck
const dbserver = require("./dbserver");
const jwt = require("./jwt");
const dbmodel = require("../model/dbmodel");
const { streamDeepSeek } = require("./deepseek");
const realtime = require("./realtime");

const GroupUser = dbmodel.model("GroupUser");
const GroupMsg = dbmodel.model("GroupMsg");
const Group = dbmodel.model("Group");
const User = dbmodel.model("User");

const AI_SYSTEM_PROMPT =
  "你是一个中文群聊助手。请基于上下文进行自然、简洁、有帮助的回复。若信息不足，请明确说明。输出必须是纯文本，不要使用任何 Markdown 或富文本格式；不要输出星号、井号、反引号、列表符号等格式标记。";
const MAX_AI_CONTEXT_TURNS = 20;

const buildGroupMetaText = (group) => {
  const name = group && group.name ? String(group.name).trim() : "未命名群聊";
  const notice =
    group && group.notice && String(group.notice).trim()
      ? String(group.notice).trim()
      : "无";

  return `群信息：群名=${name}；群公告=${notice}`;
};

const getUserDisplayName = async (userId) => {
  if (!userId) {
    return "群成员";
  }

  const user = await User.findById(userId).select("name").lean();
  return user && user.name ? String(user.name) : "群成员";
};

module.exports = (io) => {
  let users = {}; // socket注册用户
  const activeCalls = new Map(); // uid -> 对端uid

  realtime.bindSocketContext(io, users);

  const parsePeerId = (payload) => {
    if (!payload) return "";
    if (typeof payload === "string" || typeof payload === "number") {
      return String(payload);
    }
    if (typeof payload === "object" && payload.toId) {
      return String(payload.toId);
    }
    return "";
  };

  // 设置通话双方的映射关系
  const setCallPair = (fromId, toId) => {
    activeCalls.set(String(fromId), String(toId));
    activeCalls.set(String(toId), String(fromId));
  };

  // 清理通话双方的映射关系，返回对端uid
  const clearCallPair = (uid) => {
    const selfId = String(uid || "");
    const peerId = activeCalls.get(selfId);
    activeCalls.delete(selfId);
    if (peerId && activeCalls.get(peerId) === selfId) {
      activeCalls.delete(peerId);
    }
    return peerId || "";
  };

  // 检测用户是否在通话中
  const isBusy = (uid) => activeCalls.has(String(uid || ""));

  // 从socket连接的握手信息中提取token，查询参数和Authorization头两种方式
  const getTokenFromHandshake = (socket) => {
    const queryToken = socket.handshake?.query?.token;
    if (queryToken) {
      return String(queryToken);
    }

    const authHeader = socket.handshake?.headers?.authorization;
    if (!authHeader) {
      return "";
    }

    if (authHeader.startsWith("Bearer ")) {
      return authHeader.slice(7);
    }

    return String(authHeader);
  };

  io.on("connection", (socket) => {
    const token = getTokenFromHandshake(socket);
    let payload;

    //
    try {
      payload = jwt.verifyToken(token);
    } catch (error) {
      socket.disconnect(true);
      return;
    }

    const uid = payload && payload.id ? String(payload.id) : "";
    if (!uid) {
      socket.disconnect(true);
      return;
    }

    console.log(socket.id);
    socket.uid = uid;
    users[uid] = socket.id;
    socket.emit("login", socket.id);

    // 连接建立后自动加入用户所在群聊房间
    dbserver.getUserGroupIds(uid, (groupIds) => {
      groupIds.forEach((groupId) => {
        socket.join(String(groupId));
      });
    });

    //用户离开
    socket.on("disconnect", () => {
      if (socket.uid && users.hasOwnProperty(socket.uid)) {
        delete users[socket.uid];
        console.log(socket.id + "离开");
      }

      const peerId = clearCallPair(socket.uid);
      if (peerId && users[peerId]) {
        socket.to(users[peerId]).emit("end-call", {
          fromId: socket.uid,
          reason: "disconnect",
        });
      }
    });

    //用户一对一消息发送
    socket.on("msg", (msg, toId) => {
      const fromId = socket.uid;
      if (!fromId || !toId) return;
      const safeMsg = {
        ...msg,
        fromId,
        toId,
      };

      // 修改好友最后通讯时间
      dbserver.upFriendLastTime(fromId, toId);
      // 存储一对一消息
      dbserver.insertMsg(
        fromId,
        toId,
        safeMsg.message,
        safeMsg.types,
        safeMsg.extend,
      );

      if (users[toId]) {
        socket.to(users[toId]).emit("msg", safeMsg, fromId);
      }
    });

    // 群消息发送
    socket.on("groupMsg", (msg, groupId) => {
      const fromId = socket.uid;
      if (!fromId || !groupId) return;
      const safeMsg = {
        ...msg,
        fromId,
      };

      // 修改群会话时间并累计其他成员未读数
      dbserver.upGroupSessionAfterMsg(groupId, fromId);
      // 存储群消息
      dbserver.insertGroupMsg(
        fromId,
        groupId,
        safeMsg.message,
        safeMsg.types,
        safeMsg.extend,
      );
      // 向群聊其他成员广播
      socket.to(String(groupId)).emit("groupMsg", safeMsg, fromId, groupId);
    });

    // 群聊 AI 流式输出
    socket.on("aiGroupStream", async (payload = {}) => {
      const fromId = socket.uid;
      const groupId = String(payload.groupId || "");
      const question = String(payload.question || "").trim();

      if (!fromId || !groupId || !question) {
        return;
      }

      // 验证用户是否是群成员
      const isMember = await GroupUser.findOne({
        userId: fromId,
        groupId,
      }).lean();
      if (!isMember) {
        socket.emit("aiStreamError", {
          groupId,
          message: "仅群聊成员可唤醒 AI 机器人",
        });
        return;
      }

      // 构建对话上下文，包含系统提示、群信息和最近的群消息
      const [history, groupInfo, currentSenderName] = await Promise.all([
        GroupMsg.find({ groupId })
          .sort({ time: -1 })
          .limit(MAX_AI_CONTEXT_TURNS)
          .populate("userId", "name")
          .lean(),
        Group.findById(groupId).select("name notice").lean(),
        getUserDisplayName(fromId),
      ]);

      const requestMessages = [{ role: "system", content: AI_SYSTEM_PROMPT }];
      requestMessages.push({
        role: "system",
        content: buildGroupMetaText(groupInfo),
      });

      history.reverse().forEach((item) => {
        if (String(item.types) !== "0") {
          return;
        }

        const text =
          typeof item.message === "string" ? item.message.trim() : "";
        if (!text) {
          return;
        }

        if (item.extend && item.extend.isAi) {
          requestMessages.push({ role: "assistant", content: text });
          return;
        }

        const senderName =
          item.userId && item.userId.name ? String(item.userId.name) : "群成员";
        requestMessages.push({
          role: "user",
          content: `${senderName}：${text}`,
        });
      });

      requestMessages.push({
        role: "user",
        content: `${currentSenderName}：${question}`,
      });

      // 生成一个简单的流 ID，确保同一时间内不同请求的流不会混淆
      const streamId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const roomId = String(groupId);

      // 通知群聊内在线成员 AI 流式回复即将开始
      io.to(roomId).emit("aiStreamStart", {
        streamId,
        groupId,
      });

      try {
        const fullContent = await streamDeepSeek(requestMessages, {
          onDelta: (delta) => {
            io.to(roomId).emit("aiStreamDelta", {
              streamId,
              groupId,
              delta,
            });
          },
        });

        const finalContent =
          fullContent && fullContent.trim()
            ? fullContent
            : "我暂时没有生成有效回复，请稍后再试。";

        dbserver.upGroupSessionAfterMsg(groupId, fromId);
        dbserver.insertGroupMsg(fromId, groupId, finalContent, "0", {
          isAi: true,
          aiStreamId: streamId,
        });

        io.to(roomId).emit("aiStreamEnd", {
          streamId,
          groupId,
          message: finalContent,
        });
      } catch (_error) {
        io.to(roomId).emit("aiStreamError", {
          streamId,
          groupId,
          message: "抱歉，我现在有点忙，请稍后再问我。",
        });
      }
    });

    // 用户主动退出群房间（退群后）
    socket.on("leaveGroupRoom", (groupId) => {
      if (groupId) {
        socket.leave(String(groupId));
      }
    });

    // 群聊解散后通知在线成员并清理房间
    socket.on("dismissGroupRoom", (groupId) => {
      if (!groupId) return;
      realtime.notifyGroupDismissed(String(groupId));
    });

    // 音视频通话功能
    // 视频通话流程 发起方发起通话 => 检测接收方是否在线，是否忙线 => 接收方接通电话 => WebRTC信令处理 => 开始通话 => 挂断通话
    // 发起通话
    socket.on("initiate-call", ({ toId, callType }) => {
      const fromId = socket.uid;
      const targetId = String(toId || "");
      const mode = callType === "audio" ? "audio" : "video";
      if (!fromId || !targetId || fromId === targetId) return;

      if (!users[targetId]) {
        socket.emit("call-unavailable", { toId: targetId, reason: "offline" });
        return;
      }

      if (isBusy(fromId) || isBusy(targetId)) {
        socket.emit("call-unavailable", { toId: targetId, reason: "busy" });
        return;
      }

      // 绑定通话双方
      setCallPair(fromId, targetId);
      socket.to(users[targetId]).emit("initiate-call", {
        fromId,
        callType: mode,
      });
    });

    socket.on("accept-call", ({ toId }) => {
      const fromId = socket.uid;
      const targetId = String(toId || "");
      if (!fromId || !targetId) return;
      if (activeCalls.get(fromId) !== targetId) return;
      if (users[targetId]) {
        socket.to(users[targetId]).emit("call-accepted", { fromId });
      }
    });

    socket.on("cancel-call", (payload) => {
      const fromId = socket.uid;
      const targetId = parsePeerId(payload);
      if (!fromId || !targetId) return;
      if (activeCalls.get(fromId) !== targetId) return;

      clearCallPair(fromId);
      if (users[targetId]) {
        socket.to(users[targetId]).emit("call-canceled", { fromId });
      }
    });

    // WebRTC信令处理
    // 发起方发送offer给目标用户
    socket.on("offer", ({ toId, offer }) => {
      const fromId = socket.uid;
      if (!fromId || !toId || !offer) return;
      if (activeCalls.get(fromId) !== String(toId)) return;

      if (users[toId]) {
        socket.to(users[toId]).emit("offer", { fromId, offer }); // 保持参数一致
      }
    });
    // 接收方发送answer回发起方
    socket.on("answer", ({ toId, answer }) => {
      const fromId = socket.uid;
      if (!fromId || !toId || !answer) return;
      if (activeCalls.get(fromId) !== String(toId)) return;

      if (users[toId]) {
        socket.to(users[toId]).emit("answer", { fromId, answer });
      }
    });
    // 双方交换ICE候选信息
    socket.on("ice-candidate", ({ toId, candidate }) => {
      if (activeCalls.get(socket.uid) !== String(toId)) return;
      if (users[toId]) {
        socket.to(users[toId]).emit("ice-candidate", candidate);
      }
    });
    // 结束通话，清理资源
    socket.on("end-call", (payload) => {
      const fromId = socket.uid;
      const targetId = parsePeerId(payload);
      if (!fromId || !targetId) return;
      if (activeCalls.get(fromId) !== targetId) return;

      clearCallPair(fromId);
      if (users[targetId]) {
        socket.to(users[targetId]).emit("end-call", {
          fromId,
          reason: "hangup",
        });
      }
    });
    // 被叫方拒绝通话
    socket.on("reject-call", (payload) => {
      const fromId = socket.uid;
      const targetId = parsePeerId(payload);
      const reason =
        payload && typeof payload === "object" && payload.reason
          ? payload.reason
          : "rejected";
      if (!fromId || !targetId) return;
      if (activeCalls.get(fromId) !== targetId) return;

      clearCallPair(fromId);
      if (users[targetId]) {
        socket.to(users[targetId]).emit("reject-call", {
          fromId,
          reason,
        });
      }
    });
  });
};
