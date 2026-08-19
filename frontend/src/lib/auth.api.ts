import api, {
  setAccessToken,
  setRefreshToken,
  clearTokens,
  type ApiResponse,
} from "@/lib/api";
import type {
  LoginPayload,
  RegisterPayload,
  AuthResponse,
  User,
} from "@/types";

// ================================================
// Auth API Functions
// ================================================

/**
 * Register akun baru
 */
export async function registerApi(payload: RegisterPayload): Promise<AuthResponse> {
  const res = await api.post<ApiResponse<AuthResponse>>("/auth/register", payload);
  return res.data.data;
}

/**
 * Login dengan email + password
 */
export async function loginApi(payload: LoginPayload): Promise<AuthResponse> {
  const res = await api.post<ApiResponse<AuthResponse>>("/auth/login", payload);
  return res.data.data;
}

/**
 * Tukar refresh token dengan access token baru
 */
export async function refreshTokenApi(
  refreshToken: string
): Promise<{ accessToken: string }> {
  const res = await api.post<ApiResponse<{ accessToken: string }>>(
    "/auth/refresh",
    { refreshToken }
  );
  return res.data.data;
}

/**
 * Ambil profil user saat ini (butuh access token)
 */
export async function getMeApi(): Promise<User> {
  const res = await api.get<ApiResponse<User>>("/auth/me");
  return res.data.data;
}

/**
 * Helper: simpan token ke cookies setelah login/register
 */
export function saveAuthTokens(tokens: {
  accessToken: string;
  refreshToken: string;
}): void {
  setAccessToken(tokens.accessToken);
  setRefreshToken(tokens.refreshToken);
}

/**
 * Helper: hapus semua token (logout)
 */
export function removeAuthTokens(): void {
  clearTokens();
}
