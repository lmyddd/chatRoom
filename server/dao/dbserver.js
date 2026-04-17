process.env.TZ = "Asia/Shanghai";

const bcrypt = require("../dao/bcrypt");
const jwt = require("../dao/jwt");
const mongoose = require("mongoose");
const dbmodel = require("../model/dbmodel");
const realtime = require("./realtime");

const User = dbmodel.model("User");
const Friend = dbmodel.model("Friend");
const Group = dbmodel.model("Group");
const GroupUser = dbmodel.model("GroupUser");
const Message = dbmodel.model("Message");
const GroupMsg = dbmodel.model("GroupMsg");

const MAX_SEARCH_PAGE_SIZE = 200;

function escapeRegexKeyword(keyword) {
  return String(keyword || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseDateValue(value) {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
}

function normalizePagination(nowPage, pageSize, defaultPageSize = 20) {
  const page = Math.max(parseInt(nowPage, 10) || 0, 0);
  const size = Math.min(
    Math.max(parseInt(pageSize, 10) || defaultPageSize, 1),
    MAX_SEARCH_PAGE_SIZE,
  );
  return {
    page,
    size,
    skip: page * size,
  };
}

function buildTimeRange(startTime, endTime) {
  const start = parseDateValue(startTime);
  const end = parseDateValue(endTime);
  const timeRange = {};
  if (start) {
    timeRange.$gte = start;
  }
  if (end) {
    timeRange.$lte = end;
  }
  if (!start && !end) {
    return null;
  }
  return timeRange;
}

//新建用户
exports.buildUser = function (name, email, psw, res) {
  const passWord = bcrypt.encryption(psw);

  const data = {
    name: name,
    email: email,
    psw: passWord,
    time: new Date(),
  };

  const user = new User(data);

  user.save(function (err, result) {
    if (err) {
      res.send({ status: 500, flag: true });
    } else {
      res.send({ status: 200, flag: false });
    }
  });
};

//匹配用户元素个数
exports.countUserValue = function (data, type, res) {
  let wherestr = {};
  wherestr[type] = data;

  User.countDocuments(wherestr, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};

//用户登录验证
exports.userMatch = function (data, pwd, res) {
  //用户可能传入邮箱或用户名
  let wherestr = { $or: [{ name: data }, { email: data }] };
  //定义输出
  let out = { name: 1, imgUrl: 1, psw: 1 };
  //数据库查找函数（需要查找的项，查找到后的输出，回调函数）
  User.find(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      if (result == "") {
        res.send({ status: 400 });
      }
      result.map(function (e) {
        const token = jwt.generateToken(e._id);
        //密码匹配，pwd为前端传入的密码，e.psw为数据库中存储的密码
        const pwdMatch = bcrypt.verification(pwd, e.psw);
        if (pwdMatch) {
          let back = {
            id: e._id,
            name: e.name,
            imgUrl: e.imgUrl,
            token: token,
          };
          res.send({ status: 200, back });
        } else {
          res.send({ status: 400 });
        }
      });
    }
  });
};

//搜索用户,返回用户基本信息
exports.searchUser = function (data, res) {
  let wherestr;
  if (data == "lmyddd") {
    wherestr = {};
  } else {
    wherestr = {
      $or: [{ name: { $regex: data } }, { email: { $regex: data } }],
    };
  }
  let out = {
    name: 1,
    imgUrl: 1,
    explain: 1,
  };
  User.find(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};

//判断用户状态
exports.findFriendState = function (uid, fid, res) {
  let wherestr = { userId: uid, friendId: fid };
  let out = { state: 1 };

  Friend.findOne(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      if (result) {
        res.send({ status: 200, result });
      } else {
        res.send({ status: 400 });
      }
    }
  });
};

