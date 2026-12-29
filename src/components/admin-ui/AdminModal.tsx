"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { cn } from "@/lib/cn";

const SIZES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
} as const;

export type AdminModalProps = Readonly<{
  title: string;
  description?: string;
  /** Panel width. Forms with a permission grid want `lg` or `xl`. */
  size?: keyof typeof SIZES;
  /** Accessible name of the close button — pass the translated word, not the English default. */
  closeLabel?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}>;

/**
 * Larkon-style accessible modal dialog (Esc / backdrop to close).
 *
 * The body scrolls independently of the page, so a long form on a short screen keeps its header and its buttons on
 * screen — a modal whose submit button sits below the fold is a modal people close by mistake.
 *
 * The z-index is above the sticky top bar and its menus (up to 1060), which would otherwise cover the header.
 */
export function AdminModal({
  title,
  description,
  size = "md",
  closeLabel = "Close",
  onClose,
  children,
  footer,
}: AdminModalProps) {
  const headingId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // The page behind must not scroll while a dialog is open, or the backdrop drags the list underneath it.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  return (
    <div
      className="pd-semen-backdrop-enter fixed inset-0 z-[1090] flex items-start justify-center overflow-y-auto bg-black/45 p-4 sm:items-center"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className={cn(
          "pd-semen-panel-enter flex max-h-[calc(100dvh-2rem)] w-full flex-col rounded-[var(--pd-admin-radius,0.75rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] shadow-2xl focus:outline-none",
          SIZES[size],
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--pd-admin-border)] px-5 py-4">
          <div className="min-w-0">
            <h2 id={headingId} className="text-base font-semibold text-[var(--pd-admin-app-fg)]">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-[var(--pd-admin-muted)]">{description}</p>
            ) : null}
          </div>
          <button type="button" className="pd-larkon-icon-btn !h-8 !w-8" aria-label={closeLabel} onClick={onClose}>
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">{children}</div>
        {footer ? (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[var(--pd-admin-border)] px-5 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
