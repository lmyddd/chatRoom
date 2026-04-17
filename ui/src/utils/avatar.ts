import { API_BASE_URL } from "./request";

const BUILTIN_PREFIX = "src/assets/img/";

/// 解析头像 URL，支持以下几种情况：
/// 1. 以 http:// 或 https:// 开头的 URL，直接返回原 URL。
/// 2. 以 src/assets/img/ 开头的 URL，直接返回原 URL。
/// 3. 以 avatar/ 开头或包含 / 的 URL，视为相对路径，拼接 API_BASE_URL 返回完整 URL。
/// 4. 其他情况视为内置头像名称，拼接 src/assets/img/ 返回完整 URL。
export const resolveAvatarUrl = (imgUrl?: string) => {
  const raw = String(imgUrl || "").trim();
  if (!raw) {
    return `${BUILTIN_PREFIX}snapchat.png`;
  }

  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }

  if (raw.startsWith(BUILTIN_PREFIX)) {
    return raw;
  }

  if (raw.startsWith("avatar/") || raw.includes("/")) {
    return `${API_BASE_URL}/${raw.replace(/^\/+/, "")}`;
  }

  return `${BUILTIN_PREFIX}${raw}`;
};