// 更新用户信息
exports.updateUserInfo = function (info, res) {
  let wherestr = { _id: info.id };
  let updatestr = {
    name: info.name,
    email: info.email,
    explain: info.explain,
    sex: info.sex,
    birthday: info.birthday,
    phone: info.phone,
  };

  if (info.imgUrl) {
    updatestr.imgUrl = info.imgUrl;
  }

  User.updateMany(wherestr, updatestr, function (err, result) {
    if (err) {
      console.log(err);
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};

//判断是否为好友
exports.isFriend = function (uid, fid, res) {
  let wherestr = { userId: uid, friendId: fid, state: 0 };

  Friend.findOne(wherestr, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      if (result) {
        res.send({ status: 200 });
      } else {
        res.send({ status: 400 });
      }
    }
  });
};

// 输出所有好友
exports.showFriend = function (uid, res) {
  let wherestr = { userId: uid, state: 0 };
  let out = {
    friendId: 1,
  };
  Friend.find(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      if (result) {
        res.send({ status: 200, result });
      } else {
        res.send({ status: 400 });
      }
    }
  });
};

//展示好友基本信息
exports.showFriendInfo = function (uid, res) {
  let wherestr = { _id: uid };
  let out = {
    name: 1,
    imgUrl: 1,
    explain: 1,
  };
  User.findOne(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};

//根据用户id，获取用户详细信息
exports.userDetail = function (id, res) {
  let wherestr = { _id: id };

  let out = { psw: 0 };
  User.find(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};
//更新用户信息
exports.userUpdate = function (uid, res) {
  let wherestr = { _id: uid };

  User.findOne(wherestr, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};

//好友操作
//添加好友表
exports.buildFriend = function (uid, fid, state, res) {
  const data = {
    userId: uid,
    friendId: fid,
    state: state,
    time: new Date(),
    lastTime: new Date(),
  };

  const friend = new Friend(data);

  friend.save(function (err, result) {
    if (err) {
      //res.send({status:500});
      console.log("添加好友表出错");
    } else {
      //res.send({status:200});
    }
  });
};

//好友最后通讯时间
exports.upFriendLastTime = function (uid, fid) {
  let wherestr = {
    $or: [
      { userId: uid, friendId: fid },
      { userId: fid, friendId: uid },
    ],
  };
  let updatestr = { lastTime: new Date() };

  Friend.updateMany(wherestr, updatestr, function (err, result) {
    if (err) {
      //res.send({status:500});
      console.log("改变好友最后通讯时间出错");
    } else {
      //res.send({status:200});
    }
  });
};

// 添加一对一消息
exports.insertMsg = function (uid, fid, msg, type, extend, res) {
  const data = {
    userId: uid,
    friendId: fid,
    message: msg,
    types: type,
    time: new Date(),
    state: 1,
    extend: extend,
  };

  const message = new Message(data);
  message.save(function (err, result) {
    if (err) {
      if (res) {
        res.send({ status: 500 });
      }
    } else {
      if (res) {
        res.send({ status: 200 });
      }
    }
  });
};

//好友申请
exports.applyFriend = function (uid, fid, msg, res) {
  let wherestr = { userId: uid, friendId: fid };
  Friend.countDocuments(wherestr, (err, result) => {
    if (err) {
      res.send({ status: 500 });
    } else {
      //如果result大于等于0 为初次申请
      if (result == 0) {
        this.buildFriend(uid, fid, 2);
        this.buildFriend(fid, uid, 1);
      } else {
        //已经申请过好友
        this.upFriendLastTime(uid, fid);
        // this.upFriendLastTime(fid,uid)
      }
      realtime.notifyFriendApplyChanged({
        action: "apply",
        fromUserId: String(uid),
        toUserId: String(fid),
      });
      //添加消息
      this.insertMsg(uid, fid, msg, 0, res);
    }
  });
};

//更改好友状态--同意好友申请
exports.updateFriendState = function (uid, fid, res) {
  let wherestr = {
    $or: [
      { userId: uid, friendId: fid },
      { userId: fid, friendId: uid },
    ],
  };
  Friend.updateMany(wherestr, { state: 0 }, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      realtime.notifyFriendApplyChanged({
        action: "accept",
        fromUserId: String(uid),
        toUserId: String(fid),
      });
      res.send({ status: 200 });
    }
  });
};

//拒绝或删除好友
exports.deleteFriend = function (uid, fid, res) {
  let wherestr = {
    $or: [
      { userId: uid, friendId: fid },
      { userId: fid, friendId: uid },
    ],
  };
  Friend.deleteMany(wherestr, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      realtime.notifyFriendApplyChanged({
        action: "delete",
        fromUserId: String(uid),
        toUserId: String(fid),
      });
      res.send({ status: 200 });
    }
  });
};

