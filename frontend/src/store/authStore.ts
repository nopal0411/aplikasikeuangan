import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { User } from "@/types";
import { clearTokens, setAccessToken, setRefreshToken } from "@/lib/api";

// ================================================
// Auth Store — Zustand dengan persist ke localStorage
// Menyimpan user session & token state
// ================================================

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isHydrated: boolean;

  // Actions
  setUser: (user: User) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  login: (user: User, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  setHydrated: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isHydrated: false,

      setUser: (user) => set({ user, isAuthenticated: true }),

      setTokens: (accessToken, refreshToken) => {
        setAccessToken(accessToken);
        setRefreshToken(refreshToken);
      },

      login: (user, accessToken, refreshToken) => {
        setAccessToken(accessToken);
        setRefreshToken(refreshToken);
        set({ user, isAuthenticated: true });
      },

      logout: () => {
        clearTokens();
        set({ user: null, isAuthenticated: false });
      },

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      setHydrated: () => set({ isHydrated: true }),
    }),
    {
      name: "finflow-auth",
      storage: createJSONStorage(() => localStorage),
      // Hanya persist user, bukan tokens (tokens di cookies)
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    }
  )
);

// ================================================
// Selectors (helpers untuk komponen)
// ================================================

/** Ambil user yang sedang login */
export const selectUser = (state: AuthState) => state.user;

/** Cek apakah sudah login */
export const selectIsAuthenticated = (state: AuthState) => state.isAuthenticated;

/** Cek apakah onboarding sudah selesai (income sudah diisi) */
export const selectIsOnboarded = (state: AuthState) =>
  state.isAuthenticated && state.user?.monthlyIncome !== null;
