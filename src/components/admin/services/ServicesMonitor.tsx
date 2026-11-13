"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";

import { APPROVAL_LABEL, APPROVAL_VARIANT, KIND_LABEL, MODE_LABEL } from "./service-labels";

type Row = {
  id: string;
  kind: string;
  providerName: string;
  title: string;
  mode: string;
  priceBdt: number;
  durationMinutes: number | null;
  isCatalog: boolean;
  approval: "PENDING" | "APPROVED" | "REJECTED";
  isActive: boolean;
  adminHidden: boolean;
  hasPendingEdit: boolean;
  pendingImages: number;
  imageCount: number;
  coverUrl: string | null;
  ratingAvg: number;
  ratingCount: number;
  bookingCount: number;
};
type Data = {
  total: number;
  rows: Row[];
  summary: { all: number; pendingServices: number; pendingEdits: number; pendingImages: number };
};

const PAGE = 20;
const selectCls = "rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950";

export function ServicesMonitor() {
  const [kind, setKind] = useState("");
  const [approval, setApproval] = useState("");
  const [active, setActive] = useState("");
  const [attention, setAttention] = useState(false);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const p = new URLSearchParams({ limit: String(PAGE), offset: String(offset) });
    if (kind) p.set("kind", kind);
    if (approval) p.set("approval", approval);
    if (active) p.set("active", active);
    if (attention) p.set("attention", "1");
    if (query) p.set("q", query);
    try {
      setData(await readAdminJson<Data>(await adminFetch(`/api/admin/services?${p}`)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [kind, approval, active, attention, query, offset]);
  useEffect(() => {
    void load();
  }, [load]);

  const reset = (fn: () => void) => {
    fn();
    setOffset(0);
  };

  const s = data?.summary;
  const stat = (label: string, value: number | undefined, onClick?: () => void, hot?: boolean) => (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-lg border px-4 py-3 text-left",
        hot && (value ?? 0) > 0 ? "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30" : "border-zinc-200 dark:border-zinc-800",
      )}
    >
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="text-xl font-semibold">{value ?? "—"}</p>
    </button>
  );

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="সব সেবা"
        description="ডাক্তার, এআই (কৃত্রিম প্রজনন) কর্মী ও স্বাস্থ্যকর্মীদের সব সেবা এক জায়গায়। খুলে সম্পাদনা, ছবি অনুমোদন/বাতিল, বন্ধ বা মুছে ফেলা যাবে।"
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stat("মোট সেবা", s?.all, () => reset(() => setAttention(false)))}
        {stat("নতুন সেবা অনুমোদনের অপেক্ষায়", s?.pendingServices, () => reset(() => { setApproval("PENDING"); setAttention(false); }), true)}
        {stat("বিবরণ পরিবর্তন অপেক্ষমাণ", s?.pendingEdits, () => reset(() => setAttention(true)), true)}
        {stat("নতুন ছবি অপেক্ষমাণ", s?.pendingImages, () => reset(() => setAttention(true)), true)}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            reset(() => setQuery(q.trim()));
          }}
        >
          <input className={cn(selectCls, "w-56")} placeholder="সেবার নাম খুঁজুন…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="submit" className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">খুঁজুন</button>
        </form>
        <select className={selectCls} value={kind} onChange={(e) => reset(() => setKind(e.target.value))}>
          <option value="">সব সেবাদাতা</option>
          <option value="DOCTOR">ডাক্তার</option>
          <option value="AI_TECHNICIAN">এআই কর্মী</option>
          <option value="HEALTH_WORKER">স্বাস্থ্যকর্মী</option>
        </select>
        <select className={selectCls} value={approval} onChange={(e) => reset(() => setApproval(e.target.value))}>
          <option value="">সব অনুমোদন অবস্থা</option>
          <option value="PENDING">অপেক্ষায়</option>
          <option value="APPROVED">অনুমোদিত</option>
          <option value="REJECTED">প্রত্যাখ্যাত</option>
        </select>
        <select className={selectCls} value={active} onChange={(e) => reset(() => setActive(e.target.value))}>
          <option value="">চালু ও বন্ধ</option>
          <option value="1">শুধু চালু</option>
          <option value="0">বন্ধ / লুকানো</option>
        </select>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={attention} onChange={(e) => reset(() => setAttention(e.target.checked))} />
          পদক্ষেপ দরকার
        </label>
      </div>

      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!data && !error ? <AdminLoadingState message="লোড হচ্ছে…" /> : null}
      {data && data.rows.length === 0 ? <AdminEmptyState title="কোনো সেবা নেই" description="ফিল্টার বদলে দেখুন।" /> : null}
      {data && data.rows.length > 0 ? (
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {data.rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/services/${r.id}`} className="flex items-center gap-3 p-3 hover:bg-zinc-50 dark:hover:bg-zinc-900">
                {r.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.coverUrl} alt="" className="h-14 w-14 rounded-md object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-md bg-zinc-100 text-xs text-zinc-400 dark:bg-zinc-800">ছবি নেই</div>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-medium">{r.title}</p>
                  <p className="text-xs text-zinc-500">
                    {r.providerName} · {KIND_LABEL[r.kind] ?? r.kind} · {MODE_LABEL[r.mode] ?? r.mode}
                    {r.durationMinutes ? ` · ${r.durationMinutes} মিনিট` : ""}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <AdminBadge variant={APPROVAL_VARIANT[r.approval]}>{APPROVAL_LABEL[r.approval]}</AdminBadge>
                    {r.isCatalog ? <AdminBadge variant="info">ক্যাটালগ</AdminBadge> : <AdminBadge variant="neutral">কাস্টম</AdminBadge>}
                    {!r.isActive || r.adminHidden ? <AdminBadge variant="danger">{r.adminHidden ? "লুকানো" : "বন্ধ"}</AdminBadge> : null}
                    {r.hasPendingEdit ? <AdminBadge variant="warning">বিবরণ পরিবর্তন অপেক্ষমাণ</AdminBadge> : null}
                    {r.pendingImages > 0 ? <AdminBadge variant="warning">{r.pendingImages}টি ছবি অপেক্ষমাণ</AdminBadge> : null}
                  </div>
                </div>
                <div className="text-right text-sm">
                  <p className="font-semibold">{r.priceBdt} টাকা</p>
                  <p className="text-xs text-zinc-500">
                    {r.ratingCount > 0 ? `★ ${r.ratingAvg.toFixed(1)} (${r.ratingCount})` : "রেটিং নেই"} · বুকিং {r.bookingCount}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      {data && data.total > PAGE ? (
        <div className="flex items-center justify-between text-sm">
          <button type="button" disabled={offset === 0} className="rounded-md border px-3 py-1 disabled:opacity-40" onClick={() => setOffset(Math.max(0, offset - PAGE))}>← আগের</button>
          <span>
            {offset + 1}–{Math.min(offset + PAGE, data.total)} / {data.total}
          </span>
          <button type="button" disabled={offset + PAGE >= data.total} className="rounded-md border px-3 py-1 disabled:opacity-40" onClick={() => setOffset(offset + PAGE)}>পরের →</button>
        </div>
      ) : null}
    </div>
  );
}
