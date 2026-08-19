"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Receipt, PiggyBank, User, Sparkles,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";

const NAV_ITEMS = [
  { href: "/dashboard",    label: "Dashboard",  icon: LayoutDashboard },
  { href: "/transactions", label: "Transaksi",  icon: Receipt },
  { href: "/savings",      label: "Tabungan",   icon: PiggyBank },
  { href: "/profile",      label: "Profil",     icon: User },
];

function AppNav() {
  const pathname = usePathname();
  const { user } = useAuthStore();

  return (
    <>
      {/* ===== Desktop Sidebar ===== */}
      <aside
        className="hidden md:flex flex-col fixed left-0 top-0 h-full w-60 z-30 border-r"
        style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
      >
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 py-5 border-b" style={{ borderColor: "#f4f4f5" }}>
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: "linear-gradient(135deg, #7c3aed, #6d28d9)" }}
          >
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-base" style={{ color: "#18181b" }}>FinFlow</span>
        </div>

        {/* Nav links */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
                style={{
                  backgroundColor: isActive ? "#f5f3ff" : "transparent",
                  color: isActive ? "#7c3aed" : "#71717a",
                }}
              >
                <Icon style={{ width: 18, height: 18 }} className="shrink-0" />
                {label}
                {isActive && (
                  <span className="ml-auto w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "#7c3aed" }} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User avatar — click to profile */}
        <Link
          href="/profile"
          className="mx-3 mb-4 flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all hover:bg-gray-50"
        >
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0"
            style={{ background: "linear-gradient(135deg, #7c3aed, #6d28d9)" }}
          >
            {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate" style={{ color: "#18181b" }}>
              {user?.name ?? "User"}
            </p>
            <p className="text-xs truncate" style={{ color: "#a1a1aa" }}>
              {user?.email ?? ""}
            </p>
          </div>
        </Link>
      </aside>

      {/* ===== Mobile Bottom Nav ===== */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t px-2 pb-safe"
        style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
      >
        <div className="flex items-center justify-around py-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all"
              >
                <Icon
                  style={{
                    width: 22,
                    height: 22,
                    color: isActive ? "#7c3aed" : "#a1a1aa",
                  }}
                />
                <span
                  className="text-xs font-medium"
                  style={{ color: isActive ? "#7c3aed" : "#a1a1aa" }}
                >
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "#f9f8ff" }}>
      <AppNav />
      {/* Offset for desktop sidebar & mobile bottom nav */}
      <main className="md:pl-60 pb-24 md:pb-6 min-h-screen">
        {children}
      </main>
    </div>
  );
}
