"use client";

import { toast } from "sonner";

export function showQMPToast(title: string, subtitle?: string) {
  toast.custom((t) => (
    <div
      onClick={() => toast.dismiss(t)}
      className="flex w-[min(92vw,360px)] cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#0a0d1c]/95 px-4 py-3 text-[#f5f6fc] shadow-2xl backdrop-blur-xl"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#6065f0] to-[#7a5af8] text-sm font-bold text-white">
        Q
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[0.8125rem] font-semibold leading-tight">{title}</div>
        {subtitle && (
          <div className="truncate text-xs leading-tight text-[#959cbe]">{subtitle}</div>
        )}
      </div>
      <span className="shrink-0 text-lg leading-none text-[#959cbe]">×</span>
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
