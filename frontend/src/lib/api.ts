import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from "axios";
import Cookies from "js-cookie";

// ================================================
// Constants
// ================================================
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const COOKIE_ACCESS_TOKEN = "finflow_access_token";
const COOKIE_REFRESH_TOKEN = "finflow_refresh_token";

// ================================================
// Axios Instance
// ================================================
const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10_000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// ================================================
// Request Interceptor — Attach Access Token
// ================================================
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = Cookies.get(COOKIE_ACCESS_TOKEN);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ================================================
// Response Interceptor — Auto Refresh Token
// ================================================
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: string) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // Kalau 401 dan belum pernah retry
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue request lain yang masuk saat refresh berlangsung
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = Cookies.get(COOKIE_REFRESH_TOKEN);

      if (!refreshToken) {
        // Tidak ada refresh token → logout
        clearTokens();
        redirectToLogin();
        return Promise.reject(error);
      }

      try {
        const response = await axios.post<{ data: { accessToken: string } }>(
          `${API_BASE_URL}/auth/refresh`,
          { refreshToken }
        );

        const newAccessToken = response.data.data.accessToken;
        setAccessToken(newAccessToken);

        processQueue(null, newAccessToken);

        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError as AxiosError, null);
        clearTokens();
        redirectToLogin();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ================================================
// Token Helpers
// ================================================

/** Simpan access token di cookie (httpOnly tidak bisa dari JS, pakai cookie biasa untuk akses client) */
export function setAccessToken(token: string): void {
  Cookies.set(COOKIE_ACCESS_TOKEN, token, {
    expires: 1 / 24, // 1 jam
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
}

/** Simpan refresh token di cookie */
export function setRefreshToken(token: string): void {
  Cookies.set(COOKIE_REFRESH_TOKEN, token, {
    expires: 7, // 7 hari
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
}

/** Ambil access token */
export function getAccessToken(): string | undefined {
  return Cookies.get(COOKIE_ACCESS_TOKEN);
}

/** Hapus semua token (logout) */
export function clearTokens(): void {
  Cookies.remove(COOKIE_ACCESS_TOKEN);
  Cookies.remove(COOKIE_REFRESH_TOKEN);
}

/** Redirect ke halaman login */
function redirectToLogin(): void {
  if (typeof window !== "undefined") {
    window.location.href = "/auth/login";
  }
}

// ================================================
// API Response Type
// ================================================

/** Struktur response konsisten dari NestJS backend */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data: T;
  message: string;
}

/** Helper extract error message dari AxiosError */
export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string | string[] } | undefined;
    if (data?.message) {
      if (Array.isArray(data.message)) return data.message.join(", ");
      return data.message;
    }
    if (error.response?.status === 401) return "Sesi kamu habis. Silakan login kembali.";
    if (error.response?.status === 403) return "Kamu tidak punya akses ke sini.";
    if (error.response?.status === 404) return "Data tidak ditemukan.";
    if (error.response?.status === 422) return "Data yang kamu kirim tidak valid.";
    if (error.response?.status === 500) return "Terjadi kesalahan server. Coba lagi nanti.";
    if (error.code === "ECONNABORTED") return "Koneksi timeout. Periksa internet kamu.";
    if (error.code === "ERR_NETWORK") return "Tidak dapat terhubung ke server.";
  }
  return "Terjadi kesalahan. Silakan coba lagi.";
}

export default api;
