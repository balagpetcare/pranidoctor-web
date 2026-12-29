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
import type { AdminDoctorListRow } from "@/types/admin-doctors";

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
  summary: { all: number; pendingServices: number; pendingEdits: number; pendingImages: number; noServiceDoctors?: number };
  noServiceDoctors?: { id: string; name: string }[];
};

const PAGE = 20;
const selectCls = "rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950";

type DoctorChoice = { id: string; name: string };

/** Search a doctor by name, phone, e-mail or licence number instead of pasting an ID. */
function DoctorFilter({ value, onPick }: { value: DoctorChoice | null; onPick: (doctor: DoctorChoice | null) => void }) {
  const [text, setText] = useState("");
  const [results, setResults] = useState<DoctorChoice[]>([]);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const term = text.trim();
    if (term.length < 2) {
      setResults([]);
      setFailed(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ limit: "8", offset: "0", q: term });
        const found = await readAdminJson<{ doctors: AdminDoctorListRow[] }>(await adminFetch(`/api/admin/doctors?${params}`));
        if (cancelled) return;
        setFailed(false);
        setResults(found.doctors.map((d) => ({ id: d.id, name: [d.displayName ?? "নামহীন ডাক্তার", d.user.phone ?? d.user.email].filter(Boolean).join(" · ") })));
      } catch {
        if (!cancelled) {
          setFailed(true);
          setResults([]);
        }
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text]);

  if (value) {
    return (
      <span className="inline-flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1.5 text-sm dark:border-emerald-800 dark:bg-emerald-950/30">
        {value.name}
        <button type="button" aria-label="ডাক্তার ফিল্টার সরান" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100" onClick={() => onPick(null)}>✕</button>
      </span>
    );
  }
  return (
    <div className="relative">
      <input
        className={cn(selectCls, "w-56")}
        placeholder="ডাক্তার খুঁজুন (নাম/ফোন/লাইসেন্স)"
        value={text}
        onChange={(e) => { setText(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && text.trim().length >= 2 ? (
        <ul className="absolute z-20 mt-1 max-h-60 w-72 overflow-auto rounded-md border border-zinc-200 bg-white text-sm shadow-lg dark:border-zinc-700 dark:bg-zinc-950">
          {failed ? <li className="px-3 py-2 text-red-600">খোঁজা যায়নি, আবার চেষ্টা করুন</li> : null}
          {!failed && results.length === 0 ? <li className="px-3 py-2 text-zinc-500">কোনো ডাক্তার পাওয়া যায়নি</li> : null}
          {results.map((d) => (
            <li key={d.id}>
              <button type="button" className="block w-full px-3 py-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-900" onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(d); setText(""); setOpen(false); }}>
                {d.name}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ServicesMonitor() {
  const [kind, setKind] = useState("");
  const [approval, setApproval] = useState("");
  const [active, setActive] = useState("");
  const [mode, setMode] = useState("");
  const [doctor, setDoctor] = useState<DoctorChoice | null>(null);
  const providerId = doctor?.id ?? "";
  const [species, setSpecies] = useState("");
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
    if (mode) p.set("mode", mode);
    if (providerId) p.set("providerId", providerId);
    if (species) p.set("species", species);
    if (attention) p.set("attention", "1");
    if (query) p.set("q", query);
    try {
      setData(await readAdminJson<Data>(await adminFetch(`/api/admin/services?${p}`)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [kind, approval, active, mode, providerId, species, attention, query, offset]);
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
        {stat("সেবা ছাড়া সক্রিয় ডাক্তার", s?.noServiceDoctors, undefined, true)}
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
          <option value="">চালু ও বন্ধ</option><option value="1">শুধু চালু</option><option value="0">বন্ধ / লুকানো</option>
        </select>
        <select className={selectCls} value={mode} onChange={(e) => reset(() => setMode(e.target.value))}>
          <option value="">সব মোড</option><option value="ONLINE_CONSULTATION">অনলাইন</option><option value="HOME_VISIT">হোম ভিজিট</option><option value="EMERGENCY_CALL">জরুরি কল</option>
        </select>
        <DoctorFilter value={doctor} onPick={(d) => reset(() => setDoctor(d))} />
        <input className={selectCls} placeholder="প্রাণী কোড" value={species} onChange={(e) => setSpecies(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") reset(() => setSpecies(e.currentTarget.value.trim())); }} />
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={attention} onChange={(e) => reset(() => setAttention(e.target.checked))} />
          পদক্ষেপ দরকার
        </label>
      </div>
      {data && (data.noServiceDoctors?.length ?? 0) > 0 ? (
        <section className="rounded-lg border border-amber-300 bg-amber-50 p-4 dark:bg-amber-950/30">
          <h2 className="font-semibold">সক্রিয় সেবা নেই এমন ডাক্তার ({data.noServiceDoctors!.length})</h2>
          <ul className="mt-2 grid gap-1 text-sm sm:grid-cols-2">{data.noServiceDoctors!.map((p) => <li key={p.id}>{p.name} <span className="text-zinc-500">({p.id})</span></li>)}</ul>
        </section>
      ) : null}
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
