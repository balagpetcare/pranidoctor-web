"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { adminGet, fmt } from "./api";

type Ev = { id: string; createdAt: string; actorUserId: string; actorRole: string; action: string; targetType: string; targetId: string | null; reason: string | null; ipAddress: string | null };

export function AdminAuditEvents() {
  const [items, setItems] = useState<Ev[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await adminGet<{ items: Ev[]; total: number }>(`audit-events?page=${page}${action ? `&action=${encodeURIComponent(action)}` : ""}`);
      setItems(r.items);
      setTotal(r.total);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [page, action]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-3">
      <input value={action} onChange={(e) => { setAction(e.target.value.trim()); setPage(1); }} placeholder="অ্যাকশন (যেমন GRANT_CREATE)" className="w-72 rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm" />
      <AdminToastNotice message={error} kind="error" />
      <table className="min-w-full text-left text-sm">
        <thead><tr className="text-[var(--pd-admin-muted)]"><th className="py-2 pr-3">সময়</th><th className="pr-3">অ্যাকশন</th><th className="pr-3">লক্ষ্য</th><th className="pr-3">কর্তা</th><th className="pr-3">কারণ</th><th>IP</th></tr></thead>
        <tbody>
          {items.map((e) => (
            <tr key={e.id} className="border-t border-[var(--pd-admin-border)]">
              <td className="py-2 pr-3">{fmt(e.createdAt)}</td>
              <td className="pr-3">{e.action}</td>
              <td className="pr-3">{e.targetType}{e.targetId ? ` · ${e.targetId.slice(0, 8)}` : ""}</td>
              <td className="pr-3">{e.actorRole} · {e.actorUserId.slice(0, 8)}</td>
              <td className="pr-3">{e.reason ?? "—"}</td>
              <td>{e.ipAddress ?? "—"}</td>
            </tr>
          ))}
          {items.length === 0 ? <tr><td colSpan={6} className="py-3 text-[var(--pd-admin-muted)]">কোনো ইভেন্ট নেই।</td></tr> : null}
        </tbody>
      </table>
      <div className="flex items-center gap-3 text-sm">
        <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="underline disabled:opacity-40">আগের</button>
        <span>{page} / {Math.max(1, Math.ceil(total / 50))}</span>
        <button type="button" disabled={page * 50 >= total} onClick={() => setPage(page + 1)} className="underline disabled:opacity-40">পরের</button>
      </div>
    </div>
  );
}
