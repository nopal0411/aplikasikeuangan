"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Mail, Lock, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";

// ================================================
// Zod Schema — validasi sisi frontend
// ================================================
const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email tidak boleh kosong")
    .email("Format email tidak valid"),
  password: z.string().min(1, "Password tidak boleh kosong"),
});

type LoginFormData = z.infer<typeof loginSchema>;

// ================================================
// Page
// ================================================
export default function LoginPage() {
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setServerError(null);
    const error = await login(data);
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
            Selamat datang kembali 👋
          </h1>
          <p className="text-surface-500 text-sm mt-1.5">
            Masuk ke FinFlow dan cek keuanganmu hari ini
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

          {/* Email */}
          <Input
            id="login-email"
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
              id="login-password"
              label="Password"
              type="password"
              placeholder="Masukkan password"
              autoComplete="current-password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.password?.message}
              {...register("password")}
            />
            <div className="text-right mt-1.5">
              <Link
                href="/auth/forgot-password"
                className="text-xs text-primary-600 hover:text-primary-700 font-medium transition-colors"
              >
                Lupa password?
              </Link>
            </div>
          </div>

          {/* Submit */}
          <Button
            id="login-submit"
            type="submit"
            fullWidth
            size="lg"
            isLoading={isSubmitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
            className="mt-2"
          >
            {isSubmitting ? "Masuk..." : "Masuk"}
          </Button>
        </form>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-surface-200" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-white px-3 text-xs text-surface-400">
              Belum punya akun?
            </span>
          </div>
        </div>

        {/* Register link */}
        <Link href="/auth/register">
          <Button variant="secondary" fullWidth size="md">
            Daftar gratis sekarang ✨
          </Button>
        </Link>
      </div>

      {/* Footer note */}
      <p className="text-center text-xs text-surface-400 mt-4">
        Dengan masuk, kamu menyetujui{" "}
        <span className="text-primary-600 cursor-pointer hover:underline">
          Syarat & Ketentuan
        </span>{" "}
        FinFlow.
      </p>
    </motion.div>
  );
}
