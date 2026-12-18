"use client";

import { ArrowLeft, Phone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { JSON_HEADERS, LIST_HREF, fmt, fmtDate } from "./pd-shared";

type Status = "NEW" | "CONFIRMED" | "DELIVERED" | "CANCELLED";
type Order = {
  id: string;
  orderNo: string;
  productNameBn: string;
  packKg: number;
  quantity: number;
  unitPriceTk: number;
  totalTk: number;
  contactName: string;
  contactPhone: string;
  address: string;
  note: string | null;
  status: Status;
  adminNote: string | null;
  createdAt: string;
};
type Resp = { items: Order[]; counts: Partial<Record<Status, number>> };

const LABEL: Record<Status, string> = { NEW: "নতুন", CONFIRMED: "নিশ্চিত", DELIVERED: "পৌঁছেছে", CANCELLED: "বাতিল" };
const VARIANT: Record<Status, "warning" | "info" | "success" | "danger"> = { NEW: "warning", CONFIRMED: "info", DELIVERED: "success", CANCELLED: "danger" };
const NEXT: Record<Status, Status[]> = { NEW: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["DELIVERED", "CANCELLED"], DELIVERED: [], CANCELLED: [] };
const field = "rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";

/** Order requests from farmers (cash on delivery): call, confirm, mark delivered. */
export function PdOrdersAdmin() {
  const [status, setStatus] = useState<string>("");
  const [q, setQ] = useState("");
  const [data, setData] = useState<Resp | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (status) qs.set("status", status);
      if (q.trim()) qs.set("q", q.trim());
      setData(await readAdminJson<Resp>(await adminFetch(`/api/admin/pd-products/orders?${qs.toString()}`)));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, [status, q]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  async function move(o: Order, to: Status) {
    const note = await adminPrompt({ title: o.orderNo, message: `${LABEL[to]} করুন — নোট (ঐচ্ছিক)`, label: "নোট", confirmLabel: LABEL[to] });
    if (note === null) return;
    setBusy(true);
    try {
      await readAdminJson(await adminFetch("/api/admin/pd-products/orders", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ id: o.id, status: to, adminNote: note }) }));
      toast.success("হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error && !data) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;
  return (
    <div className="space-y-5" lang="bn">
      <AdminPageHeader
        title="অর্ডার অনুরোধ"
        description="খামারিরা অ্যাপ থেকে প্রাণী ডাক্তার পণ্যের যে অর্ডার দিয়েছে। ফোন করে নিশ্চিত করুন; দাম ক্যাশ অন ডেলিভারি। সর্বশেষ ২০০টি দেখানো হয়।"
        actions={
          <AdminActionButton href={LIST_HREF} variant="secondary">
            <ArrowLeft className="mr-1 inline size-4" aria-hidden />পণ্য তালিকা
          </AdminActionButton>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(Object.keys(LABEL) as Status[]).map((s) => (
          <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(status === s ? "" : s)} className={`rounded-xl border px-4 py-3 text-left ${status === s ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]"}`}>
            <div className="text-xs text-[var(--pd-admin-muted)]">{LABEL[s]}</div>
            <div className="text-2xl font-semibold tabular-nums">{fmt(data.counts[s] ?? 0)}</div>
          </button>
        ))}
      </div>
      <input className={`${field} w-full max-w-md`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="অর্ডার নম্বর, নাম, ফোন বা পণ্য দিয়ে খুঁজুন…" aria-label="খুঁজুন" />
      {data.items.length === 0 ? (
        <AdminEmptyState title="কোনো অর্ডার নেই" description="খামারি অ্যাপ থেকে অর্ডার দিলে এখানে আসবে।" />
      ) : (
        <ul className="space-y-3">
          {data.items.map((o) => (
            <li key={o.id} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{o.orderNo}</span>
                    <AdminBadge variant={VARIANT[o.status]}>{LABEL[o.status]}</AdminBadge>
                  </div>
                  <div className="text-xs text-[var(--pd-admin-muted)]">{fmtDate(o.createdAt)}</div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold tabular-nums">৳{fmt(o.totalTk)}</div>
                  <div className="text-xs text-[var(--pd-admin-muted)]">{fmt(o.quantity)} × {fmt(o.packKg, o.packKg % 1 ? 1 : 0)} কেজি × ৳{fmt(o.unitPriceTk)}</div>
                </div>
              </div>
              <div className="mt-2 font-medium">{o.productNameBn}</div>
              <div className="mt-1 grid gap-1 text-sm sm:grid-cols-2">
                <div>{o.contactName} · <a className="inline-flex items-center gap-1 text-[#ff6c2f] hover:underline" href={`tel:${o.contactPhone}`}><Phone className="size-3.5" aria-hidden />{o.contactPhone}</a></div>
                <div className="text-[var(--pd-admin-muted)]">{o.address}</div>
              </div>
              {o.note ? <p className="mt-1 text-sm">খামারির নোট: {o.note}</p> : null}
              {o.adminNote ? <p className="mt-1 text-sm text-[var(--pd-admin-muted)]">আমাদের নোট: {o.adminNote}</p> : null}
              {NEXT[o.status].length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {NEXT[o.status].map((to) => (
                    <AdminActionButton key={to} type="button" variant={to === "CANCELLED" ? "danger" : "primary"} disabled={busy} onClick={() => void move(o, to)}>{LABEL[to]} করুন</AdminActionButton>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
