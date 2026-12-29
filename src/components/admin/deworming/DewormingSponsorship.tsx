"use client";



import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { showToast } from "@/lib/admin/toast";

import { apiGet, apiSend, inputCls, smallBtn, useApi, useFlash } from "./api";
import { ReproBadges, ReproLegend, type Repro } from "./ReproBadges";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

type Issue = "UNVERIFIED" | "INACTIVE" | "REG_EXPIRED" | "NOT_FAMILY";
type Status = "READY" | "WARN" | "NOT_SET" | "NO_BRANDS";
type Entry = { productId: string; rank: number; brandNameEn: string; brandNameBn: string; companyNameBn: string | null; issues: Issue[]; repro?: Repro };
type ListInfo = { id: string; isActive: boolean; effectiveFromKey: string | null; effectiveUntilKey: string | null; noteInternal: string | null; current: boolean; entries: Entry[] };
type Row = {
  genericKey: string; dosageForm: string; genericLabel: string; brandCount: number; usableCount: number; status: Status; gap: boolean;
  list: ListInfo | null; components: Array<{ genericKey: string; hasBrands: boolean; hasList: boolean }>;
};
type Kpi = { total: number; ready: number; warn: number; notSet: number; noBrands: number; gaps: number };
type Coverage = { speciesFamily: string; speciesFamilyBn: string; rows: Row[]; kpi: Kpi; tabs: Array<{ code: string; nameBn: string; total: number; ready: number }> };
type Candidate = { id: string; brandNameEn: string; brandNameBn: string; companyNameBn: string | null; strengthText: string | null; verification: string; isActive: boolean; registrationExpired: boolean; coversFamily: boolean; repro?: Repro };

const FORM_BN: Record<string, string> = { BOLUS: "বোলাস", TABLET: "ট্যাবলেট", POWDER: "পাউডার", SUSPENSION: "সাসপেনশন", SOLUTION: "সলিউশন", SYRUP: "সিরাপ", INJECTION: "ইনজেকশন", POUR_ON: "পোর-অন", PASTE: "পেস্ট", GEL: "জেল", OTHER: "অন্যান্য" };
const FORM_EN: Record<string, string> = { BOLUS: "Bolus", TABLET: "Tablet", POWDER: "Powder", SUSPENSION: "Suspension", SOLUTION: "Solution", SYRUP: "Syrup", INJECTION: "Injection", POUR_ON: "Pour-on", PASTE: "Paste", GEL: "Gel", OTHER: "Other" };
const formName = (f: string) => FORM_BN[f] ?? f;
const ISSUE_BN: Record<Issue, string> = { UNVERIFIED: "যাচাইকৃত নয়", INACTIVE: "নিষ্ক্রিয়", REG_EXPIRED: "নিবন্ধন মেয়াদোত্তীর্ণ", NOT_FAMILY: "এই প্রজাতির জন্য নিবন্ধিত নয়" };
const ISSUE_EN: Record<Issue, string> = { UNVERIFIED: "Not verified", INACTIVE: "Inactive", REG_EXPIRED: "Registration expired", NOT_FAMILY: "Not registered for this species" };
const STATUS_BN: Record<Status, string> = { READY: "সম্পূর্ণ", WARN: "সতর্কতা", NOT_SET: "তালিকা নেই", NO_BRANDS: "যোগ্য ব্র্যান্ড নেই" };
const STATUS_EN: Record<Status, string> = { READY: "Complete", WARN: "Warning", NOT_SET: "No list", NO_BRANDS: "No eligible brand" };
const STATUS_TONE: Record<Status, string> = {
  READY: "bg-emerald-50 text-emerald-700 border-emerald-200",
  WARN: "bg-amber-50 text-amber-800 border-amber-200",
  NOT_SET: "bg-zinc-100 text-zinc-600 border-zinc-200",
  NO_BRANDS: "bg-red-50 text-red-700 border-red-200",
};
const STATUS_ICON: Record<Status, string> = { READY: "✓", WARN: "⚠", NOT_SET: "○", NO_BRANDS: "✕" };
const rowKey = (r: Pick<Row, "genericKey" | "dosageForm">) => `${r.genericKey}|${r.dosageForm}`;
const issuesOf = (c: Candidate): Issue[] => {
  const o: Issue[] = [];
  if (c.verification !== "VERIFIED") o.push("UNVERIFIED");
  if (!c.isActive) o.push("INACTIVE");
  if (c.registrationExpired) o.push("REG_EXPIRED");
  if (!c.coversFamily) o.push("NOT_FAMILY");
  return o;
};

type Filter = "ALL" | "NOT_SET" | "WARN" | "READY" | "GAP";
const FILTERS: Array<{ id: Filter; label: string; labelEn: string }> = [
  { id: "ALL", label: "সব", labelEn: "All" }, { id: "GAP", label: "যাচাইকৃত আছে, তালিকা নেই", labelEn: "Verified, no list" }, { id: "NOT_SET", label: "তালিকা নেই", labelEn: "No list" }, { id: "WARN", label: "সতর্কতা", labelEn: "Warning" }, { id: "READY", label: "সম্পূর্ণ", labelEn: "Complete" },
];

