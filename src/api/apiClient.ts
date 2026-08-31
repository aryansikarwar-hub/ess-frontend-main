import axios, { type AxiosRequestConfig, type AxiosInstance } from 'axios';
import { env } from '@/config/environment';
import { attachInterceptors, normaliseError } from './interceptors';

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 30_000,
  withCredentials: false,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

attachInterceptors(apiClient);

/* -------------------------------------------------------------------------- */
/* Thin verb helpers                                                          */
/* -------------------------------------------------------------------------- */

export async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.get<T>(url, config);
  return response.data;
}

export async function post<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.post<T>(url, body, config);
  return response.data;
}

export async function put<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.put<T>(url, body, config);
  return response.data;
}

export async function patch<T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.patch<T>(url, body, config);
  return response.data;
}

export async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.delete<T>(url, config);
  return response.data;
}

export async function download(url: string, config?: AxiosRequestConfig): Promise<Blob> {
  const response = await apiClient.get<Blob>(url, { ...config, responseType: 'blob' });
  return response.data;
}

export { normaliseError };
