import { request } from "../utils/request";

// 创建群聊
export const createGroupChat = async (
  uid: String,
  name: String,
  imgUrl: String,
  notice: String,
  memberIds: String[],
  members: Array<Record<string, any>>,
) => {
  const response = await request({
    url: "/index/buildGroup",
    method: "POST",
    data: {
      uid,
      name,
      imgUrl,
      notice,
      memberIds,
      members,
    },
  });

  return response.data;
};

// 上传群头像
export const uploadGroupAvatar = async (userId: string, file: File) => {
  const formData = new FormData();
  formData.append("userId", userId);
  formData.append("avatar", file);

  const response = await request({
    url: "/files/group-avatar",
    method: "POST",
    data: formData,
  });

  return response.data.file;
};

// 获取群聊详细信息
export const getGroupInfo = async (groupId: string) => {
  const response = await request({
    url: "/index/getGroupInfo",
    method: "POST",
    data: {
      groupId,
    },
  });
  console.log(response.data);

  return response.data.result;
};

// 获取群成员列表
export const getGroupMembers = async (groupId: string) => {
  const response = await request({
    url: "/index/getGroupMembers",
    method: "POST",
    data: {
      groupId,
    },
  });
  console.log(response.data);

  return response.data.result;
};

// 添加群成员
export const addGroupMembers = async (uid: string, gid: string, operatorId?: string) => {
  const response = await request({
    url: "/index/addGroupUser",
    method: "POST",
    data: {
      uid,
      gid,
      operatorId,
    },
  });
  console.log(response.data);

  // 返回完整响应对象（status/msg），由调用方决定成功/失败提示策略。
  return response.data;
};

// 删除群成员
export const deleteGroupMembers = async (uid: string, gid: string, operatorId?: string) => {
  const response = await request({
    url: "/index/deleteGroupUser",
    method: "POST",
    data: {
      uid,
      gid,
      operatorId,
    },
  });
  console.log(response.data);

  // 返回完整响应对象（status/msg），便于处理部分失败场景。
  return response.data;
};

// 退出群聊
export const quitGroup = async (uid: string, gid: string) => {
  const response = await request({
    url: "/index/quitGroup",
    method: "POST",
    data: {
      uid,
      gid,
    },
  });

  return response.data;
};

// 解散群聊
export const dismissGroup = async (uid: string, gid: string) => {
  const response = await request({
    url: "/index/dismissGroup",
    method: "POST",
    data: {
      uid,
      gid,
    },
  });

  return response.data;
};
