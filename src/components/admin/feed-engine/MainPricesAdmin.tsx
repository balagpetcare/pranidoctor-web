"use client";

import { CircleDollarSign, ExternalLink, Pencil, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { adminToast as toast } from "@/lib/admin/toast";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination, PAGE_SIZES } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { JSON_HEADERS, KLASS_BN, LIST_HREF, useIngredients } from "./ingredient-shared";

type PriceRow = { ingredientCode: string; regionKey: string; priceBdtPerKg: number; confirmedAt: string };
type Line = { code: string; region: string; price: number | null; confirmedAt: string | null };
type PdProductRow = { code: string; nameBn: string; nameEn: string; kind: "FIXED_DOSE" | "GAP_FILL"; defaultPriceTkPerKg: number; priceBdtPerKg: number | null; confirmedAt: string | null };

const input = "w-full rounded-lg border border-[var(--pd-admin-border)] bg-transparent px-3 py-2 text-sm";
const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]"}`;
const STALE_MS = 45 * 86_400_000;
const bnDate = (iso: string) => new Date(iso).toLocaleString("bn-BD");

export function MainPricesAdmin() {
  const router = useRouter();
  const ing = useIngredients();
  const [prices, setPrices] = useState<PriceRow[] | null>(null);
  const [pdProducts, setPdProducts] = useState<PdProductRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [region, setRegion] = useState("");
  const [price, setPrice] = useState("");
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [quick, setQuick] = useState<"" | "noprice" | "stale">("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const formRef = useRef<HTMLDivElement>(null);
  const [now] = useState(() => Date.now());

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await readAdminJson<{ items: PriceRow[]; pdProducts?: PdProductRow[] }>(await adminFetch("/api/admin/feed-engine/prices"));
      setPrices(r.items);
      setPdProducts(r.pdProducts ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const meta = useMemo(() => new Map((ing.rows ?? []).map((r) => [r.code, r])), [ing.rows]);
  const lines = useMemo<Line[]>(() => {
    const have = new Set((prices ?? []).map((p) => p.ingredientCode));
    const priced: Line[] = (prices ?? []).map((p) => ({ code: p.ingredientCode, region: p.regionKey, price: p.priceBdtPerKg, confirmedAt: p.confirmedAt }));
    const missing: Line[] = (ing.rows ?? []).filter((r) => !have.has(r.code)).map((r) => ({ code: r.code, region: "", price: null, confirmedAt: null }));
    return [...missing, ...priced].sort((a, b) => a.code.localeCompare(b.code) || a.region.localeCompare(b.region));
  }, [prices, ing.rows]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return lines.filter((l) => {
      const m = meta.get(l.code);
      if (t && !`${l.code} ${m?.nameBn ?? ""} ${m?.nameEn ?? ""}`.toLowerCase().includes(t)) return false;
      if (quick === "noprice" && l.price !== null) return false;
      if (quick === "stale" && !(l.confirmedAt && now - new Date(l.confirmedAt).getTime() > STALE_MS)) return false;
      return true;
    });
  }, [lines, meta, q, quick, now]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await readAdminJson(
        await adminFetch("/api/admin/feed-engine/prices", {
          method: "PUT",
          headers: JSON_HEADERS,
          body: JSON.stringify({ ingredientCode: code.trim(), regionKey: region.trim() || undefined, price: Number(price) }),
        }),
      );
      toast.success("মূল দাম সংরক্ষিত হয়েছে (লগে রেকর্ড হয়েছে)");
      setPrice("");
      await load();
      await ing.reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "সংরক্ষণ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  const err = error ?? ing.error;
  if (err) return <AdminErrorState message={err} onRetry={() => { void load(); void ing.reload(); }} />;
  if (!prices || !ing.rows) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const stale = lines.filter((l) => l.confirmedAt && now - new Date(l.confirmedAt).getTime() > STALE_MS).length;
  const noPrice = lines.filter((l) => l.price === null).length;
  const lastPage = Math.max(1, Math.ceil(list.length / pageSize));
  const cur = Math.min(page, lastPage);
  const pageRows = list.slice((cur - 1) * pageSize, cur * pageSize);
  const filtersOn = !!(q || quick);
  const reset = () => { setQ(""); setQuick(""); setPage(1); };
  const edit = (l: Line) => {
    setCode(l.code);
    setRegion(l.region);
    setPrice(l.price === null ? "" : String(l.price));
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="মূল দাম তালিকা"
        description="শুধু এই তালিকার দামই রেশন হিসাবে ব্যবহার হয়। অঞ্চল ফাঁকা = সারা দেশ। কৃষক নিজের দাম দিলে শুধু তার নিজের হিসাবে প্রযোজ্য; সবার জন্য বদলাতে হলে অনুমোদিত প্রস্তাব লাগবে।"
        actions={<AdminActionButton variant="secondary" href={LIST_HREF}>খাদ্য উপাদান ও সীমা</AdminActionButton>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <AdminStatCard title="দামসহ উপাদান" titleEn="Priced" value={bnNumber(prices.length)} description="সারা দেশ ও অঞ্চলভিত্তিক মিলিয়ে" icon={CircleDollarSign} tone="green" />
        <AdminStatCard title="দাম নেই" titleEn="No price" value={bnNumber(noPrice)} description="দাম না থাকলে কৃষককে নিজের দাম দিতে হয়" icon={CircleDollarSign} tone="yellow" />
        <AdminStatCard title="দাম পুরোনো (৪৫ দিনের বেশি)" titleEn="Stale" value={bnNumber(stale)} description="নতুন করে নিশ্চিত করুন" icon={CircleDollarSign} tone="orange" />
      </div>

      <div ref={formRef}>
        <AdminFormSection title="দাম নির্ধারণ / বদল" description="তালিকার পেন্সিল আইকনে ক্লিক করলে ঘরগুলো নিজে থেকে ভরে যায়।">
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-5">
            <label className="text-xs font-medium text-[var(--pd-admin-muted)] sm:col-span-2">
              উপাদান
              <input className={input} list="pd-ingredient-codes" placeholder="নাম বা কোড লিখুন/বাছুন" value={code} onChange={(e) => setCode(e.target.value)} required />
              <datalist id="pd-ingredient-codes">
                {ing.rows.map((r) => (
                  <option key={r.code} value={r.code}>{r.nameBn}</option>
                ))}
              </datalist>
            </label>
            <label className="text-xs font-medium text-[var(--pd-admin-muted)]">
              অঞ্চল (ঐচ্ছিক)
              <input className={input} placeholder="ফাঁকা = সারা দেশ" value={region} onChange={(e) => setRegion(e.target.value)} />
            </label>
            <label className="text-xs font-medium text-[var(--pd-admin-muted)]">
              ৳/কেজি
              <input className={input} type="number" step="0.01" min="0" value={price} onChange={(e) => setPrice(e.target.value)} required />
            </label>
            <div className="self-end">
              <AdminActionButton type="submit" disabled={busy}>সংরক্ষণ</AdminActionButton>
            </div>
          </form>
          {code && meta.get(code) ? <p className="mt-2 text-xs text-[var(--pd-admin-muted)]">{meta.get(code)?.nameBn}</p> : null}
        </AdminFormSection>
      </div>

      {pdProducts.length > 0 ? (
        <AdminFormSection title="প্রাণী ডাক্তার পণ্য" description="ফ্যাটেনিং গুরু ও দুধ মাস্টার নির্দিষ্ট মাত্রায় রেশনে যায়; ক্যালসিয়াম মাস্টার দুধেল গাভীর Ca/P ঘাটতি অনুযায়ী ইঞ্জিন নিজে ঠিক করে। দাম না বসালে নিচের ডিফল্ট দাম ধরা হয় (কৃষককে 'আনুমানিক' দেখায়)।">
          <div className="grid gap-3 sm:grid-cols-3">
            {pdProducts.map((p) => (
              <div key={p.code} className="rounded-xl border border-[var(--pd-admin-border)] p-4">
                <div className="font-semibold">{p.nameBn}</div>
                <div className="text-xs text-[var(--pd-admin-muted)]">{p.code} · {p.kind === "FIXED_DOSE" ? "নির্দিষ্ট মাত্রা" : "ঘাটতি অনুযায়ী"}</div>
                <div className="mt-2 text-sm">
                  {p.priceBdtPerKg === null ? (
                    <span>ডিফল্ট দাম <b>{bnNumber(p.defaultPriceTkPerKg)}</b> ৳/কেজি <AdminBadge variant="danger">নিশ্চিত নয়</AdminBadge></span>
                  ) : (
                    <span>দাম <b>{bnNumber(p.priceBdtPerKg)}</b> ৳/কেজি{p.confirmedAt ? ` · ${bnDate(p.confirmedAt)}` : ""}</span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <AdminActionButton variant="secondary" onClick={() => edit({ code: p.code, region: "", price: p.priceBdtPerKg ?? p.defaultPriceTkPerKg, confirmedAt: p.confirmedAt })}>দাম বদলান</AdminActionButton>
                  <AdminActionButton variant="secondary" href={`/admin/pd-products/${encodeURIComponent(p.code)}`}>বিস্তারিত ও সম্পাদনা</AdminActionButton>
                </div>
              </div>
            ))}
          </div>
        </AdminFormSection>
      ) : null}

      <AdminFormSection title="দামের তালিকা">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[16rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
              <input className={`${input} pl-9`} placeholder="নাম বা কোড দিয়ে খুঁজুন…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <button type="button" className={chip(quick === "noprice")} onClick={() => { setQuick(quick === "noprice" ? "" : "noprice"); setPage(1); }}>দাম নেই ({bnNumber(noPrice)})</button>
            <button type="button" className={chip(quick === "stale")} onClick={() => { setQuick(quick === "stale" ? "" : "stale"); setPage(1); }}>দাম পুরোনো ({bnNumber(stale)})</button>
            {filtersOn ? <button type="button" className="text-xs text-[#ff6c2f] underline" onClick={reset}>ফিল্টার মুছুন</button> : null}
            <span className="ml-auto text-xs text-[var(--pd-admin-muted)]">{bnNumber(list.length)}টি</span>
          </div>

          {list.length === 0 ? (
            <AdminEmptyState title="কিছু পাওয়া যায়নি" description="ফিল্টার বদলান।" icon={CircleDollarSign} action={filtersOn ? <AdminActionButton variant="secondary" onClick={reset}>ফিল্টার মুছুন</AdminActionButton> : undefined} />
          ) : (
            <AdminTable
              headers={["উপাদান", "শ্রেণি", "অঞ্চল", "৳/কেজি", "নিশ্চিত হয়েছে", "অ্যাকশন"]}
              rows={pageRows.map((l) => {
                const m = meta.get(l.code);
                const old = l.confirmedAt ? now - new Date(l.confirmedAt).getTime() > STALE_MS : false;
                return [
                  <div key="n">
                    <div className="font-semibold">{m?.nameBn ?? l.code}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{l.code}</div>
                  </div>,
                  m ? <AdminBadge key="k" variant="neutral">{KLASS_BN[m.effectiveKlass] ?? m.effectiveKlass}</AdminBadge> : "—",
                  l.region || "সারা দেশ",
                  l.price === null ? <AdminBadge key="p" variant="danger">দাম নেই</AdminBadge> : <span key="p" className="font-medium">{l.price}</span>,
                  l.confirmedAt ? (
                    <span key="d" className={old ? "text-amber-700" : ""}>
                      {bnDate(l.confirmedAt)}
                      {old ? " (পুরোনো)" : ""}
                    </span>
                  ) : (
                    "—"
                  ),
                  <AdminRowActions key="a">
                    <AdminIconButton icon={Pencil} label="দাম বদলান" tone="primary" onClick={() => edit(l)} />
                    <AdminIconButton icon={ExternalLink} label="উপাদান সম্পাদনা পেজ" tone="info" onClick={() => router.push(`${LIST_HREF}/${encodeURIComponent(l.code)}`)} />
                  </AdminRowActions>,
                ];
              })}
            />
          )}
          {list.length > 0 ? <AdminPagination page={cur} pageSize={pageSize} total={list.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} /> : null}
        </div>
      </AdminFormSection>
    </div>
  );
}
