const mongoose = require("mongoose");
const db = require("../config/db");
const Schema = mongoose.Schema;

//结构(一只小猫的结构)
//可以在括号中加回调函数，定义结构
//用户表
const UserSchema = new Schema({
  name: { type: String }, //用户名
  sex: { type: String, default: "women" }, //性别
  psw: { type: String }, //密码
  birthday: { type: Date }, //生日
  phone: { type: String }, //电话
  explain: { type: String, default: "这个人太懒了，什么也没写" }, //签名
  imgUrl: { type: String, default: "snapchat.png" }, //头像链接
  time: { type: Date }, //注册时间
  email: { type: String }, //邮箱
});

//好友表
const FriendSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User" }, //用户id
  friendId: { type: Schema.Types.ObjectId, ref: "User" }, //好友id
  state: { type: String }, //好友状态（0已为好友，1申请中，2申请发送方）
  time: { type: Date }, //生成时间
  lastTime: { type: Date }, //最后通讯事件
});

//一对一信息表
const MessageSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User" }, //用户id
  friendId: { type: Schema.Types.ObjectId, ref: "User" }, //好友id
  message: { type: String }, //信息内容
  types: { type: String }, //内容类型（0文字，1图片链接，2文件链接）
  time: { type: Date }, //生成时间
  state: { type: Number }, //信息状态(0未读，1已读）
  extend: { type: Object }, //信息的拓展信息（ imgType：0图片，1表情 ）
  // （fileType：0未知，1word，2excel，3ppt，4pdf，5zpi，6txt）
});
MessageSchema.index({ userId: 1, friendId: 1, time: -1 });
MessageSchema.index({ friendId: 1, userId: 1, time: -1 });
MessageSchema.index({ message: "text" });

//群表
const GroupSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User" }, //群主id
  name: { type: String }, //群名
  imgUrl: { type: String, default: "snapchat.png" }, //群头像
  time: { type: Date }, //创建时间
  notice: { type: String }, //公告
});

//群成员表
const GroupUserSchema = new Schema({
  groupId: { type: Schema.Types.ObjectId, ref: "Group" }, //群id
  userId: { type: Schema.Types.ObjectId, ref: "User" }, //用户id
  time: { type: Date }, //加入时间
  tip: { type: Number, default: 0 }, //未读消息数
  lastTime: { type: Date }, //最后通讯事件
});

//群信息表
const GroupMsgSchema = new Schema({
  groupId: { type: Schema.Types.ObjectId, ref: "Group" }, //群id
  userId: { type: Schema.Types.ObjectId, ref: "User" }, //用户id
  message: { type: String }, //信息内容
  types: { type: String }, //内容类型（0文字，1图片链接，2音频链接
  time: { type: Date }, //发送时间
  extend: { type: Object }, //信息拓展（图片/文件等）
});
GroupMsgSchema.index({ groupId: 1, time: -1 });
GroupMsgSchema.index({ groupId: 1, message: 1, time: -1 });
GroupMsgSchema.index({ message: "text" });

//模型（一直小猫的模型）
// const Kitten = mongoose.model('Kitten',kittySchema)
//根据模型可以创建出文档，每一个文档都相当于一只小猫，即MySQL中的一行
db.models.User || db.model("User", UserSchema);
db.models.Friend || db.model("Friend", FriendSchema);
db.models.Message || db.model("Message", MessageSchema);
db.models.Group || db.model("Group", GroupSchema);
db.models.GroupUser || db.model("GroupUser", GroupUserSchema);
db.models.GroupMsg || db.model("GroupMsg", GroupMsgSchema);

module.exports = db;
