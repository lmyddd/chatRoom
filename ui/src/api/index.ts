import { request } from "../utils/request";

// 获取好友列表
export const getFriend = async (uid: String) => {
  const response = await request({
    url: "/index/getfriend",
    method: "POST",
    data: {
      uid,
      state: 0,
    },
  });
  console.log(response.data.result);

  return response.data.result;
};

// 获取好友申请列表
export const getApply = async (uid: String) => {
  const response = await request({
    url: "/search/getapplylist",
    method: "POST",
    data: {
      uid,
      state: 1,
    },
  });
  console.log(response.data.result);

  return response.data.result;
};

// 获取最后一条消息
export const getOneMsg = async (uid: String, fid: String) => {
  const response = await request({
    url: "/index/getlastmsg",
    method: "POST",
    data: {
      uid,
      fid,
    },
  });

  // console.log(response.data);

  return response.data.result;
};

// 获取未读消息数量
export const unReadMsg = async (uid: String, fid: String) => {
  const response = await request({
    url: "/index/unreadmsg",
    method: "POST",
    data: {
      uid,
      fid,
    },
  });

  // console.log(response.data);

  return response.data.result;
};

// 更新消息状态为已读
export const updateMsg = async (uid: String, fid: String) => {
  const response = await request({
    url: "/index/updatemsg",
    method: "POST",
    data: {
      uid,
      fid,
    },
  });

  // console.log(response.data);
};

// 获取群列表
export const getGroup = async (uid: String) => {
  const response = await request({
    url: "/index/getgroup",
    method: "POST",
    data: {
      uid,
    },
  });
  console.log(response);
  
  return response.data.result;
};

// 获取最后一条群消息
export const getOneGroupMsg = async (gid: String) => {
  const response = await request({
    url: "/index/getgrouplastmsg",
    method: "POST",
    data: {
      gid,
    },
  });

  return response.data.result;
};

// 更新群消息状态为已读
export const updateGroupMsg = async (uid: String, gid: String) => {
  const response = await request({
    url: "/index/updategroupmsg",
    method: "POST",
    data: {
      uid,
      gid,
    },
  });

  return response.data.status === 200;
};
