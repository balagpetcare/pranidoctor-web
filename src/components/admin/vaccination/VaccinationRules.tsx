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

import {
  StatusBadge, apiSend, dangerBtn, dateOnly, dosesOf, inputCls, smallBtn, speciesName, useApi, useFlash,
  type Catalog, type CatchUp, type Rule, type RuleStatus, type RuleVersion,
} from "./shared";
import { Field, Toolbar, autoCode, humanDays } from "./ui";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

const SEX_BN = { ALL: "সব", MALE: "পুরুষ", FEMALE: "স্ত্রী" } as const;
const ACTION_BN: Record<CatchUp["action"], string> = { START_PRIMARY: "প্রাইমারি ডোজ থেকে শুরু", BOOSTER_ONLY: "শুধু বুস্টার", SKIP: "বাদ দিন", VET_REVIEW: "ডাক্তারের রিভিউ লাগবে" };
const PREG_BN: Record<string, string> = { NO_RESTRICTION: "বাধা নেই", DEFER: "স্থগিত", CONTRAINDICATED: "নিষিদ্ধ" };
const UH_BN: Record<string, string> = { ALLOW_CATCH_UP: "দেওয়া যাবে (বয়স-ব্যান্ড অনুযায়ী)", VET_REVIEW: "ডাক্তার দেখে সিদ্ধান্ত নেবেন", DO_NOT_GIVE: "দেওয়া যাবে না" };

function summary(v: RuleVersion, gname: (c: string) => string, speciesOf: (c: string[]) => string): string[] {
  const out: string[] = [];
  out.push(`${speciesOf(v.groupCodes)}গ্রুপ: ${v.groupCodes.map(gname).join(", ") || "—"} • লিঙ্গ: ${SEX_BN[v.sex]}`);
  if (v.minAgeDays !== null || v.maxAgeDays !== null) out.push(`বয়স: ${v.minAgeDays !== null ? humanDays(v.minAgeDays) : "—"} থেকে ${v.maxAgeDays !== null ? humanDays(v.maxAgeDays) : "সীমাহীন"}`);
  const doses = dosesOf(v);
  if (doses.length) out.push(`ডোজ: ${doses.map((d, i) => (i === 0 ? "১ম ডোজ" : `${i + 1}য় ডোজ (আগেরটির ${humanDays(d.offsetDays)} পরে)`)).join(" → ")}`);
  if (v.recurringIntervalDays) out.push(`পুনরাবৃত্তি: প্রতি ${humanDays(v.recurringIntervalDays)} পরপর`);
  if (v.pregnancyPolicy) out.push(`গর্ভাবস্থায়: ${PREG_BN[v.pregnancyPolicy] ?? v.pregnancyPolicy}`);
  if (v.lactationPolicy) out.push(`দুগ্ধবতী অবস্থায়: ${PREG_BN[v.lactationPolicy] ?? v.lactationPolicy}`);
  if (v.unknownHistoryPolicy) out.push(`আগে দেওয়া হয়েছে কি না অজানা হলে: ${UH_BN[v.unknownHistoryPolicy] ?? v.unknownHistoryPolicy}`);
  return out;
}

const TRANSITIONS: Record<RuleStatus, [RuleStatus, string][]> = {
  DRAFT: [["IN_REVIEW", "রিভিউতে পাঠান"]],
  IN_REVIEW: [["APPROVED", "অনুমোদন করুন"], ["DRAFT", "ড্রাফটে ফেরত"]],
  APPROVED: [["ACTIVE", "সক্রিয় করুন"], ["DRAFT", "ড্রাফটে ফেরত"]],
  ACTIVE: [["WITHDRAWN", "বাতিল করুন"]],
  SUPERSEDED: [],
  WITHDRAWN: [],
};

type ImportReport = { dryRun: boolean; created: number; skippedUnknownDisease: { index: number; diseaseCode: string }[]; structuralErrors: { index: number; messageBn: string }[]; incompleteDrafts: { ruleCode: string; issues: { messageBn: string }[] }[] };

