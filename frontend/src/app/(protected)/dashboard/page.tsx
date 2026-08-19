"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  TrendingDown,
  TrendingUp,
  Wallet,
  Receipt,
  ArrowRight,
  Plus,
  Sparkles,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/store/authStore";
import { getTransactionSummaryApi } from "@/lib/transactions.api";
import { getTransactionsApi } from "@/lib/transactions.api";
import { formatRupiah } from "@/lib/utils";
import type { TransactionSummary, Transaction } from "@/types";

// ================================================
// Helpers
// ================================================
function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// ================================================
// Donut Chart (Pure SVG — no library needed)
// ================================================
function DonutChart({ summary }: { summary: TransactionSummary }) {
  const total = parseFloat(summary.totalBudget);
  if (total === 0) return null;

  const cx = 80, cy = 80, r = 64, strokeW = 20;
  const circumference = 2 * Math.PI * r;

  let offset = 0;
  const segments = summary.categories.map((cat) => {
    const value = parseFloat(cat.allocatedAmount);
    const pct = value / total;
    const dash = pct * circumference;
    const seg = { cat, dash, offset };
    offset += dash;
    return seg;
  });

  const spentPct =
    total > 0 ? Math.min(parseFloat(summary.totalSpent) / total, 1) : 0;

  return (
    <div className="relative flex items-center justify-center">
      <svg width="160" height="160" viewBox="0 0 160 160">
        {/* Background circle */}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f4f4f5" strokeWidth={strokeW} />
        {/* Category segments */}
        {segments.map(({ cat, dash, offset: off }) => (
          <motion.circle
            key={cat.id}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={cat.colorHex}
            strokeWidth={strokeW}
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={-off + circumference / 4}
            strokeLinecap="butt"
            initial={{ strokeDasharray: "0 999" }}
            animate={{ strokeDasharray: `${dash} ${circumference - dash}` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        ))}
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <p className="text-xs font-medium" style={{ color: "#a1a1aa" }}>Terpakai</p>
        <p className="text-xl font-bold" style={{ color: "#18181b" }}>
          {(spentPct * 100).toFixed(0)}%
        </p>
      </div>
    </div>
  );
}

// ================================================
// Stat Card
// ================================================
function StatCard({
  label,
  value,
  sub,
  icon,
  color,
  bgColor,
  delay = 0,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="rounded-2xl p-4 border"
      style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: bgColor, color }}
        >
          {icon}
        </div>
      </div>
      <p className="text-xs font-medium mb-1" style={{ color: "#a1a1aa" }}>{label}</p>
      <p className="text-xl font-bold leading-tight" style={{ color: "#18181b" }}>{value}</p>
      {sub && <p className="text-xs mt-0.5" style={{ color: "#a1a1aa" }}>{sub}</p>}
    </motion.div>
  );
}

