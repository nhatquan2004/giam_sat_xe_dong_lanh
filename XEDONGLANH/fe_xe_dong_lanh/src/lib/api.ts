"use client";

import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { ApiResponse, AuthResult } from "@/types";
import { useAuthStore } from "@/store/useAuthStore";

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api";

export const api = axios.create({ baseURL, withCredentials: true });

interface RetryRequest extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface ErrorResponse {
  message?: string | string[];
}

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const request = error.config as RetryRequest | undefined;
    if (error.response?.status === 401 && request && !request._retry) {
      request._retry = true;
      try {
        const response = await axios.post<ApiResponse<AuthResult>>(
          `${baseURL}/auth/refresh`,
          {},
          { withCredentials: true },
        );
        const auth = response.data.data;
        useAuthStore.getState().login(auth.user, auth.access_token);
        request.headers.Authorization = `Bearer ${auth.access_token}`;
        return api(request);
      } catch {
        useAuthStore.getState().logout();
      }
    }
    return Promise.reject(error);
  },
);

export async function getData<T>(url: string): Promise<T> {
  const response = await api.get<ApiResponse<T>>(url);
  return response.data.data;
}

export async function postData<T, B = unknown>(
  url: string,
  body?: B,
): Promise<T> {
  const response = await api.post<ApiResponse<T>>(url, body);
  return response.data.data;
}

export async function patchData<T, B = unknown>(
  url: string,
  body?: B,
): Promise<T> {
  const response = await api.patch<ApiResponse<T>>(url, body);
  return response.data.data;
}

export async function deleteData<T>(url: string): Promise<T> {
  const response = await api.delete<ApiResponse<T>>(url);
  return response.data.data;
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ErrorResponse>(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message.join(". ");
    if (message) return message;
  }
  return "Không thể thực hiện thao tác. Vui lòng thử lại.";
}