// 按要求获取用户列表
exports.getUsers = function (uid, state, res) {
  let query = Friend.find({});

  query.where({ userId: uid, state: state });
  query.populate("friendId");
  query.sort({ lastTime: -1 });
  query
    .exec()
    .then(function (e) {
      let result = e.map(function (ver) {
        return {
          id: ver.friendId._id,
          name: ver.friendId.name,
          imgUrl: ver.friendId.imgUrl,
          detail: ver.friendId.explain,
          lastTime: ver.lastTime,
        };
      });
      res.send({ status: 200, result });
    })
    .catch(function (err) {
      res.send({ status: 500 });
    });
};

// 按要求获取好友申请列表
exports.getApply = function (uid, state, res) {
  let query = Friend.find({});

  query.where({ userId: uid, state: state });
  query.populate("friendId");
  query.sort({ lastTime: -1 });
  query
    .exec()
    .then(function (e) {
      let result = e.map(function (ver) {
        return {
          _id: ver.friendId._id,
          name: ver.friendId.name,
          imgUrl: ver.friendId.imgUrl,
          explain: ver.friendId.explain,
          lastTime: ver.lastTime,
        };
      });
      res.send({ status: 200, result });
    })
    .catch(function (err) {
      res.send({ status: 500 });
    });
};

// 按要求获取一对一消息
exports.getOneMsg = function (uid, fid, res) {
  let query = Message.findOne({});

  query.where({
    $or: [
      { userId: uid, friendId: fid },
      { userId: fid, friendId: uid },
    ],
  });
  query.sort({ time: -1 });
  query
    .exec()
    .then(function (ver) {
      if (!ver) {
        res.send({ status: 200, result: null });
        return;
      }
      let result = {
        message: ver.message,
        types: ver.types,
        time: ver.time,
        extend: ver.extend,
      };
      res.send({ status: 200, result });
    })
    .catch(function (err) {
      res.send({ status: 500 });
    });
};

// 汇总一对一未读消息数
exports.unReadMsg = function (uid, fid, res) {
  let wherestr = { userId: uid, friendId: fid, state: 1 };
  Message.countDocuments(wherestr, (err, result) => {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};

// 一对一消息状态修改
exports.updateMsg = function (uid, fid, res) {
  // 修改条件
  let wherestr = { userId: uid, friendId: fid, state: 1 };
  //修改内容
  let updatestr = { state: 0 };
  Message.updateMany(wherestr, updatestr, (err, result) => {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200 });
    }
  });
};

// 创建群聊并写入群成员表
exports.buildGroup = async function (
  uid,
  name,
  imgUrl,
  notice,
  memberIds,
  members,
  res,
  onSuccess,
) {
  const safeName = String(name || "").trim();
  const safeImgUrl = String(imgUrl || "").trim();
  const safeNotice = String(notice || "").trim();
  const sourceMemberIds = Array.isArray(memberIds) ? memberIds : [];
  const sourceMembers = Array.isArray(members) ? members : [];

  // 统一成员来源（memberIds + members + 群主），去重并过滤非法 ObjectId。
  const normalizedMemberIds = [
    ...new Set(
      sourceMemberIds
        .concat(
          sourceMembers.map(function (item) {
            return item && item.userId;
          }),
        )
        .concat([uid])
        .map(function (item) {
          return String(item || "").trim();
        })
        .filter(function (item) {
          return item && mongoose.Types.ObjectId.isValid(item);
        }),
    ),
  ];

  if (!safeName || !mongoose.Types.ObjectId.isValid(String(uid || "").trim())) {
    res.send({ status: 400, msg: "参数错误" });
    return;
  }

  if (!normalizedMemberIds.length) {
    res.send({ status: 400, msg: "群成员不能为空" });
    return;
  }

  let data = {
    userId: uid,
    name: safeName,
    time: new Date(),
    notice: safeNotice,
  };

  if (safeImgUrl) {
    data.imgUrl = safeImgUrl;
  }

  try {
    const now = new Date();
    data.time = now;

    const group = await Group.create(data);
    // 批量写入群成员关系，避免逐条插入产生不必要的数据库往返。
    const groupUsers = normalizedMemberIds.map(function (memberId) {
      return {
        groupId: group._id,
        userId: memberId,
        time: now,
        tip: 0,
        lastTime: now,
      };
    });

    await GroupUser.insertMany(groupUsers);

    // 成功后把广播所需的上下文交给上层（controller）处理。
    if (typeof onSuccess === "function") {
      onSuccess({
        gid: String(group._id),
        ownerId: String(uid),
        memberIds: normalizedMemberIds,
        groupName: safeName,
        groupImgUrl: safeImgUrl,
        groupNotice: safeNotice,
      });
    }

    res.send({ status: 200, result: { gid: group._id } });
  } catch (err) {
    res.send({ status: 500 });
  }
};

