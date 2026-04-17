const { callDeepSeek } = require("../dao/deepseek");
const mongoose = require("mongoose");
const dbmodel = require("../model/dbmodel");

const GroupUser = dbmodel.model("GroupUser");
const GroupMsg = dbmodel.model("GroupMsg");
const Group = dbmodel.model("Group");
const User = dbmodel.model("User");

const SYSTEM_PROMPT =
  "你是一个中文群聊助手。请基于上下文进行自然、简洁、有帮助的回复。若信息不足，请明确说明。输出必须是纯文本，不要使用任何 Markdown 或富文本格式；不要输出星号、井号、反引号、列表符号等格式标记。";
const MAX_CONTEXT_TURNS = 20;

const isValidObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(String(id || ""));

const isGroupMember = async (userId, groupId) => {
  if (!isValidObjectId(userId) || !isValidObjectId(groupId)) {
    return false;
  }

  const record = await GroupUser.findOne({ userId, groupId }).lean();
  return Boolean(record);
};

const buildGroupMetaText = (group) => {
  const name = group && group.name ? String(group.name).trim() : "未命名群聊";
  const notice =
    group && group.notice && String(group.notice).trim()
      ? String(group.notice).trim()
      : "无";

  return `群信息：群名=${name}；群公告=${notice}`;
};

const getUserDisplayName = async (userId) => {
  if (!isValidObjectId(userId)) {
    return "群成员";
  }

  const user = await User.findById(userId).select("name").lean();
  return user && user.name ? String(user.name) : "群成员";
};

const buildGroupConversation = async (groupId, question, userId) => {
  const [history, groupInfo, currentSenderName] = await Promise.all([
    GroupMsg.find({ groupId })
      .sort({ time: -1 })
      .limit(MAX_CONTEXT_TURNS)
      .populate("userId", "name")
      .lean(),
    Group.findById(groupId).select("name notice").lean(),
    getUserDisplayName(userId),
  ]);

  const conversation = [{ role: "system", content: SYSTEM_PROMPT }];
  conversation.push({ role: "system", content: buildGroupMetaText(groupInfo) });

  history.reverse().forEach((item) => {
    if (String(item.types) !== "0") {
      return;
    }

    const text = typeof item.message === "string" ? item.message.trim() : "";
    if (!text) {
      return;
    }

    if (item.extend && item.extend.isAi) {
      conversation.push({ role: "assistant", content: text });
      return;
    }

    const senderName =
      item.userId && item.userId.name ? String(item.userId.name) : "群成员";
    conversation.push({ role: "user", content: `${senderName}：${text}` });
  });

  const safeQuestion = typeof question === "string" ? question.trim() : "";
  if (safeQuestion) {
    conversation.push({
      role: "user",
      content: `${currentSenderName}：${safeQuestion}`,
    });
  }

  return conversation;
};

exports.callMyDeepSeek = async function (req, res) {
  const { messages, scene, userId, groupId } = req.body || {};

  if (typeof messages !== "string" || !messages.trim()) {
    return res.status(400).send({ status: 400, error: "messages 不能为空" });
  }

  if (scene === "group") {
    const allowed = await isGroupMember(userId, groupId);
    if (!allowed) {
      return res
        .status(403)
        .send({ status: 403, error: "仅群聊成员可唤醒 AI 机器人" });
    }
  }

  try {
    const requestMessages =
      scene === "group"
        ? await buildGroupConversation(groupId, messages, userId)
        : [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: String(messages).trim() },
          ];

    const content = await callDeepSeek(requestMessages);
    res.send({ status: 200, response: content });
  } catch (error) {
    res.status(500).send({ error: error.message });
  }
};
