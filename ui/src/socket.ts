import io from "socket.io-client";
import { reactive } from "vue";

const state = reactive({
  connected: false,
});

const resolveSocketUrl = () => {
  const envUrl = (import.meta as any).env?.VITE_SOCKET_URL as
    | string
    | undefined;
  if (envUrl) {
    return envUrl;
  }

  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:8082`;
  }

  return "http://localhost:8082";
};

export const socket = io(resolveSocketUrl(), {
  autoConnect: false,
  transports: ["websocket", "polling"],
});

socket.on("connect", () => {
  state.connected = true;
});

socket.on("disconnect", () => {
  state.connected = false;
});

socket.on("connect_error", () => {
  state.connected = false;
});

export const connectSocketWithToken = () => {
  const userRaw = localStorage.getItem("user");
  if (!userRaw) return;

  try {
    const user = JSON.parse(userRaw);
    const token = String(user?.token || "");
    if (!token) return;

    // 兼容 socket.io-client v2，通过 query 传 token 给后端握手。
    const query: Record<string, string> = {
      ...(socket.io.opts.query as Record<string, string>),
      token,
    };
    socket.io.opts.query = query;

    if (!socket.connected) {
      socket.connect();
    }
  } catch (_error) {
    // 忽略用户信息解析错误，避免中断页面渲染。
  }
};

export const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};

export { state };
