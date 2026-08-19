"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  Check,
  Home,
  Zap,
  PiggyBank,
  Wallet,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/store/authStore";
import { setupOnboardingApi } from "@/lib/onboarding.api";
import { getMeApi } from "@/lib/auth.api";
import { getApiErrorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/utils";
import type { BudgetMethod } from "@/types";

// ================================================
// Types & Constants
// ================================================

interface BudgetMethodCard {
  id: BudgetMethod;
  label: string;
  description: string;
  emoji: string;
  tags: string[];
  categories: Array<{
    label: string;
    pct: number;
    color: string;
    icon: React.ReactNode;
  }>;
}

const BUDGET_METHODS: BudgetMethodCard[] = [
  {
    id: "FIFTY_THIRTY_TWENTY",
    label: "50 / 30 / 20",
    description: "Metode paling populer untuk pemula. Simpel dan mudah diikuti.",
    emoji: "🏆",
    tags: ["Populer", "Pemula"],
    categories: [
      { label: "Kebutuhan", pct: 50, color: "#7c3aed", icon: <Home className="h-3.5 w-3.5" /> },
      { label: "Keinginan", pct: 30, color: "#f59e0b", icon: <Zap className="h-3.5 w-3.5" /> },
      { label: "Tabungan",  pct: 20, color: "#10b981", icon: <PiggyBank className="h-3.5 w-3.5" /> },
    ],
  },
  {
    id: "FORTY_THIRTY_THIRTY",
    label: "40 / 30 / 30",
    description: "Porsi tabungan lebih besar. Cocok kalau kamu lebih agresif menabung.",
    emoji: "💪",
    tags: ["Disiplin", "Lebih Hemat"],
    categories: [
      { label: "Kebutuhan", pct: 40, color: "#7c3aed", icon: <Home className="h-3.5 w-3.5" /> },
      { label: "Keinginan", pct: 30, color: "#f59e0b", icon: <Zap className="h-3.5 w-3.5" /> },
      { label: "Tabungan",  pct: 30, color: "#10b981", icon: <PiggyBank className="h-3.5 w-3.5" /> },
    ],
  },
];

const INCOME_PRESETS = [
  { label: "Rp 3 jt",  value: 3_000_000 },
  { label: "Rp 5 jt",  value: 5_000_000 },
  { label: "Rp 8 jt",  value: 8_000_000 },
  { label: "Rp 10 jt", value: 10_000_000 },
  { label: "Rp 15 jt", value: 15_000_000 },
];

// ================================================
// Sub-components
// ================================================

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="h-1.5 rounded-full transition-all duration-300"
          style={{
            width: i === current ? 32 : 8,
            backgroundColor: i <= current ? "#7c3aed" : "#e4e4e7",
          }}
        />
      ))}
    </div>
  );
}

function AllocationBar({ categories }: { categories: BudgetMethodCard["categories"] }) {
  return (
    <div className="flex rounded-xl overflow-hidden h-3 gap-0.5">
      {categories.map((c) => (
        <div
          key={c.label}
          className="transition-all duration-500"
          style={{ width: `${c.pct}%`, backgroundColor: c.color }}
        />
      ))}
    </div>
  );
}

// ================================================
// Formatters
// ================================================
function parseRupiahInput(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  return parseInt(digits || "0", 10);
}

function displayRupiah(value: number): string {
  if (!value) return "";
  return value.toLocaleString("id-ID");
}

