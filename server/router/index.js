const dbserver = require("../dao/dbserver");
const emailserver = require("../dao/emailserver");
const signup = require("../server/signup");
const signin = require("../server/signin");
const search = require("../server/search");
const userUpdate = require("../server/userUpdate");
const friend = require("../server/friend");
const index = require("../server/index");
const chat = require("../server/chat");
const group = require("../server/group");
const deepseek = require("../server/deepseek");

module.exports = function (app) {
  app.get("/test", (req, res) => dbserver.findUser(res));
  app.post("/mail", (req, res) => {
    let mail = req.body.mail;
    emailserver.emailSignUp(mail, res);
    res.send(mail);
    // console.log(mail);
  });
  app.post("/signup/add", (req, res) => {
    signup.signUp(req, res);
  });
  app.post("/signup/judge", (req, res) => {
    signup.judgeValue(req, res);
  });
  app.post("/signin/signin", (req, res) => {
    signin.signIn(req, res);
  });

  app.post("/search/user", (req, res) => {
    search.searchUser(req, res);
  });
  app.post("/search/isfriend", (req, res) => {
    search.isFriend(req, res);
  });
  app.post("/search/group", (req, res) => {
    search.searchGroup(req, res);
  });
  app.post("/search/isingroup", (req, res) => {
    search.isInGroup(req, res);
  });
  app.post("/search/findFriendState", (req, res) => {
    search.findFriendState(req, res);
  });

  // 用户信息
  app.post("/userUpdate/userdetail", (req, res) => {
    userUpdate.userDetail(req, res);
  });
  app.post("/userUpdate/update", (req, res) => {
    userUpdate.updateUserInfo(req, res);
  });

  app.post("/friend/applyfriend", (req, res) => {
    friend.applyFriend(req, res);
  });
  app.post("/friend/updatefriendstate", (req, res) => {
    friend.updateFriendState(req, res);
  });
  app.post("/friend/deletefriend", (req, res) => {
    friend.deleteFriend(req, res);
  });
  app.post("/friend/showfriend", (req, res) => {
    friend.showFriend(req, res);
  });
  app.post("/friend/showfriendinfo", (req, res) => {
    friend.showFriendInfo(req, res);
  });
  app.post("/search/getapplylist", (req, res) => {
    search.getApplyList(req, res);
  });

  //主页
  //获取好友
  app.post("/index/getfriend", (req, res) => {
    index.getFriend(req, res);
  });
  //获取最后一条信息
  app.post("/index/getlastmsg", (req, res) => {
    index.getLastMsg(req, res);
  });
  // 获取未读消息数
  app.post("/index/unreadmsg", (req, res) => {
    index.unReadMsg(req, res);
  });
  // 一对一消息状态修改
  app.post("/index/updatemsg", (req, res) => {
    index.updateMsg(req, res);
  });

  // 发起群聊
  app.post("/index/buildGroup", (req, res) => {
    group.buildGroup(req, res);
  });
  // 获取群详细信息
  app.post("/index/getGroupInfo", (req, res) => {
    group.getGroupInfo(req, res);
  });
  // 获取群成员
  app.post("/index/getGroupMembers", (req, res) => {
    group.getGroupMembers(req, res);
  });
  //获取群
  app.post("/index/getgroup", (req, res) => {
    index.getGroup(req, res);
  });
  //获取最后一条群信息
  app.post("/index/getgrouplastmsg", (req, res) => {
    index.getGroupLastMsg(req, res);
  });
  // 群消息状态修改
  app.post("/index/updategroupmsg", (req, res) => {
    index.updateGroupMsg(req, res);
  });
  // 新群增成员
  app.post("/index/addGroupUser", (req, res) => {
    group.addGroupUser(req, res);
  });
  // 移出群成员
  app.post("/index/deleteGroupUser", (req, res) => {
    group.deleteGroupUser(req, res);
  });
  // 退出群聊
  app.post("/index/quitGroup", (req, res) => {
    group.quitGroup(req, res);
  });
  // 解散群聊
  app.post("/index/dismissGroup", (req, res) => {
    group.dismissGroup(req, res);
  });

  // 聊天页面
  // 获取聊天记录
  app.post("/chat/msg", (req, res) => {
    chat.msg(req, res);
  });

  // 获取群聊天记录
  app.post("/chat/groupmsg", (req, res) => {
    chat.groupMsg(req, res);
  });

  // 检索一对一聊天记录（关键词/时间范围）
  app.post("/chat/searchmsg", (req, res) => {
    chat.searchMsg(req, res);
  });

  // 检索群聊天记录（关键词/时间范围）
  app.post("/chat/searchgroupmsg", (req, res) => {
    chat.searchGroupMsg(req, res);
  });

  // 调用deepseekAPI
  app.post("/deepseek/calldeepseek", (req, res) => {
    deepseek.callMyDeepSeek(req, res);
  });
};