// ================================================
// Recent Transaction Item
// ================================================
function RecentTxItem({ tx }: { tx: Transaction }) {
  const dateStr = new Date(tx.date).toLocaleDateString("id-ID", {
    day: "numeric", month: "short",
  });
  return (
    <div className="flex items-center gap-3 py-2.5">
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${tx.category.colorHex}15`, color: tx.category.colorHex }}
      >
        <Receipt className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate" style={{ color: "#18181b" }}>
          {tx.description || tx.category.name}
        </p>
        <p className="text-xs mt-0.5" style={{ color: "#a1a1aa" }}>
          {tx.category.name} · {dateStr}
        </p>
      </div>
      <p className="text-sm font-semibold shrink-0" style={{ color: "#e11d48" }}>
        -{formatRupiah(tx.amount)}
      </p>
    </div>
  );
}

// ================================================
// Page
// ================================================
export default function DashboardPage() {
  const { user } = useAuthStore();
  const [summary, setSummary] = useState<TransactionSummary | null>(null);
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const firstName = user?.name?.split(" ")[0] ?? "Kamu";
  const month = getCurrentMonth();

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      try {
        const [sum, txResult] = await Promise.all([
          getTransactionSummaryApi(month),
          getTransactionsApi({ month, limit: 5 }),
        ]);
        setSummary(sum);
        setRecentTx(txResult.data);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [month]);

  const totalSpent = summary ? parseFloat(summary.totalSpent) : 0;
  const totalBudget = summary ? parseFloat(summary.totalBudget) : 0;
  const totalRemaining = summary ? parseFloat(summary.totalRemaining) : 0;
  const income = summary ? parseFloat(summary.monthlyIncome) : 0;
  const hasOverBudget = summary?.categories.some((c) => c.isOverBudget) ?? false;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" style={{ color: "#7c3aed" }} />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* ===== Header ===== */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <p className="text-sm font-medium" style={{ color: "#a1a1aa" }}>
            Selamat datang kembali 👋
          </p>
          <h1 className="text-2xl font-bold" style={{ color: "#18181b" }}>
            Halo, {firstName}!
          </h1>
        </div>
        <Link href="/transactions">
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
            Catat
          </Button>
        </Link>
      </motion.div>

      {/* ===== Over-budget alert ===== */}
      {hasOverBudget && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-3 rounded-2xl px-4 py-3"
          style={{ backgroundColor: "#fff7ed", border: "1px solid #fed7aa" }}
        >
          <AlertTriangle className="h-5 w-5 shrink-0" style={{ color: "#f97316" }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: "#c2410c" }}>
              Ada kategori yang over budget!
            </p>
            <p className="text-xs" style={{ color: "#9a3412" }}>
              Cek halaman Transaksi untuk detail.
            </p>
          </div>
        </motion.div>
      )}

      {/* ===== Hero Card — Donut + Stats ===== */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-3xl p-6 border"
        style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "#7c3aed" }}>
              Ringkasan Bulan Ini
            </p>
            <p className="text-sm font-medium mt-0.5" style={{ color: "#71717a" }}>
              {new Date().toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
            </p>
          </div>
          {summary && (
            <span
              className="text-xs font-medium px-2.5 py-1 rounded-full"
              style={{
                backgroundColor: hasOverBudget ? "#fff7ed" : "#f0fdf4",
                color: hasOverBudget ? "#c2410c" : "#15803d",
              }}
            >
              {hasOverBudget ? "⚠ Over budget" : "✓ Aman"}
            </span>
          )}
        </div>

        {summary ? (
          <div className="flex items-center gap-6">
            {/* Donut chart */}
            <div className="shrink-0">
              <DonutChart summary={summary} />
            </div>

            {/* Category legend */}
            <div className="flex-1 space-y-3">
              {summary.categories.map((cat) => {
                const pct = parseFloat(cat.pctUsed);
                return (
                  <div key={cat.id}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.colorHex }} />
                        <span className="text-xs font-medium" style={{ color: "#3f3f46" }}>{cat.name}</span>
                      </div>
                      <span className="text-xs font-semibold" style={{ color: cat.isOverBudget ? "#e11d48" : "#18181b" }}>
                        {formatRupiah(cat.spent)}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(pct, 100)}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: cat.isOverBudget ? "#f87171" : cat.colorHex }}
                      />
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: "#a1a1aa" }}>
                      dari {formatRupiah(cat.allocatedAmount)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-10">
            <p className="text-sm" style={{ color: "#a1a1aa" }}>Belum ada data budget</p>
          </div>
        )}
      </motion.div>

      {/* ===== Stat Cards ===== */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          label="Pendapatan"
          value={formatRupiah(income)}
          sub="Bulan ini"
          icon={<Wallet className="h-4 w-4" />}
          color="#7c3aed"
          bgColor="#f5f3ff"
          delay={0.15}
        />
        <StatCard
          label="Pengeluaran"
          value={formatRupiah(totalSpent)}
          sub={`${totalBudget > 0 ? ((totalSpent / totalBudget) * 100).toFixed(0) : 0}% dari budget`}
          icon={<TrendingDown className="h-4 w-4" />}
          color="#e11d48"
          bgColor="#fff1f2"
          delay={0.2}
        />
        <StatCard
          label="Sisa Budget"
          value={formatRupiah(totalRemaining)}
          sub={totalRemaining < 0 ? "⚠ Over budget" : "Tersisa"}
          icon={<TrendingUp className="h-4 w-4" />}
          color={totalRemaining < 0 ? "#e11d48" : "#10b981"}
          bgColor={totalRemaining < 0 ? "#fff1f2" : "#f0fdf4"}
          delay={0.25}
        />
        <StatCard
          label="Transaksi"
          value={`${recentTx.length > 0 ? recentTx.length : 0}`}
          sub="Bulan ini"
          icon={<Receipt className="h-4 w-4" />}
          color="#f59e0b"
          bgColor="#fffbeb"
          delay={0.3}
        />
      </div>

      {/* ===== Recent Transactions ===== */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="rounded-3xl p-5 border"
        style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold" style={{ color: "#18181b" }}>
            Transaksi Terbaru
          </h2>
          <Link
            href="/transactions"
            className="flex items-center gap-1 text-xs font-medium"
            style={{ color: "#7c3aed" }}
          >
            Lihat semua <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentTx.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
              style={{ backgroundColor: "#f5f3ff" }}
            >
              <Sparkles className="h-6 w-6" style={{ color: "#7c3aed" }} />
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: "#18181b" }}>
              Belum ada transaksi
            </p>
            <p className="text-xs mb-4" style={{ color: "#a1a1aa" }}>
              Mulai catat pengeluaranmu hari ini!
            </p>
            <Link href="/transactions">
              <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}>
                Catat Sekarang
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: "#f9f9f9" }}>
            {recentTx.map((tx) => (
              <RecentTxItem key={tx.id} tx={tx} />
            ))}
          </div>
        )}
      </motion.div>

      {/* ===== Quick actions ===== */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="grid grid-cols-2 gap-3 pb-4"
      >
        <Link href="/transactions" className="block">
          <div
            className="rounded-2xl p-4 border flex items-center gap-3 transition-colors hover:border-purple-200"
            style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: "#f5f3ff", color: "#7c3aed" }}
            >
              <Receipt className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "#18181b" }}>Transaksi</p>
              <p className="text-xs" style={{ color: "#a1a1aa" }}>Catat pengeluaran</p>
            </div>
          </div>
        </Link>
        <Link href="/savings" className="block">
          <div
            className="rounded-2xl p-4 border flex items-center gap-3 transition-colors hover:border-green-200"
            style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: "#f0fdf4", color: "#10b981" }}
            >
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold" style={{ color: "#18181b" }}>Tabungan</p>
              <p className="text-xs" style={{ color: "#a1a1aa" }}>Pantau target</p>
            </div>
          </div>
        </Link>
      </motion.div>
    </div>
  );
}