const TEMPLATE = {
  rules: [{ ruleCode: "RULE_CODE", diseaseCode: "রোগের কোড", groupCodes: ["গ্রুপ কোড"], sex: "ALL", minAgeDays: null, maxAgeDays: null, doses: [{ doseNo: 1, offsetDays: null, graceDays: 0 }], recurringIntervalDays: null, recurringGraceDays: null, pregnancyPolicy: null, lactationPolicy: null, unknownHistoryPolicy: null, instructionsBn: null, sourceNote: "প্রাণী ডাক্তার ক্লিনিক্যাল টিম — রেফারেন্স/তারিখ", catchUps: [{ minAgeDays: 0, maxAgeDays: null, action: "VET_REVIEW", doseNo: null, noteBn: null }] }],
};

export function VaccinationRules() {
  const rules = useApi<{ rules: Rule[] }>("/rules");
  const cat = useApi<Catalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const [q, setQ] = useState("");
  const [statusF, setStatusF] = useState("");
  const [newDisease, setNewDisease] = useState("");
  const [trans, setTrans] = useState<{ v: RuleVersion; to: RuleStatus; label: string; from: string } | null>(null);
  const [showImport, setShowImport] = useState(false);
  const [packText, setPackText] = useState("");
  const [report, setReport] = useState<ImportReport | null>(null);
  const [importErr, setImportErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const gname = useMemo(() => { const m = new Map((cat.data?.groups ?? []).map((g) => [g.code, g.nameBn])); return (c: string) => m.get(c) ?? c; }, [cat.data]);

  const speciesOf = (codes: string[]) => { const sp = [...new Set((cat.data?.groups ?? []).filter((g) => codes.includes(g.code)).map((g) => speciesName(g.speciesCode)))]; return sp.length ? `প্রজাতি: ${sp.join(", ")} • ` : ""; };

  if (rules.error || cat.error) return <AdminErrorState message={(rules.error ?? cat.error) as string} onRetry={() => { void rules.reload(); void cat.reload(); }} />;
  if (!rules.data || !cat.data) return <AdminLoadingState />;

  const withoutRule = cat.data.diseases.filter((d) => !rules.data!.rules.some((r) => r.disease.code === d.code));
  const shown = rules.data.rules.filter((r) => {
    const t = q.trim().toLowerCase();
    return (!t || r.disease.nameBn.toLowerCase().includes(t) || r.code.toLowerCase().includes(t)) && (!statusF || r.versions.some((v) => v.status === statusF));
  });

  async function createRuleFor() {
    const d = cat.data!.diseases.find((x) => x.code === newDisease);
    if (!d) return;
    await run(async () => {
      await apiSend("/rules", "POST", { code: autoCode("RULE", d.code).replace(/[^A-Z0-9_]/g, "_"), diseaseCode: d.code });
    }, `“${d.nameBn}”-এর রুল তৈরি হয়েছে। এখন ‘নতুন ভার্সন’ দিয়ে সময়সূচি লিখুন।`, async () => { setNewDisease(""); await rules.reload(); });
  }

  async function doImport(dryRun: boolean) {
    setImportErr(null); setReport(null);
    try {
      const res = await apiSend<ImportReport>("/rules/import", "POST", { pack: JSON.parse(packText), dryRun });
      setReport(res);
      if (!dryRun) await rules.reload();
    } catch (e) { setImportErr(e instanceof SyntaxError ? "ফাইলটি সঠিক JSON নয়।" : e instanceof Error ? e.message : "ব্যর্থ হয়েছে"); }
  }


  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="টিকার সময়সূচি রুল"
        description="প্রতিটি রোগের জন্য ভার্সনভিত্তিক সময়সূচি। শুধু ‘সক্রিয়’ ভার্সন প্ল্যানে ব্যবহার হয়। ক্লিনিক্যাল মান অবশ্যই ক্লিনিক্যাল টিমের দেওয়া হতে হবে।"
        actions={<AdminActionButton variant="secondary" onClick={() => { setShowImport(true); setReport(null); setImportErr(null); }}>রুল প্যাক ইমপোর্ট</AdminActionButton>}
      />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <AdminFormSection title="নতুন রুল" description={withoutRule.length === 0 ? "সব রোগের জন্যই রুল আছে। নতুন রোগ ‘গ্রুপ ও রোগ’ থেকে যোগ করুন।" : `${withoutRule.length}টি রোগের এখনো কোনো রুল নেই।`}>
        <Toolbar>
          <select className={`${inputCls} max-w-xs`} value={newDisease} onChange={(e) => setNewDisease(e.target.value)}>
            <option value="">রোগ বাছুন…</option>
            {withoutRule.map((x) => <option key={x.code} value={x.code}>{x.nameBn}</option>)}
          </select>
          <AdminActionButton disabled={!newDisease || busy} onClick={() => void createRuleFor()}>রুল তৈরি করুন</AdminActionButton>
        </Toolbar>
      </AdminFormSection>

      <Toolbar>
        <input className={`${inputCls} max-w-xs`} placeholder="রোগের নাম খুঁজুন…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={`${inputCls} max-w-[12rem]`} value={statusF} onChange={(e) => setStatusF(e.target.value)}>
          <option value="">সব অবস্থা</option><option value="ACTIVE">সক্রিয়</option><option value="APPROVED">অনুমোদিত</option><option value="IN_REVIEW">রিভিউতে</option><option value="DRAFT">ড্রাফট</option>
        </select>
      </Toolbar>

      {shown.length === 0 ? <p className="py-6 text-center text-sm text-[var(--pd-admin-muted)]">{rules.data.rules.length === 0 ? "এখনো কোনো রুল নেই। ওপরে রোগ বাছাই করে রুল তৈরি করুন, অথবা ‘রুল প্যাক ইমপোর্ট’ ব্যবহার করুন।" : "ফিল্টারের সাথে মিলে এমন রুল নেই।"}</p> : null}

      {shown.map((r) => {
        const hasActive = r.versions.some((v) => v.status === "ACTIVE");
        return (
          <AdminFormSection key={r.id} title={r.disease.nameBn} description={hasActive ? undefined : "এই রোগের কোনো সক্রিয় ভার্সন নেই — অ্যাপে এর সুপারিশ আসছে না।"}>
            <div className="space-y-2">
              {r.versions.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">কোনো ভার্সন নেই।</p> : null}
              {r.versions.map((v) => (
                <div key={v.id} className="rounded-lg border border-[var(--pd-admin-border)] p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">ভার্সন {v.versionNo}</span><StatusBadge status={v.status} />
                    {v.effectiveFrom ? <span className="text-xs text-[var(--pd-admin-muted)]">কার্যকর {dateOnly(v.effectiveFrom)}{v.effectiveUntil ? ` – ${dateOnly(v.effectiveUntil)}` : ""}</span> : null}
                    <span className="ml-auto flex flex-wrap gap-1">
                      {v.status === "DRAFT" ? <Link className={smallBtn} href={`/admin/vaccination/rules/${r.id}/versions/${v.id}`}>সম্পাদনা</Link> : null}
                      {TRANSITIONS[v.status].map(([to, label]) => <button key={to} className={smallBtn} disabled={busy} onClick={() => setTrans({ v, to, label, from: new Date().toISOString().slice(0, 10) })}>{label}</button>)}
                      {v.status === "DRAFT" ? <button className={dangerBtn} disabled={busy} onClick={async () => { if (await adminConfirm("এই ড্রাফট মুছবেন?")) void run(() => apiSend(`/rule-versions/${v.id}`, "DELETE"), "মুছে ফেলা হয়েছে", rules.reload); }}>মুছুন</button> : null}
                    </span>
                  </div>
                  <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-[var(--pd-admin-muted)]">{summary(v, gname, speciesOf).map((l, i) => <li key={i}>{l}</li>)}</ul>
                  {v.catchUps.length ? <div className="mt-1 text-xs text-[var(--pd-admin-muted)]">ক্যাচ-আপ: {v.catchUps.map((c) => `${humanDays(c.minAgeDays)}${c.maxAgeDays !== null ? `–${humanDays(c.maxAgeDays)}` : "+"} → ${ACTION_BN[c.action]}`).join(" | ")}</div> : null}
                </div>
              ))}
            </div>
            <Link className={`${smallBtn} mt-3 inline-block`} href={`/admin/vaccination/rules/${r.id}/versions/new`}>+ নতুন ভার্সন (ড্রাফট){r.versions.length ? " — সর্বশেষটি কপি করে" : ""}</Link>
          </AdminFormSection>
        );
      })}

      {trans ? (
        <AdminModal title={`${trans.label} — ভার্সন ${trans.v.versionNo}`} onClose={() => setTrans(null)}
          footer={<div className="flex justify-end gap-2"><AdminActionButton variant="secondary" onClick={() => setTrans(null)}>বাতিল</AdminActionButton><AdminActionButton disabled={busy} onClick={() => { const body: Record<string, unknown> = { to: trans.to }; if (trans.to === "ACTIVE") body.effectiveFromKey = trans.from; void run(() => apiSend(`/rule-versions/${trans.v.id}/transition`, "POST", body), "অবস্থা বদলেছে", async () => { await rules.reload(); setTrans(null); }); }}>নিশ্চিত করুন</AdminActionButton></div>}>
          {trans.to === "ACTIVE" ? <><p className="mb-3 text-sm">সক্রিয় করলে এই ভার্সন থেকে নতুন প্ল্যান তৈরি হবে এবং একই গ্রুপের আগের সক্রিয় ভার্সন প্রতিস্থাপিত হবে।</p><Field label="কার্যকর শুরুর তারিখ" required><input type="date" className={inputCls} value={trans.from} onChange={(e) => setTrans({ ...trans, from: e.target.value })} /></Field></> : <p className="text-sm">{trans.to === "WITHDRAWN" ? "বাতিল করলে এই রুল থেকে আর প্ল্যান তৈরি হবে না।" : "অবস্থা পরিবর্তন করবেন?"}</p>}
        </AdminModal>
      ) : null}

      {showImport ? (
        <AdminModal title="রুল প্যাক ইমপোর্ট" description="ক্লিনিক্যাল টিমের JSON ফাইল। আগে ‘যাচাই (ড্রাই-রান)’ করুন। ইমপোর্ট শুধু ড্রাফট তৈরি করে — কিছুই সক্রিয় করে না।" onClose={() => setShowImport(false)}
          footer={<div className="flex flex-wrap justify-end gap-2"><AdminActionButton variant="secondary" disabled={!packText} onClick={() => void doImport(true)}>যাচাই (ড্রাই-রান)</AdminActionButton><AdminActionButton disabled={!packText || !report || !report.dryRun || report.structuralErrors.length > 0} onClick={async () => { if (await adminConfirm("ড্রাফট হিসেবে ইমপোর্ট করবেন?")) void doImport(false); }}>ইমপোর্ট করুন</AdminActionButton></div>}>
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setPackText(await f.text()); setReport(null); } }} />
              <AdminActionButton variant="secondary" onClick={() => fileRef.current?.click()}>JSON ফাইল বাছুন</AdminActionButton>
              <AdminActionButton variant="ghost" onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(TEMPLATE, null, 2)], { type: "application/json" })); a.download = "vaccination-rule-pack-template.json"; a.click(); }}>টেমপ্লেট ডাউনলোড</AdminActionButton>
            </div>
            <textarea className={`${inputCls} font-mono text-xs`} rows={6} placeholder="অথবা এখানে JSON পেস্ট করুন" value={packText} onChange={(e) => { setPackText(e.target.value); setReport(null); }} />
            <AdminToastNotice message={importErr} kind="error" onDismiss={() => setImportErr(null)} />
            {report ? (
              <div className="space-y-2 rounded-lg border border-[var(--pd-admin-border)] p-3">
                <div className="font-semibold">{report.dryRun ? "যাচাইয়ের ফল (কিছু সংরক্ষিত হয়নি)" : "ইমপোর্ট সম্পন্ন"}</div>
                <div>তৈরি হবে/হয়েছে: <b>{report.created}</b>টি ড্রাফট</div>
                {report.skippedUnknownDisease.length ? <div className="text-amber-700">অজানা রোগের কারণে বাদ: {report.skippedUnknownDisease.map((x) => `#${x.index + 1} (${x.diseaseCode})`).join(", ")}</div> : null}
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
