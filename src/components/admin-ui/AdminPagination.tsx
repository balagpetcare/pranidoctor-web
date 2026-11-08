"use client";

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/cn";

import { bnNumber } from "@/components/admin/areas/area-api";

export const PAGE_SIZES = [30, 50, 100] as const;

function pageWindow(current: number, last: number): Array<number | "…"> {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
  const pages = new Set<number>([1, last, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= last - 2) [last - 1, last - 2, last - 3].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  const out: Array<number | "…"> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1]! > 1) out.push("…");
    out.push(p);
  });
  return out;
}

export function AdminPagination({
  page,
  pageSize,
  total,
  loading,
  onPage,
  onPageSize,
}: Readonly<{
  page: number;
  pageSize: number;
  total: number;
  loading?: boolean;
  onPage: (p: number) => void;
  onPageSize: (s: number) => void;
}>) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const [jump, setJump] = useState("");

  const btn = (disabled: boolean) =>
    cn("pd-area-page-btn", disabled && "pointer-events-none opacity-40");

  return (
    <nav
      aria-label="পেজিনেশন"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pd-admin-border)] px-4 py-3"
    >
      <p className="text-sm text-[var(--pd-admin-muted)]">
        {bnNumber(from)}–{bnNumber(to)} / মোট {bnNumber(total)}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className={btn(page <= 1 || !!loading)} onClick={() => onPage(1)} aria-label="প্রথম পাতা" disabled={page <= 1 || loading}>
          <ChevronsLeft className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={btn(page <= 1 || !!loading)} onClick={() => onPage(page - 1)} aria-label="আগের পাতা" disabled={page <= 1 || loading}>
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        {pageWindow(page, last).map((p, i) =>
          p === "…" ? (
            <span key={`gap-${i}`} className="px-1 text-[var(--pd-admin-muted)]">…</span>
          ) : (
            <button
              key={p}
              type="button"
              className={cn("pd-area-page-btn", p === page && "pd-area-page-btn--active")}
              aria-current={p === page ? "page" : undefined}
              disabled={loading}
              onClick={() => onPage(p)}
            >
              {bnNumber(p)}
            </button>
          ),
        )}
        <button type="button" className={btn(page >= last || !!loading)} onClick={() => onPage(page + 1)} aria-label="পরের পাতা" disabled={page >= last || loading}>
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={btn(page >= last || !!loading)} onClick={() => onPage(last)} aria-label="শেষ পাতা" disabled={page >= last || loading}>
          <ChevronsRight className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <form
          className="flex items-center gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            const n = Number.parseInt(jump, 10);
            if (Number.isFinite(n)) onPage(Math.min(Math.max(n, 1), last));
            setJump("");
          }}
        >
          <label className="text-[var(--pd-admin-muted)]" htmlFor="pd-area-jump">পাতা</label>
          <input
            id="pd-area-jump"
            inputMode="numeric"
            value={jump}
            onChange={(e) => setJump(e.target.value.replace(/\D/g, ""))}
            placeholder={`১–${bnNumber(last)}`}
            className="w-16 rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-center text-sm"
          />
        </form>
        <label className="flex items-center gap-1.5 text-[var(--pd-admin-muted)]">
          প্রতি পাতায়
          <select
            value={pageSize}
            onChange={(e) => onPageSize(Number(e.target.value))}
            className="rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-2 py-1 text-sm text-[var(--pd-admin-app-fg)]"
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>{bnNumber(s)}</option>
            ))}
          </select>
        </label>
      </div>
    </nav>
  );
}
