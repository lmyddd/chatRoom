import { request } from "../utils/request";

// 判断用户名是否已存在
export const matchName = async(name:String) => {
   const response = await request({
     url: "/signup/judge",
     method: "POST",
     data: {
       data: name,
       type: "name",
     },
   });
   return response.data.result === 0;
}

// 判断邮箱是否已存在
export const matchEmail = async(email: String) => {
  const response = await request({
    url: "/signup/judge",
    method: "POST",
    data: {
      data: email,
      type: "email",
    },
  });
  return response.data.result === 0;
};

// 注册新用户
export const register = async (name: String, email: String, psw: String) => {
  const response = await request({
    url: "/signup/add",
    method: "POST",
    data: {
      name,
      email,
      psw,
    },
  });
  // 返回注册结果
  return response.data.flag;
};

