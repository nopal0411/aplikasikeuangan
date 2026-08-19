import api, { type ApiResponse } from "@/lib/api";
import type { SavingsGoal, SavingsTransaction, CreateSavingsGoalPayload, AddSavingsTransactionPayload } from "@/types";

// ================================================
// Savings Goals API
// ================================================

export interface SimulationResult {
  remainingAmount: string;
  monthlyAmount: string;
  monthsLeft: number;
  estimatedDate: string;
  yearLeft: number;
  monthRemainder: number;
}

export interface SavingsGoalFull extends SavingsGoal {
  remainingAmount: string;
  progressPercentage: number;
  estimatedMonthsLeft?: number;       // undefined jika tidak diketahui
  estimatedCompletionDate: string | null;
  savingsTransactions?: Array<{
    id: string;
    amount: string;
    date: string;
    note: string | null;
  }>;
}

export async function createSavingsGoalApi(payload: CreateSavingsGoalPayload): Promise<SavingsGoalFull> {
  const res = await api.post<ApiResponse<SavingsGoalFull>>("/savings", payload);
  return res.data.data;
}

export async function getSavingsGoalsApi(status?: string): Promise<SavingsGoalFull[]> {
  const params = status ? `?status=${status}` : "";
  const res = await api.get<ApiResponse<SavingsGoalFull[]>>(`/savings${params}`);
  return res.data.data;
}

export async function getSavingsGoalByIdApi(id: string): Promise<SavingsGoalFull> {
  const res = await api.get<ApiResponse<SavingsGoalFull>>(`/savings/${id}`);
  return res.data.data;
}

export async function updateSavingsGoalApi(
  id: string,
  payload: Partial<CreateSavingsGoalPayload> & { status?: string; priority?: number }
): Promise<SavingsGoalFull> {
  const res = await api.patch<ApiResponse<SavingsGoalFull>>(`/savings/${id}`, payload);
  return res.data.data;
}

export async function deleteSavingsGoalApi(id: string): Promise<{ message: string }> {
  const res = await api.delete<ApiResponse<{ message: string }>>(`/savings/${id}`);
  return res.data.data;
}

export async function topUpSavingsGoalApi(
  id: string,
  payload: { amount: number; note?: string; date?: string }
): Promise<SavingsGoalFull> {
  const res = await api.post<ApiResponse<SavingsGoalFull>>(`/savings/${id}/topup`, payload);
  return res.data.data;
}

export async function simulateSavingsApi(
  id: string,
  monthly: number
): Promise<SimulationResult> {
  const res = await api.get<ApiResponse<SimulationResult>>(
    `/savings/${id}/simulate?monthly=${monthly}`
  );
  return res.data.data;
}
