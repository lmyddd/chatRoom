const dbserver = require("../dao/dbserver");
const realtime = require("../dao/realtime");

// 发起群聊
exports.buildGroup = (req, res) => {
  const { uid, name, imgUrl, notice, memberIds, members } = req.body;
  // 仅在建群写库成功后广播，避免前端出现“收到建群事件但数据库没有数据”的脏状态。
  dbserver.buildGroup(
    uid,
    name,
    imgUrl,
    notice,
    memberIds,
    members,
    res,
    (payload) => {
      realtime.notifyGroupCreated({
        groupId: payload.gid,
        ownerId: payload.ownerId,
        memberIds: payload.memberIds,
        groupName: payload.groupName,
        groupImgUrl: payload.groupImgUrl,
        groupNotice: payload.groupNotice,
      });
    },
  );
};

// 获取群详细信息
exports.getGroupInfo = function (req, res) {
  const { groupId } = req.body;
  dbserver.getGroupInfo(groupId, res);
};

exports.getGroupMembers = function (req, res) {
  const { groupId } = req.body;
  dbserver.getGroupMembers(groupId, res);
};

exports.addGroupUser = function (req, res) {
  const { uid, gid, operatorId } = req.body;
  // 新成员入群：广播 join 事件并携带群基础信息，便于前端直接创建会话卡片。
  dbserver.addGroupUser(uid, gid, res, (payload) => {
    realtime.notifyGroupMemberChanged({
      groupId: payload.gid,
      action: "join",
      targetUserId: payload.uid,
      groupName: payload.groupName,
      groupImgUrl: payload.groupImgUrl,
      groupNotice: payload.groupNotice,
      notice: "有新成员加入群聊",
      operatorId: String(operatorId || ""),
    });
  });
};

exports.deleteGroupUser = function (req, res) {
  const { uid, gid, operatorId } = req.body;
  // 移出成员：群内广播 + 目标用户定向通知，目标端收到后可立即移除会话。
  dbserver.deleteGroupUser(uid, gid, res, (payload) => {
    realtime.notifyGroupMemberChanged({
      groupId: payload.gid,
      action: "remove",
      targetUserId: payload.uid,
      groupName: payload.groupName,
      groupImgUrl: payload.groupImgUrl,
      groupNotice: payload.groupNotice,
      notice: "有成员被移出群聊",
      operatorId: String(operatorId || ""),
    });
  });
};

// 退出群聊
exports.quitGroup = function (req, res) {
  const { uid, gid } = req.body;
  // 退群逻辑与移出逻辑共享同一类事件，前端按 action 区分行为。
  dbserver.quitGroup(uid, gid, res, (payload) => {
    realtime.notifyGroupMemberChanged({
      groupId: payload.gid,
      action: "quit",
      targetUserId: payload.uid,
      notice: "有成员退出群聊",
    });
  });
};

// 解散群聊
exports.dismissGroup = function (req, res) {
  const { uid, gid } = req.body;
  // 解散群后广播并清理房间成员，确保不再有残留连接接收旧群消息。
  dbserver.dismissGroup(uid, gid, res, (payload) => {
    realtime.notifyGroupDismissed(payload.gid, {
      action: "dismiss",
      operatorId: payload.uid,
    });
  });
};
