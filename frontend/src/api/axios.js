import axios from "axios";
import { getStoredSession, clearSession } from "../utils/authStorage";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});
// Automatically attach token to every request
api.interceptors.request.use((config) => {
  const userInfo = getStoredSession()?.user;

  if (userInfo?.token) {
    config.headers.Authorization = `Bearer ${userInfo.token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error.config?.url;

    const isAuthRequest = [
      "/users/login",
      "/users/register",
      "/users/me",
    ].includes(requestUrl);

    if (error.response?.status === 401 && !isAuthRequest) {
      clearSession();
      window.location.href = "/login";
    }

    return Promise.reject(error);
  }
);

export default api;