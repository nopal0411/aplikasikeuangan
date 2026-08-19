"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Receipt,
  Wallet,
  TrendingDown,
  Filter,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Pencil,
  X,
  Check,
  AlertCircle,
  Loader2,
  ShoppingCart,
  Zap,
  PiggyBank,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuthStore } from "@/store/authStore";
import {
  createTransactionApi,
  getTransactionsApi,
  getTransactionSummaryApi,
  deleteTransactionApi,
  updateTransactionApi,
} from "@/lib/transactions.api";
import { getApiErrorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { toast } from "@/store/toastStore";
import type {
  Transaction,
  TransactionSummary,
  TransactionSource,
  CreateTransactionPayload,
} from "@/types";

// ================================================
// Constants
// ================================================
const SOURCE_OPTIONS: { value: TransactionSource; label: string; emoji: string }[] = [
  { value: "qris", label: "QRIS", emoji: "📱" },
  { value: "cash", label: "Cash", emoji: "💵" },
  { value: "transfer", label: "Transfer", emoji: "🏦" },
  { value: "ewallet", label: "E-Wallet", emoji: "👛" },
];

const SOURCE_EMOJIS: Record<TransactionSource, string> = {
  qris: "📱", cash: "💵", transfer: "🏦", ewallet: "👛",
};

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthDisplay(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

function prevMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function nextMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

// ================================================
// Budget Summary Bar Component
// ================================================
function BudgetBar({ summary }: { summary: TransactionSummary }) {
  const totalBudget = parseFloat(summary.totalBudget);
  const totalSpent = parseFloat(summary.totalSpent);
  const pct = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;
  const isOver = totalSpent > totalBudget;

  return (
    <div
      className="rounded-2xl p-5 mb-6"
      style={{
        background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #5b21b6 100%)",
      }}
    >
      {/* Income & Spent */}
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-xs font-medium text-purple-200 mb-0.5">Pendapatan Bulan Ini</p>
          <p className="text-2xl font-bold text-white">{formatRupiah(summary.monthlyIncome)}</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-medium text-purple-200 mb-0.5">Total Pengeluaran</p>
          <p className={`text-xl font-bold ${isOver ? "text-red-300" : "text-white"}`}>
            {formatRupiah(summary.totalSpent)}
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="h-2.5 rounded-full bg-white/20 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="h-full rounded-full"
            style={{ backgroundColor: isOver ? "#f87171" : "#a78bfa" }}
          />
        </div>
        <div className="flex justify-between mt-1.5">
          <span className="text-xs text-purple-200">{pct.toFixed(0)}% terpakai</span>
          <span className="text-xs text-purple-200">
            Sisa: {formatRupiah(summary.totalRemaining)}
          </span>
        </div>
      </div>

      {/* Category breakdown */}
      <div className="grid grid-cols-3 gap-2 mt-4">
        {summary.categories.map((cat) => {
          const catPct = parseFloat(cat.pctUsed);
          return (
            <div key={cat.id} className="rounded-xl p-2.5 bg-white/10">
              <div className="flex items-center gap-1.5 mb-1.5">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: cat.colorHex }}
                />
                <span className="text-xs text-purple-100 truncate">{cat.name}</span>
              </div>
              <p className="text-xs font-bold text-white">{formatRupiah(cat.spent)}</p>
              <p className="text-xs text-purple-200">dari {formatRupiah(cat.allocatedAmount)}</p>
              <div className="mt-1.5 h-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(catPct, 100)}%`,
                    backgroundColor: cat.isOverBudget ? "#f87171" : cat.colorHex,
                  }}
                />
              </div>
              {cat.isOverBudget && (
                <p className="text-xs text-red-300 mt-0.5">⚠ Over budget</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ================================================
// Transaction Form (Modal)
// ================================================
interface TransactionFormProps {
  categories: TransactionSummary["categories"];
  initial?: Transaction | null;
  onSuccess: (tx: Transaction) => void;
  onCancel: () => void;
}

function TransactionForm({ categories, initial, onSuccess, onCancel }: TransactionFormProps) {
  const [amount, setAmount] = useState(initial ? parseFloat(initial.amount).toLocaleString("id-ID") : "");
  const [amountNum, setAmountNum] = useState(initial ? parseFloat(initial.amount) : 0);
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? (categories[0]?.id ?? ""));
  const [source, setSource] = useState<TransactionSource>(initial?.source as TransactionSource ?? "qris");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [date, setDate] = useState(
    initial ? initial.date.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleAmountChange(raw: string) {
    const digits = raw.replace(/\D/g, "");
    const num = parseInt(digits || "0", 10);
    setAmountNum(num);
    setAmount(num ? num.toLocaleString("id-ID") : "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (amountNum <= 0) { setError("Amount harus lebih dari 0"); return; }
    if (!categoryId) { setError("Pilih kategori"); return; }

    setIsLoading(true);
    setError(null);
    try {
      const payload: CreateTransactionPayload = {
        amount: amountNum,
        categoryId,
        source,
        date: new Date(date).toISOString(),
        description: description.trim() || undefined,
      };

      let tx: Transaction;
      if (initial) {
        tx = await updateTransactionApi(initial.id, payload);
      } else {
        tx = await createTransactionApi(payload);
      }
      onSuccess(tx);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setIsLoading(false);
    }
  }

  const catIcons: Record<string, React.ReactNode> = {
    NEEDS: <ShoppingCart className="h-3.5 w-3.5" />,
    WANTS: <Zap className="h-3.5 w-3.5" />,
    SAVINGS: <PiggyBank className="h-3.5 w-3.5" />,
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        transition={{ type: "spring", damping: 25 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold" style={{ color: "#18181b" }}>
            {initial ? "Edit Transaksi" : "Catat Pengeluaran"}
          </h2>
          <button
            onClick={onCancel}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors"
          >
            <X className="h-4 w-4 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm"
              style={{ backgroundColor: "#fff1f2", color: "#e11d48" }}>
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Amount */}
          <div>
            <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
              JUMLAH
            </label>
            <div
              className="flex items-center gap-2 rounded-2xl border-2 px-4 py-3 transition-colors"
              style={{ borderColor: amountNum > 0 ? "#7c3aed" : "#e4e4e7" }}
            >
              <span className="font-semibold shrink-0" style={{ color: "#7c3aed" }}>Rp</span>
              <input
                id="tx-amount"
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="flex-1 bg-transparent outline-none text-xl font-bold text-right"
                style={{ color: "#18181b" }}
                autoFocus
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
              KATEGORI
            </label>
            <div className="grid grid-cols-3 gap-2">
              {categories.map((cat) => {
                const isSelected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className="flex flex-col items-center gap-1 rounded-xl p-3 border-2 transition-all"
                    style={{
                      borderColor: isSelected ? cat.colorHex : "#e4e4e7",
                      backgroundColor: isSelected ? `${cat.colorHex}15` : "#fafafa",
                    }}
                  >
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: `${cat.colorHex}20`,
                        color: cat.colorHex,
                      }}
                    >
                      {catIcons[cat.type] ?? <Receipt className="h-3.5 w-3.5" />}
                    </div>
                    <span className="text-xs font-medium text-center leading-tight"
                      style={{ color: isSelected ? cat.colorHex : "#71717a" }}>
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source */}
          <div>
            <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
              METODE BAYAR
            </label>
            <div className="grid grid-cols-4 gap-2">
              {SOURCE_OPTIONS.map((s) => {
                const isSelected = source === s.value;
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setSource(s.value)}
                    className="flex flex-col items-center gap-1 rounded-xl py-2.5 border-2 transition-all"
                    style={{
                      borderColor: isSelected ? "#7c3aed" : "#e4e4e7",
                      backgroundColor: isSelected ? "#f5f3ff" : "#fafafa",
                    }}
                  >
                    <span className="text-base">{s.emoji}</span>
                    <span className="text-xs font-medium"
                      style={{ color: isSelected ? "#7c3aed" : "#71717a" }}>
                      {s.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Description row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
                TANGGAL
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border-2 px-3 py-2.5 text-sm outline-none transition-colors"
                style={{ borderColor: "#e4e4e7", color: "#18181b" }}
                onFocus={(e) => (e.target.style.borderColor = "#7c3aed")}
                onBlur={(e) => (e.target.style.borderColor = "#e4e4e7")}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
                KETERANGAN
              </label>
              <input
                id="tx-description"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Opsional..."
                className="w-full rounded-xl border-2 px-3 py-2.5 text-sm outline-none transition-colors"
                style={{ borderColor: "#e4e4e7", color: "#18181b" }}
                onFocus={(e) => (e.target.style.borderColor = "#7c3aed")}
                onBlur={(e) => (e.target.style.borderColor = "#e4e4e7")}
              />
            </div>
          </div>

          {/* Submit */}
          <Button
            id="tx-submit"
            type="submit"
            fullWidth
            size="lg"
            isLoading={isLoading}
            rightIcon={<Check className="h-4 w-4" />}
            className="mt-2"
          >
            {isLoading ? "Menyimpan..." : initial ? "Simpan Perubahan" : "Catat Pengeluaran"}
          </Button>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ================================================
// Transaction List Item
// ================================================
function TransactionItem({
  tx,
  onEdit,
  onDelete,
}: {
  tx: Transaction;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
}) {
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!confirm("Hapus transaksi ini?")) return;
    setDeleting(true);
    try {
      await deleteTransactionApi(tx.id);
      onDelete(tx.id);
    } catch {
      setDeleting(false);
    }
  }

  const dateObj = new Date(tx.date);
  const dateStr = dateObj.toLocaleDateString("id-ID", {
    day: "numeric", month: "short",
  });

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, height: 0 }}
      transition={{ duration: 0.2 }}
      className="flex items-center gap-3 py-3 px-4 rounded-2xl transition-colors hover:bg-gray-50 group"
    >
      {/* Category icon */}
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${tx.category.colorHex}20`, color: tx.category.colorHex }}
      >
        <Receipt className="h-4 w-4" />
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate" style={{ color: "#18181b" }}>
          {tx.description || tx.category.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <span
            className="text-xs px-1.5 py-0.5 rounded-md"
            style={{ backgroundColor: `${tx.category.colorHex}15`, color: tx.category.colorHex }}
          >
            {tx.category.name}
          </span>
          <span className="text-xs" style={{ color: "#a1a1aa" }}>
            {SOURCE_EMOJIS[tx.source as TransactionSource]} {dateStr}
          </span>
        </div>
      </div>

      {/* Amount */}
      <div className="flex items-center gap-2">
        <p className="text-sm font-bold" style={{ color: "#e11d48" }}>
          -{formatRupiah(tx.amount)}
        </p>
        {/* Actions (show on hover) */}
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(tx)}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-purple-100 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" style={{ color: "#7c3aed" }} />
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-100 transition-colors"
          >
            {deleting
              ? <Loader2 className="h-3.5 w-3.5 animate-spin text-red-400" />
              : <Trash2 className="h-3.5 w-3.5 text-red-400" />
            }
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ================================================
// Page
// ================================================
export default function TransactionsPage() {
  const { user } = useAuthStore();
  const [month, setMonth] = useState(getCurrentMonth());
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<TransactionSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const isCurrentMonth = month === getCurrentMonth();

  // ========================
  // Load data
  // ========================
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [txResult, sumResult] = await Promise.all([
        getTransactionsApi({
          month,
          categoryId: filterCategory || undefined,
          page,
          limit: 20,
        }),
        getTransactionSummaryApi(month),
      ]);
      setTransactions(txResult.data);
      setTotalPages(txResult.meta.totalPages);
      setSummary(sumResult);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [month, filterCategory, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset page when month/filter changes
  useEffect(() => { setPage(1); }, [month, filterCategory]);

  // ========================
  // Handlers
  // ========================
  function handleTxSuccess(tx: Transaction) {
    setShowForm(false);
    setEditingTx(null);
    toast.success(editingTx ? "Transaksi berhasil diperbarui! ✏️" : "Transaksi berhasil dicatat! 📝");
    loadData(); // refresh list + summary
  }

  function handleDelete(id: string) {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    toast.success("Transaksi berhasil dihapus");
    loadData(); // refresh summary
  }

  function handleEdit(tx: Transaction) {
    setEditingTx(tx);
    setShowForm(true);
  }

  // ========================
  // Render
  // ========================
  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#18181b" }}>
            Transaksi
          </h1>
          <p className="text-sm mt-0.5" style={{ color: "#71717a" }}>
            Catat dan pantau pengeluaranmu
          </p>
        </div>
        <Button
          id="open-add-transaction"
          size="md"
          onClick={() => { setEditingTx(null); setShowForm(true); }}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Catat
        </Button>
      </div>

      {/* Month Selector */}
      <div className="flex items-center justify-between mb-5">
        <button
          id="prev-month"
          onClick={() => setMonth(prevMonth(month))}
          className="w-9 h-9 rounded-xl flex items-center justify-center border transition-colors hover:bg-gray-100"
          style={{ borderColor: "#e4e4e7" }}
        >
          <ChevronLeft className="h-4 w-4" style={{ color: "#71717a" }} />
        </button>
        <div className="text-center">
          <p className="text-base font-bold capitalize" style={{ color: "#18181b" }}>
            {formatMonthDisplay(month)}
          </p>
          {isCurrentMonth && (
            <p className="text-xs" style={{ color: "#7c3aed" }}>Bulan ini</p>
          )}
        </div>
        <button
          id="next-month"
          onClick={() => setMonth(nextMonth(month))}
          disabled={isCurrentMonth}
          className="w-9 h-9 rounded-xl flex items-center justify-center border transition-colors hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ borderColor: "#e4e4e7" }}
        >
          <ChevronRight className="h-4 w-4" style={{ color: "#71717a" }} />
        </button>
      </div>

      {/* Budget Summary */}
      {summary && !isLoading && <BudgetBar summary={summary} />}

      {/* Category Filter */}
      {summary && summary.categories.length > 0 && (
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          <button
            onClick={() => setFilterCategory("")}
            className="px-3 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap transition-all shrink-0"
            style={{
              borderColor: !filterCategory ? "#7c3aed" : "#e4e4e7",
              backgroundColor: !filterCategory ? "#ede9fe" : "#ffffff",
              color: !filterCategory ? "#6d28d9" : "#71717a",
            }}
          >
            Semua
          </button>
          {summary.categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilterCategory(filterCategory === cat.id ? "" : cat.id)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap transition-all shrink-0"
              style={{
                borderColor: filterCategory === cat.id ? cat.colorHex : "#e4e4e7",
                backgroundColor: filterCategory === cat.id ? `${cat.colorHex}15` : "#ffffff",
                color: filterCategory === cat.id ? cat.colorHex : "#71717a",
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Transaction List */}
      <div className="rounded-2xl border" style={{ borderColor: "#f4f4f5" }}>
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin" style={{ color: "#7c3aed" }} />
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
              style={{ backgroundColor: "#f5f3ff" }}
            >
              <Receipt className="h-8 w-8" style={{ color: "#7c3aed" }} />
            </div>
            <p className="font-semibold mb-1" style={{ color: "#18181b" }}>
              Belum ada transaksi
            </p>
            <p className="text-sm" style={{ color: "#a1a1aa" }}>
              {filterCategory ? "Coba ganti filter kategori" : "Mulai catat pengeluaranmu!"}
            </p>
            {!filterCategory && (
              <Button
                size="sm"
                className="mt-4"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={() => { setEditingTx(null); setShowForm(true); }}
              >
                Catat Sekarang
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: "#f9f9f9" }}>
            <AnimatePresence>
              {transactions.map((tx) => (
                <TransactionItem
                  key={tx.id}
                  tx={tx}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 py-2 rounded-xl border text-sm font-medium transition-colors disabled:opacity-40"
            style={{ borderColor: "#e4e4e7", color: "#71717a" }}
          >
            ← Sebelumnya
          </button>
          <span className="text-sm" style={{ color: "#71717a" }}>
            {page} / {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-xl border text-sm font-medium transition-colors disabled:opacity-40"
            style={{ borderColor: "#e4e4e7", color: "#71717a" }}
          >
            Berikutnya →
          </button>
        </div>
      )}

      {/* Form Modal */}
      <AnimatePresence>
        {showForm && summary && (
          <TransactionForm
            categories={summary.categories}
            initial={editingTx}
            onSuccess={handleTxSuccess}
            onCancel={() => { setShowForm(false); setEditingTx(null); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