//搜索群
exports.searchGroup = function (data, res) {
  let wherestr;
  if (data == "lmyddd") {
    wherestr = {};
  } else {
    wherestr = { name: { $regex: data } };
  }
  let out = {
    name: 1,
    imgUrl: 1,
  };
  Group.find(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};

//判断是否在群内
exports.isInGroup = function (uid, gid, res) {
  let wherestr = { userId: uid, groupId: gid };

  GroupUser.findOne(wherestr, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      if (result) {
        res.send({ status: 200 });
      } else {
        res.send({ status: 400 });
      }
    }
  });
};

// 按要求获取群列表
exports.getGroup = function (uid, res) {
  let query = GroupUser.find({});

  query.where({ userId: uid });
  query.populate("groupId");
  query.sort({ lastTime: -1 });
  query
    .exec()
    .then(function (e) {
      let result = e
        .filter(function (ver) {
          return ver.groupId;
        })
        .map(function (ver) {
          return {
            gid: ver.groupId._id,
            name: ver.groupId.name,
            imgUrl: ver.groupId.imgUrl,
            lastTime: ver.lastTime,
            tip: ver.tip,
            notice: ver.groupId.notice,
          };
        });
      res.send({ status: 200, result });
    })
    .catch(function (err) {
      console.log(err);
      res.send({ status: 500 });
    });
};

// 按要求获取群消息
exports.getOneGroupMsg = function (gid, res) {
  let query = GroupMsg.findOne({});

  query.where({ groupId: gid });
  query.populate("userId");
  query.sort({ time: -1 });
  query
    .exec()
    .then(function (ver) {
      if (!ver) {
        res.send({ status: 200, result: null });
        return;
      }
      let result = {
        message: ver.message,
        types: ver.types,
        time: ver.time,
        name: ver.userId.name,
        extend: ver.extend,
      };
      res.send({ status: 200, result });
    })
    .catch(function (err) {
      res.send({ status: 500 });
    });
};

// 群消息状态修改
exports.updateGroupMsg = function (uid, gid, res) {
  // 修改条件
  let wherestr = { userId: uid, groupId: gid };
  //修改内容
  let updatestr = { tip: 0 };
  GroupUser.updateOne(wherestr, updatestr, (err) => {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200 });
    }
  });
};

// 查询用户所在的群id列表（供socket登录后自动加入房间）
exports.getUserGroupIds = function (uid, callback) {
  GroupUser.find({ userId: uid }, { groupId: 1 })
    .then(function (result) {
      const groupIds = result.map(function (item) {
        return String(item.groupId);
      });
      callback(groupIds);
    })
    .catch(function () {
      callback([]);
    });
};

// 群最后通讯时间
exports.upGroupLastTime = function (gid) {
  GroupUser.updateMany(
    { groupId: gid },
    { lastTime: new Date() },
    function (err, result) {
      if (err) {
        console.log("改变群最后通讯时间出错");
      }
    },
  );
};

