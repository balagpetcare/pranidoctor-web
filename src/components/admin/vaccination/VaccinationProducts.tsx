"use client";

import { AlertTriangle, BadgeCheck, Download, Eye, Megaphone, Package, Pencil, Plus, Power, Search, ShieldCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminPagination, PAGE_SIZES } from "@/components/admin-ui/AdminPagination";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { StatusBadge, apiSend, dateOnly, inputCls, smallBtn, useApi, useFlash, type Catalog, type Product } from "./shared";
import { CompanySelect, Field } from "./ui";

const nz = (s: string) => (s.trim() === "" ? null : s.trim());

/** Items the server requires before VERIFIED (required) plus useful extras (recommended). */
type Check = { key: string; label: string; ok: boolean; required: boolean };
function checks(p: Product, animalGroups: ReadonlySet<string> = new Set()): Check[] {
  const needsRepro = p.groupCodes.some((g) => animalGroups.has(g));
  return [
    { key: "company", label: "কোম্পানি", ok: !!p.companyId, required: true },
    { key: "disease", label: "রোগ", ok: p.diseaseCodes.length > 0, required: true },
    { key: "group", label: "গ্রুপ", ok: p.groupCodes.length > 0, required: true },
    { key: "reg", label: "রেজিস্ট্রেশন নম্বর", ok: !!p.registrationNumber, required: true },
    { key: "exp", label: "রেজিস্ট্রেশনের মেয়াদ", ok: !!p.registrationExpiry, required: true },
    { key: "label", label: "লেবেল সংস্করণ", ok: !!p.labelVersion, required: true },
    { key: "photo", label: "লেবেলের ছবি", ok: (p.labelImageFileIds ?? []).length > 0, required: true },
    { key: "repro", label: "গর্ভাবস্থা ও দুগ্ধবতী নীতি", ok: !needsRepro || ((p.pregnancyPolicy ?? "UNKNOWN") !== "UNKNOWN" && (p.lactationPolicy ?? "UNKNOWN") !== "UNKNOWN"), required: true },
    { key: "dose", label: "মাত্রা", ok: !!p.doseText, required: false },
    { key: "route", label: "প্রয়োগ পদ্ধতি", ok: !!p.routeBn, required: false },
    { key: "store", label: "সংরক্ষণ", ok: !!p.storageText, required: false },
  ];
}
const missingRequired = (p: Product, g?: ReadonlySet<string>) => checks(p, g).filter((c) => c.required && !c.ok).map((c) => c.label);
const completeness = (p: Product, g?: ReadonlySet<string>) => { const c = checks(p, g); return Math.round((c.filter((x) => x.ok).length / c.length) * 100); };

type Expiry = "none" | "expired" | "soon" | "ok";
function expiryState(p: Product): Expiry {
  if (!p.registrationExpiry) return "none";
  const d = new Date(p.registrationExpiry).getTime();
  const now = Date.now();
  if (d < now) return "expired";
  return d - now < 90 * 86400000 ? "soon" : "ok";
}

type SortKey = "name" | "company" | "status" | "gaps";

