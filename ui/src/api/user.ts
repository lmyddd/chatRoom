import { request } from "../utils/request";

export const seachUser = async (data: String) => {
  const response = await request({
    url: "/search/user",
    method: "POST",
    data: {
      data
    },
  });
  return response.data.result;
};

export const userDetail = async (id: String) => {
  const response = await request({
    url: '/userUpdate/userdetail',
    method: "POST",
    data: {
      id
    },
  });
  return response.data.result[0];
};

export const findFriendState = async (uid: String,fid: String) => {
  const response = await request({
    url: "/search/findFriendState",
    method: "POST",
    data: {
      uid,
      fid,
    },
  });
  return response.data;
};

// 编辑用户信息
export const updateUserInfo = async (info: Object) => {
  const response = await request({
    url: "/userUpdate/update",
    method: "POST",
    data: {
      info
    },
  });
  console.log(response.data.status);
  
  return response.data.status === 200;
}

// 上传用户头像
export const uploadUserAvatar = async (userId: string, file: File) => {
  const formData = new FormData();
  formData.append("userId", userId);
  formData.append("avatar", file);

  const response = await request({
    url: "/files/avatar",
    method: "POST",
    data: formData,
  });

  return response.data.file;
};