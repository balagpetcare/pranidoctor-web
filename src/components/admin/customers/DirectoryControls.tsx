"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const PAGE_SIZES = [30, 50, 100];
export const DEFAULT_PAGE_SIZE = String(PAGE_SIZES[0]);

type CursorPage = { next: string | null; prev: string | null; total: { count: number; more: boolean } };

/** Previous / next for lists that page by cursor. `onGo` receives the address parameters to change. */
export function CursorPager({ page, loading, pageNo, limit, onGo }: Readonly<{ page: CursorPage; loading: boolean; pageNo: number; limit: string; onGo: (change: Record<string, string>) => void }>) {
  const { pick, n } = useAdminI18n();
  return (
    <nav aria-label={pick("পেজ বদল", "Pages")} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pd-admin-border)] px-5 py-3 text-sm">
      <p className="text-[var(--pd-admin-muted)]">
        {pick("ফলাফল", "Results")}: <span className="font-medium text-[var(--pd-admin-app-fg)]">{n(page.total.count)}{page.total.more ? "+" : ""}</span>
      </p>
      <div className="flex items-center gap-2">
        <AdminActionButton type="button" variant="secondary" disabled={loading || !page.prev} onClick={() => onGo({ before: page.prev ?? "", after: "", page: pageNo > 2 ? String(pageNo - 1) : "" })}>
          <ChevronLeft className="size-4" aria-hidden />
          {pick("আগের", "Previous")}
        </AdminActionButton>
        <span className="px-2 tabular-nums">{pick("পাতা", "Page")} {n(page.prev ? pageNo : 1)}</span>
        <AdminActionButton type="button" variant="secondary" disabled={loading || !page.next} onClick={() => onGo({ after: page.next ?? "", before: "", page: String(pageNo + 1) })}>
          {pick("পরের", "Next")}
          <ChevronRight className="size-4" aria-hidden />
        </AdminActionButton>
      </div>
      <label className="flex items-center gap-2 text-[var(--pd-admin-muted)]">
        {pick("প্রতি পাতায়", "Per page")}
        <select className={adminInputClass("w-auto")} value={limit} onChange={(e) => onGo({ limit: e.target.value })}>
          {PAGE_SIZES.map((s) => <option key={s} value={s}>{n(s)}</option>)}
        </select>
      </label>
    </nav>
  );
}

/** Applies on Enter or the button, not on every key: each search is a database query. */
export function SearchBox({ applied, placeholder, onApply }: Readonly<{ applied: string; placeholder: string; onApply: (q: string) => void }>) {
  const { pick } = useAdminI18n();
  const [text, setText] = useState(applied);
  const short = text.trim().length > 0 && Array.from(text.trim()).length < 3;
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (!short) onApply(text.trim());
      }}
    >
      <label className={adminLabelClass("space-y-1.5")}>
        <span className="block">{pick("খুঁজুন", "Search")}</span>
        <span className="flex gap-2">
          <input type="search" className={adminInputClass()} value={text} maxLength={80} onChange={(e) => setText(e.target.value)} placeholder={placeholder} />
          <AdminActionButton type="submit" disabled={short} aria-label={pick("খুঁজুন", "Search")}>
            <Search className="size-4" aria-hidden />
          </AdminActionButton>
        </span>
      </label>
      {short ? <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">{pick("কমপক্ষে ৩ অক্ষর লিখুন", "Type at least 3 characters")}</p> : null}
    </form>
  );
}
