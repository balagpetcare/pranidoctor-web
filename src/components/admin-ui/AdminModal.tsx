"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

/** Larkon-style accessible modal dialog (Esc / backdrop to close). */
export function AdminModal({
  title,
  description,
  onClose,
  children,
  footer,
}: Readonly<{
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="pd-semen-backdrop-enter fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/45 p-4 sm:items-center"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        lang="bn"
        className="pd-semen-panel-enter w-full max-w-lg rounded-[var(--pd-admin-radius,0.75rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--pd-admin-border)] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--pd-admin-app-fg)]">{title}</h2>
            {description ? <p className="mt-1 text-sm text-[var(--pd-admin-muted)]">{description}</p> : null}
          </div>
          <button
            type="button"
            className="pd-larkon-icon-btn !h-8 !w-8"
            aria-label="বন্ধ করুন"
            onClick={onClose}
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="space-y-4 px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-[var(--pd-admin-border)] px-5 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