// 群消息发送后，更新成员会话时间并累计其他成员未读数
exports.upGroupSessionAfterMsg = function (gid, uid) {
  const now = new Date();

  GroupUser.updateMany(
    { groupId: gid, userId: { $ne: uid } },
    { $set: { lastTime: now }, $inc: { tip: 1 } },
    function (err) {
      if (err) {
        console.log("更新群未读消息数出错");
      }
    },
  );

  GroupUser.updateOne(
    { groupId: gid, userId: uid },
    { $set: { lastTime: now } },
    function (err) {
      if (err) {
        console.log("更新发送者群会话时间出错");
      }
    },
  );
};

// 添加群消息
exports.insertGroupMsg = function (uid, gid, msg, type, extend, res) {
  const data = {
    groupId: gid,
    userId: uid,
    message: msg,
    types: type,
    time: new Date(),
    extend: extend,
  };

  const groupMessage = new GroupMsg(data);
  groupMessage.save(function (err, result) {
    if (err) {
      if (res) {
        res.send({ status: 500 });
      }
    } else {
      if (res) {
        res.send({ status: 200 });
      }
    }
  });
};

//  添加群成员
exports.addGroupUser = async function (uid, gid, res, onSuccess) {
  const safeUid = String(uid || "").trim();
  const safeGid = String(gid || "").trim();

  if (
    !mongoose.Types.ObjectId.isValid(safeUid) ||
    !mongoose.Types.ObjectId.isValid(safeGid)
  ) {
    res.send({ status: 400, msg: "参数错误" });
    return;
  }

  try {
    const group = await Group.findById(safeGid, {
      name: 1,
      imgUrl: 1,
      notice: 1,
    }).lean();
    if (!group) {
      res.send({ status: 404, msg: "群聊不存在" });
      return;
    }

    const exists = await GroupUser.findOne({
      userId: safeUid,
      groupId: safeGid,
    }).lean();
    if (exists) {
      // 幂等处理：重复添加直接返回成功语义，避免前端重试导致报错体验。
      res.send({ status: 200, msg: "该用户已在群内" });
      return;
    }

    const now = new Date();
    await GroupUser.create({
      userId: safeUid,
      groupId: safeGid,
      lastTime: now,
      tip: 0,
      time: now,
    });

    if (typeof onSuccess === "function") {
      // 回传群基础信息给实时层，前端可直接渲染群卡片而不必额外请求。
      onSuccess({
        gid: safeGid,
        uid: safeUid,
        groupName: String(group.name || ""),
        groupImgUrl: String(group.imgUrl || ""),
        groupNotice: String(group.notice || ""),
      });
    }

    res.send({ status: 200, msg: "添加成功" });
  } catch (err) {
    res.send({ status: 500, msg: "添加失败" });
  }
};

// 删除群成员
exports.deleteGroupUser = async function (uid, gid, res, onSuccess) {
  const safeUid = String(uid || "").trim();
  const safeGid = String(gid || "").trim();

  if (
    !mongoose.Types.ObjectId.isValid(safeUid) ||
    !mongoose.Types.ObjectId.isValid(safeGid)
  ) {
    res.send({ status: 400, msg: "参数错误" });
    return;
  }

  try {
    const group = await Group.findById(safeGid, {
      userId: 1,
      name: 1,
      imgUrl: 1,
      notice: 1,
    }).lean();
    if (!group) {
      res.send({ status: 404, msg: "群聊不存在" });
      return;
    }

    if (String(group.userId) === safeUid) {
      // 防止误操作：群主不能被“移出”，只能走解散流程。
      res.send({ status: 400, msg: "不能移出群主" });
      return;
    }

    const member = await GroupUser.findOne({
      userId: safeUid,
      groupId: safeGid,
    }).lean();
    if (!member) {
      res.send({ status: 400, msg: "用户不在群内" });
      return;
    }

    await GroupUser.deleteOne({ userId: safeUid, groupId: safeGid });

    if (typeof onSuccess === "function") {
      onSuccess({
        gid: safeGid,
        uid: safeUid,
        groupName: String(group.name || ""),
        groupImgUrl: String(group.imgUrl || ""),
        groupNotice: String(group.notice || ""),
      });
    }

    res.send({ status: 200, msg: "移出成功" });
  } catch (err) {
    res.send({ status: 500, msg: "移出失败" });
  }
};

