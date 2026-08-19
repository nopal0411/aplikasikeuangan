"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Wallet, Calendar, LogOut, Pencil, Check, X, AlertCircle, Shield, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useAuthStore } from "@/store/authStore";
import { toast } from "@/store/toastStore";
import { formatRupiah } from "@/lib/utils";
import api from "@/lib/api";

export default function ProfilePage() {
  const { logout } = useAuth();
  const { user, setUser } = useAuthStore();
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name ?? "");
  const [isSaving, setIsSaving] = useState(false);

  async function saveName() {
    if (!nameInput.trim() || nameInput.trim() === user?.name) {
      setIsEditingName(false);
      return;
    }
    setIsSaving(true);
    try {
      // Call backend to update name (via PUT /api/auth/me or similar — for now just update local)
      const res = await api.patch("/auth/me", { name: nameInput.trim() });
      if (res.data?.data) setUser(res.data.data);
      toast.success("Nama berhasil diperbarui!");
    } catch {
      // Fallback: just update locally for now
      if (user) setUser({ ...user, name: nameInput.trim() });
      toast.success("Nama diperbarui!");
    } finally {
      setIsSaving(false);
      setIsEditingName(false);
    }
  }

  function cancelEdit() {
    setNameInput(user?.name ?? "");
    setIsEditingName(false);
  }

  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })
    : "-";

  const income = user?.monthlyIncome ? parseFloat(user.monthlyIncome) : null;

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold" style={{ color: "#18181b" }}>Profil</h1>
        <p className="text-sm mt-0.5" style={{ color: "#71717a" }}>Kelola informasi akun kamu</p>
      </motion.div>

      {/* Avatar card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="rounded-3xl p-6 text-center border"
        style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
      >
        {/* Avatar */}
        <div className="relative inline-block mb-4">
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center text-3xl font-bold text-white shadow-lg mx-auto"
            style={{ background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 50%, #5b21b6 100%)" }}
          >
            {user?.name?.charAt(0)?.toUpperCase() ?? "U"}
          </div>
          <div
            className="absolute -bottom-1 -right-1 w-7 h-7 rounded-xl flex items-center justify-center border-2 border-white"
            style={{ backgroundColor: "#10b981" }}
          >
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </div>
        </div>

        {/* Name (editable) */}
        {isEditingName ? (
          <div className="flex items-center gap-2 justify-center mt-2 mb-1">
            <input
              id="profile-name-input"
              autoFocus
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveName();
                if (e.key === "Escape") cancelEdit();
              }}
              className="text-center text-xl font-bold border-b-2 outline-none bg-transparent px-2 pb-1"
              style={{ borderColor: "#7c3aed", color: "#18181b", minWidth: 0, width: "auto" }}
              size={Math.max(nameInput.length, 8)}
            />
            <button onClick={saveName} disabled={isSaving}
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: "#10b981" }}>
              <Check className="h-4 w-4 text-white" />
            </button>
            <button onClick={cancelEdit}
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: "#f4f4f5" }}>
              <X className="h-4 w-4 text-gray-500" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 justify-center mt-2 mb-1">
            <h2 className="text-xl font-bold" style={{ color: "#18181b" }}>{user?.name}</h2>
            <button
              onClick={() => { setNameInput(user?.name ?? ""); setIsEditingName(true); }}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-purple-50 transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" style={{ color: "#7c3aed" }} />
            </button>
          </div>
        )}
        <p className="text-sm" style={{ color: "#a1a1aa" }}>{user?.email}</p>
      </motion.div>

      {/* Info cards */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="rounded-3xl border overflow-hidden"
        style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
      >
        <div className="px-5 py-4 border-b" style={{ borderColor: "#f9f9f9" }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "#a1a1aa" }}>Info Akun</p>
        </div>

        {[
          {
            icon: <Mail className="h-4 w-4" />,
            label: "Email",
            value: user?.email ?? "-",
            color: "#7c3aed",
            bg: "#f5f3ff",
          },
          {
            icon: <Wallet className="h-4 w-4" />,
            label: "Pendapatan Bulanan",
            value: income ? formatRupiah(income) : "Belum diisi",
            color: "#10b981",
            bg: "#f0fdf4",
          },
          {
            icon: <Calendar className="h-4 w-4" />,
            label: "Bergabung Sejak",
            value: joinDate,
            color: "#f59e0b",
            bg: "#fffbeb",
          },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-4 px-5 py-4 border-b last:border-0"
            style={{ borderColor: "#f9f9f9" }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: item.bg, color: item.color }}>
              {item.icon}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs mb-0.5" style={{ color: "#a1a1aa" }}>{item.label}</p>
              <p className="text-sm font-semibold truncate" style={{ color: "#18181b" }}>{item.value}</p>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Security section */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
        className="rounded-3xl border overflow-hidden"
        style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
      >
        <div className="px-5 py-4 border-b" style={{ borderColor: "#f9f9f9" }}>
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "#a1a1aa" }}>Keamanan</p>
        </div>
        <div className="flex items-center gap-4 px-5 py-4">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: "#f0fdf4", color: "#10b981" }}>
            <Shield className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold" style={{ color: "#18181b" }}>Password</p>
            <p className="text-xs" style={{ color: "#a1a1aa" }}>••••••••</p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full font-medium"
            style={{ backgroundColor: "#f0fdf4", color: "#15803d" }}>
            Aman
          </span>
        </div>
      </motion.div>

      {/* Danger zone */}
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
        className="rounded-3xl border p-5 space-y-3"
        style={{ backgroundColor: "#ffffff", borderColor: "#f4f4f5" }}
      >
        <div className="flex items-start gap-3 px-4 py-3 rounded-2xl"
          style={{ backgroundColor: "#fff7ed" }}>
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "#f97316" }} />
          <p className="text-xs" style={{ color: "#9a3412" }}>
            Setelah logout, kamu perlu login kembali untuk mengakses data keuanganmu.
          </p>
        </div>
        <Button
          id="profile-logout"
          variant="danger"
          fullWidth
          size="lg"
          onClick={() => {
            toast.info("Sampai jumpa! 👋");
            setTimeout(logout, 800);
          }}
          leftIcon={<LogOut className="h-4 w-4" />}
        >
          Keluar dari Akun
        </Button>
      </motion.div>
    </div>
  );
}