// ================================================
// Page Component
// ================================================
export default function OnboardingPage() {
  const router = useRouter();
  const { user, setUser } = useAuthStore();

  // Steps: 0 = welcome, 1 = income, 2 = method, 3 = summary
  const [step, setStep] = useState(0);
  const [income, setIncome] = useState(0);
  const [incomeDisplay, setIncomeDisplay] = useState("");
  const [selectedMethod, setSelectedMethod] = useState<BudgetMethod>("FIFTY_THIRTY_TWENTY");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const firstName = user?.name?.split(" ")[0] ?? "Kamu";
  const selectedConfig = BUDGET_METHODS.find((m) => m.id === selectedMethod)!;

  // ========================
  // Handlers
  // ========================
  function handleIncomeInput(raw: string) {
    const val = parseRupiahInput(raw);
    setIncome(val);
    setIncomeDisplay(displayRupiah(val));
  }

  async function handleSubmit() {
    setIsSubmitting(true);
    setServerError(null);
    try {
      await setupOnboardingApi({ monthlyIncome: income, budgetMethod: selectedMethod });
      // Refresh user state dari server agar dashboard langsung update
      const freshUser = await getMeApi();
      setUser(freshUser);
      router.push("/dashboard");
    } catch (err) {
      setServerError(getApiErrorMessage(err));
      setIsSubmitting(false);
    }
  }

  // ========================
  // Slide variants
  // ========================
  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit:  (dir: number) => ({ x: dir < 0 ? 60 : -60, opacity: 0 }),
  };
  const [direction, setDirection] = useState(1);

  function goNext() { setDirection(1); setStep((s) => s + 1); }
  function goPrev() { setDirection(-1); setStep((s) => s - 1); }

  // ========================
  // Render
  // ========================
  return (
    <div className="min-h-screen flex items-center justify-center p-4"
      style={{ background: "linear-gradient(135deg, #f5f3ff 0%, #ffffff 50%, #ecfdf5 100%)" }}
    >
      {/* BG decorations */}
      <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-20 blur-3xl" style={{ backgroundColor: "#7c3aed" }} />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ backgroundColor: "#10b981" }} />
      </div>

      <div className="w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 px-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #7c3aed, #6d28d9)" }}>
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base" style={{ color: "#18181b" }}>FinFlow</span>
          </div>
          {step > 0 && <StepIndicator current={step - 1} total={3} />}
        </div>

        {/* Card */}
        <div className="card-glass p-8 overflow-hidden relative">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              {/* ===== STEP 0: Welcome ===== */}
              {step === 0 && (
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl mb-5 shadow-lg"
                    style={{ background: "linear-gradient(135deg, #7c3aed, #6d28d9)" }}>
                    <Wallet className="w-10 h-10 text-white" />
                  </div>
                  <h1 className="text-2xl font-bold mb-2" style={{ color: "#18181b" }}>
                    Halo, {firstName}! 👋
                  </h1>
                  <p className="text-sm mb-6" style={{ color: "#71717a" }}>
                    Yuk mulai setup keuanganmu. <br />
                    Butuh kurang dari 1 menit aja.
                  </p>

                  {/* Steps preview */}
                  <div className="text-left space-y-3 mb-8 rounded-2xl p-4" style={{ backgroundColor: "#f5f3ff" }}>
                    {[
                      { icon: "💰", text: "Input pendapatan bulananmu" },
                      { icon: "📊", text: "Pilih metode budgeting" },
                      { icon: "✅", text: "Lihat rencana budget-mu" },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-lg w-7 text-center">{item.icon}</span>
                        <span className="text-sm font-medium" style={{ color: "#3f3f46" }}>{item.text}</span>
                        <ChevronRight className="ml-auto h-3.5 w-3.5" style={{ color: "#a1a1aa" }} />
                      </div>
                    ))}
                  </div>

                  <Button id="onboarding-start" fullWidth size="lg" onClick={goNext}
                    rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Mulai Setup
                  </Button>
                </div>
              )}

              {/* ===== STEP 1: Income ===== */}
              {step === 1 && (
                <div>
                  <div className="mb-6">
                    <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#7c3aed" }}>Langkah 1 dari 3</p>
                    <h2 className="text-xl font-bold mb-1" style={{ color: "#18181b" }}>Berapa pendapatan bulananmu?</h2>
                    <p className="text-sm" style={{ color: "#71717a" }}>Gaji, freelance, atau penghasilan apapun yang masuk per bulan.</p>
                  </div>

                  {/* Rupiah input */}
                  <div className="mb-5">
                    <div className="flex items-center rounded-2xl border-2 px-4 py-4 gap-2 transition-colors"
                      style={{ borderColor: income ? "#7c3aed" : "#e4e4e7", backgroundColor: "#fafafa" }}>
                      <span className="text-base font-semibold shrink-0" style={{ color: "#7c3aed" }}>Rp</span>
                      <input
                        id="onboarding-income"
                        type="text"
                        inputMode="numeric"
                        placeholder="0"
                        value={incomeDisplay}
                        onChange={(e) => handleIncomeInput(e.target.value)}
                        className="flex-1 bg-transparent outline-none text-xl font-bold text-right"
                        style={{ color: "#18181b" }}
                      />
                    </div>
                    {income > 0 && (
                      <p className="text-xs text-center mt-2" style={{ color: "#71717a" }}>
                        {formatRupiah(income)}
                      </p>
                    )}
                  </div>

                  {/* Preset buttons */}
                  <div className="flex flex-wrap gap-2 mb-8">
                    {INCOME_PRESETS.map((p) => (
                      <button
                        key={p.value}
                        onClick={() => { setIncome(p.value); setIncomeDisplay(displayRupiah(p.value)); }}
                        className="px-3 py-1.5 rounded-xl text-xs font-medium border transition-all"
                        style={{
                          borderColor: income === p.value ? "#7c3aed" : "#e4e4e7",
                          backgroundColor: income === p.value ? "#ede9fe" : "#ffffff",
                          color: income === p.value ? "#6d28d9" : "#71717a",
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-3">
                    <Button variant="secondary" size="md" onClick={goPrev} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                      Kembali
                    </Button>
                    <Button id="onboarding-income-next" fullWidth size="md"
                      disabled={income <= 0}
                      onClick={goNext}
                      rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Lanjut
                    </Button>
                  </div>
                </div>
              )}

              {/* ===== STEP 2: Budget Method ===== */}
              {step === 2 && (
                <div>
                  <div className="mb-6">
                    <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#7c3aed" }}>Langkah 2 dari 3</p>
                    <h2 className="text-xl font-bold mb-1" style={{ color: "#18181b" }}>Pilih metode budgeting</h2>
                    <p className="text-sm" style={{ color: "#71717a" }}>Metode ini menentukan bagaimana income-mu dibagi setiap bulan.</p>
                  </div>

                  <div className="space-y-3 mb-8">
                    {BUDGET_METHODS.map((method) => {
                      const isSelected = selectedMethod === method.id;
                      return (
                        <button
                          key={method.id}
                          id={`method-${method.id}`}
                          onClick={() => setSelectedMethod(method.id)}
                          className="w-full text-left rounded-2xl border-2 p-4 transition-all"
                          style={{
                            borderColor: isSelected ? "#7c3aed" : "#e4e4e7",
                            backgroundColor: isSelected ? "#f5f3ff" : "#ffffff",
                          }}
                        >
                          {/* Header */}
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-lg">{method.emoji}</span>
                                <span className="font-bold text-lg" style={{ color: "#18181b" }}>{method.label}</span>
                                {isSelected && (
                                  <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ backgroundColor: "#7c3aed" }}>
                                    <Check className="h-3 w-3 text-white" />
                                  </div>
                                )}
                              </div>
                              <p className="text-xs" style={{ color: "#71717a" }}>{method.description}</p>
                            </div>
                          </div>

                          {/* Tags */}
                          <div className="flex gap-1.5 mb-3">
                            {method.tags.map((tag) => (
                              <span key={tag} className="px-2 py-0.5 rounded-full text-xs font-medium"
                                style={{ backgroundColor: isSelected ? "#ede9fe" : "#f4f4f5", color: isSelected ? "#6d28d9" : "#71717a" }}>
                                {tag}
                              </span>
                            ))}
                          </div>

                          {/* Allocation bar */}
                          <AllocationBar categories={method.categories} />

                          {/* Percentage labels */}
                          <div className="flex mt-2 gap-2">
                            {method.categories.map((c) => (
                              <div key={c.label} className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                                <span className="text-xs" style={{ color: "#71717a" }}>{c.label} {c.pct}%</span>
                              </div>
                            ))}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex gap-3">
                    <Button variant="secondary" size="md" onClick={goPrev} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                      Kembali
                    </Button>
                    <Button id="onboarding-method-next" fullWidth size="md" onClick={goNext}
                      rightIcon={<ArrowRight className="h-4 w-4" />}>
                      Lanjut
                    </Button>
                  </div>
                </div>
              )}

              {/* ===== STEP 3: Summary ===== */}
              {step === 3 && (
                <div>
                  <div className="mb-6 text-center">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4 shadow-lg"
                      style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
                      <TrendingUp className="w-7 h-7 text-white" />
                    </div>
                    <h2 className="text-xl font-bold mb-1" style={{ color: "#18181b" }}>Ini rencana budget-mu! 🎯</h2>
                    <p className="text-sm" style={{ color: "#71717a" }}>Kamu bisa ubah ini kapan saja dari halaman Pengaturan.</p>
                  </div>

                  {/* Income summary */}
                  <div className="rounded-2xl p-4 mb-4" style={{ backgroundColor: "#f5f3ff" }}>
                    <p className="text-xs font-medium uppercase tracking-wide mb-1" style={{ color: "#7c3aed" }}>Pendapatan Bulanan</p>
                    <p className="text-2xl font-bold" style={{ color: "#18181b" }}>{formatRupiah(income)}</p>
                    <p className="text-xs mt-0.5" style={{ color: "#71717a" }}>Metode: {selectedConfig.label}</p>
                  </div>

                  {/* Category breakdown */}
                  <div className="space-y-2.5 mb-6">
                    {selectedConfig.categories.map((cat) => {
                      const amount = Math.round(income * cat.pct / 100);
                      return (
                        <div key={cat.label} className="flex items-center justify-between rounded-xl px-4 py-3"
                          style={{ backgroundColor: "#fafafa", border: "1px solid #f4f4f5" }}>
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                              style={{ backgroundColor: `${cat.color}20`, color: cat.color }}>
                              {cat.icon}
                            </div>
                            <div>
                              <p className="text-sm font-medium" style={{ color: "#18181b" }}>{cat.label}</p>
                              <p className="text-xs" style={{ color: "#71717a" }}>{cat.pct}% dari income</p>
                            </div>
                          </div>
                          <p className="text-sm font-bold" style={{ color: cat.color }}>{formatRupiah(amount)}</p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Server error */}
                  {serverError && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="rounded-xl px-4 py-3 text-sm mb-4"
                      style={{ backgroundColor: "#fff1f2", border: "1px solid #fecdd3", color: "#e11d48" }}
                      role="alert"
                    >
                      {serverError}
                    </motion.div>
                  )}

                  <div className="flex gap-3">
                    <Button variant="secondary" size="md" onClick={goPrev} leftIcon={<ArrowLeft className="h-4 w-4" />}>
                      Ubah
                    </Button>
                    <Button id="onboarding-submit" fullWidth size="lg"
                      isLoading={isSubmitting}
                      onClick={handleSubmit}
                      rightIcon={<Sparkles className="h-4 w-4" />}>
                      {isSubmitting ? "Menyimpan..." : "Mulai Kelola Keuangan!"}
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
