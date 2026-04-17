import axios from "axios";

const resolveBaseURL = () => {
  const envBaseURL = (import.meta as any).env?.VITE_API_BASE_URL as
    | string
    | undefined;
  if (envBaseURL) {
    return envBaseURL;
  }

  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:3000`;
  }

  return "http://localhost:3000";
};

export const API_BASE_URL = resolveBaseURL();

export const request = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

request.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(error),
);
