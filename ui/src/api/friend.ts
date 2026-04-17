import { request } from "../utils/request";

export const applyFriend = async(uid: String, fid: String) => {  
  const response = await request({
    url: "/friend/applyFriend",
    method: "POST",
    data: {
      uid,
      fid,
      msg: "让我们愉快的玩耍吧！",
    },
  });

  return response.data.status == 200;
};

export const updatefriendstate = async (uid: String, fid: String) => {
  const response = await request({
    url: "/friend/updatefriendstate",
    method: "POST",
    data: {
      uid,
      fid,
    },
  });

  return response.data.status == 200;
};

export const deletefriend = async (uid: String, fid: String) => {
  const response = await request({
    url: "/friend/deletefriend",
    method: "POST",
    data: {
      uid,
      fid,
    },
  });

  return response.data.status == 200;
};

export const showFriend = async (uid: String) => {
  const response = await request({
    url: "/friend/showfriend",
    method: "POST",
    data: {
      uid,
    },
  });
  console.log(response.data.result);
  
  return response.data.result;
};

export const showFriendInfo = async (uid: String) => {
  const response = await request({
    url: "/friend/showfriendinfo",
    method: "POST",
    data: {
      uid,
    },
  });

  return response.data.result;
};
