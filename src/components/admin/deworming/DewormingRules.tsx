"use client";

import { CalendarClock, ClipboardCheck, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { MODE_BN, REPRO_BN, SEX_BN, StatusBadge, UH_BN, apiSend, bandsOf, dateOnly, inputCls, smallBtn, speciesName, useApi, useFlash, type DewormCatalog, type DewormRule, type DewormVersion, type RuleStatus } from "./api";
import { Field, Toolbar, autoCode, humanDays } from "../vaccination/ui";
import { reviewHref } from "./verification-shared";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

/** Left-edge colour per version status — lets the eye sort a long list without reading every badge. */
const STATUS_BORDER: Record<RuleStatus, string> = {
  DRAFT: "border-l-zinc-300 dark:border-l-zinc-600",
  IN_REVIEW: "border-l-blue-400",
  APPROVED: "border-l-amber-400",
  ACTIVE: "border-l-green-500",
  SUPERSEDED: "border-l-zinc-200 dark:border-l-zinc-700",
  WITHDRAWN: "border-l-red-400",
};

type Lang = "bn" | "en";
const EN_SEX: Record<string, string> = { ALL: "All", MALE: "Male", FEMALE: "Female" };
const EN_MODE: Record<string, string> = { ROUTINE: "Routine schedule", ON_INDICATION: "Only on signs/test" };
const EN_REPRO: Record<string, string> = { NO_RESTRICTION: "No restriction", PRODUCT_CHECK: "Check the product label", VET_REVIEW: "Vet assessment", DEFER: "Deferred", CONTRAINDICATED: "Contraindicated" };
const EN_UH: Record<string, string> = { DUE_NOW: "Added to the due list now", VET_REVIEW: "Vet decides" };

export function summary(v: DewormVersion, gname: (c: string) => string, speciesOf: (c: string[]) => string, lang: Lang = "bn"): string[] {
  const en = lang === "en";
  const out: string[] = [];
  out.push(`${speciesOf(v.groupCodes)}${en ? "Group" : "গ্রুপ"}: ${v.groupCodes.map(gname).join(", ") || "—"} • ${en ? "Sex" : "লিঙ্গ"}: ${en ? (EN_SEX[v.sex] ?? v.sex) : SEX_BN[v.sex]} • ${en ? (EN_MODE[v.scheduleMode] ?? v.scheduleMode) : MODE_BN[v.scheduleMode]}`);
  if (v.minAgeDays !== null || v.maxAgeDays !== null) out.push(`${en ? "Age" : "বয়স"}: ${v.minAgeDays !== null ? humanDays(v.minAgeDays) : "—"} ${en ? "to" : "থেকে"} ${v.maxAgeDays !== null ? humanDays(v.maxAgeDays) : en ? "unlimited" : "সীমাহীন"}`);
  const bands = bandsOf(v);
  if (bands.length) out.push(`${en ? "Age bands" : "বয়স-ব্যান্ড"}: ${bands.map((b) => `${humanDays(b.fromAgeDays)}${b.toAgeDays !== null ? `–${humanDays(b.toAgeDays)}` : "+"} → ${b.intervalDays !== null ? (en ? `every ${humanDays(b.intervalDays)}` : `প্রতি ${humanDays(b.intervalDays)}`) : en ? "no longer regular" : "আর নিয়মিত নয়"}`).join(" | ")}`);
  out.push(v.weightRequired ? `${en ? "Weight required" : "ওজন আবশ্যক"}${v.weightMaxAgeDays !== null ? (en ? ` (latest ${humanDays(v.weightMaxAgeDays)} old)` : ` (সর্বোচ্চ ${humanDays(v.weightMaxAgeDays)} আগের)`) : ""}` : en ? "Weight not needed" : "ওজন লাগে না");
  if (v.pregnancyPolicy) out.push(`${en ? "In pregnancy" : "গর্ভাবস্থায়"}: ${en ? (EN_REPRO[v.pregnancyPolicy] ?? v.pregnancyPolicy) : REPRO_BN[v.pregnancyPolicy] ?? v.pregnancyPolicy}`);
  if (v.lactationPolicy) out.push(`${en ? "While lactating" : "দুগ্ধবতী অবস্থায়"}: ${en ? (EN_REPRO[v.lactationPolicy] ?? v.lactationPolicy) : REPRO_BN[v.lactationPolicy] ?? v.lactationPolicy}`);
  if (v.unknownHistoryPolicy) out.push(`${en ? "If prior history unknown" : "আগের ইতিহাস অজানা হলে"}: ${en ? (EN_UH[v.unknownHistoryPolicy] ?? v.unknownHistoryPolicy) : UH_BN[v.unknownHistoryPolicy] ?? v.unknownHistoryPolicy}`);
  return out;
}

/** Status changes that matter clinically (review, approval, activation, withdrawal) now live in the verification center. */
const TRANSITIONS: Record<RuleStatus, [RuleStatus, string][]> = {
  DRAFT: [],
  IN_REVIEW: [],
  APPROVED: [],
  ACTIVE: [],
  SUPERSEDED: [],
  WITHDRAWN: [],
};
const REVIEW_LABEL: Partial<Record<RuleStatus, string>> = { DRAFT: "রিভিউয়ে জমা দিন", IN_REVIEW: "রিভিউ পেজ", APPROVED: "চালু করুন", ACTIVE: "ইতিহাস / প্রত্যাহার" };
const REVIEW_LABEL_EN: Partial<Record<RuleStatus, string>> = { DRAFT: "Submit for review", IN_REVIEW: "Review page", APPROVED: "Activate", ACTIVE: "History / withdraw" };

type ImportReport = {
  dryRun: boolean;
  targetsCreated: number;
  created: number;
  skippedUnknownTarget: { index: number; targetCode: string }[];
  structuralErrors: { index: number; messageBn: string }[];
  incompleteDrafts: { ruleCode: string; issues: { messageBn: string }[] }[];
};

const TEMPLATE = {
  catalog: { targets: [{ code: "TARGET_CODE", nameBn: "টার্গেটের নাম", nameEn: "Target name" }] },
  rules: [{ ruleCode: "DW_RULE_CODE", targetCode: "TARGET_CODE", groupCodes: ["গ্রুপ কোড"], scheduleMode: "ROUTINE", sex: "ALL", minAgeDays: null, maxAgeDays: null, bands: [{ fromAgeDays: 0, toAgeDays: null, intervalDays: null, graceDays: 0 }], weightRequired: true, weightMaxAgeDays: 30, pregnancyPolicy: "PRODUCT_CHECK", lactationPolicy: "PRODUCT_CHECK", unknownHistoryPolicy: "VET_REVIEW", instructionsBn: null, sourceNote: "প্রাণী ডাক্তার ক্লিনিক্যাল টিম — রেফারেন্স/তারিখ" }],
};

export function DewormingRules() {
  const rules = useApi<{ rules: DewormRule[] }>("/rules");
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const { lang, pick } = useAdminI18n();
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("");
  const [newTarget, setNewTarget] = useState("");
  const [newSpecies, setNewSpecies] = useState("");
  const [trans, setTrans] = useState<{ v: DewormVersion; to: RuleStatus; label: string; from: string } | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [packText, setPackText] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [importErr, setImportErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const gname = useMemo(() => { const m = new Map((cat.data?.groups ?? []).map((g) => [g.code, g.nameBn])); return (c: string) => m.get(c) ?? c; }, [cat.data]);
  const speciesOf = (codes: string[]) => { const sp = [...new Set((cat.data?.groups ?? []).filter((g) => codes.includes(g.code)).map((g) => speciesName(g.speciesCode)))]; return sp.length ? pick(`প্রজাতি: ${sp.join(", ")} • `, `Species: ${sp.join(", ")} • `) : ""; };

  if (rules.error || cat.error) return <AdminErrorState message={(rules.error ?? cat.error) as string} onRetry={() => { void rules.reload(); void cat.reload(); }} />;
  if (!rules.data || !cat.data) return <AdminLoadingState />;

  const speciesOptions = [...new Set(cat.data.groups.map((g) => g.speciesCode))];
  const shown = rules.data.rules.filter((r) => {
    const t = q.trim().toLowerCase();
    return (!t || r.target.nameBn.toLowerCase().includes(t) || r.code.toLowerCase().includes(t)) && (!statusF || r.versions.some((v) => v.status === statusF));
  });

  async function createRule() {
    const t = cat.data!.targets.find((x) => x.code === newTarget);
    if (!t || !newSpecies) return;
    await run(async () => {
      await apiSend("/rules", "POST", { code: autoCode(`DW_${newSpecies}`, t.code).replace(/[^A-Z0-9_]/g, "_"), targetCode: t.code });
    }, pick(`“${t.nameBn}” (${speciesName(newSpecies)}) রুল তৈরি হয়েছে। এখন ‘নতুন ভার্সন’ দিয়ে সময়সূচি লিখুন।`, `Rule “${t.nameBn}” (${speciesName(newSpecies)}) created. Now write the schedule with ‘New version’.`), async () => { setNewTarget(""); setNewSpecies(""); await rules.reload(); });
  }

  async function doImport(dryRun: boolean) {
    setImportErr(null); setReport(null);
    try {
      const res = await apiSend<ImportReport>("/rules/import", "POST", { pack: JSON.parse(packText), dryRun });
      setReport(res);
      if (!dryRun) { await rules.reload(); await cat.reload(); }
    } catch (e) { setImportErr(e instanceof SyntaxError ? pick("ফাইলটি সঠিক JSON নয়।", "The file is not valid JSON.") : e instanceof Error ? e.message : pick("ব্যর্থ হয়েছে", "Failed")); }
  }

  return (
    <div className="space-y-6" lang={lang}>
      <AdminPageHeader
        title={pick("কৃমিনাশক সময়সূচি রুল", "Deworming schedule rules")}
        description={pick("প্রতিটি রুল ভার্সনভিত্তিক; একটি ভার্সন শুধু একটি প্রজাতির। শুধু ‘সক্রিয়’ ভার্সন ব্যবহার হয়। ক্লিনিক্যাল মান অবশ্যই ক্লিনিক্যাল টিমের দেওয়া হতে হবে।", "Each rule is version-based; one version covers only one species. Only the ‘active’ version is used. Clinical values must come from the clinical team.")}
        actions={<AdminActionButton variant="secondary" onClick={() => { setShowImport(true); setReport(null); setImportErr(null); }}>{pick("রুল প্যাক ইমপোর্ট", "Import rule pack")}</AdminActionButton>}
      />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <AdminFormSection title={pick("এটা কীভাবে কাজ করে", "How this works")}>
        <ol className="grid gap-3 text-sm sm:grid-cols-4">
          {[
            pick("টার্গেট ও প্রজাতি বেছে একটা রুল তৈরি করুন", "Pick a target and species to create a rule"),
            pick("তাতে একটা ‘নতুন ভার্সন’ খুলে বয়স/মাত্রার সময়সূচি লিখুন", "Open a ‘new version’ on it and write the age/dose schedule"),
            pick("ভার্সনটা ভেরিফিকেশন সেন্টার থেকে রিভিউ ও অনুমোদন করান", "Have the version reviewed and approved from the Verification centre"),
            pick("অনুমোদিত হলে এখানেই ‘সক্রিয়’ করুন — এর পর থেকেই সুপারিশ তৈরি হবে", "Once approved, activate it here — recommendations start from that point"),
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#ff6c2f]/10 text-xs font-bold text-[#c2410c] dark:text-[#ff6c2f]">{i + 1}</span>
              <span className="text-[var(--pd-admin-muted)]">{step}</span>
            </li>
          ))}
        </ol>
      </AdminFormSection>

      <AdminFormSection title={pick("নতুন রুল", "New rule")} description={cat.data.targets.length === 0 ? pick("আগে একটি টার্গেট দরকার — ‘টার্গেট ও গ্রুপ’ পেজ বা রুল প্যাক ইমপোর্ট ব্যবহার করুন।", "A target is needed first — use the ‘Targets & groups’ page or import a rule pack.") : pick("টার্গেট ও প্রজাতি বাছুন, তারপর ভার্সনে সময়সূচি লিখুন।", "Pick a target and species, then write the schedule in a version.")}>
        <Toolbar>
          <select className={`${inputCls} max-w-xs`} value={newTarget} onChange={(e) => setNewTarget(e.target.value)}>
            <option value="">{pick("টার্গেট বাছুন…", "Select a target…")}</option>
            {cat.data.targets.filter((t) => t.status !== "ARCHIVED").map((t) => <option key={t.code} value={t.code}>{t.nameBn}</option>)}
          </select>
          <select className={`${inputCls} max-w-[12rem]`} value={newSpecies} onChange={(e) => setNewSpecies(e.target.value)}>
            <option value="">{pick("প্রজাতি…", "Species…")}</option>
            {speciesOptions.map((s) => <option key={s} value={s}>{speciesName(s)}</option>)}
          </select>
          <AdminActionButton disabled={!newTarget || !newSpecies || busy} onClick={() => void createRule()}><Plus className="mr-1 inline size-4" aria-hidden />{pick("রুল তৈরি করুন", "Create rule")}</AdminActionButton>
        </Toolbar>
      </AdminFormSection>

      <AdminFormSection title={pick("তালিকা খুঁজুন", "Find in the list")}>
        <Toolbar>
          <div className="relative min-w-[14rem] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--pd-admin-muted)]" aria-hidden />
            <input className={`${inputCls} pl-9`} placeholder={pick("টার্গেট বা কোড খুঁজুন…", "Search target or code…")} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className={`${inputCls} max-w-[12rem]`} value={statusF} onChange={(e) => setStatusF(e.target.value)}>
            <option value="">{pick("সব অবস্থা", "All statuses")}</option><option value="ACTIVE">{pick("সক্রিয়", "Active")}</option><option value="APPROVED">{pick("অনুমোদিত", "Approved")}</option><option value="IN_REVIEW">{pick("রিভিউতে", "In review")}</option><option value="DRAFT">{pick("ড্রাফট", "Draft")}</option>
          </select>
        </Toolbar>
      </AdminFormSection>

      {shown.length === 0 ? <p className="py-6 text-center text-sm text-[var(--pd-admin-muted)]">{rules.data.rules.length === 0 ? pick("এখনো কোনো রুল নেই। ‘রুল প্যাক ইমপোর্ট’ দিয়ে ড্রাফট আনুন, অথবা ওপরে রুল তৈরি করুন।", "No rules yet. Import drafts with ‘Import rule pack’, or create a rule above.") : pick("ফিল্টারের সাথে মিলে এমন রুল নেই।", "No rules match the filters.")}</p> : null}

      {shown.map((r) => {
        const hasActive = r.versions.some((v) => v.status === "ACTIVE");
        const sp = r.versions[0] ? speciesOf(r.versions[0].groupCodes).replace(/ • $/, "").replace(/^(প্রজাতি: |Species: )/, "") : "";
        return (
          <AdminFormSection
            key={r.id}
            title={
              <span className="flex flex-wrap items-center gap-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#ff6c2f]/10 text-[#c2410c] dark:text-[#ff6c2f]" aria-hidden><CalendarClock className="size-4" /></span>
                {r.target.nameBn}{sp ? ` — ${sp}` : ""}
                <AdminBadge variant={hasActive ? "success" : "neutral"}>{hasActive ? pick("চালু আছে", "Active") : pick("চালু নেই", "Not active")}</AdminBadge>
              </span>
            }
            description={<code className="rounded-md bg-[var(--pd-admin-app-bg)] px-1.5 py-0.5 font-mono text-[0.6875rem]">{r.code}</code>}
          >
            <div className="space-y-2">
              {r.versions.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">{pick("কোনো ভার্সন নেই।", "No versions.")}</p> : null}
              {r.versions.map((v) => (
                <div key={v.id} className={`rounded-xl border border-l-4 border-[var(--pd-admin-border)] p-3 text-sm ${STATUS_BORDER[v.status]}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{pick(`ভার্সন ${v.versionNo}`, `Version ${v.versionNo}`)}</span><StatusBadge status={v.status} />
                    {v.effectiveFrom ? <span className="text-xs text-[var(--pd-admin-muted)]">{pick(`কার্যকর ${dateOnly(v.effectiveFrom)}`, `Effective ${dateOnly(v.effectiveFrom)}`)}{v.effectiveUntil ? ` – ${dateOnly(v.effectiveUntil)}` : ""}</span> : null}
                    <AdminRowActions>
                      {v.status === "DRAFT" ? <AdminIconButton icon={Pencil} label={pick("সম্পাদনা", "Edit")} tone="primary" href={`/admin/deworming/rules/${r.id}/versions/${v.id}`} /> : null}
                      {REVIEW_LABEL[v.status] ? <AdminIconButton icon={ClipboardCheck} label={pick(REVIEW_LABEL[v.status]!, REVIEW_LABEL_EN[v.status]!)} tone="info" href={reviewHref("RULE_VERSION", v.id)} /> : null}
                      {TRANSITIONS[v.status].map(([to, label]) => <button key={to} className={smallBtn} disabled={busy} onClick={() => setTrans({ v, to, label, from: new Date().toISOString().slice(0, 10) })}>{label}</button>)}
                      {v.status === "DRAFT" ? <AdminIconButton icon={Trash2} label={pick("মুছুন", "Delete")} tone="danger" onClick={async () => { if (await adminConfirm(pick("এই ড্রাফট মুছবেন?", "Delete this draft?"))) void run(() => apiSend(`/rule-versions/${v.id}`, "DELETE"), pick("মুছে ফেলা হয়েছে", "Deleted"), rules.reload); }} /> : null}
                    </AdminRowActions>
                  </div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[var(--pd-admin-muted)]">{summary(v, gname, speciesOf, lang).map((l, i) => <li key={i}>{l}</li>)}</ul>
                  {v.instructionsBn ? <p className="mt-1 text-xs">{v.instructionsBn}</p> : null}
                  {v.sourceNote ? <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">{pick("সূত্র:", "Source:")} {v.sourceNote}</p> : null}
                </div>
              ))}
            </div>
            <AdminActionButton variant="secondary" className="mt-3" href={`/admin/deworming/rules/${r.id}/versions/new`}>
              <Plus className="size-4" aria-hidden />{pick("নতুন ভার্সন (ড্রাফট)", "New version (draft)")}{r.versions.length ? pick(" — সর্বশেষটি কপি করে", " — copies the latest") : ""}
            </AdminActionButton>
          </AdminFormSection>
        );
      })}

      {trans ? (
        <AdminModal title={`${trans.label} — ${pick("ভার্সন", "Version")} ${trans.v.versionNo}`} onClose={() => setTrans(null)}
          footer={<div className="flex justify-end gap-2"><AdminActionButton variant="secondary" onClick={() => setTrans(null)}>{pick("বাতিল", "Cancel")}</AdminActionButton><AdminActionButton disabled={busy} onClick={() => { const body: Record<string, unknown> = { to: trans.to }; if (trans.to === "ACTIVE") body.effectiveFromKey = trans.from; void run(() => apiSend(`/rule-versions/${trans.v.id}/transition`, "POST", body), pick("অবস্থা বদলেছে", "Status changed"), async () => { await rules.reload(); setTrans(null); }); }}>{pick("নিশ্চিত করুন", "Confirm")}</AdminActionButton></div>}>
          {trans.to === "ACTIVE" ? <><p className="mb-3 text-sm">{pick("সক্রিয় করলে এই ভার্সন থেকে কৃমিনাশক সুপারিশ তৈরি হবে এবং একই রুলের আগের সক্রিয় ভার্সন প্রতিস্থাপিত হবে।", "Activating this version will generate deworming recommendations from it and replace the previous active version of the same rule.")}</p><Field label={pick("কার্যকর শুরুর তারিখ", "Effective start date")} required><input type="date" className={inputCls} value={trans.from} onChange={(e) => setTrans({ ...trans, from: e.target.value })} /></Field></> : <p className="text-sm">{trans.to === "WITHDRAWN" ? pick("বাতিল করলে এই রুল থেকে আর সুপারিশ তৈরি হবে না।", "Withdrawing this will stop recommendations from this rule.") : pick("অবস্থা পরিবর্তন করবেন?", "Change the status?")}</p>}
        </AdminModal>
      ) : null}

      {showImport ? (
        <AdminModal title={pick("রুল প্যাক ইমপোর্ট", "Import rule pack")} description={pick("ক্লিনিক্যাল টিমের JSON ফাইল। আগে ‘যাচাই (ড্রাই-রান)’ করুন। ইমপোর্ট শুধু ড্রাফট তৈরি করে — কিছুই সক্রিয় করে না।", "The clinical team's JSON file. Run ‘Validate (dry-run)’ first. Import only creates drafts — it activates nothing.")} onClose={() => setShowImport(false)}
          footer={<div className="flex flex-wrap justify-end gap-2"><AdminActionButton variant="secondary" disabled={!packText} onClick={() => void doImport(true)}>{pick("যাচাই (ড্রাই-রান)", "Validate (dry-run)")}</AdminActionButton><AdminActionButton disabled={!packText || !report || !report.dryRun || report.structuralErrors.length > 0} onClick={async () => { if (await adminConfirm(pick("ড্রাফট হিসেবে ইমপোর্ট করবেন?", "Import as drafts?"))) void doImport(false); }}>{pick("ইমপোর্ট করুন", "Import")}</AdminActionButton></div>}>
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setPackText(await f.text()); setReport(null); } }} />
              <AdminActionButton variant="secondary" onClick={() => fileRef.current?.click()}>{pick("JSON ফাইল বাছুন", "Choose JSON file")}</AdminActionButton>
              <AdminActionButton variant="ghost" onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(TEMPLATE, null, 2)], { type: "application/json" })); a.download = "deworming-rule-pack-template.json"; a.click(); }}>{pick("টেমপ্লেট ডাউনলোড", "Download template")}</AdminActionButton>
            </div>
            <textarea className={`${inputCls} font-mono text-xs`} rows={6} placeholder={pick("অথবা এখানে JSON পেস্ট করুন", "Or paste JSON here")} value={packText} onChange={(e) => { setPackText(e.target.value); setReport(null); }} />
            <AdminToastNotice message={importErr} kind="error" onDismiss={() => setImportErr(null)} />
            {report ? (
              <div className="space-y-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
                <div className="font-semibold">{report.dryRun ? pick("যাচাইয়ের ফল (কিছু সংরক্ষিত হয়নি)", "Validation result (nothing saved)") : pick("ইমপোর্ট সম্পন্ন", "Import complete")}</div>
                <div>{pick("নতুন টার্গেট:", "New targets:")} <b>{report.targetsCreated}</b> • {pick("তৈরি হবে/হয়েছে:", "will be/created:")} <b>{report.created}</b>{pick("টি ড্রাফট", " drafts")}</div>
                {report.skippedUnknownTarget.length ? <div className="text-amber-700">{pick("অজানা টার্গেটের কারণে বাদ:", "Skipped (unknown target):")} {report.skippedUnknownTarget.map((x) => `#${x.index + 1} (${x.targetCode})`).join(", ")}</div> : null}
                <AdminToastNotice kind="error" duration={12000} message={report.structuralErrors.length
                  ? pick(`কাঠামোগত ত্রুটি: ${report.structuralErrors.length}টি। বিস্তারিত যাচাইয়ের ফলে দেখুন।`, `Structural errors: ${report.structuralErrors.length}. See the detailed validation result.`) : null} />
                {report.structuralErrors.length ? <details><summary className="cursor-pointer">{pick("কাঠামোগত ত্রুটির বিস্তারিত", "Structural error details")} ({report.structuralErrors.length})</summary><ul className="list-disc pl-5">{report.structuralErrors.map((x, i) => <li key={i}>{x.index >= 0 ? `#${x.index + 1}: ` : ""}{x.messageBn}</li>)}</ul></details> : null}
                {report.incompleteDrafts.length ? <div className="text-amber-700">{pick("অসম্পূর্ণ ড্রাফট (পরে সম্পাদনা করতে হবে):", "Incomplete drafts (to edit later):")} <ul className="list-disc pl-5">{report.incompleteDrafts.map((x) => <li key={x.ruleCode}>{x.ruleCode}: {x.issues.map((i) => i.messageBn).join("; ")}</li>)}</ul></div> : null}
                {report.dryRun && !report.structuralErrors.length ? <AdminBadge variant="success">{pick("ইমপোর্টের জন্য প্রস্তুত", "Ready to import")}</AdminBadge> : null}
              </div>
            ) : null}
          </div>
        </AdminModal>
      ) : null}
    </div>
  );
}
