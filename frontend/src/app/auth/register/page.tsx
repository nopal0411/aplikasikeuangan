"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { User, Mail, Lock, Sparkles, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";

// ================================================
// Zod Schema — validasi sisi frontend
// ================================================
const registerSchema = z
  .object({
    name: z
      .string()
      .min(1, "Nama tidak boleh kosong")
      .min(2, "Nama minimal 2 karakter")
      .max(100, "Nama terlalu panjang"),
    email: z
      .string()
      .min(1, "Email tidak boleh kosong")
      .email("Format email tidak valid"),
    password: z
      .string()
      .min(8, "Password minimal 8 karakter")
      .max(72, "Password terlalu panjang"),
    confirmPassword: z.string().min(1, "Konfirmasi password tidak boleh kosong"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password tidak cocok",
    path: ["confirmPassword"],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

// Password strength indicator — selalu render (min-height) agar tidak ada layout shift
function PasswordStrength({ password }: { password: string }) {
  const checks = [
    { label: "Minimal 8 karakter", pass: password.length >= 8 },
    { label: "Huruf besar", pass: /[A-Z]/.test(password) },
    { label: "Angka", pass: /\d/.test(password) },
  ];
  // Selalu render div, visibility hidden agar tidak terjadi layout shift
  return (
    <div
      className="mt-2 flex gap-3 transition-opacity duration-200"
      style={{ opacity: password ? 1 : 0, minHeight: "1.25rem" }}
      aria-hidden={!password}
    >
      {checks.map((c) => (
        <div key={c.label} className="flex items-center gap-1">
          <CheckCircle2
            style={{ color: c.pass ? "#10b981" : "#d4d4d8" }}
            className="h-3 w-3 transition-colors"
          />
          <span className="text-xs" style={{ color: c.pass ? "#059669" : "#a1a1aa" }}>
            {c.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// ================================================
// Page
// ================================================
export default function RegisterPage() {
  const { register: authRegister } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const passwordValue = watch("password", "");

  const onSubmit = async (data: RegisterFormData) => {
    setServerError(null);
    const error = await authRegister({
      name: data.name,
      email: data.email,
      password: data.password,
    });
    if (error) setServerError(error);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Card */}
      <div className="card-glass p-8">
        {/* Logo & Heading */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-primary mb-4 shadow-primary-glow">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-surface-900">
            Mulai kelola keuanganmu 🚀
          </h1>
          <p className="text-surface-500 text-sm mt-1.5">
            Gratis selamanya. Daftar dalam 30 detik.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          {/* Server error */}
          {serverError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="rounded-xl bg-danger-50 border border-danger-200 px-4 py-3 text-sm text-danger-600"
              role="alert"
            >
              {serverError}
            </motion.div>
          )}

          {/* Nama */}
          <Input
            id="register-name"
            label="Nama Lengkap"
            type="text"
            placeholder="Nama kamu"
            autoComplete="name"
            leftIcon={<User className="h-4 w-4" />}
            error={errors.name?.message}
            {...register("name")}
          />

          {/* Email */}
          <Input
            id="register-email"
            label="Email"
            type="email"
            placeholder="kamu@email.com"
            autoComplete="email"
            leftIcon={<Mail className="h-4 w-4" />}
            error={errors.email?.message}
            {...register("email")}
          />

          {/* Password */}
          <div>
            <Input
              id="register-password"
              label="Password"
              type="password"
              placeholder="Minimal 8 karakter"
              autoComplete="new-password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.password?.message}
              {...register("password")}
            />
            <PasswordStrength password={passwordValue} />
          </div>

          {/* Confirm Password */}
          <Input
            id="register-confirm-password"
            label="Konfirmasi Password"
            type="password"
            placeholder="Ulangi password"
            autoComplete="new-password"
            leftIcon={<Lock className="h-4 w-4" />}
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />

          {/* Submit */}
          <Button
            id="register-submit"
            type="submit"
            fullWidth
            size="lg"
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
            className="mt-2"
          >
            {isSubmitting ? "Membuat akun..." : "Buat Akun Gratis"}
          </Button>
        </form>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-surface-200" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white px-3 text-xs text-surface-400">
              Sudah punya akun?
            </span>
          </div>
        </div>

        {/* Login link */}
        <Link href="/auth/login">
          <Button variant="secondary" fullWidth size="md">
            Masuk ke akun lama
          </Button>
        </Link>
      </div>

      {/* Footer note */}
      <p className="text-center text-xs text-surface-400 mt-4">
        Dengan mendaftar, kamu menyetujui{" "}
        <span className="text-primary-600 cursor-pointer hover:underline">
          Syarat & Ketentuan
        </span>{" "}
        dan{" "}
        <span className="text-primary-600 cursor-pointer hover:underline">
          Kebijakan Privasi
        </span>{" "}
        FinFlow.
      </p>
    </motion.div>
  );
}