// 退出群聊（普通成员）
exports.quitGroup = async function (uid, gid, res, onSuccess) {
  const safeUid = String(uid || "").trim();
  const safeGid = String(gid || "").trim();

  if (
    !mongoose.Types.ObjectId.isValid(safeUid) ||
    !mongoose.Types.ObjectId.isValid(safeGid)
  ) {
    res.send({ status: 400, msg: "参数错误" });
    return;
  }

  try {
    const group = await Group.findById(safeGid, { userId: 1 });
    if (!group) {
      res.send({ status: 404, msg: "群聊不存在" });
      return;
    }

    if (String(group.userId) === safeUid) {
      // 群主退出会导致所有权语义不明确，这里强制走解散接口。
      res.send({ status: 400, msg: "群主请使用解散群聊" });
      return;
    }

    const member = await GroupUser.findOne(
      { userId: safeUid, groupId: safeGid },
      { _id: 1 },
    );
    if (!member) {
      res.send({ status: 400, msg: "你不在该群聊中" });
      return;
    }

    await GroupUser.deleteOne({ userId: safeUid, groupId: safeGid });

    if (typeof onSuccess === "function") {
      onSuccess({
        gid: safeGid,
        uid: safeUid,
      });
    }

    res.send({ status: 200, msg: "退出群聊成功" });
  } catch (err) {
    res.send({ status: 500, msg: "退出群聊失败" });
  }
};

// 解散群聊（仅群主）
exports.dismissGroup = async function (uid, gid, res, onSuccess) {
  const safeUid = String(uid || "").trim();
  const safeGid = String(gid || "").trim();

  if (
    !mongoose.Types.ObjectId.isValid(safeUid) ||
    !mongoose.Types.ObjectId.isValid(safeGid)
  ) {
    res.send({ status: 400, msg: "参数错误" });
    return;
  }

  try {
    const group = await Group.findById(safeGid, {
      userId: 1,
      name: 1,
      imgUrl: 1,
      notice: 1,
    }).lean();
    if (!group) {
      res.send({ status: 404, msg: "群聊不存在" });
      return;
    }

    if (String(group.userId) !== safeUid) {
      res.send({ status: 403, msg: "仅群主可解散群聊" });
      return;
    }

    await Promise.all([
      Group.deleteOne({ _id: safeGid }),
      GroupUser.deleteMany({ groupId: safeGid }),
      GroupMsg.deleteMany({ groupId: safeGid }),
    ]);

    if (typeof onSuccess === "function") {
      onSuccess({
        gid: safeGid,
        uid: safeUid,
        groupName: String(group.name || ""),
        groupImgUrl: String(group.imgUrl || ""),
        groupNotice: String(group.notice || ""),
      });
    }

    res.send({ status: 200, msg: "解散群聊成功" });
  } catch (err) {
    res.send({ status: 500, msg: "解散群聊失败" });
  }
};

// 分页获取群聊天数据
exports.groupMsg = function (uid, gid, nowPage, pageSize, res) {
  const skipNum = nowPage * pageSize;

  let query = GroupMsg.find({});

  query.where({ groupId: gid });
  query.populate("userId");
  query.sort({ time: 1 });
  query.skip(skipNum);
  query.limit(pageSize);

  query
    .exec()
    .then(function (e) {
      let result = e.map(function (ver) {
        return {
          id: ver._id,
          message: ver.message,
          types: ver.types,
          time: ver.time,
          fromId: ver.userId._id,
          toId: gid,
          imgUrl: ver.userId.imgUrl,
          name: ver.userId.name,
          extend: ver.extend,
        };
      });
      res.send({ status: 200, result });
    })
    .catch(function (err) {
      res.send({ status: 500 });
    });
};

