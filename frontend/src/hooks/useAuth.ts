"use client";

import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import {
  loginApi,
  registerApi,
  saveAuthTokens,
  removeAuthTokens,
} from "@/lib/auth.api";
import { getApiErrorMessage } from "@/lib/api";
import type { LoginPayload, RegisterPayload } from "@/types";

/**
 * Custom hook untuk semua auth actions.
 * Mengkombinasikan API calls + Zustand state updates.
 */
export function useAuth() {
  const router = useRouter();
  const { login: storeLogin, logout: storeLogout, user, isAuthenticated } = useAuthStore();

  /**
   * Tentukan halaman redirect setelah login/register berhasil.
   * Jika belum onboarding (monthlyIncome null) → /onboarding
   * Jika sudah → /dashboard
   */
  function getPostAuthRedirect(monthlyIncome: string | null): string {
    return monthlyIncome ? "/dashboard" : "/onboarding";
  }

  /**
   * Login user — panggil API, simpan token, update store, redirect
   * @returns error message jika gagal, undefined jika sukses
   */
  const login = async (payload: LoginPayload): Promise<string | undefined> => {
    try {
      const result = await loginApi(payload);
      saveAuthTokens(result.tokens);
      storeLogin(result.user, result.tokens.accessToken, result.tokens.refreshToken);
      const redirect = getPostAuthRedirect(result.user.monthlyIncome);
      router.push(redirect);
      router.refresh();
      return undefined;
    } catch (err) {
      return getApiErrorMessage(err);
    }
  };

  /**
   * Register user baru — panggil API, simpan token, update store, redirect
   * @returns error message jika gagal, undefined jika sukses
   */
  const register = async (payload: RegisterPayload): Promise<string | undefined> => {
    try {
      const result = await registerApi(payload);
      saveAuthTokens(result.tokens);
      storeLogin(result.user, result.tokens.accessToken, result.tokens.refreshToken);
      // User baru selalu belum onboarding
      router.push("/onboarding");
      router.refresh();
      return undefined;
    } catch (err) {
      return getApiErrorMessage(err);
    }
  };

  /**
   * Logout — hapus token, reset store, redirect ke login
   */
  const logout = () => {
    removeAuthTokens();
    storeLogout();
    router.push("/auth/login");
    router.refresh();
  };

  return {
    user,
    isAuthenticated,
    login,
    register,
    logout,
  };
}
