import axios from "axios";
import { API_URL } from "./config";
import { useAuthStore } from "../state/auth";

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const session = useAuthStore.getState().session;

  const token = session?.access_token;

  if (!token) {
    console.warn("No auth token available");
    return config;
  }

  config.headers.Authorization = `Bearer ${token}`;
  return config;
});
