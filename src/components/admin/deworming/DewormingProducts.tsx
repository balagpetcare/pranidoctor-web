"use client";

import { AlertTriangle, BadgeCheck, Download, Eye, Package, Pencil, Plus, Power, Search, ShieldCheck, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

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

import { BulkPricesModal, currentMrp, packText } from "./DewormingPacksPrices";
import { StatusBadge, apiSend, dateOnly, inputCls, smallBtn, useApi, useFlash, type DewormCatalog } from "./api";
import { reviewHref } from "./verification-shared";
import { USE_CATS, completeness, expiryState, missingRequired, useCatName, type Product } from "./product-shared";

type SortKey = "name" | "company" | "status" | "gaps";
export const LIST = "/admin/deworming/products";

export function DewormingProducts() {
  const prods = useApi<{ products: Product[] }>("/products");
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, setMsg, busy, run } = useFlash();
  const router = useRouter();

  const [q, setQ] = useState("");
  const [ver, setVer] = useState("");
  const [use, setUse] = useState("");
  const [tgt, setTgt] = useState("");
  const [comp, setComp] = useState("");
  const [quick, setQuick] = useState<"" | "incomplete" | "nopack" | "noprice" | "inactive" | "expiring">("");
  const [sort, setSort] = useState<SortKey>("name");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [bulk, setBulk] = useState(false);

  const open = (id: string | null) => router.push(id ? `${LIST}/${id}` : `${LIST}/new`);
  const targetName = useMemo(() => new Map((cat.data?.targets ?? []).map((t) => [t.code, t.nameBn])), [cat.data]);
  const animal = useMemo(() => new Set((cat.data?.groups ?? []).filter((g) => g.unit === "ANIMAL").map((g) => g.code)), [cat.data]);
  const all = prods.data?.products ?? [];
  const companies = useMemo(() => {
    const m = new Map<string, string>();
    all.forEach((p) => { if (p.company) m.set(p.company.id, p.company.nameBn || p.company.nameEn); });
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [all]);

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    const out = all.filter((p) => {
      const hit = !t || [p.brandNameBn, p.brandNameEn, p.genericNameBn, p.genericNameEn, p.code, p.registrationNumber ?? "", p.company?.nameBn ?? "", p.company?.nameEn ?? ""].some((x) => x.toLowerCase().includes(t));
      if (!hit) return false;
      if (ver && p.verification !== ver) return false;
      if (use && !(p.useCategories ?? []).includes(use)) return false;
      if (tgt && !p.targetCodes.includes(tgt)) return false;
      if (comp && p.company?.id !== comp) return false;
      if (quick === "incomplete" && missingRequired(p, animal).length === 0) return false;
      if (quick === "nopack" && (p.packs ?? []).length > 0) return false;
      if (quick === "noprice" && (p.packs ?? []).some((k) => k.prices.length > 0)) return false;
      if (quick === "inactive" && p.isActive) return false;
      if (quick === "expiring" && !["soon", "expired"].includes(expiryState(p))) return false;
      return true;
    });
    const cmp: Record<SortKey, (a: Product, b: Product) => number> = {
      name: (a, b) => a.brandNameEn.localeCompare(b.brandNameEn),
      company: (a, b) => (a.company?.nameEn ?? "~").localeCompare(b.company?.nameEn ?? "~") || a.brandNameEn.localeCompare(b.brandNameEn),
      status: (a, b) => a.verification.localeCompare(b.verification) || a.brandNameEn.localeCompare(b.brandNameEn),
      gaps: (a, b) => completeness(a, animal) - completeness(b, animal),
    };
    return out.sort(cmp[sort]);
  }, [all, q, ver, use, tgt, comp, quick, sort, animal]);

  if (prods.error || cat.error) return <AdminErrorState message={(prods.error ?? cat.error) as string} onRetry={() => { void prods.reload(); void cat.reload(); }} />;
  if (!prods.data || !cat.data) return <AdminLoadingState />;

  const lastPage = Math.max(1, Math.ceil(list.length / pageSize));
  const cur = Math.min(page, lastPage);
  const pageRows = list.slice((cur - 1) * pageSize, cur * pageSize);
  const selected = all.filter((p) => sel.has(p.id));
  const allOnPage = pageRows.length > 0 && pageRows.every((p) => sel.has(p.id));
  const counts = {
    total: all.length,
    verified: all.filter((p) => p.verification === "VERIFIED").length,
    withPrice: all.filter((p) => (p.packs ?? []).some((k) => k.prices.length > 0)).length,
    incomplete: all.filter((p) => missingRequired(p, animal).length > 0).length,
    expiring: all.filter((p) => ["soon", "expired"].includes(expiryState(p))).length,
  };
  const filtersOn = !!(q || ver || use || tgt || comp || quick);
  const resetFilters = () => { setQ(""); setVer(""); setUse(""); setTgt(""); setComp(""); setQuick(""); setPage(1); };
  const pct = counts.total ? Math.round((counts.verified / counts.total) * 100) : 0;
  const reload = async () => { await prods.reload(); };

  const toggleSel = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const togglePage = () => setSel((s) => { const n = new Set(s); if (allOnPage) pageRows.forEach((p) => n.delete(p.id)); else pageRows.forEach((p) => n.add(p.id)); return n; });
  const setActive = (p: Product, isActive: boolean) => apiSend(`/products/${p.id}/active`, "POST", { isActive });
  /** Publish = active AND verified (only verified products ever reach doctors). Unpublish = inactive. */
  function bulkActive(on: boolean) {
    const eligible = on ? selected.filter((p) => p.verification === "VERIFIED") : selected;
    const skipped = selected.length - eligible.length;
    const t = eligible.filter((p) => p.isActive !== on);
    if (t.length === 0) { setMsg(skipped ? `${bnNumber(skipped)}টি যাচাইকৃত নয় — আগে ভেরিফিকেশন সেন্টার থেকে যাচাই করুন।` : "কিছু বদলানোর নেই।"); return; }
    void run(async () => { for (const p of t) await setActive(p, on); }, `${bnNumber(t.length)}টি ${on ? "প্রকাশিত" : "অপ্রকাশিত"} হয়েছে${skipped ? ` (${bnNumber(skipped)}টি অযাচাইকৃত বলে বাদ)` : ""}`, async () => { await reload(); setSel(new Set()); });
  }

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const head = ["code", "brand_en", "brand_bn", "generic_en", "company", "form", "strength", "species", "targets", "groups", "packs", "current_mrp_bdt", "pregnancy", "lactation", "verification", "active", "reg_no", "reg_expiry"];
    const rows = list.map((p) => [p.code, p.brandNameEn, p.brandNameBn, p.genericNameEn, p.company?.nameEn ?? "", p.dosageForm ?? "", p.strengthText ?? "", (p.useCategories ?? []).join("|"), p.targetCodes.join("|"), p.groupCodes.join("|"), (p.packs ?? []).map(packText).join(" | "), (p.packs ?? []).map((k) => currentMrp(k.prices)?.amountBdt ?? "").join("|"), p.pregnancyPolicy, p.lactationPolicy, p.verification, p.isActive ? "yes" : "no", p.registrationNumber ?? "", dateOnly(p.registrationExpiry)].map((x) => esc(String(x))).join(","));
    const blob = new Blob(["﻿" + [head.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `deworm-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]"}`;
  const toggleQuick = (k: typeof quick) => { setQuick(quick === k ? "" : k); setPage(1); };
  const reproBadge = (label: string, v: string) => <AdminBadge variant={v === "ALLOWED" ? "success" : v === "UNKNOWN" ? "neutral" : v === "DEFER" ? "warning" : "danger"}>{label}: {v === "ALLOWED" ? "ঠিক" : v === "DEFER" ? "স্থগিত" : v === "CONTRAINDICATED" ? "নিষিদ্ধ" : "ঠিক হয়নি"}</AdminBadge>;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="কৃমিনাশকের প্রোডাক্ট"
        description="লেবেলের মাত্রা, অপেক্ষার সময় (withdrawal), গর্ভাবস্থা/দুগ্ধকালের নীতি, প্যাক ও দাম এখানেই থাকে — রুল বা কোডে নয়। শুধু যাচাইকৃত, সক্রিয়, মেয়াদ বহাল ও ওই কৃমির ধরন-গ্রুপের জন্য নিবন্ধিত প্রোডাক্ট ডাক্তারকে দেখানো হয়; মালিকের কাছে প্রোডাক্ট তালিকা যায় না। দাম আনুমানিক এবং সাজেশনের ক্রম বদলায় না।"
        actions={
          <div className="flex flex-wrap gap-2">
            <AdminActionButton variant="secondary" onClick={() => setBulk(true)}><Upload className="mr-1 inline size-4" aria-hidden />বাল্ক দাম</AdminActionButton>
            <AdminActionButton variant="secondary" onClick={exportCsv}><Download className="mr-1 inline size-4" aria-hidden />CSV</AdminActionButton>
            <AdminActionButton onClick={() => open(null)}><Plus className="mr-1 inline size-4" aria-hidden />নতুন প্রোডাক্ট</AdminActionButton>
          </div>
        }
      />
      {msg ? (
        <div className="flex items-start justify-between gap-3 rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900" role="status">
          <span>{msg}</span>
          <button type="button" aria-label="বন্ধ" onClick={() => setMsg(null)}><X className="size-4" aria-hidden /></button>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title="মোট প্রোডাক্ট" titleEn="Products" value={bnNumber(counts.total)} description={`${bnNumber(companies.length)}টি কোম্পানি`} icon={Package} tone="orange" />
        <AdminStatCard title="যাচাইকৃত" titleEn="Verified" value={bnNumber(counts.verified)} description={`${bnNumber(pct)}% যাচাই সম্পন্ন`} icon={BadgeCheck} tone="green" />
        <AdminStatCard title="দামসহ" titleEn="Priced" value={bnNumber(counts.withPrice)} description={`${bnNumber(counts.total - counts.withPrice)}টির দাম নেই`} icon={Package} tone="purple" />
        <AdminStatCard title="তথ্য অসম্পূর্ণ" titleEn="Incomplete" value={bnNumber(counts.incomplete)} description={counts.expiring ? `${bnNumber(counts.expiring)}টির মেয়াদ শেষ/শীঘ্রই শেষ` : "যাচাইয়ের আগে পূরণ লাগবে"} icon={AlertTriangle} tone="yellow" />
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" title={`যাচাই ${pct}%`}><div className="h-full bg-[#22c55e]" style={{ width: `${pct}%` }} /></div>

      <AdminFormSection title="প্রোডাক্ট তালিকা" description="কোম্পানির তথ্য কোম্পানি রেজিস্ট্রি থেকে আসে। সম্পাদনা বা যাচাইয়ের জন্য প্রোডাক্টের নামে ক্লিক করে আলাদা পেজ খুলুন।">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[16rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
              <input className={`${inputCls} pl-9`} placeholder="ব্র্যান্ড, জেনেরিক, কোম্পানি, কোড বা রেজিস্ট্রেশন নম্বর…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <select className={`${inputCls} max-w-[10rem]`} value={ver} onChange={(e) => { setVer(e.target.value); setPage(1); }}><option value="">সব অবস্থা</option><option value="VERIFIED">যাচাইকৃত</option><option value="UNVERIFIED">অযাচাইকৃত</option><option value="WITHDRAWN">প্রত্যাহার</option></select>
            <select className={`${inputCls} max-w-[11rem]`} value={comp} onChange={(e) => { setComp(e.target.value); setPage(1); }}><option value="">সব কোম্পানি</option>{companies.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
            <select className={`${inputCls} max-w-[11rem]`} value={use} onChange={(e) => { setUse(e.target.value); setPage(1); }}><option value="">সব প্রজাতি</option>{USE_CATS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}</select>
            <select className={`${inputCls} max-w-[11rem]`} value={tgt} onChange={(e) => { setTgt(e.target.value); setPage(1); }}><option value="">সব কৃমির ধরন</option>{cat.data.targets.map((t) => <option key={t.code} value={t.code}>{t.nameBn}</option>)}</select>
            <select className={`${inputCls} max-w-[10rem]`} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="সাজান"><option value="name">নাম অনুযায়ী</option><option value="company">কোম্পানি অনুযায়ী</option><option value="status">অবস্থা অনুযায়ী</option><option value="gaps">অসম্পূর্ণ আগে</option></select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={chip(quick === "incomplete")} onClick={() => toggleQuick("incomplete")}>অসম্পূর্ণ ({bnNumber(counts.incomplete)})</button>
            <button type="button" className={chip(quick === "nopack")} onClick={() => toggleQuick("nopack")}>প্যাক নেই</button>
            <button type="button" className={chip(quick === "noprice")} onClick={() => toggleQuick("noprice")}>দাম নেই</button>
            <button type="button" className={chip(quick === "expiring")} onClick={() => toggleQuick("expiring")}>মেয়াদ শেষ/শীঘ্রই ({bnNumber(counts.expiring)})</button>
            <button type="button" className={chip(quick === "inactive")} onClick={() => toggleQuick("inactive")}>নিষ্ক্রিয়</button>
            {filtersOn ? <button type="button" className="text-xs text-[#ff6c2f] underline" onClick={resetFilters}>ফিল্টার মুছুন</button> : null}
            <span className="ml-auto text-xs text-[var(--pd-admin-muted)]">{bnNumber(list.length)}টি পাওয়া গেছে</span>
          </div>

          {selected.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#ff6c2f]/40 bg-[#fff7f2] px-3 py-2 text-sm dark:bg-zinc-900">
              <strong>{bnNumber(selected.length)}টি বাছাই</strong>
              <button className={smallBtn} disabled={busy} onClick={() => bulkActive(true)}>প্রকাশ করুন</button>
              <button className={smallBtn} disabled={busy} onClick={() => bulkActive(false)}>অপ্রকাশ করুন</button>
              <button className="ml-auto text-xs underline" onClick={() => setSel(new Set())}>বাছাই মুছুন</button>
            </div>
          ) : null}

          {list.length === 0 ? (
            <AdminEmptyState title={all.length === 0 ? "এখনো কোনো প্রোডাক্ট নেই" : "ফিল্টারের সাথে মিলে এমন প্রোডাক্ট নেই"} description={all.length === 0 ? "“নতুন প্রোডাক্ট” দিয়ে শুরু করুন বা npm run db:import:deworm-products চালান।" : "ফিল্টার বদলান বা মুছে ফেলুন।"} icon={Package} action={filtersOn ? <AdminActionButton variant="secondary" onClick={resetFilters}>ফিল্টার মুছুন</AdminActionButton> : undefined} />
          ) : (
            <AdminTable
              headers={[<input key="all" type="checkbox" aria-label="এই পাতার সব বাছুন" checked={allOnPage} onChange={togglePage} />, "প্রোডাক্ট", "কোম্পানি", "ফর্ম ও প্রজাতি", "প্যাক ও দাম", "অবস্থা", "সম্পূর্ণতা", "অ্যাকশন"]}
              rows={pageRows.map((p) => {
                const miss = missingRequired(p, animal);
                const pc = completeness(p, animal);
                const ex = expiryState(p);
                const packs = p.packs ?? [];
                return [
                  <input key="c" type="checkbox" aria-label={`${p.brandNameBn} বাছুন`} checked={sel.has(p.id)} onChange={() => toggleSel(p.id)} />,
                  <button key="n" type="button" className="text-left" onClick={() => open(p.id)}>
                    <div className="font-semibold hover:text-[#ff6c2f]">{p.brandNameEn}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{p.genericNameBn}{p.strengthText ? ` • ${p.strengthText}` : ""}</div>
                  </button>,
                  p.company?.nameBn || p.company?.nameEn || <span className="text-amber-700">নির্বাচিত নয়</span>,
                  <div key="d" className="max-w-xs space-y-1">
                    <div className="flex flex-wrap gap-1">{p.dosageForm ? <AdminBadge variant="neutral">{p.dosageForm}</AdminBadge> : null}{p.targetCodes.map((c) => <AdminBadge key={c} variant="info">{targetName.get(c) ?? c}</AdminBadge>)}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{(p.useCategories ?? []).map(useCatName).join(" • ") || "—"}</div>
                  </div>,
                  <div key="pk" className="text-xs">
                    {packs.length === 0 ? <span className="text-amber-700">প্যাক নেই</span> : packs.slice(0, 3).map((k) => { const c = currentMrp(k.prices); return <div key={k.id}>{packText(k)}{c ? ` · ৳${Number(c.amountBdt)}` : " · দাম নেই"}</div>; })}
                    {packs.length > 3 ? <div className="text-[var(--pd-admin-muted)]">+{bnNumber(packs.length - 3)}টি</div> : null}
                  </div>,
                  <div key="s" className="space-y-1">
                    <StatusBadge status={p.verification} />
                    {!p.isActive ? <div><AdminBadge variant="neutral">নিষ্ক্রিয়</AdminBadge></div> : null}
                    <div className="flex flex-wrap gap-1">{reproBadge("গর্ভ", p.pregnancyPolicy ?? "UNKNOWN")}{reproBadge("দুগ্ধ", p.lactationPolicy ?? "UNKNOWN")}</div>
                    {ex === "expired" ? <div><AdminBadge variant="danger">মেয়াদ শেষ</AdminBadge></div> : ex === "soon" ? <div><AdminBadge variant="warning">মেয়াদ শীঘ্রই শেষ</AdminBadge></div> : null}
                  </div>,
                  <button key="p" type="button" className="w-24 text-left" onClick={() => open(p.id)} title={miss.length ? `বাকি: ${miss.join(", ")}` : "যাচাইয়ের জন্য প্রস্তুত"}>
                    <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className={`h-full ${miss.length ? "bg-amber-500" : "bg-green-500"}`} style={{ width: `${pc}%` }} /></div>
                    <div className="mt-1 text-[0.6875rem] text-[var(--pd-admin-muted)]">{miss.length ? `${bnNumber(miss.length)}টি বাকি` : "প্রস্তুত"}</div>
                  </button>,
                  <AdminRowActions key="a">
                    <AdminIconButton icon={Eye} label="বিস্তারিত" tone="info" onClick={() => open(p.id)} />
                    <AdminIconButton icon={Pencil} label="সম্পাদনা" tone="primary" onClick={() => open(p.id)} />
                    {p.verification !== "VERIFIED" ? <AdminIconButton icon={ShieldCheck} label="ভেরিফিকেশন রিভিউ" tone="success" onClick={() => router.push(reviewHref("PRODUCT", p.id))} /> : null}
                    <AdminIconButton icon={Power} label={p.isActive ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"} tone="warning" disabled={busy} onClick={() => void run(() => setActive(p, !p.isActive), p.isActive ? "নিষ্ক্রিয় হয়েছে" : "সক্রিয় হয়েছে", reload)} />
                  </AdminRowActions>,
                ];
              })}
            />
          )}
          {list.length > 0 ? <AdminPagination page={cur} pageSize={pageSize} total={list.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} /> : null}
        </div>
      </AdminFormSection>
      {bulk ? <BulkPricesModal onClose={() => setBulk(false)} onDone={prods.reload} /> : null}
    </div>
  );
}
