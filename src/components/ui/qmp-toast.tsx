"use client";

import { toast } from "sonner";

export function showQMPToast(title: string, subtitle?: string) {
  toast.custom((t) => (
    <div
      onClick={() => toast.dismiss(t)}
      className="flex w-[min(92vw,360px)] cursor-pointer items-center gap-3 rounded-xl border border-[#e6e9f0] bg-white px-4 py-3 text-[#0f172a] shadow-lg dark:border-[#1f293d] dark:bg-[#111726] dark:text-[#e8ecf5]"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#5468f0] to-[#6d4ae0] text-sm font-bold text-white">
        Q
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold leading-tight">{title}</div>
        {subtitle && (
          <div className="truncate text-xs leading-tight text-[#667085] dark:text-[#8b95ab]">{subtitle}</div>
        )}
      </div>
      <span className="shrink-0 text-lg leading-none text-[#667085] dark:text-[#8b95ab]">×</span>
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
