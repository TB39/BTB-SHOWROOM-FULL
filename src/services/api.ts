import axios from "axios";
import type { AuthUser, Car, OrderSummary, OrderStatus } from "../types";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";
export const api = axios.create({ baseURL: API_URL, timeout: 3000, headers: { "Content-Type": "application/json" } });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("btb-token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use((response) => response, (error) => {
  if (error?.response?.status === 401 && localStorage.getItem("btb-token")) {
    localStorage.removeItem("btb-token");
    window.dispatchEvent(new Event("btb:unauthorized"));
  }
  return Promise.reject(error);
});

export type ProductQuery = { search?: string; category?: string; brand?: string; sort?: "asc" | "desc" | ""; inStock?: boolean; minPrice?: number; maxPrice?: number; page?: number; pageSize?: number };
export type ProductListResponse = { items: Car[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } };
export type LoginResponse = { token: string; user: AuthUser };

export const productsApi = {
  list: async (params: ProductQuery) => (await api.get<ProductListResponse>("/products", { params })).data,
  get: async (id: number) => (await api.get<Car>(`/products/${id}`)).data,
  create: async (payload: Partial<Car>) => (await api.post<Car>("/products", payload)).data,
  update: async (id: number, payload: Partial<Car>) => (await api.put<Car>(`/products/${id}`, payload)).data,
  remove: async (id: number) => api.delete(`/products/${id}`),
};

export const authApi = {
  register: async (payload: { name: string; email: string; password: string }) => (await api.post<{ user: AuthUser }>("/auth/register", payload)).data,
  login: async (payload: { email: string; password: string }) => (await api.post<LoginResponse>("/auth/login", payload)).data,
  me: async () => (await api.get<AuthUser>("/auth/me")).data,
  changePassword: async (payload: { currentPassword: string; newPassword: string }) => api.patch("/auth/change-password", payload),
};

export const ordersApi = {
  create: async (items: Array<{ productId: number; quantity: number }>) => (await api.post<{ orderId: number; totalAmount: number }>("/orders", { items })).data,
  mine: async (status?: OrderStatus) => (await api.get<OrderSummary[]>("/orders/me", { params: status ? { status } : undefined })).data,
  all: async (status?: OrderStatus) => (await api.get<OrderSummary[]>("/orders", { params: status ? { status } : undefined })).data,
  cancel: async (id: number) => api.post(`/orders/${id}/cancel`),
  updateStatus: async (id: number, status: OrderStatus) => api.patch(`/orders/${id}/status`, { status }),
};

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
    if (!error.response) return "Không kết nối được máy chủ. Hãy kiểm tra Backend và MySQL.";
  }
  return fallback;
}
