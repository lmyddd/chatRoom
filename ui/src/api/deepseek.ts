import { request } from "../utils/request";

interface DeepSeekContext {
  scene?: "group";
  userId?: string;
  groupId?: string;
}

export const callDeepSeek = async (messages: string, context?: DeepSeekContext) => {
  const response = await request({
    url: "/deepseek/calldeepseek",
    method: "POST",
    data: {
      messages,
      ...context,
    },
  });
  return response.data;
};