// ================================================
// FinFlow — TypeScript Type Definitions
// Semua interface/type yang digunakan di seluruh frontend
// ================================================

// ------------------------------------------------
// Auth
// ------------------------------------------------

export interface User {
  id: string;
  email: string;
  name: string;
  monthlyIncome: string | null; // Decimal dari Prisma → string di JSON
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

// ------------------------------------------------
// Budget
// ------------------------------------------------

/** Harus sama persis dengan Prisma enum BudgetMethod di backend */
export type BudgetMethod = "FIFTY_THIRTY_TWENTY" | "FORTY_THIRTY_THIRTY";

export type BudgetMethodType = BudgetMethod; // backward compat alias
export type CategoryType = "NEEDS" | "WANTS" | "SAVINGS";
export type BudgetCategoryType = "pokok" | "sekunder" | "tabungan" | "custom"; // UI label type

export interface BudgetCategory {
  id: string;
  budgetPlanId?: string;
  name: string;
  type: CategoryType;
  percentage: string; // Decimal → string (e.g. "0.50")
  allocatedAmount: string; // Decimal → string
  colorHex: string;
  icon: string | null;
}

export interface BudgetPlan {
  id: string;
  userId?: string;
  method: BudgetMethod;
  monthlyIncome: string; // Decimal → string
  isActive?: boolean;
  createdAt?: string;
  categories: BudgetCategory[];
}

export interface CreateBudgetPlanPayload {
  monthlyIncome: number;
  budgetMethod: BudgetMethod;
}

// ------------------------------------------------
// Transaction
// ------------------------------------------------

export type TransactionSource = "qris" | "cash" | "transfer" | "ewallet";

export interface Transaction {
  id: string;
  userId: string;
  categoryId: string;
  category: Pick<BudgetCategory, "id" | "name" | "type" | "colorHex" | "icon" | "allocatedAmount">;
  amount: string; // Decimal → string
  description: string | null;
  source: TransactionSource;
  date: string;
  createdAt: string;
}

export interface CategorySummary {
  id: string;
  name: string;
  type: string;
  colorHex: string;
  icon: string | null;
  allocatedAmount: string;
  spent: string;
  remaining: string;
  percentage: string;
  pctUsed: string;       // e.g. "67.5"
  isOverBudget: boolean;
}

export interface TransactionSummary {
  month: string;
  budgetMethod: BudgetMethod;
  monthlyIncome: string;
  totalBudget: string;
  totalSpent: string;
  totalRemaining: string;
  categories: CategorySummary[];
}

export interface CreateTransactionPayload {
  categoryId: string;
  amount: number;
  description?: string;
  source: TransactionSource;
  date: string; // ISO 8601 format
}

export interface UpdateTransactionPayload extends Partial<CreateTransactionPayload> {
  id: string;
}

// ------------------------------------------------
// Savings Goal
// ------------------------------------------------

export type GoalType = "nominal" | "item";
export type SavingMode = "santai" | "menengah" | "extreme" | "custom";
export type GoalStatus = "active" | "completed" | "paused";

export interface SavingsGoal {
  id: string;
  userId: string;
  goalName: string;
  goalType: GoalType;
  targetAmount: string;   // Decimal → string
  currentAmount: string;  // Decimal → string
  savingMode: SavingMode;
  monthlyContribution: string; // Decimal → string
  startDate: string;
  targetDate: string | null;
  status: GoalStatus;
  imageUrl: string | null;
  createdAt: string;
  // Derived (computed oleh backend atau frontend)
  progressPercentage?: number;
  estimatedMonthsLeft?: number;
}

export interface CreateSavingsGoalPayload {
  goalName: string;
  goalType: GoalType;
  targetAmount: number;
  savingMode?: SavingMode;
  targetDate?: string; // ISO 8601 — jika user set deadline
  imageUrl?: string;
}

export interface SavingsTransaction {
  id: string;
  savingsGoalId: string;
  amount: string; // Decimal → string
  date: string;
  note: string | null;
}

export interface AddSavingsTransactionPayload {
  savingsGoalId: string;
  amount: number;
  note?: string;
  date?: string;
}

// ------------------------------------------------
// Dashboard
// ------------------------------------------------

export interface DashboardSummary {
  totalIncome: string;
  totalSpent: string;
  totalRemaining: string;
  budgetByCategory: Array<{
    category: Pick<BudgetCategory, "id" | "name" | "type">;
    allocated: string;
    spent: string;
    remaining: string;
    percentage: number;
    progressPercentage: number;
  }>;
  activeGoalsCount: number;
  recentTransactions: Transaction[];
}

// ------------------------------------------------
// API Response Shape
// ------------------------------------------------

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ------------------------------------------------
// UI State Types
// ------------------------------------------------

export type LoadingState = "idle" | "loading" | "success" | "error";

export interface SelectOption<T = string> {
  label: string;
  value: T;
}

// Mapping label sumber dana
export const TRANSACTION_SOURCE_LABELS: Record<TransactionSource, string> = {
  qris: "QRIS",
  cash: "Cash",
  transfer: "Transfer Bank",
  ewallet: "E-Wallet",
};

// Mapping label saving mode
export const SAVING_MODE_LABELS: Record<SavingMode, string> = {
  santai: "Santai (~10%)",
  menengah: "Menengah (~20%)",
  extreme: "Extreme (~35–40%)",
  custom: "Custom",
};

// Mapping label budget category type
export const BUDGET_TYPE_LABELS: Record<BudgetCategoryType, string> = {
  pokok: "Kebutuhan Pokok",
  sekunder: "Keinginan",
  tabungan: "Tabungan",
  custom: "Kustom",
};
