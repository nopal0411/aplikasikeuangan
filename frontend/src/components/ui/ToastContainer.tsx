"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from "lucide-react";
import { useToastStore, type ToastType } from "@/store/toastStore";

const CONFIG: Record<ToastType, { icon: React.ReactNode; bg: string; border: string; text: string; iconColor: string }> = {
  success: {
    icon: <CheckCircle2 className="h-5 w-5 shrink-0" />,
    bg: "#f0fdf4",
    border: "#bbf7d0",
    text: "#15803d",
    iconColor: "#22c55e",
  },
  error: {
    icon: <XCircle className="h-5 w-5 shrink-0" />,
    bg: "#fff1f2",
    border: "#fecdd3",
    text: "#be123c",
    iconColor: "#f43f5e",
  },
  info: {
    icon: <Info className="h-5 w-5 shrink-0" />,
    bg: "#f0f9ff",
    border: "#bae6fd",
    text: "#0369a1",
    iconColor: "#0ea5e9",
  },
  warning: {
    icon: <AlertTriangle className="h-5 w-5 shrink-0" />,
    bg: "#fffbeb",
    border: "#fde68a",
    text: "#a16207",
    iconColor: "#f59e0b",
  },
};

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 right-4 z-[200] flex flex-col gap-2 pointer-events-none"
      style={{ maxWidth: 360 }}
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const c = CONFIG[toast.type];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="flex items-start gap-3 rounded-2xl px-4 py-3 shadow-lg pointer-events-auto border"
              style={{ backgroundColor: c.bg, borderColor: c.border }}
            >
              <span style={{ color: c.iconColor }}>{c.icon}</span>
              <p className="text-sm font-medium flex-1" style={{ color: c.text }}>
                {toast.message}
              </p>
              <button
                onClick={() => dismiss(toast.id)}
                className="shrink-0 -mt-0.5 rounded-lg p-0.5 opacity-60 hover:opacity-100 transition-opacity"
                style={{ color: c.text }}
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
