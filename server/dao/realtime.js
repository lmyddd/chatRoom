// @ts-nocheck
// 实时广播中心：统一处理群相关事件推送与房间成员维护。
let ioInstance = null;

let getUsersRef = function () {
  return {};
};

const getSocketById = function (socketId) {
  // v2: 在线连接保存在 io.sockets.connected。
  if (!ioInstance || !socketId) {
    return null;
  }

  if (ioInstance.sockets && ioInstance.sockets.connected) {
    return ioInstance.sockets.connected[socketId] || null;
  }

  return null;
};

const getUserSocketId = function (uid) {
  const users = getUsersRef();
  return users[String(uid || "")] || "";
};

const getRoomById = function (groupId) {
  // v2: rooms 为普通对象，通过 rooms[groupId] 访问。
  if (!ioInstance || !ioInstance.sockets || !ioInstance.sockets.adapter) {
    return null;
  }

  const rooms = ioInstance.sockets.adapter.rooms;
  if (!rooms) {
    return null;
  }

  return rooms[String(groupId)] || null;
};

const isUserSocketInRoom = function (uid, groupId) {
  const socketId = getUserSocketId(uid);
  if (!socketId) {
    return false;
  }

  const room = getRoomById(groupId);
  if (!room || !room.sockets || typeof room.sockets !== "object") {
    return false;
  }

  return Boolean(room.sockets[socketId]);
};

const emitToUser = function (uid, eventName, payload) {
  const socketId = getUserSocketId(uid);
  if (!socketId || !ioInstance) {
    return;
  }
  ioInstance.to(socketId).emit(eventName, payload);
};

const joinUserToGroupRoom = function (uid, groupId) {
  const socketId = getUserSocketId(uid);
  const socket = getSocketById(socketId);
  if (socket) {
    socket.join(String(groupId));
  }
};

const leaveUserFromGroupRoom = function (uid, groupId) {
  const socketId = getUserSocketId(uid);
  const socket = getSocketById(socketId);
  if (socket) {
    socket.leave(String(groupId));
  }
};

exports.bindSocketContext = function (io, usersRef) {
  // usersRef 是 socket.js 内部在线用户映射的“活引用”，无需复制。
  ioInstance = io;
  getUsersRef = function () {
    return usersRef || {};
  };
};

exports.notifyGroupCreated = function (payload) {
  if (!payload || !payload.groupId) {
    return;
  }

  const memberIds = Array.isArray(payload.memberIds) ? payload.memberIds : [];
  memberIds.forEach(function (memberId) {
    // 建群后把在线成员拉入对应房间，后续群消息才能实时收到。
    joinUserToGroupRoom(memberId, payload.groupId);
    // 单播给每个成员，便于前端直接补会话项（即使当前不在该群页面）。
    emitToUser(memberId, "groupCreated", payload);
  });
};

exports.notifyGroupMemberChanged = function (payload) {
  if (!payload || !payload.groupId) {
    return;
  }

  const safeGroupId = String(payload.groupId);
  const safeAction = String(payload.action || "");
  const targetUserId = String(payload.targetUserId || "");

  if (safeAction === "join" && targetUserId) {
    // 先入房，再广播，避免用户刚被拉群但错过首条房间广播。
    joinUserToGroupRoom(targetUserId, safeGroupId);
  }

  if (ioInstance) {
    ioInstance.to(safeGroupId).emit("groupMemberChanged", payload);
  }

  // 避免目标用户重复收到同一事件：已在房间内则会收到房间广播，无需再单播。
  if (targetUserId && !isUserSocketInRoom(targetUserId, safeGroupId)) {
    emitToUser(targetUserId, "groupMemberChanged", payload);
  }

  if ((safeAction === "remove" || safeAction === "quit") && targetUserId) {
    // 移出/退群后立即离房，防止继续接收后续群消息。
    leaveUserFromGroupRoom(targetUserId, safeGroupId);
  }
};

exports.notifyGroupDismissed = function (groupId, extraPayload) {
  if (!groupId || !ioInstance) {
    return;
  }

  const safeGroupId = String(groupId);
  ioInstance.to(safeGroupId).emit("groupDismissed", {
    groupId: safeGroupId,
    ...(extraPayload || {}),
  });

  const room = getRoomById(safeGroupId);
  if (!room || !room.sockets || typeof room.sockets !== "object") {
    return;
  }

  // v2: room.sockets 是 { socketId: true } 的映射。
  Object.keys(room.sockets).forEach(function (socketId) {
    const targetSocket = getSocketById(socketId);
    if (targetSocket) {
      targetSocket.leave(safeGroupId);
    }
  });
};

exports.notifyFriendApplyChanged = function (payload) {
  if (!payload) {
    return;
  }

  const fromUserId = String(payload.fromUserId || "");
  const toUserId = String(payload.toUserId || "");

  if (!fromUserId || !toUserId) {
    return;
  }

  // 好友申请相关状态变化需要让双方界面都能及时刷新。
  emitToUser(fromUserId, "friendApplyChanged", payload);
  if (toUserId !== fromUserId) {
    emitToUser(toUserId, "friendApplyChanged", payload);
  }
};
