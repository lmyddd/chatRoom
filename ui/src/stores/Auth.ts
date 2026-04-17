import { defineStore } from 'pinia'
import { ref } from 'vue';

// 待进入的聊天项类型定义
type PendingChat = {
  _id: string
  id: string
  name: string
  imgUrl: string
  detail: string
  flag: number
  explain: string
  unReadNum: number
  time: string
}

export const useAuthStore = defineStore("token", () => {
  let token = ref('') 
  let id = ref('')
  let name = ref('')
  let imgUrl = ref('')
  let pendingChat = ref<PendingChat | null>(null)
  //登录状态
  let isAuthenticated = ref(false)

  //登入函数
  const login = () => {
    // 将本地存储的token存储到store
    const userJson = localStorage.getItem("user") || "{}";
    token.value = JSON.parse(userJson).token;
    name.value = JSON.parse(userJson).name;
    imgUrl.value = JSON.parse(userJson).imgUrl;
    id.value = JSON.parse(userJson).id;
    isAuthenticated.value = true;
  }

  // 登出函数
  const logout = () => {
    token.value = '';
    localStorage.removeItem("user");
    isAuthenticated.value = false;
  };

  const updateProfile = (payload: { name?: string; imgUrl?: string }) => {
    if (payload.name !== undefined) {
      name.value = payload.name;
    }
    if (payload.imgUrl !== undefined) {
      imgUrl.value = payload.imgUrl;
    }

    const userJson = localStorage.getItem("user") || "{}";
    const userInfo = JSON.parse(userJson);
    const nextUser = {
      ...userInfo,
      name: name.value,
      imgUrl: imgUrl.value,
    };
    localStorage.setItem("user", JSON.stringify(nextUser));
  };

  // 设置待进入的聊天项
  const setPendingChat = (chat: PendingChat | null) => {
    pendingChat.value = chat;
  };

  // 获取并清除待进入的聊天项，通常在进入聊天界面时调用
  const consumePendingChat = () => {
    const currentChat = pendingChat.value;
    pendingChat.value = null;
    return currentChat;
  };

  return { token, id, name, imgUrl, pendingChat, isAuthenticated, logout, login, updateProfile, setPendingChat, consumePendingChat };
});