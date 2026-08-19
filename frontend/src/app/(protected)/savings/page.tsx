"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Target, TrendingUp, Calendar, Trash2, Pencil,
  X, Check, AlertCircle, Loader2, ChevronDown, ChevronUp,
  PiggyBank, Zap, Sparkles, Clock,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/store/authStore";
import {
  getSavingsGoalsApi,
  createSavingsGoalApi,
  updateSavingsGoalApi,
  deleteSavingsGoalApi,
  topUpSavingsGoalApi,
  simulateSavingsApi,
  type SavingsGoalFull,
  type SimulationResult,
} from "@/lib/savings.api";
import { getApiErrorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import { toast } from "@/store/toastStore";

// ================================================
// Constants
// ================================================
const SAVING_MODES: Array<{ value: import("@/types").SavingMode; label: string; pct: string; icon: string; color: string; bg: string }> = [
  { value: "santai",   label: "Santai",   pct: "~10%",  icon: "🙌", color: "#10b981", bg: "#f0fdf4" },
  { value: "menengah", label: "Menengah", pct: "~20%",  icon: "😎", color: "#7c3aed", bg: "#f5f3ff" },
  { value: "extreme",  label: "Extreme",  pct: "~35%",  icon: "🔥", color: "#e11d48", bg: "#fff1f2" },
  { value: "custom",   label: "Custom",   pct: "bebas", icon: "✏️", color: "#f59e0b", bg: "#fffbeb" },
];

const STATUS_COLORS: Record<string, { bg: string; text: string; label: string }> = {
  active:    { bg: "#f0fdf4", text: "#15803d", label: "Aktif" },
  completed: { bg: "#ede9fe", text: "#6d28d9", label: "Selesai 🎉" },
  paused:    { bg: "#fef9c3", text: "#a16207", label: "Dijeda" },
};

function monthsToText(months: number | null | undefined): string {
  if (months == null) return "-";
  if (months === 0) return "Sudah tercapai!";
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) return `${m} bulan lagi`;
  if (m === 0) return `${y} tahun lagi`;
  return `${y} thn ${m} bln lagi`;
}

// ================================================
// Progress Ring (SVG)
// ================================================
function ProgressRing({ pct, color, size = 80 }: { pct: number; color: string; size?: number }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f4f4f5" strokeWidth={6} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${circ - dash}`}
        strokeDashoffset={circ / 4}
        initial={{ strokeDasharray: "0 999" }}
        animate={{ strokeDasharray: `${dash} ${circ - dash}` }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
    </svg>
  );
}

