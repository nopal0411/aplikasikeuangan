import api, { type ApiResponse } from "@/lib/api";
import type {
  Transaction,
  CreateTransactionPayload,
  UpdateTransactionPayload,
  PaginatedResponse,
  TransactionSummary,
} from "@/types";

// ================================================
// Transaction API Functions
// ================================================

export interface TransactionQuery {
  month?: string;       // "YYYY-MM"
  categoryId?: string;
  source?: string;
  page?: number;
  limit?: number;
}

/**
 * Catat transaksi baru
 */
export async function createTransactionApi(
  payload: CreateTransactionPayload
): Promise<Transaction> {
  const res = await api.post<ApiResponse<Transaction>>("/transactions", payload);
  return res.data.data;
}

/**
 * Ambil list transaksi dengan filter opsional
 */
export async function getTransactionsApi(
  query: TransactionQuery = {}
): Promise<ApiResponse<PaginatedResponse<Transaction>>["data"]> {
  const params = new URLSearchParams();
  if (query.month) params.set("month", query.month);
  if (query.categoryId) params.set("categoryId", query.categoryId);
  if (query.source) params.set("source", query.source);
  if (query.page) params.set("page", String(query.page));
  if (query.limit) params.set("limit", String(query.limit));

  const res = await api.get<ApiResponse<PaginatedResponse<Transaction>>>(
    `/transactions?${params.toString()}`
  );
  return res.data.data;
}

/**
 * Ringkasan budget vs pengeluaran per kategori
 */
export async function getTransactionSummaryApi(
  month?: string
): Promise<TransactionSummary> {
  const params = month ? `?month=${month}` : "";
  const res = await api.get<ApiResponse<TransactionSummary>>(
    `/transactions/summary${params}`
  );
  return res.data.data;
}

/**
 * Detail satu transaksi
 */
export async function getTransactionByIdApi(id: string): Promise<Transaction> {
  const res = await api.get<ApiResponse<Transaction>>(`/transactions/${id}`);
  return res.data.data;
}

/**
 * Update transaksi
 */
export async function updateTransactionApi(
  id: string,
  payload: Omit<UpdateTransactionPayload, "id">
): Promise<Transaction> {
  const res = await api.patch<ApiResponse<Transaction>>(`/transactions/${id}`, payload);
  return res.data.data;
}

/**
 * Hapus transaksi
 */
export async function deleteTransactionApi(id: string): Promise<{ message: string }> {
  const res = await api.delete<ApiResponse<{ message: string }>>(`/transactions/${id}`);
  return res.data.data;
}
