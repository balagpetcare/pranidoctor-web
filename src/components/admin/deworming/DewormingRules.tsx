"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import { MODE_BN, REPRO_BN, SEX_BN, StatusBadge, UH_BN, apiSend, bandsOf, dangerBtn, dateOnly, inputCls, smallBtn, speciesName, useApi, useFlash, type DewormCatalog, type DewormRule, type DewormVersion, type RuleStatus } from "./api";
import { Field, Toolbar, autoCode, humanDays } from "../vaccination/ui";
import { reviewHref } from "./verification-shared";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

export function summary(v: DewormVersion, gname: (c: string) => string, speciesOf: (c: string[]) => string): string[] {
  const out: string[] = [];
  out.push(`${speciesOf(v.groupCodes)}গ্রুপ: ${v.groupCodes.map(gname).join(", ") || "—"} • লিঙ্গ: ${SEX_BN[v.sex]} • ${MODE_BN[v.scheduleMode]}`);
  if (v.minAgeDays !== null || v.maxAgeDays !== null) out.push(`বয়স: ${v.minAgeDays !== null ? humanDays(v.minAgeDays) : "—"} থেকে ${v.maxAgeDays !== null ? humanDays(v.maxAgeDays) : "সীমাহীন"}`);
  const bands = bandsOf(v);
  if (bands.length) out.push(`বয়স-ব্যান্ড: ${bands.map((b) => `${humanDays(b.fromAgeDays)}${b.toAgeDays !== null ? `–${humanDays(b.toAgeDays)}` : "+"} → ${b.intervalDays !== null ? `প্রতি ${humanDays(b.intervalDays)}` : "আর নিয়মিত নয়"}`).join(" | ")}`);
  out.push(v.weightRequired ? `ওজন আবশ্যক${v.weightMaxAgeDays !== null ? ` (সর্বোচ্চ ${humanDays(v.weightMaxAgeDays)} আগের)` : ""}` : "ওজন লাগে না");
  if (v.pregnancyPolicy) out.push(`গর্ভাবস্থায়: ${REPRO_BN[v.pregnancyPolicy] ?? v.pregnancyPolicy}`);
  if (v.lactationPolicy) out.push(`দুগ্ধবতী অবস্থায়: ${REPRO_BN[v.lactationPolicy] ?? v.lactationPolicy}`);
  if (v.unknownHistoryPolicy) out.push(`আগের ইতিহাস অজানা হলে: ${UH_BN[v.unknownHistoryPolicy] ?? v.unknownHistoryPolicy}`);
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
  const speciesOf = (codes: string[]) => { const sp = [...new Set((cat.data?.groups ?? []).filter((g) => codes.includes(g.code)).map((g) => speciesName(g.speciesCode)))]; return sp.length ? `প্রজাতি: ${sp.join(", ")} • ` : ""; };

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
    }, `“${t.nameBn}” (${speciesName(newSpecies)}) রুল তৈরি হয়েছে। এখন ‘নতুন ভার্সন’ দিয়ে সময়সূচি লিখুন।`, async () => { setNewTarget(""); setNewSpecies(""); await rules.reload(); });
  }

  async function doImport(dryRun: boolean) {
    setImportErr(null); setReport(null);
    try {
      const res = await apiSend<ImportReport>("/rules/import", "POST", { pack: JSON.parse(packText), dryRun });
      setReport(res);
      if (!dryRun) { await rules.reload(); await cat.reload(); }
    } catch (e) { setImportErr(e instanceof SyntaxError ? "ফাইলটি সঠিক JSON নয়।" : e instanceof Error ? e.message : "ব্যর্থ হয়েছে"); }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="কৃমিনাশক সময়সূচি রুল"
        description="প্রতিটি রুল ভার্সনভিত্তিক; একটি ভার্সন শুধু একটি প্রজাতির। শুধু ‘সক্রিয়’ ভার্সন ব্যবহার হয়। ক্লিনিক্যাল মান অবশ্যই ক্লিনিক্যাল টিমের দেওয়া হতে হবে।"
        actions={<AdminActionButton variant="secondary" onClick={() => { setShowImport(true); setReport(null); setImportErr(null); }}>রুল প্যাক ইমপোর্ট</AdminActionButton>}
      />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <AdminFormSection title="নতুন রুল" description={cat.data.targets.length === 0 ? "আগে একটি টার্গেট দরকার — ‘টার্গেট ও গ্রুপ’ পেজ বা রুল প্যাক ইমপোর্ট ব্যবহার করুন।" : "টার্গেট ও প্রজাতি বাছুন, তারপর ভার্সনে সময়সূচি লিখুন।"}>
        <Toolbar>
          <select className={`${inputCls} max-w-xs`} value={newTarget} onChange={(e) => setNewTarget(e.target.value)}>
            <option value="">টার্গেট বাছুন…</option>
            {cat.data.targets.filter((t) => t.status !== "ARCHIVED").map((t) => <option key={t.code} value={t.code}>{t.nameBn}</option>)}
          </select>
          <select className={`${inputCls} max-w-[12rem]`} value={newSpecies} onChange={(e) => setNewSpecies(e.target.value)}>
            <option value="">প্রজাতি…</option>
            {speciesOptions.map((s) => <option key={s} value={s}>{speciesName(s)}</option>)}
          </select>
          <AdminActionButton disabled={!newTarget || !newSpecies || busy} onClick={() => void createRule()}>রুল তৈরি করুন</AdminActionButton>
        </Toolbar>
      </AdminFormSection>

      <Toolbar>
        <input className={`${inputCls} max-w-xs`} placeholder="টার্গেট বা কোড খুঁজুন…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={`${inputCls} max-w-[12rem]`} value={statusF} onChange={(e) => setStatusF(e.target.value)}>
          <option value="">সব অবস্থা</option><option value="ACTIVE">সক্রিয়</option><option value="APPROVED">অনুমোদিত</option><option value="IN_REVIEW">রিভিউতে</option><option value="DRAFT">ড্রাফট</option>
        </select>
      </Toolbar>

      {shown.length === 0 ? <p className="py-6 text-center text-sm text-[var(--pd-admin-muted)]">{rules.data.rules.length === 0 ? "এখনো কোনো রুল নেই। ‘রুল প্যাক ইমপোর্ট’ দিয়ে ড্রাফট আনুন, অথবা ওপরে রুল তৈরি করুন।" : "ফিল্টারের সাথে মিলে এমন রুল নেই।"}</p> : null}

      {shown.map((r) => {
        const hasActive = r.versions.some((v) => v.status === "ACTIVE");
        const sp = r.versions[0] ? speciesOf(r.versions[0].groupCodes).replace(/ • $/, "").replace("প্রজাতি: ", "") : "";
        return (
          <AdminFormSection key={r.id} title={`${r.target.nameBn}${sp ? ` — ${sp}` : ""}`} description={`${r.code}${hasActive ? "" : " • কোনো সক্রিয় ভার্সন নেই"}`}>
            <div className="space-y-2">
              {r.versions.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">কোনো ভার্সন নেই।</p> : null}
              {r.versions.map((v) => (
                <div key={v.id} className="rounded-lg border border-[var(--pd-admin-border)] p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">ভার্সন {v.versionNo}</span><StatusBadge status={v.status} />
                    {v.effectiveFrom ? <span className="text-xs text-[var(--pd-admin-muted)]">কার্যকর {dateOnly(v.effectiveFrom)}{v.effectiveUntil ? ` – ${dateOnly(v.effectiveUntil)}` : ""}</span> : null}
                    <span className="ml-auto flex flex-wrap gap-1">
                      {v.status === "DRAFT" ? <Link className={smallBtn} href={`/admin/deworming/rules/${r.id}/versions/${v.id}`}>সম্পাদনা</Link> : null}
                      {REVIEW_LABEL[v.status] ? <Link href={reviewHref("RULE_VERSION", v.id)} className={smallBtn}>{REVIEW_LABEL[v.status]}</Link> : null}
                      {TRANSITIONS[v.status].map(([to, label]) => <button key={to} className={smallBtn} disabled={busy} onClick={() => setTrans({ v, to, label, from: new Date().toISOString().slice(0, 10) })}>{label}</button>)}
                      {v.status === "DRAFT" ? <button className={dangerBtn} disabled={busy} onClick={async () => { if (await adminConfirm("এই ড্রাফট মুছবেন?")) void run(() => apiSend(`/rule-versions/${v.id}`, "DELETE"), "মুছে ফেলা হয়েছে", rules.reload); }}>মুছুন</button> : null}
                    </span>
                  </div>
                  <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-[var(--pd-admin-muted)]">{summary(v, gname, speciesOf).map((l, i) => <li key={i}>{l}</li>)}</ul>
                  {v.instructionsBn ? <p className="mt-1 text-xs">{v.instructionsBn}</p> : null}
                  {v.sourceNote ? <p className="mt-1 text-xs text-[var(--pd-admin-muted)]">সূত্র: {v.sourceNote}</p> : null}
                </div>
              ))}
            </div>
            <Link className={`${smallBtn} mt-3 inline-block`} href={`/admin/deworming/rules/${r.id}/versions/new`}>+ নতুন ভার্সন (ড্রাফট){r.versions.length ? " — সর্বশেষটি কপি করে" : ""}</Link>
          </AdminFormSection>
        );
      })}

      {trans ? (
        <AdminModal title={`${trans.label} — ভার্সন ${trans.v.versionNo}`} onClose={() => setTrans(null)}
          footer={<div className="flex justify-end gap-2"><AdminActionButton variant="secondary" onClick={() => setTrans(null)}>বাতিল</AdminActionButton><AdminActionButton disabled={busy} onClick={() => { const body: Record<string, unknown> = { to: trans.to }; if (trans.to === "ACTIVE") body.effectiveFromKey = trans.from; void run(() => apiSend(`/rule-versions/${trans.v.id}/transition`, "POST", body), "অবস্থা বদলেছে", async () => { await rules.reload(); setTrans(null); }); }}>নিশ্চিত করুন</AdminActionButton></div>}>
          {trans.to === "ACTIVE" ? <><p className="mb-3 text-sm">সক্রিয় করলে এই ভার্সন থেকে কৃমিনাশক সুপারিশ তৈরি হবে এবং একই রুলের আগের সক্রিয় ভার্সন প্রতিস্থাপিত হবে।</p><Field label="কার্যকর শুরুর তারিখ" required><input type="date" className={inputCls} value={trans.from} onChange={(e) => setTrans({ ...trans, from: e.target.value })} /></Field></> : <p className="text-sm">{trans.to === "WITHDRAWN" ? "বাতিল করলে এই রুল থেকে আর সুপারিশ তৈরি হবে না।" : "অবস্থা পরিবর্তন করবেন?"}</p>}
        </AdminModal>
      ) : null}

      {showImport ? (
        <AdminModal title="রুল প্যাক ইমপোর্ট" description="ক্লিনিক্যাল টিমের JSON ফাইল। আগে ‘যাচাই (ড্রাই-রান)’ করুন। ইমপোর্ট শুধু ড্রাফট তৈরি করে — কিছুই সক্রিয় করে না।" onClose={() => setShowImport(false)}
          footer={<div className="flex flex-wrap justify-end gap-2"><AdminActionButton variant="secondary" disabled={!packText} onClick={() => void doImport(true)}>যাচাই (ড্রাই-রান)</AdminActionButton><AdminActionButton disabled={!packText || !report || !report.dryRun || report.structuralErrors.length > 0} onClick={async () => { if (await adminConfirm("ড্রাফট হিসেবে ইমপোর্ট করবেন?")) void doImport(false); }}>ইমপোর্ট করুন</AdminActionButton></div>}>
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setPackText(await f.text()); setReport(null); } }} />
              <AdminActionButton variant="secondary" onClick={() => fileRef.current?.click()}>JSON ফাইল বাছুন</AdminActionButton>
              <AdminActionButton variant="ghost" onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(TEMPLATE, null, 2)], { type: "application/json" })); a.download = "deworming-rule-pack-template.json"; a.click(); }}>টেমপ্লেট ডাউনলোড</AdminActionButton>
            </div>
            <textarea className={`${inputCls} font-mono text-xs`} rows={6} placeholder="অথবা এখানে JSON পেস্ট করুন" value={packText} onChange={(e) => { setPackText(e.target.value); setReport(null); }} />
            <AdminToastNotice message={importErr} kind="error" onDismiss={() => setImportErr(null)} />
            {report ? (
              <div className="space-y-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
                <div className="font-semibold">{report.dryRun ? "যাচাইয়ের ফল (কিছু সংরক্ষিত হয়নি)" : "ইমপোর্ট সম্পন্ন"}</div>
                <div>নতুন টার্গেট: <b>{report.targetsCreated}</b> • তৈরি হবে/হয়েছে: <b>{report.created}</b>টি ড্রাফট</div>
                {report.skippedUnknownTarget.length ? <div className="text-amber-700">অজানা টার্গেটের কারণে বাদ: {report.skippedUnknownTarget.map((x) => `#${x.index + 1} (${x.targetCode})`).join(", ")}</div> : null}
                <AdminToastNotice kind="error" duration={12000} message={report.structuralErrors.length
                  ? `কাঠামোগত ত্রুটি: ${report.structuralErrors.length}টি। বিস্তারিত যাচাইয়ের ফলে দেখুন।` : null} />
                {report.structuralErrors.length ? <details><summary className="cursor-pointer">কাঠামোগত ত্রুটির বিস্তারিত ({report.structuralErrors.length})</summary><ul className="list-disc pl-5">{report.structuralErrors.map((x, i) => <li key={i}>{x.index >= 0 ? `#${x.index + 1}: ` : ""}{x.messageBn}</li>)}</ul></details> : null}
                {report.incompleteDrafts.length ? <div className="text-amber-700">অসম্পূর্ণ ড্রাফট (পরে সম্পাদনা করতে হবে): <ul className="list-disc pl-5">{report.incompleteDrafts.map((x) => <li key={x.ruleCode}>{x.ruleCode}: {x.issues.map((i) => i.messageBn).join("; ")}</li>)}</ul></div> : null}
                {report.dryRun && !report.structuralErrors.length ? <AdminBadge variant="success">ইমপোর্টের জন্য প্রস্তুত</AdminBadge> : null}
              </div>
            ) : null}
          </div>
        </AdminModal>
      ) : null}
    </div>
  );
}
