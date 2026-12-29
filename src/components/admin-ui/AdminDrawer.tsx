"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

import { useAdminI18nOptional } from "@/lib/admin-i18n/AdminLanguageProvider";

/**
 * Larkon-style right-side drawer (details / form). Full width on mobile,
 * `size` wide from sm up. Esc and backdrop click close it.
 */
export function AdminDrawer({
  title,
  description,
  onClose,
  children,
  footer,
  size = "md",
}: Readonly<{
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}>) {
  const en = useAdminI18nOptional()?.lang === "en";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const width = size === "sm" ? "sm:max-w-sm" : size === "lg" ? "sm:max-w-2xl" : "sm:max-w-lg";

  return (
    <div
      className="fixed inset-0 z-[1090] flex justify-end bg-black/45"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`pd-larkon-drawer flex h-full w-full ${width} flex-col border-l border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] shadow-2xl`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--pd-admin-border)] px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-[var(--pd-admin-app-fg)]">{title}</h2>
            {description ? (
              <p className="mt-1 text-sm text-[var(--pd-admin-muted)]">{description}</p>
            ) : null}
          </div>
          <button type="button" className="pd-larkon-icon-btn !h-8 !w-8" aria-label={en ? "Close" : "বন্ধ করুন"} onClick={onClose}>
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--pd-admin-border)] px-5 py-3">
            {footer}
          </div>
        ) : null}
      </aside>
    </div>
  );
}