// ================================================
// Goal Card
// ================================================
function GoalCard({
  goal,
  onTopUp,
  onEdit,
  onDelete,
}: {
  goal: SavingsGoalFull;
  onTopUp: (g: SavingsGoalFull) => void;
  onEdit: (g: SavingsGoalFull) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const pct = goal.progressPercentage;
  const color = goal.status === "completed" ? "#7c3aed" : "#10b981";
  const statusStyle = STATUS_COLORS[goal.status] ?? STATUS_COLORS.active;

  async function handleDelete() {
    if (!confirm(`Hapus goal "${goal.goalName}"?`)) return;
    setDeleting(true);
    try {
      await deleteSavingsGoalApi(goal.id);
      onDelete(goal.id);
      toast.success(`Goal "${goal.goalName}" berhasil dihapus`);
    } catch {
      setDeleting(false);
      toast.error("Gagal menghapus goal");
    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="rounded-2xl border overflow-hidden"
      style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
    >
      {/* Main row */}
      <div className="p-4 flex items-start gap-4">
        {/* Progress ring */}
        <div className="relative shrink-0">
          <ProgressRing pct={pct} color={color} size={72} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-bold" style={{ color }}>
              {pct.toFixed(0)}%
            </span>
          </div>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold text-sm leading-tight" style={{ color: "#18181b" }}>
                {goal.goalName}
              </p>
              <span
                className="inline-block text-xs px-2 py-0.5 rounded-full mt-1"
                style={{ backgroundColor: statusStyle.bg, color: statusStyle.text }}
              >
                {statusStyle.label}
              </span>
            </div>
            {/* Action buttons */}
            <div className="flex gap-1 shrink-0">
              <button onClick={() => onEdit(goal)}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-purple-50 transition-colors">
                <Pencil className="h-3.5 w-3.5" style={{ color: "#7c3aed" }} />
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50 transition-colors">
                {deleting
                  ? <Loader2 className="h-3.5 w-3.5 animate-spin text-red-400" />
                  : <Trash2 className="h-3.5 w-3.5 text-red-400" />}
              </button>
            </div>
          </div>

          {/* Amount progress */}
          <div className="mt-2">
            <div className="flex justify-between text-xs mb-1">
              <span style={{ color: "#71717a" }}>Terkumpul</span>
              <span style={{ color: "#71717a" }}>Target</span>
            </div>
            <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(pct, 100)}%` }}
                transition={{ duration: 0.9, ease: "easeOut" }}
                className="h-full rounded-full"
                style={{ backgroundColor: color }}
              />
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-xs font-semibold" style={{ color: "#18181b" }}>
                {formatRupiah(goal.currentAmount)}
              </span>
              <span className="text-xs font-semibold" style={{ color: "#71717a" }}>
                {formatRupiah(goal.targetAmount)}
              </span>
            </div>
          </div>

          {/* Estimated time */}
          {goal.status !== "completed" && (
            <div className="flex items-center gap-1.5 mt-2">
              <Clock className="h-3.5 w-3.5" style={{ color: "#a1a1aa" }} />
              <span className="text-xs" style={{ color: "#71717a" }}>
                {monthsToText(goal.estimatedMonthsLeft)} ·{" "}
                {formatRupiah(goal.monthlyContribution)}/bln
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer actions */}
      <div className="px-4 pb-4 flex gap-2">
        {goal.status !== "completed" && (
          <Button size="sm" onClick={() => onTopUp(goal)}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            className="flex-1">
            Top Up
          </Button>
        )}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1 transition-colors hover:bg-gray-50"
          style={{ borderColor: "#e4e4e7", color: "#71717a" }}
        >
          Riwayat {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      {/* Expanded history */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t overflow-hidden"
            style={{ borderColor: "#f4f4f5" }}
          >
            <div className="px-4 py-3">
              <p className="text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
                Riwayat Setoran
              </p>
              {!goal.savingsTransactions || goal.savingsTransactions.length === 0 ? (
                <p className="text-xs" style={{ color: "#a1a1aa" }}>Belum ada setoran</p>
              ) : (
                <div className="space-y-2">
                  {goal.savingsTransactions.slice(0, 5).map((t) => (
                    <div key={t.id} className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-medium" style={{ color: "#3f3f46" }}>
                          {t.note || "Setoran"}
                        </p>
                        <p className="text-xs" style={{ color: "#a1a1aa" }}>
                          {new Date(t.date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                        </p>
                      </div>
                      <p className="text-xs font-bold" style={{ color: "#10b981" }}>
                        +{formatRupiah(t.amount)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

// ================================================
// Create / Edit Goal Modal
// ================================================
function GoalFormModal({
  initial,
  monthlyIncome,
  onSuccess,
  onCancel,
}: {
  initial?: SavingsGoalFull | null;
  monthlyIncome: number;
  onSuccess: (g: SavingsGoalFull) => void;
  onCancel: () => void;
}) {
  const [goalName, setGoalName] = useState(initial?.goalName ?? "");
  const [targetAmount, setTargetAmount] = useState(
    initial ? parseFloat(initial.targetAmount).toLocaleString("id-ID") : ""
  );
  const [targetAmountNum, setTargetAmountNum] = useState(
    initial ? parseFloat(initial.targetAmount) : 0
  );
  const [savingMode, setSavingMode] = useState(initial?.savingMode ?? "menengah");
  const [customMonthly, setCustomMonthly] = useState(
    initial?.monthlyContribution ? parseFloat(initial.monthlyContribution).toLocaleString("id-ID") : ""
  );
  const [customMonthlyNum, setCustomMonthlyNum] = useState(
    initial?.monthlyContribution ? parseFloat(initial.monthlyContribution) : 0
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Preview: estimated months
  const getEstimatedMonths = (): number | null => {
    if (targetAmountNum <= 0) return null;
    let monthly = 0;
    if (savingMode === "custom") {
      monthly = customMonthlyNum;
    } else {
      const pcts: Record<string, number> = { santai: 0.10, menengah: 0.20, extreme: 0.35 };
      monthly = Math.ceil(monthlyIncome * (pcts[savingMode] ?? 0.20));
    }
    if (monthly <= 0) return null;
    return Math.ceil(targetAmountNum / monthly);
  };

  function handleAmountChange(raw: string) {
    const digits = raw.replace(/\D/g, "");
    const num = parseInt(digits || "0", 10);
    setTargetAmountNum(num);
    setTargetAmount(num ? num.toLocaleString("id-ID") : "");
  }

  function handleCustomChange(raw: string) {
    const digits = raw.replace(/\D/g, "");
    const num = parseInt(digits || "0", 10);
    setCustomMonthlyNum(num);
    setCustomMonthly(num ? num.toLocaleString("id-ID") : "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!goalName.trim()) { setError("Nama goal tidak boleh kosong"); return; }
    if (targetAmountNum < 1000) { setError("Target minimal Rp 1.000"); return; }
    if (savingMode === "custom" && customMonthlyNum < 1000) {
      setError("Nominal bulanan minimal Rp 1.000"); return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const payload = {
        goalName: goalName.trim(),
        goalType: "nominal" as const,
        targetAmount: targetAmountNum,
        savingMode,
        ...(savingMode === "custom" && { monthlyContribution: customMonthlyNum }),
      };

      let result: SavingsGoalFull;
      if (initial) {
        result = await updateSavingsGoalApi(initial.id, payload);
        toast.success("Goal berhasil diperbarui! ✏️");
      } else {
        result = await createSavingsGoalApi(payload);
        toast.success("Goal baru berhasil dibuat! 🎯");
      }
      onSuccess(result);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setIsLoading(false);
    }
  }

  const estimatedMonths = getEstimatedMonths();

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }} transition={{ type: "spring", damping: 25 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "#f4f4f5" }}>
          <h2 className="text-lg font-bold" style={{ color: "#18181b" }}>
            {initial ? "Edit Goal" : "Buat Goal Baru"} 🎯
          </h2>
          <button onClick={onCancel} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100">
            <X className="h-4 w-4 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm"
              style={{ backgroundColor: "#fff1f2", color: "#e11d48" }}>
              <AlertCircle className="h-4 w-4 shrink-0" />{error}
            </div>
          )}

          {/* Goal name */}
          <div>
            <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
              NAMA GOAL
            </label>
            <input
              id="goal-name"
              type="text"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              placeholder="Contoh: Beli iPhone, Liburan Bali..."
              autoFocus
              className="w-full rounded-2xl border-2 px-4 py-3 text-sm outline-none transition-colors font-medium"
              style={{ borderColor: goalName ? "#7c3aed" : "#e4e4e7", color: "#18181b" }}
              onFocus={(e) => (e.target.style.borderColor = "#7c3aed")}
              onBlur={(e) => (e.target.style.borderColor = goalName ? "#7c3aed" : "#e4e4e7")}
            />
          </div>

          {/* Target amount */}
          <div>
            <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
              TARGET NOMINAL
            </label>
            <div
              className="flex items-center gap-2 rounded-2xl border-2 px-4 py-3 transition-colors"
              style={{ borderColor: targetAmountNum > 0 ? "#7c3aed" : "#e4e4e7" }}
            >
              <span className="font-semibold shrink-0" style={{ color: "#7c3aed" }}>Rp</span>
              <input
                id="goal-target"
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={targetAmount}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="flex-1 bg-transparent outline-none text-xl font-bold text-right"
                style={{ color: "#18181b" }}
              />
            </div>
          </div>

          {/* Saving mode */}
          <div>
            <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
              MODE MENABUNG
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SAVING_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setSavingMode(m.value)}
                  className="flex items-center gap-2.5 rounded-2xl p-3 border-2 transition-all text-left"
                  style={{
                    borderColor: savingMode === m.value ? m.color : "#e4e4e7",
                    backgroundColor: savingMode === m.value ? m.bg : "#fafafa",
                  }}
                >
                  <span className="text-xl">{m.icon}</span>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: savingMode === m.value ? m.color : "#3f3f46" }}>
                      {m.label}
                    </p>
                    <p className="text-xs" style={{ color: "#a1a1aa" }}>{m.pct} income</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom monthly input */}
          {savingMode === "custom" && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}>
              <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>
                NOMINAL BULANAN
              </label>
              <div className="flex items-center gap-2 rounded-2xl border-2 px-4 py-3"
                style={{ borderColor: customMonthlyNum > 0 ? "#f59e0b" : "#e4e4e7" }}>
                <span className="font-semibold shrink-0" style={{ color: "#f59e0b" }}>Rp</span>
                <input
                  id="goal-custom-monthly"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={customMonthly}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-lg font-bold text-right"
                  style={{ color: "#18181b" }}
                />
              </div>
            </motion.div>
          )}

          {/* Estimation preview */}
          {estimatedMonths !== null && targetAmountNum > 0 && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="rounded-2xl p-4"
              style={{ backgroundColor: "#f5f3ff" }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="h-4 w-4" style={{ color: "#7c3aed" }} />
                <p className="text-sm font-semibold" style={{ color: "#6d28d9" }}>Estimasi Pencapaian</p>
              </div>
              <p className="text-2xl font-bold" style={{ color: "#18181b" }}>
                {monthsToText(estimatedMonths)}
              </p>
              {savingMode !== "custom" && (
                <p className="text-xs mt-1" style={{ color: "#7c3aed" }}>
                  ≈ {formatRupiah(Math.ceil(
                    monthlyIncome * ({ santai: 0.10, menengah: 0.20, extreme: 0.35 }[savingMode] ?? 0.20)
                  ))}/bulan
                </p>
              )}
            </motion.div>
          )}

          <Button id="goal-submit" type="submit" fullWidth size="lg" isLoading={isLoading}
            rightIcon={<Check className="h-4 w-4" />}>
            {isLoading ? "Menyimpan..." : initial ? "Simpan Perubahan" : "Buat Goal"}
          </Button>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ================================================
// Top-Up Modal
// ================================================
function TopUpModal({
  goal,
  onSuccess,
  onCancel,
}: {
  goal: SavingsGoalFull;
  onSuccess: (g: SavingsGoalFull) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [amountNum, setAmountNum] = useState(0);
  const [note, setNote] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Simulation
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simMonthly, setSimMonthly] = useState(goal.monthlyContribution);
  const [simMonthlyDisplay, setSimMonthlyDisplay] = useState(
    parseFloat(goal.monthlyContribution).toLocaleString("id-ID")
  );

  function handleAmountChange(raw: string) {
    const digits = raw.replace(/\D/g, "");
    const num = parseInt(digits || "0", 10);
    setAmountNum(num);
    setAmount(num ? num.toLocaleString("id-ID") : "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (amountNum < 1000) { setError("Minimal setoran Rp 1.000"); return; }
    setIsLoading(true); setError(null);
    try {
      const updated = await topUpSavingsGoalApi(goal.id, {
        amount: amountNum,
        note: note.trim() || undefined,
      });
      toast.success(`Setoran ${formatRupiah(amountNum)} berhasil ditambahkan! 💰`);
      onSuccess(updated);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setIsLoading(false);
    }
  }

  async function runSimulation() {
    const n = parseFloat(simMonthly.replace(/\D/g, "")) || parseFloat(simMonthly);
    if (isNaN(n) || n <= 0) return;
    setSimLoading(true);
    try {
      const res = await simulateSavingsApi(goal.id, n);
      setSimResult(res);
    } catch { /* ignore */ } finally { setSimLoading(false); }
  }

  function handleSimMonthlyChange(raw: string) {
    const digits = raw.replace(/\D/g, "");
    const num = parseInt(digits || "0", 10);
    setSimMonthly(num ? String(num) : "0");
    setSimMonthlyDisplay(num ? num.toLocaleString("id-ID") : "");
  }

  const remaining = parseFloat(goal.remainingAmount);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }} transition={{ type: "spring", damping: 25 }}
        className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{ borderColor: "#f4f4f5" }}>
          <div>
            <h2 className="text-lg font-bold" style={{ color: "#18181b" }}>Top Up Tabungan 💰</h2>
            <p className="text-xs mt-0.5" style={{ color: "#71717a" }}>{goal.goalName}</p>
          </div>
          <button onClick={onCancel} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100">
            <X className="h-4 w-4 text-gray-400" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Progress info */}
          <div className="rounded-2xl p-4" style={{ backgroundColor: "#f5f3ff" }}>
            <div className="flex justify-between text-xs mb-2">
              <span style={{ color: "#7c3aed" }}>Terkumpul</span>
              <span style={{ color: "#7c3aed" }}>Sisa</span>
            </div>
            <div className="flex justify-between">
              <span className="font-bold text-sm" style={{ color: "#18181b" }}>
                {formatRupiah(goal.currentAmount)}
              </span>
              <span className="font-bold text-sm" style={{ color: "#e11d48" }}>
                {formatRupiah(goal.remainingAmount)}
              </span>
            </div>
          </div>

          {/* Setoran form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm"
                style={{ backgroundColor: "#fff1f2", color: "#e11d48" }}>
                <AlertCircle className="h-4 w-4 shrink-0" />{error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>JUMLAH SETORAN</label>
              <div className="flex items-center gap-2 rounded-2xl border-2 px-4 py-3 transition-colors"
                style={{ borderColor: amountNum > 0 ? "#10b981" : "#e4e4e7" }}>
                <span className="font-semibold shrink-0" style={{ color: "#10b981" }}>Rp</span>
                <input
                  id="topup-amount"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={amount}
                  autoFocus
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-xl font-bold text-right"
                  style={{ color: "#18181b" }}
                />
              </div>
              {/* Quick presets */}
              <div className="flex gap-2 mt-2">
                {[50000, 100000, 200000, 500000].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setAmountNum(p); setAmount(p.toLocaleString("id-ID")); }}
                    className="flex-1 py-1.5 rounded-xl border text-xs font-medium transition-colors"
                    style={{
                      borderColor: amountNum === p ? "#10b981" : "#e4e4e7",
                      backgroundColor: amountNum === p ? "#f0fdf4" : "#ffffff",
                      color: amountNum === p ? "#10b981" : "#71717a",
                    }}
                  >
                    {p >= 1000000 ? `${p / 1000000}jt` : `${p / 1000}rb`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2" style={{ color: "#71717a" }}>CATATAN (OPSIONAL)</label>
              <input
                id="topup-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Gajian bulan ini..."
                className="w-full rounded-2xl border-2 px-4 py-3 text-sm outline-none transition-colors"
                style={{ borderColor: "#e4e4e7", color: "#18181b" }}
                onFocus={(e) => (e.target.style.borderColor = "#10b981")}
                onBlur={(e) => (e.target.style.borderColor = "#e4e4e7")}
              />
            </div>

            <Button id="topup-submit" type="submit" fullWidth size="lg"
              isLoading={isLoading} rightIcon={<Check className="h-4 w-4" />}>
              {isLoading ? "Menyimpan..." : "Tambah Setoran"}
            </Button>
          </form>

          {/* Simulation section */}
          <div className="border-t pt-5" style={{ borderColor: "#f4f4f5" }}>
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4" style={{ color: "#7c3aed" }} />
              <p className="text-sm font-semibold" style={{ color: "#18181b" }}>Simulasi Waktu Pencapaian</p>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-2 rounded-xl border-2 px-3 py-2"
                style={{ borderColor: "#e4e4e7" }}>
                <span className="text-xs shrink-0" style={{ color: "#7c3aed" }}>Rp</span>
                <input
                  id="sim-monthly"
                  type="text"
                  inputMode="numeric"
                  placeholder="setoran/bulan"
                  value={simMonthlyDisplay}
                  onChange={(e) => handleSimMonthlyChange(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-sm font-medium"
                  style={{ color: "#18181b" }}
                />
              </div>
              <button
                type="button"
                onClick={runSimulation}
                disabled={simLoading}
                className="px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
                style={{ backgroundColor: "#7c3aed", color: "#ffffff" }}
              >
                {simLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Hitung"}
              </button>
            </div>

            <AnimatePresence>
              {simResult && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 rounded-2xl p-4"
                  style={{ backgroundColor: "#f5f3ff" }}
                >
                  <p className="text-2xl font-bold mb-1" style={{ color: "#18181b" }}>
                    {monthsToText(simResult.monthsLeft)}
                  </p>
                  <p className="text-xs" style={{ color: "#7c3aed" }}>
                    Target tercapai sekitar{" "}
                    {new Date(simResult.estimatedDate).toLocaleDateString("id-ID", {
                      month: "long", year: "numeric",
                    })}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ================================================
// Page
// ================================================
export default function SavingsPage() {
  const { user } = useAuthStore();
  const [goals, setGoals] = useState<SavingsGoalFull[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoalFull | null>(null);
  const [topUpGoal, setTopUpGoal] = useState<SavingsGoalFull | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("");

  const monthlyIncome = user?.monthlyIncome ? parseFloat(user.monthlyIncome) : 0;

  const loadGoals = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getSavingsGoalsApi(filterStatus || undefined);
      setGoals(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => { loadGoals(); }, [loadGoals]);

  // Derived stats
  const totalTarget = goals.reduce((s, g) => s + parseFloat(g.targetAmount), 0);
  const totalSaved = goals.reduce((s, g) => s + parseFloat(g.currentAmount), 0);
  const activeCount = goals.filter((g) => g.status === "active").length;
  const completedCount = goals.filter((g) => g.status === "completed").length;

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "#18181b" }}>Tabungan</h1>
          <p className="text-sm mt-0.5" style={{ color: "#71717a" }}>Pantau dan raih target impianmu</p>
        </div>
        <Button id="open-create-goal" size="md" onClick={() => { setEditingGoal(null); setShowCreate(true); }}
          leftIcon={<Plus className="h-4 w-4" />}>
          Buat Goal
        </Button>
      </div>

      {/* Summary cards */}
      {!isLoading && goals.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Target", value: formatRupiah(totalTarget), icon: <Target className="h-4 w-4" />, color: "#7c3aed", bg: "#f5f3ff" },
            { label: "Terkumpul", value: formatRupiah(totalSaved), icon: <PiggyBank className="h-4 w-4" />, color: "#10b981", bg: "#f0fdf4" },
            { label: "Selesai", value: `${completedCount} goal`, icon: <Sparkles className="h-4 w-4" />, color: "#f59e0b", bg: "#fffbeb" },
          ].map((c) => (
            <motion.div key={c.label}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl p-3 border"
              style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}>
              <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-2"
                style={{ backgroundColor: c.bg, color: c.color }}>
                {c.icon}
              </div>
              <p className="text-xs" style={{ color: "#a1a1aa" }}>{c.label}</p>
              <p className="text-sm font-bold mt-0.5" style={{ color: "#18181b" }}>{c.value}</p>
            </motion.div>
          ))}
        </div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2">
        {[
          { value: "", label: "Semua" },
          { value: "active", label: "Aktif" },
          { value: "completed", label: "Selesai" },
          { value: "paused", label: "Dijeda" },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilterStatus(f.value)}
            className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all"
            style={{
              borderColor: filterStatus === f.value ? "#7c3aed" : "#e4e4e7",
              backgroundColor: filterStatus === f.value ? "#ede9fe" : "#ffffff",
              color: filterStatus === f.value ? "#6d28d9" : "#71717a",
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Goals list */}
      {isLoading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin" style={{ color: "#7c3aed" }} />
        </div>
      ) : goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border"
          style={{ borderColor: "#f4f4f5", backgroundColor: "#ffffff" }}>
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
            style={{ backgroundColor: "#f5f3ff" }}>
            <PiggyBank className="h-8 w-8" style={{ color: "#7c3aed" }} />
          </div>
          <p className="font-semibold mb-1" style={{ color: "#18181b" }}>Belum ada goal tabungan</p>
          <p className="text-sm mb-4" style={{ color: "#a1a1aa" }}>Mulai buat goal pertamamu!</p>
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => { setEditingGoal(null); setShowCreate(true); }}>
            Buat Goal
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onTopUp={setTopUpGoal}
                onEdit={(g) => { setEditingGoal(g); setShowCreate(true); }}
                onDelete={(id) => {
                  setGoals((prev) => prev.filter((g) => g.id !== id));
                }}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Modals */}
      <AnimatePresence>
        {showCreate && (
          <GoalFormModal
            initial={editingGoal}
            monthlyIncome={monthlyIncome}
            onSuccess={(g) => {
              setShowCreate(false);
              setEditingGoal(null);
              loadGoals();
            }}
            onCancel={() => { setShowCreate(false); setEditingGoal(null); }}
          />
        )}
        {topUpGoal && (
          <TopUpModal
            goal={topUpGoal}
            onSuccess={(updated) => {
              setTopUpGoal(null);
              setGoals((prev) => prev.map((g) => g.id === updated.id ? updated : g));
            }}
            onCancel={() => setTopUpGoal(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