// 检索一对一聊天记录（关键词 + 时间范围）
exports.searchMsg = function (
  uid,
  fid,
  keyword,
  startTime,
  endTime,
  nowPage,
  pageSize,
  res,
) {
  const { page, size, skip } = normalizePagination(nowPage, pageSize, 20);
  const trimmedKeyword = String(keyword || "").trim();
  const wherestr = {
    $or: [
      { userId: uid, friendId: fid },
      { userId: fid, friendId: uid },
    ],
  };

  const timeRange = buildTimeRange(startTime, endTime);
  if (timeRange) {
    wherestr.time = timeRange;
  }
  if (trimmedKeyword) {
    wherestr.message = {
      $regex: escapeRegexKeyword(trimmedKeyword),
      $options: "i",
    };
  }

  Message.find(wherestr)
    .populate("userId")
    .sort({ time: -1 })
    .skip(skip)
    .limit(size)
    .exec()
    .then(function (e) {
      const result = e.map(function (ver) {
        return {
          id: ver._id,
          message: ver.message,
          types: ver.types,
          time: ver.time,
          fromId: ver.userId._id,
          imgUrl: ver.userId.imgUrl,
          name: ver.userId.name,
          extend: ver.extend,
        };
      });
      res.send({ status: 200, result, nowPage: page, pageSize: size });
    })
    .catch(function () {
      res.send({ status: 500 });
    });
};

// 检索群聊天记录（关键词 + 时间范围）
exports.searchGroupMsg = function (
  uid,
  gid,
  keyword,
  startTime,
  endTime,
  nowPage,
  pageSize,
  res,
) {
  const { page, size, skip } = normalizePagination(nowPage, pageSize, 20);
  const trimmedKeyword = String(keyword || "").trim();
  const wherestr = {
    groupId: gid,
  };

  const timeRange = buildTimeRange(startTime, endTime);
  if (timeRange) {
    wherestr.time = timeRange;
  }
  if (trimmedKeyword) {
    wherestr.message = {
      $regex: escapeRegexKeyword(trimmedKeyword),
      $options: "i",
    };
  }

  GroupMsg.find(wherestr)
    .populate("userId")
    .sort({ time: -1 })
    .skip(skip)
    .limit(size)
    .exec()
    .then(function (e) {
      const result = e.map(function (ver) {
        return {
          id: ver._id,
          message: ver.message,
          types: ver.types,
          time: ver.time,
          fromId: ver.userId._id,
          toId: gid,
          imgUrl: ver.userId.imgUrl,
          name: ver.userId.name,
          extend: ver.extend,
        };
      });
      res.send({ status: 200, result, nowPage: page, pageSize: size });
    })
    .catch(function () {
      res.send({ status: 500 });
    });
};

// 获取群详细信息
exports.getGroupInfo = function (gid, res) {
  let wherestr = { _id: gid };
  let out = {
    userId: 1,
    name: 1,
    notice: 1,
    time: 1,
  };
  Group.findOne(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      res.send({ status: 200, result });
    }
  });
};

exports.getGroupMembers = function (gid, res) {
  let wherestr = { groupId: gid };
  let out = {
    userId: 1,
  };
  GroupUser.find(wherestr, out, function (err, result) {
    if (err) {
      res.send({ status: 500 });
    } else {
      console.log(result);
      res.send({ status: 200, result });
    }
  });
};

//消息操作
//分页获取数据一对一聊天数据
exports.msg = function (uid, fid, nowPage, pageSize, res) {
  // 跳过条数
  let skipNum = nowPage * pageSize;

  let query = Message.find({});

  query.where({
    $or: [
      { userId: uid, friendId: fid },
      { userId: fid, friendId: uid },
    ],
  });
  query.populate("userId");
  // 跳过条数
  query.skip(skipNum);
  // 一页条数
  query.limit(pageSize);

  query
    .exec()
    .then(function (e) {
      let result = e.map(function (ver) {
        return {
          id: ver._id,
          message: ver.message,
          types: ver.types,
          time: ver.time,
          fromId: ver.userId._id,
          imgUrl: ver.userId.imgUrl,
          name: ver.userId.name,
          extend: ver.extend,
        };
      });
      res.send({ status: 200, result });
    })
    .catch(function (err) {
      res.send({ status: 500 });
    });
};
