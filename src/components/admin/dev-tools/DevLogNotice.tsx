"use client";

import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/cn";

export type DevLogNoticeTone = "danger" | "warning" | "info";

const TONES: Record<DevLogNoticeTone, string> = {
  danger: "border-[#ef5f5f]/40 bg-[#ef5f5f]/10 text-[#b91c1c] dark:text-red-200",
  warning: "border-[#f9b931]/50 bg-[#f9b931]/12 text-[#92660a] dark:text-amber-200",
  info: "border-[#1c84ee]/40 bg-[#1c84ee]/10 text-[#1c6fd1] dark:text-sky-200",
};

/** Inline, non-transient notice for the developer tool surfaces (toasts disappear; a broken channel must not). */
export function DevLogNotice({
  tone,
  icon: Icon,
  title,
  description,
  action,
  className,
}: Readonly<{
  tone: DevLogNoticeTone;
  icon: LucideIcon;
  title: string;
  description?: string | null;
  action?: React.ReactNode;
  className?: string;
}>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 rounded-[var(--pd-admin-radius)] border p-4",
        TONES[tone],
        className,
      )}
      role={tone === "danger" ? "alert" : "status"}
    >
      <div className="flex min-w-0 items-start gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          {description ? <p className="mt-1 text-xs leading-relaxed opacity-90">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
