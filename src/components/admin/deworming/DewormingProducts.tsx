"use client";

import { AlertTriangle, BadgeCheck, Download, Eye, Package, Pencil, Plus, Power, Search, ShieldCheck, Upload } from "lucide-react";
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
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { BulkPricesModal, currentMrp, packText } from "./DewormingPacksPrices";
import { StatusBadge, apiSend, dateOnly, inputCls, smallBtn, useApi, useFlash, type DewormCatalog } from "./api";
import { reviewHref } from "./verification-shared";
import { USE_CATS, completeness, expiryState, missingRequired, useCatName, type Product } from "./product-shared";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

type SortKey = "name" | "company" | "status" | "gaps";
export const LIST = "/admin/deworming/products";

const USE_EN: Record<string, string> = { CATTLE_BUFFALO: "Cattle/buffalo", GOAT_SHEEP: "Goat/sheep", POULTRY: "Poultry", DOG_CAT: "Dog/cat", HORSE: "Horse", OTHER: "Other" };

export function DewormingProducts() {
  const prods = useApi<{ products: Product[] }>("/products");
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const router = useRouter();
  const { lang, pick } = useAdminI18n();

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
  const all = useMemo(() => prods.data?.products ?? [], [prods.data]);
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
    if (t.length === 0) { setMsg(skipped ? pick(`${bnNumber(skipped)}টি যাচাইকৃত নয় — আগে ভেরিফিকেশন সেন্টার থেকে যাচাই করুন।`, `${skipped} not verified — verify them in the verification centre first.`) : pick("কিছু বদলানোর নেই।", "Nothing to change.")); return; }
    void run(async () => { for (const p of t) await setActive(p, on); }, pick(`${bnNumber(t.length)}টি ${on ? "প্রকাশিত" : "অপ্রকাশিত"} হয়েছে${skipped ? ` (${bnNumber(skipped)}টি অযাচাইকৃত বলে বাদ)` : ""}`, `${t.length} ${on ? "published" : "unpublished"}${skipped ? ` (${skipped} unverified skipped)` : ""}`), async () => { await reload(); setSel(new Set()); });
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
  const reproBadge = (label: string, v: string) => <AdminBadge variant={v === "ALLOWED" ? "success" : v === "UNKNOWN" ? "neutral" : v === "DEFER" ? "warning" : "danger"}>{label}: {v === "ALLOWED" ? pick("ঠিক", "OK") : v === "DEFER" ? pick("স্থগিত", "Deferred") : v === "CONTRAINDICATED" ? pick("নিষিদ্ধ", "Banned") : pick("ঠিক হয়নি", "Not set")}</AdminBadge>;

  return (
    <div className="space-y-6" lang={lang}>
      <AdminPageHeader
        title={pick("কৃমিনাশকের প্রোডাক্ট", "Deworming products")}
        description={pick("লেবেলের মাত্রা, অপেক্ষার সময় (withdrawal), গর্ভাবস্থা/দুগ্ধকালের নীতি, প্যাক ও দাম এখানেই থাকে — রুল বা কোডে নয়। শুধু যাচাইকৃত, সক্রিয়, মেয়াদ বহাল ও ওই কৃমির ধরন-গ্রুপের জন্য নিবন্ধিত প্রোডাক্ট ডাক্তারকে দেখানো হয়; মালিকের কাছে প্রোডাক্ট তালিকা যায় না। দাম আনুমানিক এবং সাজেশনের ক্রম বদলায় না।", "Label dose, withdrawal time, pregnancy/lactation policy, packs and prices all live here — not in rules or code. Only verified, active, in-date products registered for that worm target and group are shown to doctors; owners never see a product list. Prices are indicative and do not change suggestion order.")}
        actions={
          <div className="flex flex-wrap gap-2">
            <AdminActionButton variant="secondary" onClick={() => setBulk(true)}><Upload className="mr-1 inline size-4" aria-hidden />{pick("বাল্ক দাম", "Bulk prices")}</AdminActionButton>
            <AdminActionButton variant="secondary" onClick={exportCsv}><Download className="mr-1 inline size-4" aria-hidden />CSV</AdminActionButton>
            <AdminActionButton onClick={() => open(null)}><Plus className="mr-1 inline size-4" aria-hidden />{pick("নতুন প্রোডাক্ট", "New product")}</AdminActionButton>
          </div>
        }
      />
      {msg && <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title={pick("মোট প্রোডাক্ট", "Products")} value={bnNumber(counts.total)} description={pick(`${bnNumber(companies.length)}টি কোম্পানি`, `${companies.length} companies`)} icon={Package} tone="orange" />
        <AdminStatCard title={pick("যাচাইকৃত", "Verified")} value={bnNumber(counts.verified)} description={pick(`${bnNumber(pct)}% যাচাই সম্পন্ন`, `${pct}% verified`)} icon={BadgeCheck} tone="green" />
        <AdminStatCard title={pick("দামসহ", "Priced")} value={bnNumber(counts.withPrice)} description={pick(`${bnNumber(counts.total - counts.withPrice)}টির দাম নেই`, `${counts.total - counts.withPrice} without a price`)} icon={Package} tone="purple" />
        <AdminStatCard title={pick("তথ্য অসম্পূর্ণ", "Incomplete")} value={bnNumber(counts.incomplete)} description={counts.expiring ? pick(`${bnNumber(counts.expiring)}টির মেয়াদ শেষ/শীঘ্রই শেষ`, `${counts.expiring} expired or expiring soon`) : pick("যাচাইয়ের আগে পূরণ লাগবে", "Fill in before verification")} icon={AlertTriangle} tone="yellow" />
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" title={pick(`যাচাই ${pct}%`, `Verified ${pct}%`)}><div className="h-full bg-[#22c55e]" style={{ width: `${pct}%` }} /></div>

      <AdminFormSection title={pick("প্রোডাক্ট তালিকা", "Product list")} description={pick("কোম্পানির তথ্য কোম্পানি রেজিস্ট্রি থেকে আসে। সম্পাদনা বা যাচাইয়ের জন্য প্রোডাক্টের নামে ক্লিক করে আলাদা পেজ খুলুন।", "Company details come from the company registry. Click a product name to open its own page for editing or verification.")}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[16rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
              <input className={`${inputCls} pl-9`} placeholder={pick("ব্র্যান্ড, জেনেরিক, কোম্পানি, কোড বা রেজিস্ট্রেশন নম্বর…", "Brand, generic, company, code or registration number…")} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <select className={`${inputCls} max-w-[10rem]`} value={ver} onChange={(e) => { setVer(e.target.value); setPage(1); }}><option value="">{pick("সব অবস্থা", "All statuses")}</option><option value="VERIFIED">{pick("যাচাইকৃত", "Verified")}</option><option value="UNVERIFIED">{pick("অযাচাইকৃত", "Unverified")}</option><option value="WITHDRAWN">{pick("প্রত্যাহার", "Withdrawn")}</option></select>
            <select className={`${inputCls} max-w-[11rem]`} value={comp} onChange={(e) => { setComp(e.target.value); setPage(1); }}><option value="">{pick("সব কোম্পানি", "All companies")}</option>{companies.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
            <select className={`${inputCls} max-w-[11rem]`} value={use} onChange={(e) => { setUse(e.target.value); setPage(1); }}><option value="">{pick("সব প্রজাতি", "All species")}</option>{USE_CATS.map((u) => <option key={u.value} value={u.value}>{pick(u.label, USE_EN[u.value] ?? u.label)}</option>)}</select>
            <select className={`${inputCls} max-w-[11rem]`} value={tgt} onChange={(e) => { setTgt(e.target.value); setPage(1); }}><option value="">{pick("সব কৃমির ধরন", "All worm targets")}</option>{cat.data.targets.map((t) => <option key={t.code} value={t.code}>{t.nameBn}</option>)}</select>
            <select className={`${inputCls} max-w-[10rem]`} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label={pick("সাজান", "Sort")}><option value="name">{pick("নাম অনুযায়ী", "By name")}</option><option value="company">{pick("কোম্পানি অনুযায়ী", "By company")}</option><option value="status">{pick("অবস্থা অনুযায়ী", "By status")}</option><option value="gaps">{pick("অসম্পূর্ণ আগে", "Incomplete first")}</option></select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={chip(quick === "incomplete")} onClick={() => toggleQuick("incomplete")}>{pick("অসম্পূর্ণ", "Incomplete")} ({bnNumber(counts.incomplete)})</button>
            <button type="button" className={chip(quick === "nopack")} onClick={() => toggleQuick("nopack")}>{pick("প্যাক নেই", "No pack")}</button>
            <button type="button" className={chip(quick === "noprice")} onClick={() => toggleQuick("noprice")}>{pick("দাম নেই", "No price")}</button>
            <button type="button" className={chip(quick === "expiring")} onClick={() => toggleQuick("expiring")}>{pick("মেয়াদ শেষ/শীঘ্রই", "Expired/expiring")} ({bnNumber(counts.expiring)})</button>
            <button type="button" className={chip(quick === "inactive")} onClick={() => toggleQuick("inactive")}>{pick("নিষ্ক্রিয়", "Inactive")}</button>
            {filtersOn ? <button type="button" className="text-xs text-[#ff6c2f] underline" onClick={resetFilters}>{pick("ফিল্টার মুছুন", "Clear filters")}</button> : null}
            <span className="ml-auto text-xs text-[var(--pd-admin-muted)]">{pick(`${bnNumber(list.length)}টি পাওয়া গেছে`, `${list.length} found`)}</span>
          </div>

          {selected.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#ff6c2f]/40 bg-[#fff7f2] px-3 py-2 text-sm dark:bg-zinc-900">
              <strong>{pick(`${bnNumber(selected.length)}টি বাছাই`, `${selected.length} selected`)}</strong>
              <button className={smallBtn} disabled={busy} onClick={() => bulkActive(true)}>{pick("প্রকাশ করুন", "Publish")}</button>
              <button className={smallBtn} disabled={busy} onClick={() => bulkActive(false)}>{pick("অপ্রকাশ করুন", "Unpublish")}</button>
              <button className="ml-auto text-xs underline" onClick={() => setSel(new Set())}>{pick("বাছাই মুছুন", "Clear selection")}</button>
            </div>
          ) : null}

          {list.length === 0 ? (
            <AdminEmptyState title={all.length === 0 ? pick("এখনো কোনো প্রোডাক্ট নেই", "No products yet") : pick("ফিল্টারের সাথে মিলে এমন প্রোডাক্ট নেই", "No products match the filters")} description={all.length === 0 ? pick("“নতুন প্রোডাক্ট” দিয়ে শুরু করুন বা npm run db:import:deworm-products চালান।", "Start with “New product” or run npm run db:import:deworm-products.") : pick("ফিল্টার বদলান বা মুছে ফেলুন।", "Change or clear the filters.")} icon={Package} action={filtersOn ? <AdminActionButton variant="secondary" onClick={resetFilters}>{pick("ফিল্টার মুছুন", "Clear filters")}</AdminActionButton> : undefined} />
          ) : (
            <AdminTable
              headers={[<input key="all" type="checkbox" aria-label={pick("এই পাতার সব বাছুন", "Select all on this page")} checked={allOnPage} onChange={togglePage} />, pick("প্রোডাক্ট", "Product"), pick("কোম্পানি", "Company"), pick("ফর্ম ও প্রজাতি", "Form & species"), pick("প্যাক ও দাম", "Packs & price"), pick("অবস্থা", "Status"), pick("সম্পূর্ণতা", "Completeness"), pick("অ্যাকশন", "Actions")]}
              rows={pageRows.map((p) => {
                const miss = missingRequired(p, animal);
                const pc = completeness(p, animal);
                const ex = expiryState(p);
                const packs = p.packs ?? [];
                return [
                  <input key="c" type="checkbox" aria-label={pick(`${p.brandNameBn} বাছুন`, `Select ${p.brandNameEn}`)} checked={sel.has(p.id)} onChange={() => toggleSel(p.id)} />,
                  <button key="n" type="button" className="text-left" onClick={() => open(p.id)}>
                    <div className="font-semibold hover:text-[#ff6c2f]">{p.brandNameEn}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{p.genericNameBn}{p.strengthText ? ` • ${p.strengthText}` : ""}</div>
                  </button>,
                  p.company?.nameBn || p.company?.nameEn || <span className="text-amber-700">{pick("নির্বাচিত নয়", "Not selected")}</span>,
                  <div key="d" className="max-w-xs space-y-1">
                    <div className="flex flex-wrap gap-1">{p.dosageForm ? <AdminBadge variant="neutral">{p.dosageForm}</AdminBadge> : null}{p.targetCodes.map((c) => <AdminBadge key={c} variant="info">{targetName.get(c) ?? c}</AdminBadge>)}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{(p.useCategories ?? []).map((c) => pick(useCatName(c), USE_EN[c] ?? useCatName(c))).join(" • ") || "—"}</div>
                  </div>,
                  <div key="pk" className="text-xs">
                    {packs.length === 0 ? <span className="text-amber-700">{pick("প্যাক নেই", "No pack")}</span> : packs.slice(0, 3).map((k) => { const c = currentMrp(k.prices); return <div key={k.id}>{packText(k)}{c ? ` · ৳${Number(c.amountBdt)}` : pick(" · দাম নেই", " · No price")}</div>; })}
                    {packs.length > 3 ? <div className="text-[var(--pd-admin-muted)]">{pick(`+${bnNumber(packs.length - 3)}টি`, `+${packs.length - 3} more`)}</div> : null}
                  </div>,
                  <div key="s" className="flex flex-wrap items-center gap-1">
                    <StatusBadge status={p.verification} />
                    {!p.isActive ? <AdminBadge variant="neutral">{pick("নিষ্ক্রিয়", "Inactive")}</AdminBadge> : null}
                    {ex === "expired" ? <AdminBadge variant="danger">{pick("মেয়াদ শেষ", "Expired")}</AdminBadge> : ex === "soon" ? <AdminBadge variant="warning">{pick("মেয়াদ শীঘ্রই শেষ", "Expiring soon")}</AdminBadge> : null}
                    {/* Only flag a real restriction or missing policy — "allowed" is the normal case and stays quiet here. */}
                    {p.pregnancyPolicy && p.pregnancyPolicy !== "ALLOWED" ? reproBadge(pick("গর্ভ", "Pregnant"), p.pregnancyPolicy) : null}
                    {p.lactationPolicy && p.lactationPolicy !== "ALLOWED" ? reproBadge(pick("দুগ্ধ", "Lactation"), p.lactationPolicy) : null}
                  </div>,
                  <button key="p" type="button" className="w-24 text-left" onClick={() => open(p.id)} title={miss.length ? pick(`বাকি: ${miss.join(", ")}`, `Missing: ${miss.join(", ")}`) : pick("যাচাইয়ের জন্য প্রস্তুত", "Ready to verify")}>
                    <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className={`h-full ${miss.length ? "bg-amber-500" : "bg-green-500"}`} style={{ width: `${pc}%` }} /></div>
                    <div className="mt-1 text-[0.6875rem] text-[var(--pd-admin-muted)]">{miss.length ? pick(`${bnNumber(miss.length)}টি বাকি`, `${miss.length} missing`) : pick("প্রস্তুত", "Ready")}</div>
                  </button>,
                  <AdminRowActions key="a">
                    <AdminIconButton icon={Eye} label={pick("বিস্তারিত", "Details")} tone="info" onClick={() => open(p.id)} />
                    <AdminIconButton icon={Pencil} label={pick("সম্পাদনা", "Edit")} tone="primary" onClick={() => open(p.id)} />
                    {p.verification !== "VERIFIED" ? <AdminIconButton icon={ShieldCheck} label={pick("ভেরিফিকেশন রিভিউ", "Verification review")} tone="success" onClick={() => router.push(reviewHref("PRODUCT", p.id))} /> : null}
                    <AdminIconButton icon={Power} label={p.isActive ? pick("নিষ্ক্রিয় করুন", "Deactivate") : pick("সক্রিয় করুন", "Activate")} tone="warning" disabled={busy} onClick={() => void run(() => setActive(p, !p.isActive), p.isActive ? pick("নিষ্ক্রিয় হয়েছে", "Deactivated") : pick("সক্রিয় হয়েছে", "Activated"), reload)} />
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