/**
 * Brand priority per (active ingredient(s), dosage form, species family). Rank 1 is offered first among products that are
 * already eligible; if a shop does not have it, the vet skips it and rank 2 moves up. Nothing here is shown to vets or owners.
 */
export function DewormingSponsorship() {
  const [family, setFamily] = useState("CATTLE");
  const cov = useApi<Coverage>(`/sponsorship/coverage?speciesFamily=${encodeURIComponent(family)}`);
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const { lang, pick } = useAdminI18n();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [q, setQ] = useState("");
  const [selKey, setSelKey] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === "/" && t && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) { e.preventDefault(); searchRef.current?.focus(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const rows = cov.data?.rows;
  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (rows ?? []).filter((r) => {
      if (filter === "GAP" && !r.gap) return false;
      if (filter !== "ALL" && filter !== "GAP" && r.status !== filter) return false;
      return !needle || `${r.genericLabel} ${r.genericKey} ${formName(r.dosageForm)}`.toLowerCase().includes(needle);
    });
  }, [rows, filter, q]);
  const selected = useMemo(() => (rows ?? []).find((r) => rowKey(r) === selKey) ?? null, [rows, selKey]);

  const pickRow = (r: Row) => { setSelKey(rowKey(r)); window.setTimeout(() => editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };
  const switchFamily = (code: string) => { setFamily(code); setSelKey(null); setFilter("ALL"); };

  if (cov.error) return <AdminErrorState message={cov.error} onRetry={() => void cov.reload()} />;
  if (!cov.data) return <AdminLoadingState />;
  const k = cov.data.kpi;
  const chip = (on: boolean) => `rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap ${on ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)]"}`;
  const kpiCard = (label: string, value: number, tone: string, onClick?: () => void) => (
    <button type="button" onClick={onClick} className={`rounded-xl border border-[var(--pd-admin-border)] p-3 text-left ${onClick ? "hover:border-[#ff6c2f]" : "cursor-default"}`}>
      <span className="block text-[11px] text-[var(--pd-admin-muted)]">{label}</span>
      <span className={`text-xl font-semibold ${tone}`}>{bnNumber(value)}</span>
    </button>
  );

  return (
    <div className="space-y-4" lang={lang}>
      <AdminPageHeader title={pick("ব্র্যান্ড অগ্রাধিকার", "Brand priority")} description={pick("কোন ওষুধের কোন ফর্মে কোন ব্র্যান্ড আগে সাজেস্ট হবে তা ঠিক করুন। ১ম ব্র্যান্ড দোকানে না পেলে ডাক্তার সেটি বাদ দিলে ২য়, তারপর ৩য় উঠে আসবে। শুধু যাচাইকৃত ও যোগ্য ব্র্যান্ডের মধ্যেই ক্রম কাজ করে; ডাক্তারের পেজে কোনো চিহ্ন দেখায় না।", "Decide which brand is suggested first for each drug form. If the 1st brand is not in the shop and the vet skips it, the 2nd then the 3rd move up. Ranking only works among verified, eligible brands; nothing is marked on the vet's page.")} />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label={pick("প্রজাতি", "Species")}>
        {cov.data.tabs.map((t) => (
          <button key={t.code} type="button" role="tab" aria-selected={family === t.code} className={chip(family === t.code)} onClick={() => switchFamily(t.code)}>
            {t.nameBn} <span className="opacity-70">{bnNumber(t.ready)}/{bnNumber(t.total)}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <CopyBar target={family} families={cov.data.tabs.map((t) => ({ code: t.code, nameBn: t.nameBn }))} busy={busy} run={run} reload={cov.reload} />
        <button type="button" className={smallBtn} onClick={() => exportCsv(cov.data as Coverage)}>{pick("CSV ডাউনলোড", "Download CSV")}</button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {kpiCard(pick("মোট ওষুধ-ফর্ম", "Total drug forms"), k.total, "", () => setFilter("ALL"))}
        {kpiCard(pick("সম্পূর্ণ", "Complete"), k.ready, "text-emerald-700", () => setFilter("READY"))}
        {kpiCard(pick("সতর্কতা", "Warning"), k.warn, "text-amber-700", () => setFilter("WARN"))}
        {kpiCard(pick("তালিকা নেই", "No list"), k.notSet, "text-zinc-700", () => setFilter("NOT_SET"))}
        {kpiCard(pick("যাচাইকৃত আছে, তালিকা নেই", "Verified, no list"), k.gaps, "text-[#ff6c2f]", () => setFilter("GAP"))}
      </div>

      <ReproLegend />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={searchRef} className={`${inputCls} max-w-xs`} placeholder={pick("ওষুধ খুঁজুন…  ( / )", "Search drug…  ( / )")} value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="flex flex-wrap gap-1.5">{FILTERS.map((f) => <button key={f.id} type="button" className={chip(filter === f.id)} onClick={() => setFilter(f.id)}>{pick(f.label, f.labelEn)}</button>)}</div>
          </div>
          <ul className="space-y-2">
            {visible.length === 0 ? <li className="rounded-lg border border-dashed border-[var(--pd-admin-border)] p-4 text-center text-xs text-[var(--pd-admin-muted)]">{pick("এই ফিল্টারে কিছু নেই।", "Nothing in this filter.")}</li> : null}
            {visible.map((r) => {
              const on = rowKey(r) === selKey;
              const missing = r.components.filter((c) => !c.hasList && c.hasBrands);
              return (
                <li key={rowKey(r)}>
                  <button type="button" onClick={() => pickRow(r)} className={`block w-full rounded-xl border p-3 text-left transition ${on ? "border-[#ff6c2f] bg-[#fff8f4]" : "border-[var(--pd-admin-border)] hover:border-zinc-400"}`}>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 text-sm font-medium">{r.genericLabel} <span className="font-normal text-[var(--pd-admin-muted)]">— {pick(formName(r.dosageForm), FORM_EN[r.dosageForm] ?? r.dosageForm)}</span></span>
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] ${STATUS_TONE[r.status]}`}>{STATUS_ICON[r.status]} {pick(STATUS_BN[r.status], STATUS_EN[r.status])}</span>
                    </span>
                    <span className="mt-1 block text-[11px] text-[var(--pd-admin-muted)]">
                      {pick(`ব্যবহারযোগ্য ${bnNumber(r.usableCount)}/${bnNumber(r.brandCount)} ব্র্যান্ড`, `${r.usableCount}/${r.brandCount} usable brands`)}
                      {r.list && !r.list.current ? pick(" • তালিকা এখন সক্রিয় নয়", " • list not active right now") : ""}
                    </span>
                    {r.list && r.list.entries.length > 0 ? (
                      <span className="mt-1.5 flex flex-wrap gap-1">
                        {r.list.entries.map((e) => <span key={e.productId} className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] ${e.issues.length ? "bg-amber-50 text-amber-800" : "bg-zinc-100"}`}>{bnNumber(e.rank)}. {e.brandNameEn}<ReproBadges repro={e.repro} compact /></span>)}
                      </span>
                    ) : null}
                    {r.components.length > 0 ? (
                      <span className="mt-1.5 block text-[11px] text-[var(--pd-admin-muted)]">
                        {pick("কম্বো না পেলে আলাদা:", "Separate if no combo:")} {r.components.map((c) => `${c.genericKey} ${c.hasList ? "✓" : c.hasBrands ? "○" : "—"}`).join("  •  ")}
                        {missing.length ? <span className="text-amber-700">{pick(" (আলাদা তালিকা বাকি)", " (separate list missing)")}</span> : null}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <div ref={editorRef} className="lg:sticky lg:top-4 lg:self-start">
          {selected ? (
            <Editor key={`${family}|${rowKey(selected)}|${selected.list?.id ?? "new"}`} row={selected} family={family} familyBn={cov.data.speciesFamilyBn} busy={busy} run={run} reload={cov.reload} onClose={() => setSelKey(null)} />
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--pd-admin-border)] p-8 text-center text-sm text-[var(--pd-admin-muted)]">
              {pick("বাঁ দিক থেকে একটি ওষুধ বাছুন — এখানে ব্র্যান্ডের ক্রম সাজাতে পারবেন।", "Pick a drug on the left — you can arrange brand order here.")}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type RunFn = (fn: () => Promise<unknown>, okMsg: string, after?: () => void | Promise<void>) => Promise<unknown>;

function Editor({ row, family, familyBn, busy, run, reload, onClose }: { row: Row; family: string; familyBn: string; busy: boolean; run: RunFn; reload: () => Promise<void>; onClose: () => void }) {
  const { pick } = useAdminI18n();
  const initial = useMemo(() => row.list?.entries.map((e) => e.productId) ?? [], [row.list]);
  const [cands, setCands] = useState<Candidate[] | null>(null);
  const [order, setOrder] = useState<string[]>(initial);
  const [active, setActive] = useState(row.list?.isActive ?? true);
  const [from, setFrom] = useState(row.list?.effectiveFromKey ?? "");
  const [until, setUntil] = useState(row.list?.effectiveUntilKey ?? "");
  const [note, setNote] = useState(row.list?.noteInternal ?? "");
  const [find, setFind] = useState("");
  const [company, setCompany] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [tab, setTab] = useState<"EDIT" | "PREVIEW" | "HISTORY">("EDIT");

  useEffect(() => {
    let live = true;
    void apiGet<{ candidates: Candidate[] }>(`/sponsorship/candidates?genericKey=${encodeURIComponent(row.genericKey)}&dosageForm=${encodeURIComponent(row.dosageForm)}&speciesFamily=${encodeURIComponent(family)}`)
      .then((r) => { if (live) setCands(r.candidates); })
      .catch((e: unknown) => { if (live) showToast(e instanceof Error ? e.message : pick("ব্র্যান্ড আনা যায়নি", "Could not load brands"), "error"); });
    return () => { live = false; };
  }, [row.genericKey, row.dosageForm, family]);

  const dirty = useMemo(() =>
    order.join(",") !== initial.join(",") || active !== (row.list?.isActive ?? true) || from !== (row.list?.effectiveFromKey ?? "") || until !== (row.list?.effectiveUntilKey ?? "") || note !== (row.list?.noteInternal ?? ""),
  [order, initial, active, from, until, note, row.list]);

  const reset = useCallback(() => { setOrder(initial); setActive(row.list?.isActive ?? true); setFrom(row.list?.effectiveFromKey ?? ""); setUntil(row.list?.effectiveUntilKey ?? ""); setNote(row.list?.noteInternal ?? ""); }, [initial, row.list]);

  const byId = new Map((cands ?? []).map((c) => [c.id, c]));
  const companies = useMemo(() => [...new Set((cands ?? []).map((c) => c.companyNameBn).filter((x): x is string => !!x))].sort(), [cands]);
  const available = (cands ?? []).filter((c) => !order.includes(c.id))
    .filter((c) => !company || c.companyNameBn === company)
    .filter((c) => !find.trim() || `${c.brandNameEn} ${c.brandNameBn} ${c.companyNameBn ?? ""}`.toLowerCase().includes(find.trim().toLowerCase()))
    .sort((a, b) => issuesOf(a).length - issuesOf(b).length || a.brandNameEn.localeCompare(b.brandNameEn));

  const move = (from_: number, to: number) => {
    if (from_ === to || to < 0 || to >= order.length) return;
    const n = [...order]; const [x] = n.splice(from_, 1); if (x === undefined) return; n.splice(to, 0, x); setOrder(n);
  };
  const drop = (target: string) => {
    if (!dragId || dragId === target) return;
    move(order.indexOf(dragId), order.indexOf(target));
  };

  function save() {
    if (order.length === 0) { showToast(pick("অন্তত একটি ব্র্যান্ড যোগ করুন।", "Add at least one brand."), "error"); return; }
    void run(
      () => apiSend("/sponsorship", "POST", { genericKey: row.genericKey, dosageForm: row.dosageForm, speciesFamily: family, productIds: order, isActive: active, effectiveFromKey: from || null, effectiveUntilKey: until || null, noteInternal: note.trim() || null }),
      pick("তালিকা সংরক্ষিত হয়েছে", "List saved"),
      reload,
    );
  }
  function remove() {
    if (!row.list) return;
    const id = row.list.id;
    void run(() => apiSend(`/sponsorship/${id}`, "DELETE"), pick("তালিকা মুছে ফেলা হয়েছে", "List deleted"), async () => { await reload(); onClose(); });
  }

  const pill = (t: string, tone: "warn" | "bad") => <span key={t} className={`rounded-full px-2 py-0.5 text-[11px] ${tone === "warn" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"}`}>{t}</span>;
  const tone = (i: Issue) => (i === "INACTIVE" || i === "REG_EXPIRED" ? "bad" : "warn");
  const warnAny = order.some((id) => { const c = byId.get(id); return c ? issuesOf(c).length > 0 : false; });

  return (
    <section className="space-y-3 rounded-xl border border-[var(--pd-admin-border)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">{row.genericLabel} — {pick(formName(row.dosageForm), FORM_EN[row.dosageForm] ?? row.dosageForm)}</p>
          <p className="text-xs text-[var(--pd-admin-muted)]">{familyBn} • {pick(`ব্যবহারযোগ্য ${bnNumber(row.usableCount)}/${bnNumber(row.brandCount)} ব্র্যান্ড`, `${row.usableCount}/${row.brandCount} usable brands`)}</p>
        </div>
        <div className="flex items-center gap-2">
          {dirty ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800">{pick("অসংরক্ষিত পরিবর্তন", "Unsaved changes")}</span> : null}
          <button type="button" className={smallBtn} onClick={onClose}>{pick("বন্ধ", "Close")}</button>
        </div>
      </div>

      <div className="flex gap-1.5" role="tablist">
        {([[ "EDIT", pick("সম্পাদনা", "Edit") ], [ "PREVIEW", pick("ডাক্তার যা দেখবেন", "What the vet sees") ], [ "HISTORY", pick("ইতিহাস", "History") ]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`rounded-md border px-3 py-1 text-xs font-medium ${tab === id ? "border-[#ff6c2f] bg-[#fff1ea] text-[#ff6c2f]" : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)]"}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === "PREVIEW" ? <PreviewPanel row={row} family={family} cands={cands ?? []} dirty={dirty} /> : tab === "HISTORY" ? <HistoryPanel row={row} family={family} /> : !cands ? <AdminLoadingState /> : (
        <>
          <div>
            <p className="mb-1 text-xs font-medium">{pick("ক্রম — টেনে সাজান বা ↑↓ চাপুন", "Order — drag to arrange or press ↑↓")}</p>
            <ol className="space-y-1.5">
              {order.length === 0 ? <li className="rounded-lg border border-dashed border-[var(--pd-admin-border)] p-3 text-center text-xs text-[var(--pd-admin-muted)]">{pick("এখনো কোনো ব্র্যান্ড নেই — নিচ থেকে যোগ করুন।", "No brands yet — add from below.")}</li> : null}
              {order.map((id, i) => {
                const c = byId.get(id);
                const iss = c ? issuesOf(c) : [];
                return (
                  <li
                    key={id}
                    draggable
                    onDragStart={() => setDragId(id)}
                    onDragOver={(e) => { e.preventDefault(); setOverId(id); }}
                    onDrop={() => { drop(id); setDragId(null); setOverId(null); }}
                    onDragEnd={() => { setDragId(null); setOverId(null); }}
                    className={`flex flex-wrap items-center gap-2 rounded-lg border p-2 ${overId === id && dragId !== id ? "border-[#ff6c2f] bg-[#fff8f4]" : "border-[var(--pd-admin-border)]"} ${dragId === id ? "opacity-50" : ""}`}
                  >
                    <span className="cursor-grab select-none text-zinc-400" aria-hidden>⋮⋮</span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#fff1ea] text-xs font-semibold text-[#ff6c2f]">{bnNumber(i + 1)}</span>
                    <span className="min-w-0 flex-1 text-sm">
                      {c ? c.brandNameEn : id}
                      <span className="block text-[11px] text-[var(--pd-admin-muted)]">{[c?.companyNameBn, c?.strengthText].filter(Boolean).join(" • ")}</span>
                      <span className="mt-0.5 block"><ReproBadges repro={c?.repro} /></span>
                    </span>
                    {iss.map((x) => pill(pick(ISSUE_BN[x], ISSUE_EN[x]), tone(x)))}
                    <button type="button" className={smallBtn} disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={pick("উপরে", "Move up")}>↑</button>
                    <button type="button" className={smallBtn} disabled={i === order.length - 1} onClick={() => move(i, i + 1)} aria-label={pick("নিচে", "Move down")}>↓</button>
                    <button type="button" className={smallBtn} onClick={() => setOrder(order.filter((x) => x !== id))}>{pick("সরান", "Remove")}</button>
                  </li>
                );
              })}
            </ol>
            {warnAny ? <p className="mt-1 text-[11px] text-amber-700">{pick("সতর্কতাযুক্ত ব্র্যান্ড যাচাই/নিবন্ধন ঠিক না হওয়া পর্যন্ত ডাক্তারের তালিকায় আসবে না; ক্রম রেখে দেওয়া যায়।", "Flagged brands do not appear on the vet's list until verification/registration is fixed; their rank can be kept.")}</p> : null}
          </div>

          <div>
            <p className="mb-1 text-xs font-medium">{pick(`অন্যান্য ব্র্যান্ড (${bnNumber(available.length)})`, `Other brands (${available.length})`)}</p>
            <div className="mb-2 flex flex-wrap gap-2">
              <input className={`${inputCls} max-w-[12rem]`} placeholder={pick("ব্র্যান্ড/কোম্পানি খুঁজুন", "Search brand/company")} value={find} onChange={(e) => setFind(e.target.value)} />
              {companies.length > 1 ? (
                <select className={`${inputCls} max-w-[12rem]`} value={company} onChange={(e) => setCompany(e.target.value)}>
                  <option value="">{pick("সব কোম্পানি", "All companies")}</option>
                  {companies.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              ) : null}
            </div>
            <ul className="max-h-64 space-y-1 overflow-y-auto pr-1">
              {available.length === 0 ? <li className="text-xs text-[var(--pd-admin-muted)]">{pick("আর কোনো ব্র্যান্ড নেই।", "No more brands.")}</li> : null}
              {available.map((c) => {
                const iss = issuesOf(c);
                return (
                  <li key={c.id} className={`flex flex-wrap items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] p-2 ${iss.length ? "bg-zinc-50 opacity-80" : ""}`}>
                    <span className="min-w-0 flex-1 text-sm">
                      {c.brandNameEn}
                      <span className="block text-[11px] text-[var(--pd-admin-muted)]">{[c.companyNameBn, c.strengthText].filter(Boolean).join(" • ")}</span>
                      <span className="mt-0.5 block"><ReproBadges repro={c.repro} /></span>
                    </span>
                    {iss.map((x) => pill(pick(ISSUE_BN[x], ISSUE_EN[x]), tone(x)))}
                    <button type="button" className={smallBtn} onClick={() => setOrder([...order, c.id])}>{pick("+ যোগ", "+ Add")}</button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs">{pick("শুরুর তারিখ (ঐচ্ছিক)", "Start date (optional)")}<input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
            <label className="text-xs">{pick("শেষ তারিখ (ঐচ্ছিক)", "End date (optional)")}<input type="date" className={inputCls} value={until} onChange={(e) => setUntil(e.target.value)} /></label>
          </div>
          <label className="block text-xs">{pick("অভ্যন্তরীণ নোট (ঐচ্ছিক)", "Internal note (optional)")}<input className={inputCls} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> {pick("তালিকা সক্রিয়", "List active")}</label>

          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-md bg-[#ff6c2f] px-4 py-2 text-sm font-medium text-white disabled:opacity-50" disabled={busy || !dirty} onClick={save}>{pick("সংরক্ষণ", "Save")}</button>
            <button type="button" className="rounded-md border border-[var(--pd-admin-border)] px-4 py-2 text-sm disabled:opacity-50" disabled={busy || !dirty} onClick={reset}>{pick("বাতিল", "Cancel")}</button>
            {row.list ? <button type="button" className="ml-auto rounded-md border border-red-300 px-4 py-2 text-sm text-red-700 disabled:opacity-50" disabled={busy} onClick={remove}>{pick("তালিকা মুছুন", "Delete list")}</button> : null}
          </div>
        </>
      )}
    </section>
  );
}

type Opts = { groups: Array<{ code: string; nameBn: string }>; targets: Array<{ code: string; nameBn: string }> };
type Preview = { shown: Array<{ productId: string; brandNameEn: string; companyNameBn: string | null }>; hidden: Array<{ productId: string; brandNameEn: string; rank: number; reason: "EXCLUDED" | "NOT_ELIGIBLE" }> };
const qs = (o: Record<string, string>) => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&");

/** Runs the real vet-side suggestion for the SAVED list, so the admin sees exactly what a vet will see. */
function PreviewPanel({ row, family, cands, dirty }: { row: Row; family: string; cands: Candidate[]; dirty: boolean }) {
  const { pick } = useAdminI18n();
  const base = qs({ genericKey: row.genericKey, dosageForm: row.dosageForm, speciesFamily: family });
  const [opts, setOpts] = useState<Opts | null>(null);
  const [target, setTarget] = useState("");
  const [group, setGroup] = useState("");
  const [repro, setRepro] = useState("UNKNOWN");
  const [lact, setLact] = useState("UNKNOWN");
  const [gone, setGone] = useState<string[]>([]);
  const [res, setRes] = useState<Preview | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void apiGet<Opts>(`/sponsorship/preview?${base}`)
      .then((o) => { if (!live) return; setOpts(o); setTarget((t) => t || o.targets[0]?.code || ""); setGroup((g) => g || o.groups[0]?.code || ""); })
      .catch((e: unknown) => { if (live) setErr(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load")); });
    return () => { live = false; };
  }, [base]);

  useEffect(() => {
    if (!target || !group) return;
    let live = true;
    setErr(null);
    void apiGet<Preview>(`/sponsorship/preview?${base}&${qs({ targetCode: target, groupCode: group, reproductiveState: repro, lactationState: lact, excludeProductIds: gone.join(",") })}`)
      .then((r) => { if (live) setRes(r); })
      .catch((e: unknown) => { if (live) setErr(e instanceof Error ? e.message : pick("প্রিভিউ আনা যায়নি", "Could not load preview")); });
    return () => { live = false; };
  }, [base, target, group, repro, lact, gone]);

  if (err) return <AdminErrorState message={err} />;
  if (!opts) return <AdminLoadingState />;
  if (opts.groups.length === 0 || opts.targets.length === 0) return <p className="text-sm text-[var(--pd-admin-muted)]">{pick("এই ওষুধ-ফর্মের কোনো ব্র্যান্ড এই প্রজাতির গ্রুপ/টার্গেটে নিবন্ধিত নয়, তাই প্রিভিউ চালানো যাচ্ছে না।", "No brand of this drug form is registered for this species' group/target, so the preview cannot run.")}</p>;
  const sel = `${inputCls}`;
  const rankedIds = new Set(row.list?.entries.map((e) => e.productId) ?? []);
  const pickable = cands.filter((c) => rankedIds.has(c.id) || c.verification === "VERIFIED");
  return (
    <div className="space-y-3">
      {dirty ? <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{pick("প্রিভিউ সংরক্ষিত তালিকা অনুযায়ী — আপনার অসংরক্ষিত পরিবর্তন এতে নেই।", "Preview follows the saved list — your unsaved changes are not reflected.")}</p> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs">{pick("কৃমির ধরন", "Worm target")}<select className={sel} value={target} onChange={(e) => setTarget(e.target.value)}>{opts.targets.map((t) => <option key={t.code} value={t.code}>{t.nameBn}</option>)}</select></label>
        <label className="text-xs">{pick("প্রাণীর গ্রুপ", "Animal group")}<select className={sel} value={group} onChange={(e) => setGroup(e.target.value)}>{opts.groups.map((g) => <option key={g.code} value={g.code}>{g.nameBn}</option>)}</select></label>
        <label className="text-xs">{pick("গর্ভাবস্থা", "Pregnancy")}<select className={sel} value={repro} onChange={(e) => setRepro(e.target.value)}><option value="UNKNOWN">{pick("অজানা", "Unknown")}</option><option value="NOT_PREGNANT">{pick("গর্ভবতী নয়", "Not pregnant")}</option><option value="PREGNANT">{pick("গর্ভবতী", "Pregnant")}</option><option value="NOT_APPLICABLE">{pick("প্রযোজ্য নয়", "Not applicable")}</option></select></label>
        <label className="text-xs">{pick("দুগ্ধদান", "Lactation")}<select className={sel} value={lact} onChange={(e) => setLact(e.target.value)}><option value="UNKNOWN">{pick("অজানা", "Unknown")}</option><option value="NOT_LACTATING">{pick("দুগ্ধ দিচ্ছে না", "Not lactating")}</option><option value="LACTATING">{pick("দুগ্ধদানকারী", "Lactating")}</option><option value="NOT_APPLICABLE">{pick("প্রযোজ্য নয়", "Not applicable")}</option></select></label>
      </div>
      <div>
        <p className="mb-1 text-xs font-medium">{pick("দোকানে নেই (চাপলে বাদ যাবে)", "Not in shop (tap to exclude)")}</p>
        <div className="flex flex-wrap gap-1.5">
          {pickable.map((c) => { const on = gone.includes(c.id); return <button key={c.id} type="button" className={`rounded-full border px-2.5 py-0.5 text-[11px] ${on ? "border-red-300 bg-red-50 text-red-700 line-through" : "border-[var(--pd-admin-border)]"}`} onClick={() => setGone(on ? gone.filter((x) => x !== c.id) : [...gone, c.id])}>{c.brandNameEn}</button>; })}
        </div>
      </div>
      {!res ? <AdminLoadingState /> : (
        <div className="space-y-2">
          <p className="text-xs font-medium">{pick("ডাক্তার এই ক্রমে দেখবেন:", "The vet will see them in this order:")}</p>
          <ol className="space-y-1">
            {res.shown.length === 0 ? <li className="rounded-lg border border-dashed border-[var(--pd-admin-border)] p-3 text-center text-xs text-[var(--pd-admin-muted)]">{pick("এই শর্তে এই ওষুধের কোনো ব্র্যান্ড দেখানো হবে না।", "No brand of this drug will be shown under these conditions.")}</li> : null}
            {res.shown.map((p, i) => <li key={p.productId} className="flex items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] p-2 text-sm"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold">{bnNumber(i + 1)}</span>{p.brandNameEn}<span className="text-[11px] text-[var(--pd-admin-muted)]">{p.companyNameBn ?? ""}</span></li>)}
          </ol>
          {res.hidden.length > 0 ? (
            <div>
              <p className="mb-1 text-xs font-medium">{pick("তালিকায় আছে কিন্তু দেখানো হচ্ছে না:", "On the list but not shown:")}</p>
              <ul className="space-y-1">{res.hidden.map((h) => <li key={h.productId} className="rounded-lg bg-zinc-50 px-2 py-1 text-xs">{bnNumber(h.rank)}. {h.brandNameEn} — {h.reason === "EXCLUDED" ? pick("দোকানে নেই বলে বাদ", "Excluded (not in shop)") : pick("এই শর্তে যোগ্য নয় (যাচাই/নিবন্ধন/গর্ভ-দুগ্ধ নিরাপত্তা/গ্রুপ)", "Not eligible under these conditions (verification/registration/pregnancy-lactation safety/group)")}</li>)}</ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

type HItem = { id: string; action: string; createdAt: string; actor: string | null; changes: string[] };
const ACTION_BN: Record<string, string> = { SAVE: "সংরক্ষণ", DELETE: "মুছে ফেলা", COPY: "কপি" };
const ACTION_EN: Record<string, string> = { SAVE: "Saved", DELETE: "Deleted", COPY: "Copied" };

function HistoryPanel({ row, family }: { row: Row; family: string }) {
  const { lang, pick } = useAdminI18n();
  const [items, setItems] = useState<HItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void apiGet<{ items: HItem[] }>(`/sponsorship/history?${qs({ genericKey: row.genericKey, dosageForm: row.dosageForm, speciesFamily: family })}`)
      .then((r) => { if (live) setItems(r.items); })
      .catch((e: unknown) => { if (live) setErr(e instanceof Error ? e.message : pick("ইতিহাস আনা যায়নি", "Could not load history")); });
    return () => { live = false; };
  }, [row.genericKey, row.dosageForm, family]);
  if (err) return <AdminErrorState message={err} />;
  if (!items) return <AdminLoadingState />;
  if (items.length === 0) return <p className="text-sm text-[var(--pd-admin-muted)]">{pick("এই তালিকায় এখনো কোনো পরিবর্তন নথিভুক্ত নেই।", "No changes recorded on this list yet.")}</p>;
  return (
    <ol className="space-y-2">
      {items.map((h) => (
        <li key={h.id} className="rounded-lg border border-[var(--pd-admin-border)] p-2.5">
          <p className="text-xs text-[var(--pd-admin-muted)]">{new Date(h.createdAt).toLocaleString(lang === "en" ? "en-US" : "bn-BD")} • {pick(ACTION_BN[h.action] ?? h.action, ACTION_EN[h.action] ?? h.action)}{h.actor ? ` • ${h.actor}` : ""}</p>
          <ul className="mt-1 space-y-0.5 text-sm">{h.changes.map((c) => <li key={c}>• {c}</li>)}</ul>
        </li>
      ))}
    </ol>
  );
}

type CopyRes = { copied: number; skippedExisting: number; skippedNoBrands: number; droppedBrands: number };

/** Copies the lists of another species family that this one does not have yet (brands not registered here are dropped). */
function CopyBar({ target, families, busy, run, reload }: { target: string; families: Array<{ code: string; nameBn: string }>; busy: boolean; run: RunFn; reload: () => Promise<void> }) {
  const { pick } = useAdminI18n();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState("");
  const [plan, setPlan] = useState<CopyRes | null>(null);
  const sources = families.filter((f) => f.code !== target);
  useEffect(() => { setPlan(null); setFrom(""); }, [target]);
  async function check(src: string) {
    setFrom(src); setPlan(null);
    if (!src) return;
    try { setPlan(await apiSend<CopyRes>("/sponsorship/copy", "POST", { fromFamily: src, toFamily: target, dryRun: true })); }
    catch (e) { showToast(e instanceof Error ? e.message : pick("হিসাব করা যায়নি", "Could not calculate"), "error"); }
  }
  if (!open) return <button type="button" className={smallBtn} onClick={() => setOpen(true)}>{pick("অন্য প্রজাতি থেকে কপি", "Copy from another species")}</button>;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] p-2 text-xs">
      <select className={`${inputCls} max-w-[11rem]`} value={from} onChange={(e) => void check(e.target.value)}>
        <option value="">{pick("উৎস বাছুন…", "Select source…")}</option>
        {sources.map((f) => <option key={f.code} value={f.code}>{f.nameBn}</option>)}
      </select>
      {plan ? <span>{pick(`নতুন কপি ${bnNumber(plan.copied)}টি • আগে থেকে আছে ${bnNumber(plan.skippedExisting)}টি • ব্র্যান্ড নেই বলে বাদ ${bnNumber(plan.skippedNoBrands)}টি • বাদ পড়া ব্র্যান্ড ${bnNumber(plan.droppedBrands)}টি`, `New copies ${plan.copied} • already present ${plan.skippedExisting} • skipped (no brand) ${plan.skippedNoBrands} • dropped brands ${plan.droppedBrands}`)}</span> : null}
      <button type="button" className="rounded-md bg-[#ff6c2f] px-3 py-1 text-white disabled:opacity-50" disabled={busy || !plan || plan.copied === 0}
        onClick={() => void run(() => apiSend("/sponsorship/copy", "POST", { fromFamily: from, toFamily: target }), pick("তালিকা কপি হয়েছে", "Lists copied"), async () => { await reload(); setOpen(false); })}>{pick("কপি করুন", "Copy")}</button>
      <button type="button" className={smallBtn} onClick={() => setOpen(false)}>{pick("বন্ধ", "Close")}</button>
    </div>
  );
}

function exportCsv(cov: Coverage) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const head = ["প্রজাতি", "ওষুধ", "ফর্ম", "স্ট্যাটাস", "ব্র্যান্ড (নিবন্ধিত)", "ব্যবহারযোগ্য", "ক্রম"];
  const lines = cov.rows.map((r) => [cov.speciesFamilyBn, r.genericLabel, formName(r.dosageForm), STATUS_BN[r.status], r.brandCount, r.usableCount, (r.list?.entries ?? []).map((e) => `${e.rank}. ${e.brandNameEn}`).join(" > ")]);
  const csv = "\uFEFF" + [head, ...lines].map((l) => l.map(esc).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = `brand-priority-${cov.speciesFamily.toLowerCase()}.csv`; a.click();
  URL.revokeObjectURL(url);
}