export function VaccinationProducts() {
  const prods = useApi<{ products: Product[] }>("/products");
  const cat = useApi<Catalog>("/catalog");
  const { msg, setMsg, busy, run } = useFlash();

  const [q, setQ] = useState("");
  const [ver, setVer] = useState("");
  const [grp, setGrp] = useState("");
  const [dis, setDis] = useState("");
  const [comp, setComp] = useState("");
  const [quick, setQuick] = useState<"" | "incomplete" | "sponsored" | "inactive" | "expiring">("");
  const [sort, setSort] = useState<SortKey>("name");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0]);
  const [sel, setSel] = useState<Set<string>>(new Set());

  const router = useRouter();
  const open = (id: string | null) => router.push(id ? `/admin/vaccination/products/${id}` : "/admin/vaccination/products/new");
  const [formErr, setFormErr] = useState<string | null>(null);
  const [spFor, setSpFor] = useState<Product[] | null>(null);
  const [sp, setSp] = useState({ sponsorCompanyId: "", boostScore: "5", effectiveFromKey: new Date().toISOString().slice(0, 10), effectiveUntilKey: "", noteInternal: "" });

  const diseaseName = useMemo(() => new Map((cat.data?.diseases ?? []).map((d) => [d.code, d.nameBn])), [cat.data]);
  const animal = useMemo(() => new Set((cat.data?.groups ?? []).filter((g) => g.unit === "ANIMAL").map((g) => g.code)), [cat.data]);
  const groupName = useMemo(() => new Map((cat.data?.groups ?? []).map((g) => [g.code, g.nameBn])), [cat.data]);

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
      if (grp && !p.groupCodes.includes(grp)) return false;
      if (dis && !p.diseaseCodes.includes(dis)) return false;
      if (comp && p.company?.id !== comp) return false;
      if (quick === "incomplete" && missingRequired(p, animal).length === 0) return false;
      if (quick === "sponsored" && !p.sponsorships.some((s) => s.isActive)) return false;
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
  }, [all, q, ver, grp, dis, comp, quick, sort, animal]);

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
    sponsored: all.filter((p) => p.sponsorships.some((s) => s.isActive)).length,
    incomplete: all.filter((p) => missingRequired(p, animal).length > 0).length,
    expiring: all.filter((p) => ["soon", "expired"].includes(expiryState(p))).length,
  };
  const filtersOn = !!(q || ver || grp || dis || comp || quick);
  const resetFilters = () => { setQ(""); setVer(""); setGrp(""); setDis(""); setComp(""); setQuick(""); setPage(1); };
  const pct = counts.total ? Math.round((counts.verified / counts.total) * 100) : 0;

  const reload = async () => { await prods.reload(); };

  function toggleSel(id: string) { setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; }); }
  function togglePage() { setSel((s) => { const n = new Set(s); if (allOnPage) pageRows.forEach((p) => n.delete(p.id)); else pageRows.forEach((p) => n.add(p.id)); return n; }); }

  function saveSponsor() {
    if (!spFor) return;
    if (!sp.sponsorCompanyId) { setFormErr("স্পন্সর কোম্পানি বাছুন"); return; }
    setFormErr(null);
    const targets = spFor;
    void run(
      async () => {
        for (const p of targets) {
          await apiSend("/sponsorships", "POST", { productId: p.id, sponsorCompanyId: sp.sponsorCompanyId, boostScore: Number(sp.boostScore) || 0, effectiveFromKey: sp.effectiveFromKey, effectiveUntilKey: nz(sp.effectiveUntilKey), noteInternal: nz(sp.noteInternal) });
        }
      },
      `${bnNumber(targets.length)}টি প্রোডাক্টে স্পন্সরশিপ যোগ হয়েছে`,
      async () => { await reload(); setSpFor(null); setSel(new Set()); },
    );
  }

  const setActive = (p: Product, isActive: boolean) => apiSend(`/products/${p.id}/active`, "POST", { isActive });

  function bulkActive(on: boolean) {
    const t = selected.filter((p) => p.isActive !== on);
    if (t.length === 0) { setMsg("কিছু বদলানোর নেই।"); return; }
    void run(async () => { for (const p of t) await setActive(p, on); }, `${bnNumber(t.length)}টি ${on ? "সক্রিয়" : "নিষ্ক্রিয়"} হয়েছে`, async () => { await reload(); setSel(new Set()); });
  }

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const head = ["code", "brand_en", "brand_bn", "generic_en", "company", "diseases", "groups", "verification", "active", "reg_no", "reg_expiry", "label_version"];
    const rows = list.map((p) => [p.code, p.brandNameEn, p.brandNameBn, p.genericNameEn, p.company?.nameEn ?? "", p.diseaseCodes.join("|"), p.groupCodes.join("|"), p.verification, p.isActive ? "yes" : "no", p.registrationNumber ?? "", dateOnly(p.registrationExpiry), p.labelVersion ?? ""].map(esc).join(","));
    const blob = new Blob(["﻿" + [head.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `vaccine-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]"}`;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="টিকার প্রোডাক্ট ও স্পন্সরশিপ"
        description="অ্যাপে প্রথমে ব্র্যান্ডের নাম, নিচে জেনেরিক নাম দেখানো হয়। স্পন্সরশিপ শুধু অ্যাডমিন দেখে এবং কেবল যাচাইকৃত ও ক্লিনিক্যালি উপযুক্ত প্রোডাক্টের মধ্যে অগ্রাধিকার বদলায় — অ্যাপে কোনো চিহ্ন দেখা যায় না।"
        actions={
          <div className="flex gap-2">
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
        <AdminStatCard title="সক্রিয় স্পন্সরশিপসহ" titleEn="Sponsored" value={bnNumber(counts.sponsored)} description="শুধু অ্যাডমিন দেখে" icon={Megaphone} tone="purple" />
        <AdminStatCard title="তথ্য অসম্পূর্ণ" titleEn="Incomplete" value={bnNumber(counts.incomplete)} description={counts.expiring ? `${bnNumber(counts.expiring)}টির মেয়াদ শেষ/শীঘ্রই শেষ` : "যাচাইয়ের আগে পূরণ লাগবে"} icon={AlertTriangle} tone="yellow" />
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800" title={`যাচাই ${pct}%`}><div className="h-full bg-[#22c55e]" style={{ width: `${pct}%` }} /></div>

      <AdminFormSection title="প্রোডাক্ট তালিকা" description="কোম্পানির তথ্য কোম্পানি রেজিস্ট্রি থেকে আসে; এখানে শুধু বাছাই করা হয়।">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[16rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
              <input className={`${inputCls} pl-9`} placeholder="ব্র্যান্ড, জেনেরিক, কোম্পানি, কোড বা রেজিস্ট্রেশন নম্বর…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
            <select className={`${inputCls} max-w-[10rem]`} value={ver} onChange={(e) => { setVer(e.target.value); setPage(1); }}><option value="">সব অবস্থা</option><option value="VERIFIED">যাচাইকৃত</option><option value="UNVERIFIED">অযাচাইকৃত</option><option value="WITHDRAWN">প্রত্যাহার</option></select>
            <select className={`${inputCls} max-w-[11rem]`} value={comp} onChange={(e) => { setComp(e.target.value); setPage(1); }}><option value="">সব কোম্পানি</option>{companies.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
            <select className={`${inputCls} max-w-[11rem]`} value={dis} onChange={(e) => { setDis(e.target.value); setPage(1); }}><option value="">সব রোগ</option>{cat.data.diseases.map((d) => <option key={d.code} value={d.code}>{d.nameBn}</option>)}</select>
            <select className={`${inputCls} max-w-[11rem]`} value={grp} onChange={(e) => { setGrp(e.target.value); setPage(1); }}><option value="">সব গ্রুপ</option>{cat.data.groups.map((g) => <option key={g.code} value={g.code}>{g.nameBn}</option>)}</select>
            <select className={`${inputCls} max-w-[10rem]`} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="সাজান"><option value="name">নাম অনুযায়ী</option><option value="company">কোম্পানি অনুযায়ী</option><option value="status">অবস্থা অনুযায়ী</option><option value="gaps">অসম্পূর্ণ আগে</option></select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={chip(quick === "incomplete")} onClick={() => { setQuick(quick === "incomplete" ? "" : "incomplete"); setPage(1); }}>অসম্পূর্ণ ({bnNumber(counts.incomplete)})</button>
            <button type="button" className={chip(quick === "sponsored")} onClick={() => { setQuick(quick === "sponsored" ? "" : "sponsored"); setPage(1); }}>স্পন্সরড ({bnNumber(counts.sponsored)})</button>
            <button type="button" className={chip(quick === "expiring")} onClick={() => { setQuick(quick === "expiring" ? "" : "expiring"); setPage(1); }}>মেয়াদ শেষ/শীঘ্রই ({bnNumber(counts.expiring)})</button>
            <button type="button" className={chip(quick === "inactive")} onClick={() => { setQuick(quick === "inactive" ? "" : "inactive"); setPage(1); }}>নিষ্ক্রিয়</button>
            {filtersOn ? <button type="button" className="text-xs text-[#ff6c2f] underline" onClick={resetFilters}>ফিল্টার মুছুন</button> : null}
            <span className="ml-auto text-xs text-[var(--pd-admin-muted)]">{bnNumber(list.length)}টি পাওয়া গেছে</span>
          </div>

          {selected.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#ff6c2f]/40 bg-[#fff7f2] px-3 py-2 text-sm dark:bg-zinc-900">
              <strong>{bnNumber(selected.length)}টি বাছাই</strong>
              <button className={smallBtn} disabled={busy} onClick={() => bulkActive(true)}>সক্রিয়</button>
              <button className={smallBtn} disabled={busy} onClick={() => bulkActive(false)}>নিষ্ক্রিয়</button>
              <button className={smallBtn} disabled={busy} onClick={() => { setSpFor(selected); setFormErr(null); }}>+ স্পন্সরশিপ</button>
              <button className="ml-auto text-xs underline" onClick={() => setSel(new Set())}>বাছাই মুছুন</button>
            </div>
          ) : null}

          {list.length === 0 ? (
            <AdminEmptyState title={all.length === 0 ? "এখনো কোনো প্রোডাক্ট নেই" : "ফিল্টারের সাথে মিলে এমন প্রোডাক্ট নেই"} description={all.length === 0 ? "“নতুন প্রোডাক্ট” দিয়ে শুরু করুন বা npm run db:import:vaccine-products চালান।" : "ফিল্টার বদলান বা মুছে ফেলুন।"} icon={Package} action={filtersOn ? <AdminActionButton variant="secondary" onClick={resetFilters}>ফিল্টার মুছুন</AdminActionButton> : undefined} />
          ) : (
            <AdminTable
              headers={[<input key="all" type="checkbox" aria-label="এই পাতার সব বাছুন" checked={allOnPage} onChange={togglePage} />, "প্রোডাক্ট", "কোম্পানি", "রোগ ও গ্রুপ", "অবস্থা", "সম্পূর্ণতা", "স্পন্সরশিপ", "অ্যাকশন"]}
              rows={pageRows.map((p) => {
                const miss = missingRequired(p, animal);
                const pc = completeness(p, animal);
                const ex = expiryState(p);
                const activeSp = p.sponsorships.filter((s) => s.isActive).length;
                return [
                  <input key="c" type="checkbox" aria-label={`${p.brandNameBn} বাছুন`} checked={sel.has(p.id)} onChange={() => toggleSel(p.id)} />,
                  <button key="n" type="button" className="text-left" onClick={() => open(p.id)}>
                    <div className="font-semibold hover:text-[#ff6c2f]">{p.brandNameEn}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{p.genericNameBn}</div>
                  </button>,
                  p.company?.nameBn || p.company?.nameEn || <span className="text-amber-700">নির্বাচিত নয়</span>,
                  <div key="d" className="max-w-xs space-y-1">
                    <div className="flex flex-wrap gap-1">{p.diseaseCodes.map((c) => <AdminBadge key={c} variant="info">{diseaseName.get(c) ?? c}</AdminBadge>)}</div>
                    <div className="text-xs text-[var(--pd-admin-muted)]">{p.groupCodes.map((c) => groupName.get(c) ?? c).join(" • ") || "—"}</div>
                  </div>,
                  <div key="s" className="space-y-1">
                    <StatusBadge status={p.verification} />
                    {!p.isActive ? <div><AdminBadge variant="neutral">নিষ্ক্রিয়</AdminBadge></div> : null}
                    {p.groupCodes.some((g) => animal.has(g)) ? <div className="flex flex-wrap gap-1">{(["pregnancyPolicy", "lactationPolicy"] as const).map((k) => { const v = p[k] ?? "UNKNOWN"; return <AdminBadge key={k} variant={v === "ALLOWED" ? "success" : v === "UNKNOWN" ? "neutral" : v === "DEFER" ? "warning" : "danger"}>{k === "pregnancyPolicy" ? "গর্ভ" : "দুগ্ধ"}: {v === "ALLOWED" ? "ঠিক" : v === "DEFER" ? "স্থগিত" : v === "CONTRAINDICATED" ? "নিষিদ্ধ" : "ঠিক হয়নি"}</AdminBadge>; })}</div> : null}
                    {ex === "expired" ? <div><AdminBadge variant="danger">মেয়াদ শেষ</AdminBadge></div> : ex === "soon" ? <div><AdminBadge variant="warning">মেয়াদ শীঘ্রই শেষ</AdminBadge></div> : null}
                  </div>,
                  <button key="p" type="button" className="w-24 text-left" onClick={() => open(p.id)} title={miss.length ? `বাকি: ${miss.join(", ")}` : "যাচাইয়ের জন্য প্রস্তুত"}>
                    <div className="h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><div className={`h-full ${miss.length ? "bg-amber-500" : "bg-green-500"}`} style={{ width: `${pc}%` }} /></div>
                    <div className="mt-1 text-[0.6875rem] text-[var(--pd-admin-muted)]">{miss.length ? `${bnNumber(miss.length)}টি বাকি` : "প্রস্তুত"}</div>
                  </button>,
                  activeSp > 0 ? <AdminBadge key="sp" variant="success">{bnNumber(activeSp)}টি চালু</AdminBadge> : "—",
                  <AdminRowActions key="a">
                    <AdminIconButton icon={Eye} label="বিস্তারিত" tone="info" onClick={() => open(p.id)} />
                    <AdminIconButton icon={Pencil} label="সম্পাদনা" tone="primary" onClick={() => open(p.id)} />
                    {p.verification !== "VERIFIED" ? <AdminIconButton icon={ShieldCheck} label="যাচাইয়ের জন্য পেজ খুলুন" tone="success" onClick={() => open(p.id)} /> : null}
                    <AdminIconButton icon={Power} label={p.isActive ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"} tone="warning" disabled={busy} onClick={() => void run(() => setActive(p, !p.isActive), p.isActive ? "নিষ্ক্রিয় হয়েছে" : "সক্রিয় হয়েছে", reload)} />
                  </AdminRowActions>,
                ];
              })}
            />
          )}
          {list.length > 0 ? <AdminPagination page={cur} pageSize={pageSize} total={list.length} onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} /> : null}
        </div>
      </AdminFormSection>

      {spFor ? (
        <AdminModal
          title={spFor.length === 1 ? `স্পন্সরশিপ যোগ — ${spFor[0]?.brandNameEn ?? ""}` : `স্পন্সরশিপ যোগ — ${bnNumber(spFor.length)}টি প্রোডাক্ট`}
          description="শুধু অ্যাডমিনের জন্য। যাচাইকৃত ও ক্লিনিক্যালি উপযুক্ত প্রোডাক্টের মধ্যেই অগ্রাধিকার বাড়াবে; ব্যবহারকারী বা ডাক্তার কিছু দেখবেন না।"
          onClose={() => setSpFor(null)}
          footer={<div className="flex justify-end gap-2"><AdminActionButton variant="secondary" onClick={() => setSpFor(null)}>বাতিল</AdminActionButton><AdminActionButton disabled={busy} onClick={saveSponsor}>{busy ? "সংরক্ষণ হচ্ছে…" : "যোগ করুন"}</AdminActionButton></div>}
        >
          <div className="space-y-3">
            {formErr ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{formErr}</p> : null}
            <Field label="স্পন্সর কোম্পানি" required hint="কোম্পানি রেজিস্ট্রি থেকে"><CompanySelect value={sp.sponsorCompanyId} onChange={(v) => setSp({ ...sp, sponsorCompanyId: v })} /></Field>
            <Field label="অগ্রাধিকারের মাত্রা" hint="বেশি মান = তালিকায় আগে (শুধু সমান উপযুক্তদের মধ্যে)">
              <div className="flex flex-wrap gap-2">
                {[["কম", "1"], ["মাঝারি", "5"], ["বেশি", "10"]].map(([l, v]) => (
                  <button key={v} type="button" onClick={() => setSp({ ...sp, boostScore: v ?? "5" })} className={`rounded-lg border px-3 py-1 text-sm ${sp.boostScore === v ? "border-[#ff6c2f] text-[#ff6c2f]" : "border-[var(--pd-admin-border)]"}`}>{l}</button>
                ))}
                <input className={`${inputCls} max-w-[6rem]`} inputMode="numeric" value={sp.boostScore} onChange={(e) => setSp({ ...sp, boostScore: e.target.value })} />
              </div>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="শুরুর তারিখ" required><input type="date" className={inputCls} value={sp.effectiveFromKey} onChange={(e) => setSp({ ...sp, effectiveFromKey: e.target.value })} /></Field>
              <Field label="শেষ তারিখ" hint="ফাঁকা = চলমান"><input type="date" className={inputCls} value={sp.effectiveUntilKey} onChange={(e) => setSp({ ...sp, effectiveUntilKey: e.target.value })} /></Field>
            </div>
            <Field label="অভ্যন্তরীণ নোট"><input className={inputCls} value={sp.noteInternal} onChange={(e) => setSp({ ...sp, noteInternal: e.target.value })} /></Field>
          </div>
        </AdminModal>
      ) : null}

    </div>
  );
}
