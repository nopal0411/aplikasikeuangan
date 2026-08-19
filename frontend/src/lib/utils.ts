import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Utility untuk menggabungkan Tailwind class dengan aman.
 * Menghindari konflik class (misal: px-2 + px-4 → px-4)
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format angka ke format Rupiah Indonesia.
 * Contoh: 1500000 → "Rp 1.500.000"
 * @param amount - Angka yang akan diformat (bisa number atau string dari Decimal)
 * @param showSign - Tampilkan tanda +/- untuk transaksi
 */
export function formatRupiah(
  amount: number | string,
  showSign: boolean = false
): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;

  if (isNaN(num)) return "Rp 0";

  const formatted = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(num));

  if (showSign) {
    return num >= 0 ? `+${formatted}` : `-${formatted}`;
  }

  return formatted;
}

/**
 * Format angka ke format singkat.
 * Contoh: 1500000 → "1,5 Jt" | 2500000000 → "2,5 M"
 */
export function formatRupiahShort(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;

  if (isNaN(num)) return "Rp 0";

  if (num >= 1_000_000_000) {
    return `Rp ${(num / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  }
  if (num >= 1_000_000) {
    return `Rp ${(num / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} Jt`;
  }
  if (num >= 1_000) {
    return `Rp ${(num / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} Rb`;
  }

  return formatRupiah(num);
}

/**
 * Parse string Rupiah kembali ke number.
 * Contoh: "Rp 1.500.000" → 1500000
 */
export function parseRupiah(rupiahString: string): number {
  return parseFloat(rupiahString.replace(/[^\d,]/g, "").replace(",", ".")) || 0;
}

/**
 * Hitung persentase progress (capped 0–100).
 * Contoh: getProgress(750000, 1500000) → 50
 */
export function getProgress(current: number | string, total: number | string): number {
  const curr = typeof current === "string" ? parseFloat(current) : current;
  const tot = typeof total === "string" ? parseFloat(total) : total;

  if (isNaN(curr) || isNaN(tot) || tot === 0) return 0;

  return Math.min(Math.round((curr / tot) * 100), 100);
}

/**
 * Tentukan warna progress bar berdasarkan persentase.
 * < 75%  → primary (violet)
 * 75–90% → warning (amber)
 * > 90%  → danger (rose)
 */
export function getProgressColor(percentage: number): {
  bar: string;
  text: string;
  bg: string;
} {
  if (percentage >= 90) {
    return {
      bar: "bg-danger-500",
      text: "text-danger-600",
      bg: "bg-danger-50",
    };
  }
  if (percentage >= 75) {
    return {
      bar: "bg-warning-500",
      text: "text-warning-600",
      bg: "bg-warning-50",
    };
  }
  return {
    bar: "bg-primary-500",
    text: "text-primary-600",
    bg: "bg-primary-50",
  };
}

/**
 * Kalkulasi estimasi bulan untuk mencapai savings goal.
 * @param targetAmount - Nominal target
 * @param monthlyContribution - Setoran per bulan
 * @returns Jumlah bulan (dibulatkan ke atas)
 */
export function calcMonthsToGoal(
  targetAmount: number,
  monthlyContribution: number
): number {
  if (monthlyContribution <= 0) return Infinity;
  return Math.ceil(targetAmount / monthlyContribution);
}

/**
 * Kalkulasi nominal setoran per bulan dari target dan deadline.
 * @param targetAmount - Nominal target
 * @param currentAmount - Nominal sudah terkumpul
 * @param monthsLeft - Sisa bulan hingga deadline
 * @returns Nominal setoran per bulan yang dibutuhkan
 */
export function calcRequiredMonthlyContribution(
  targetAmount: number,
  currentAmount: number,
  monthsLeft: number
): number {
  if (monthsLeft <= 0) return targetAmount - currentAmount;
  return Math.ceil((targetAmount - currentAmount) / monthsLeft);
}

/**
 * Persentase alokasi per saving mode (dari income bulanan).
 */
export const SAVING_MODE_PERCENTAGES = {
  santai: 0.1,    // ~10%
  menengah: 0.2,  // ~20%
  extreme: 0.375, // ~37.5% (tengah dari 35–40%)
} as const;

export type SavingMode = keyof typeof SAVING_MODE_PERCENTAGES;

/**
 * Hitung monthly contribution berdasarkan mode dan income.
 */
export function calcContributionByMode(
  income: number,
  mode: SavingMode
): number {
  return Math.floor(income * SAVING_MODE_PERCENTAGES[mode]);
}

/**
 * Rekomendasi mode berdasarkan required contribution vs income.
 */
export function recommendSavingMode(
  requiredContribution: number,
  income: number
): { mode: SavingMode; warning: string | null } {
  const ratio = requiredContribution / income;

  if (ratio <= SAVING_MODE_PERCENTAGES.santai) {
    return { mode: "santai", warning: null };
  }
  if (ratio <= SAVING_MODE_PERCENTAGES.menengah) {
    return { mode: "menengah", warning: null };
  }
  if (ratio <= SAVING_MODE_PERCENTAGES.extreme) {
    return { mode: "extreme", warning: null };
  }

  // Melebihi mode extreme
  return {
    mode: "extreme",
    warning: `Setoran yang dibutuhkan (${Math.round(ratio * 100)}% income) melebihi mode Extreme. Pertimbangkan untuk memperpanjang deadline.`,
  };
}

/**
 * Format jumlah bulan ke string yang ramah.
 * Contoh: 1 → "1 bulan", 14 → "1 tahun 2 bulan"
 */
export function formatMonthsDuration(months: number): string {
  if (!isFinite(months) || months <= 0) return "—";
  if (months < 12) return `${months} bulan`;

  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (remainingMonths === 0) return `${years} tahun`;
  return `${years} tahun ${remainingMonths} bulan`;
}

/**
 * Format tanggal ke string bahasa Indonesia.
 * Contoh: new Date("2024-01-15") → "15 Januari 2024"
 */
export function formatDateID(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Format tanggal ke format pendek.
 * Contoh: "15 Jan 2024"
 */
export function formatDateShort(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Hitung milestone yang sudah dicapai untuk savings goal.
 * @returns Array milestone yang sudah tercapai (25, 50, 75, 100)
 */
export function getAchievedMilestones(progress: number): number[] {
  const milestones = [25, 50, 75, 100];
  return milestones.filter((m) => progress >= m);
}

/**
 * Capitalize huruf pertama.
 */
export function capitalize(str: string): string {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Truncate teks panjang dengan ellipsis.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength)}...`;
}
