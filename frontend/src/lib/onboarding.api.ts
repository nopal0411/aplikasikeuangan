import api, { type ApiResponse } from "@/lib/api";
import type { BudgetMethod } from "@/types";

export interface OnboardingSetupPayload {
  monthlyIncome: number;
  budgetMethod: BudgetMethod;
}

export interface BudgetCategory {
  id: string;
  name: string;
  type: "NEEDS" | "WANTS" | "SAVINGS";
  percentage: string; // "0.50"
  allocatedAmount: string; // "2500000"
  colorHex: string;
  icon: string | null;
}

export interface OnboardingSetupResult {
  user: {
    id: string;
    email: string;
    name: string;
    monthlyIncome: string;
  };
  budgetPlan: {
    id: string;
    method: BudgetMethod;
    monthlyIncome: string;
    categories: BudgetCategory[];
  };
}

export interface OnboardingStatus {
  isCompleted: boolean;
  budgetPlan: OnboardingSetupResult["budgetPlan"] | null;
}

/**
 * Kirim income + pilihan metode budget ke backend
 */
export async function setupOnboardingApi(
  payload: OnboardingSetupPayload
): Promise<OnboardingSetupResult> {
  const res = await api.post<ApiResponse<OnboardingSetupResult>>(
    "/onboarding/setup",
    payload
  );
  return res.data.data;
}

/**
 * Cek apakah user sudah pernah onboarding
 */
export async function getOnboardingStatusApi(): Promise<OnboardingStatus> {
  const res = await api.get<ApiResponse<OnboardingStatus>>("/onboarding/status");
  return res.data.data;
}
