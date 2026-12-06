"use client";

import { toast } from "sonner";

export function showQMPToast(title: string, subtitle?: string) {
  toast.custom((t) => (
    <div
      onClick={() => toast.dismiss(t)}
      className="flex items-center gap-3 w- max-w- cursor-pointer rounded-xl bg-[#667eea] text-white shadow-2xl shadow-[#667eea]/40 px-4 py-3 border border-white/20"
    >
      <div className="w-10 h-10 shrink-0 rounded-full bg-white text-[#667eea] flex items-center justify-center font-bold text-xl">
        Q
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold leading-tight truncate">{title}</div>
        {subtitle && (
          <div className="text-xs text-white/80 leading-tight truncate">{subtitle}</div>
        )}
      </div>
      <span className="shrink-0 text-white/70 text-lg leading-none">×</span>
    </div>
  ), { duration: 3500, position: "top-center" });
}

// Convenience helpers
export const qmpToast = {
  success: (title: string, subtitle?: string) => showQMPToast(title, subtitle),
  signedIn: () => showQMPToast("Signed in!", "Welcome back to QMP"),
  signedOut: () => showQMPToast("Signed out", "See you soon"),
  saved: (what = "Changes saved") => showQMPToast(what, "Your work is safe"),
  error: (title: string) => showQMPToast(title, "Something went wrong"),
};