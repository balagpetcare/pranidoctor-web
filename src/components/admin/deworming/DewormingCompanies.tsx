"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useMemo, useState } from "react";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import { apiSend, inputCls, smallBtn, useApi, useFlash } from "./api";

type Company = {
  id: string; companyCode: string; nameBn: string; nameEn: string; licenseNumber: string | null; websiteUrl: string | null;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION"; isVerified: boolean; dewormProductCount: number; vaccineProductCount: number;
};
type Data = { companies: Company[]; roles: { isFinalApprover: boolean; canManageReviewers: boolean } };
type Filter = "PENDING" | "ACTIVE" | "ALL";
const STATUS_BN: Record<Company["status"], string> = { ACTIVE: "সক্রিয়", INACTIVE: "নিষ্ক্রিয়", SUSPENDED: "স্থগিত", PENDING_VERIFICATION: "যাচাই বাকি" };

/** Select many imported companies and verify them together. Final approver / super admin only. */
export function DewormingCompanies() {
  const [filter, setFilter] = useState<Filter>("PENDING");
  const [search, setSearch] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [note, setNote] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const q = useApi<Data>(`/verification/companies?status=${filter}${search.trim() ? `&search=${encodeURIComponent(search.trim())}` : ""}`);
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const list = useMemo(() => q.data?.companies ?? [], [q.data]);
  const allSelected = list.length > 0 && list.every((c) => sel.has(c.id));
  const canAct = q.data?.roles.canManageReviewers ?? false;
  const chosen = useMemo(() => list.filter((c) => sel.has(c.id)), [list, sel]);

  if (q.error) return <AdminErrorState message={q.error} onRetry={() => void q.reload()} />;
  if (!q.data) return <AdminLoadingState />;

  function toggleAll() { setSel(allSelected ? new Set() : new Set(list.map((c) => c.id))); }
  function toggle(id: string) { const n = new Set(sel); if (n.has(id)) n.delete(id); else n.add(id); setSel(n); }
  function act(action: "VERIFY" | "DEACTIVATE") {
    void run(async () => {
      const r = await apiSend<{ requested: number; done: number; failed: { id: string; message: string }[] }>("/verification/companies", "POST", { ids: chosen.map((c) => c.id), action, ...(note.trim() ? { note: note.trim() } : {}) });
      setResult(`${bnNumber(r.done)}/${bnNumber(r.requested)}টি সম্পন্ন।${r.failed.length ? " বাদ: " + r.failed.slice(0, 5).map((f) => f.message).join("; ") : ""}`);
    }, "", async () => { setSel(new Set()); setNote(""); await q.reload(); });
  }
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-medium ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)]"}`;

  return (
    <div className="space-y-4">
      <AdminPageHeader title="কোম্পানি যাচাই" description="আমদানি করা কোম্পানিগুলো বেছে একসাথে যাচাই করুন। যাচাই হলে সক্রিয় হয় এবং প্রোডাক্টে বাছাই করা যায়।" />
      {!canAct ? <AdminToastNotice kind="warning" message="কোম্পানি যাচাই করতে পারবেন কেবল চূড়ান্ত অনুমোদক বা সুপার অ্যাডমিন।" /> : null}
      <div className="flex flex-wrap items-center gap-2">
        {(["PENDING", "ACTIVE", "ALL"] as const).map((f) => <button key={f} type="button" className={chip(filter === f)} onClick={() => { setFilter(f); setSel(new Set()); }}>{f === "PENDING" ? "যাচাই বাকি" : f === "ACTIVE" ? "সক্রিয়" : "সব"}</button>)}
        <input className={`${inputCls} max-w-xs`} placeholder="নাম বা কোড খুঁজুন" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />
      <AdminToastNotice message={result} kind="info" onDismiss={() => setResult(null)} />
      {chosen.length > 0 && canAct ? (
        <div className="space-y-2 rounded-xl border border-[var(--pd-admin-border)] p-3">
          <p className="text-sm font-medium">{bnNumber(chosen.length)}টি নির্বাচিত</p>
          <input className={inputCls} placeholder="নোট (ঐচ্ছিক) — যেমন: DGDA তালিকার সাথে মিলিয়েছি" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button className={smallBtn} disabled={busy} onClick={() => act("VERIFY")}>সব যাচাই করুন (সক্রিয়)</button>
            <button className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700 disabled:opacity-50" disabled={busy} onClick={() => act("DEACTIVATE")}>সব নিষ্ক্রিয় করুন</button>
          </div>
        </div>
      ) : null}
      {list.length === 0 ? <AdminEmptyState title="কোনো কোম্পানি নেই" /> : (
        <div className="overflow-x-auto rounded-xl border border-[var(--pd-admin-border)]">
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-[var(--pd-admin-muted)]"><th className="p-2"><input type="checkbox" aria-label="সব বাছুন" checked={allSelected} onChange={toggleAll} disabled={!canAct} /></th><th className="p-2">কোম্পানি</th><th className="p-2">অবস্থা</th><th className="p-2">প্রোডাক্ট</th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-t border-[var(--pd-admin-border)]">
                  <td className="p-2"><input type="checkbox" aria-label={c.nameEn} checked={sel.has(c.id)} onChange={() => toggle(c.id)} disabled={!canAct} /></td>
                  <td className="p-2"><div className="font-medium">{c.nameEn}</div><div className="text-xs text-[var(--pd-admin-muted)]">{c.nameBn} • {c.companyCode}{c.licenseNumber ? ` • লাইসেন্স ${c.licenseNumber}` : ""}</div></td>
                  <td className="p-2 text-xs">{STATUS_BN[c.status]}{c.isVerified ? " • যাচাইকৃত" : ""}</td>
                  <td className="p-2 text-xs">কৃমিনাশক {bnNumber(c.dewormProductCount)} • ভ্যাকসিন {bnNumber(c.vaccineProductCount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
