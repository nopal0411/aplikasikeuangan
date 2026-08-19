import type { Metadata, Viewport } from "next";
import { Inter, Poppins } from "next/font/google";
import "./globals.css";
import { ToastContainer } from "@/components/ui/ToastContainer";

// Google Fonts — Poppins sebagai display font, Inter sebagai body
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

// SEO Metadata
export const metadata: Metadata = {
  title: {
    default: "FinFlow — Kelola Keuangan, Raih Impianmu",
    template: "%s | FinFlow",
  },
  description:
    "FinFlow membantu Gen Z mengatur pemasukan, mencatat pengeluaran, dan menabung untuk impian dengan cara yang simpel, visual, dan menyenangkan.",
  keywords: [
    "manajemen keuangan",
    "budgeting",
    "tabungan",
    "gen z",
    "aplikasi keuangan",
    "50 30 20",
    "savings goal",
  ],
  authors: [{ name: "FinFlow Team" }],
  creator: "FinFlow",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "https://finflow.app",
    title: "FinFlow — Kelola Keuangan, Raih Impianmu",
    description:
      "Aplikasi manajemen keuangan pribadi untuk Gen Z. Simpel, visual, dan otomatis.",
    siteName: "FinFlow",
  },
  robots: {
    index: true,
    follow: true,
  },
};

// Mobile-first viewport
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#7c3aed",
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="id" className={`${poppins.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-surface-50 antialiased">
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}
