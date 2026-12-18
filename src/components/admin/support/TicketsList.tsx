"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminGet, fmt } from "@/components/admin/portal/api";

import { btnClass, inputClass, priorityVariant, REQUESTER_TYPE, statusVariant, TICKET_CATEGORY, TICKET_PRIORITY, TICKET_STATUS, type Party } from "./support-shared";

type Row = {
  id: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  requesterType: string;
  requester: Party | null;
  assignee: { id: string; label: string } | null;
  escalatedToRole: string | null;
  slaDueAt: string | null;
  overdue: boolean;
  updatedAt: string;
};
type Page = { items: Row[]; total: number; page: number; limit: number };

type Filters = { status: string; priority: string; category: string; requesterType: string; assignee: string; escalated: boolean; overdue: boolean; q: string };

export function TicketsList({ initial }: { initial: Partial<Filters> }) {
  const [f, setF] = useState<Filters>({ status: "", priority: "", category: "", requesterType: "", assignee: "", escalated: false, overdue: false, q: "", ...initial });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(f)) if (v === true) p.set(k, "1"); else if (typeof v === "string" && v) p.set(k, v);
    p.set("page", String(page));
    try {
      setError(null);
      setData(await adminGet<Page>(`support/tickets?${p.toString()}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [f, page]);
  useEffect(() => {
    void load();
  }, [load]);

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => {
    setPage(1);
    setF((s) => ({ ...s, [k]: v }));
  };
  const sel = (k: "status" | "priority" | "category" | "requesterType", label: string, map: Record<string, string>) => (
    <label className="text-xs">
      {label}
      <select className={inputClass} value={f[k]} onChange={(e) => set(k, e.target.value)}>
        <option value="">সব</option>
        {Object.entries(map).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div className="space-y-4">
      <AdminFormSection title="ফিল্টার">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sel("status", "অবস্থা", TICKET_STATUS)}
          {sel("priority", "অগ্রাধিকার", TICKET_PRIORITY)}
          {sel("category", "ধরন", TICKET_CATEGORY)}
          {sel("requesterType", "কার কাছ থেকে", REQUESTER_TYPE)}
          <label className="text-xs">
            দায়িত্বপ্রাপ্ত
            <select className={inputClass} value={f.assignee} onChange={(e) => set("assignee", e.target.value)}>
              <option value="">সব</option>
              <option value="me">আমার</option>
              <option value="none">কেউ নয়</option>
            </select>
          </label>
          <label className="text-xs sm:col-span-2">
            বিষয় বা টিকেট আইডি
            <input className={inputClass} value={f.q} onChange={(e) => set("q", e.target.value)} maxLength={100} />
          </label>
          <div className="flex items-end gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.overdue} onChange={(e) => set("overdue", e.target.checked)} /> SLA পেরিয়েছে</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.escalated} onChange={(e) => set("escalated", e.target.checked)} /> অ্যাডমিনে পাঠানো</label>
          </div>
        </div>
      </AdminFormSection>
      <AdminToastNotice message={error} kind="error" />
      <AdminFormSection title={`টিকেট${data ? ` (${data.total})` : ""}`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="text-xs text-[var(--pd-admin-muted,#64748b)]">
              <tr><th className="py-2 pr-3">বিষয়</th><th className="pr-3">কার কাছ থেকে</th><th className="pr-3">অগ্রাধিকার</th><th className="pr-3">অবস্থা</th><th className="pr-3">দায়িত্বে</th><th>হালনাগাদ</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--pd-admin-border)]">
              {data?.items.map((t) => (
                <tr key={t.id} className="align-top">
                  <td className="max-w-[320px] break-words py-2 pr-3">
                    <Link className="font-medium text-[#1c6fd1] hover:underline" href={`/admin/support/tickets/${t.id}`}>{t.subject}</Link>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <AdminBadge variant="neutral">{TICKET_CATEGORY[t.category] ?? t.category}</AdminBadge>
                      {t.overdue ? <AdminBadge variant="danger">SLA পেরিয়েছে</AdminBadge> : null}
                      {t.escalatedToRole ? <AdminBadge variant="warning">অ্যাডমিনে পাঠানো</AdminBadge> : null}
                    </div>
                  </td>
                  <td className="pr-3">{t.requester ? <>{t.requester.label}<div className="text-xs text-[var(--pd-admin-muted,#64748b)]">{REQUESTER_TYPE[t.requesterType] ?? t.requesterType} · {t.requester.phone}</div></> : "—"}</td>
                  <td className="pr-3"><AdminBadge variant={priorityVariant(t.priority)}>{TICKET_PRIORITY[t.priority] ?? t.priority}</AdminBadge></td>
                  <td className="pr-3"><AdminBadge variant={statusVariant(t.status)}>{TICKET_STATUS[t.status] ?? t.status}</AdminBadge></td>
                  <td className="pr-3">{t.assignee?.label ?? "—"}</td>
                  <td className="whitespace-nowrap text-xs">{fmt(t.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && data.items.length === 0 ? <p className="py-4 text-sm text-[var(--pd-admin-muted,#64748b)]">কোনো টিকেট পাওয়া যায়নি।</p> : null}
        </div>
        <div className="flex items-center justify-between text-sm">
          <button className={btnClass} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>আগের</button>
          <span>{page} / {pages}</span>
          <button className={btnClass} disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>পরের</button>
        </div>
      </AdminFormSection>
    </div>
  );
}
