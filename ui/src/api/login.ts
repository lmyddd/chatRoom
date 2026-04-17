import { request } from "../utils/request";

// 登录函数,接受用户输入的登录信息和密码作为参数,返回登录状态,若登录成功返回用户数据
export const login = async(data:String,psw:String) => {
  const response = await request({
    url: "/signin/signin",
    method: "POST",
    data: {
      data,
      psw
    },
  });
  return response.data;
}