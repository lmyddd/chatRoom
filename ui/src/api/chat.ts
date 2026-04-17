import { request } from "../utils/request";

export const getMsg = async (
  uid: String,
  fid: String,
  nowPage: Number,
  pageSize: Number,
) => {
  const response = await request({
    url: "/chat/msg",
    method: "POST",
    data: {
      uid,
      fid,
      nowPage: 0,
      pageSize: 10000,
    },
  });
  return response.data.result;
};

export const getGroupMsg = async (
  uid: String,
  gid: String,
  nowPage: Number,
  pageSize: Number,
) => {
  const response = await request({
    url: "/chat/groupmsg",
    method: "POST",
    data: {
      uid,
      gid,
      nowPage: 0,
      pageSize: 10000,
    },
  });
  return response.data.result;
};

export const uploadImg = async (url: string, file: File) => {
  const formData = new FormData();
  formData.append("url", url);
  formData.append("file", file);
  const response = await request({
    url: "/files/upload",
    method: "POST",
    data: formData,
  });
  return response.data;
};

export const searchMsg = async (
  uid: String,
  fid: String,
  keyword: String,
  startTime: String,
  endTime: String,
  nowPage: Number = 0,
  pageSize: Number = 20,
) => {
  const response = await request({
    url: "/chat/searchmsg",
    method: "POST",
    data: {
      uid,
      fid,
      keyword,
      startTime,
      endTime,
      nowPage,
      pageSize,
    },
  });
  return response.data;
};

export const searchGroupMsg = async (
  uid: String,
  gid: String,
  keyword: String,
  startTime: String,
  endTime: String,
  nowPage: Number = 0,
  pageSize: Number = 20,
) => {
  const response = await request({
    url: "/chat/searchgroupmsg",
    method: "POST",
    data: {
      uid,
      gid,
      keyword,
      startTime,
      endTime,
      nowPage,
      pageSize,
    },
  });
  return response.data;
};
