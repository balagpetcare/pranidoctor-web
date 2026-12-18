"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import { apiSend, dangerBtn, dosesOf, inputCls, smallBtn, speciesName, useApi, useFlash, type Catalog, type CatchUp, type Dose, type Rule, type RuleVersion } from "./shared";
import { Field, humanDays } from "./ui";

type Draft = {
  speciesCode: string;
  groupCodes: string[];
  sex: "ALL" | "MALE" | "FEMALE";
  minAgeDays: string;
  maxAgeDays: string;
  doses: Dose[];
  recurringIntervalDays: string;
  recurringGraceDays: string;
  pregnancyPolicy: string;
  lactationPolicy: string;
  unknownHistoryPolicy: string;
  instructionsBn: string;
  sourceNote: string;
  catchUps: CatchUp[];
};

const num = (s: string): number | null => (s.trim() === "" || Number.isNaN(Number(s)) ? null : Math.trunc(Number(s)));
const str = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));
const ACTION_BN: Record<CatchUp["action"], string> = { START_PRIMARY: "প্রাইমারি ডোজ থেকে শুরু", BOOSTER_ONLY: "শুধু বুস্টার", SKIP: "বাদ দিন", VET_REVIEW: "ডাক্তারের রিভিউ লাগবে" };
const POLICY_OPTS: [string, string][] = [["", "উল্লেখ নেই (কোনো বিধিনিষেধ নেই)"], ["NO_RESTRICTION", "বাধা নেই"], ["DEFER", "স্থগিত রাখুন"], ["CONTRAINDICATED", "নিষিদ্ধ — দেওয়া যাবে না"]];
const UNKNOWN_OPTS: [string, string, string][] = [
  ["", "নির্ধারিত নয়", "নিচের বয়স-ব্যান্ড অনুযায়ী (আগের মতো)।"],
  ["ALLOW_CATCH_UP", "দেওয়া যাবে — বয়স-ব্যান্ড অনুযায়ী", "বর্তমান বয়স দেখে ক্যাচ-আপ ব্যান্ডে যা লেখা সেটাই করা হবে।"],
  ["VET_REVIEW", "ডাক্তার দেখে সিদ্ধান্ত নেবেন", "অ্যাপে ‘ডাক্তারের মূল্যায়ন লাগবে’ দেখাবে।"],
  ["DO_NOT_GIVE", "দেওয়া যাবে না", "আগে দেওয়া হয়েছে কি না নিশ্চিত না হলে এই টিকা সুপারিশ করা হবে না।"],
];

function toDraft(species: string, v?: RuleVersion): Draft {
  return {
    speciesCode: species, groupCodes: v?.groupCodes ?? [], sex: v?.sex ?? "ALL", minAgeDays: str(v?.minAgeDays), maxAgeDays: str(v?.maxAgeDays),
    doses: v ? dosesOf(v) : [{ doseNo: 1, offsetDays: null, graceDays: 0 }],
    recurringIntervalDays: str(v?.recurringIntervalDays), recurringGraceDays: str(v?.recurringGraceDays),
    pregnancyPolicy: v?.pregnancyPolicy ?? "", lactationPolicy: v?.lactationPolicy ?? "", unknownHistoryPolicy: v?.unknownHistoryPolicy ?? "",
    instructionsBn: v?.instructionsBn ?? "", sourceNote: v?.sourceNote ?? "", catchUps: v?.catchUps ?? [],
  };
}

function toBody(d: Draft, applicable: { body: boolean }) {
  return {
    groupCodes: d.groupCodes, sex: d.sex, minAgeDays: num(d.minAgeDays), maxAgeDays: num(d.maxAgeDays),
    doses: d.doses.map((x, i) => ({ doseNo: i + 1, offsetDays: i === 0 ? null : x.offsetDays, graceDays: x.graceDays || 0 })),
    recurringIntervalDays: num(d.recurringIntervalDays), recurringGraceDays: num(d.recurringGraceDays),
    pregnancyPolicy: applicable.body && d.pregnancyPolicy ? d.pregnancyPolicy : null,
    lactationPolicy: applicable.body && d.lactationPolicy ? d.lactationPolicy : null,
    unknownHistoryPolicy: d.unknownHistoryPolicy === "" ? null : d.unknownHistoryPolicy,
    instructionsBn: d.instructionsBn.trim() === "" ? null : d.instructionsBn, sourceNote: d.sourceNote.trim() === "" ? null : d.sourceNote,
    catchUps: d.catchUps.map((c) => ({ ...c, noteBn: c.noteBn && c.noteBn.trim() !== "" ? c.noteBn : null })),
  };
}

function validate(d: Draft, bodyApplies: boolean): string[] {
  const e: string[] = [];
  if (!d.speciesCode) e.push("প্রজাতি বাছুন।");
  if (d.groupCodes.length === 0) e.push("অন্তত একটি গ্রুপ বাছুন।");
  if (d.doses.length === 0 && num(d.recurringIntervalDays) === null) e.push("ডোজ বা পুনরাবৃত্তির ব্যবধান — একটি অন্তত দিন।");
  d.doses.forEach((x, i) => { if (i > 0 && (x.offsetDays === null || x.offsetDays < 1)) e.push(`ডোজ ${i + 1}: আগের ডোজের কত দিন পরে — ১ বা তার বেশি দিন দিন।`); });
  const lo = num(d.minAgeDays), hi = num(d.maxAgeDays);
  if (lo !== null && hi !== null && lo > hi) e.push("ন্যূনতম বয়স সর্বোচ্চ বয়সের চেয়ে বেশি হতে পারে না।");
  if (bodyApplies && d.sex === "FEMALE" && d.pregnancyPolicy === "") e.push("শুধু স্ত্রী প্রাণীর রুলে গর্ভাবস্থার নীতি বাছতে হবে।");
  const bands = [...d.catchUps].sort((a, b) => a.minAgeDays - b.minAgeDays);
  for (let i = 1; i < bands.length; i++) { const p = bands[i - 1]!; if (p.maxAgeDays === null || p.maxAgeDays >= bands[i]!.minAgeDays) { e.push("ক্যাচ-আপ বয়স-ব্যান্ড একটার সাথে আরেকটা মিলে গেছে।"); break; } }
  return e;
}

export function VaccinationRuleEditor({ ruleId, versionId }: Readonly<{ ruleId: string; versionId: string | null }>) {
  const router = useRouter();
  const rules = useApi<{ rules: Rule[] }>("/rules");
  const cat = useApi<Catalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errs, setErrs] = useState<string[]>([]);

  const rule = rules.data?.rules.find((r) => r.id === ruleId);
  const version = rule?.versions.find((v) => v.id === versionId);

  // Only groups linked (and not archived) to this disease can carry this rule.
  const diseaseCode = rule?.disease.code;
  // (no manual useMemo: React Compiler memoizes this itself)
  const linked =
    cat.data && diseaseCode
      ? cat.data.groups.filter((g) => g.diseases.some((l) => l.disease.code === diseaseCode && l.status !== "ARCHIVED"))
      : [];
  const speciesList = [...new Set(linked.map((g) => g.speciesCode))];

  if (rules.error || cat.error) return <AdminErrorState message={(rules.error ?? cat.error) as string} onRetry={() => { void rules.reload(); void cat.reload(); }} />;
  if (!rules.data || !cat.data) return <AdminLoadingState />;
  if (!rule) return <AdminErrorState message="রুলটি পাওয়া যায়নি।" />;
  if (versionId && !version) return <AdminErrorState message="ভার্সনটি পাওয়া যায়নি।" />;
  if (version && version.status !== "DRAFT") return <AdminErrorState title="সম্পাদনা করা যাবে না" message="শুধু ড্রাফট ভার্সন সম্পাদনা করা যায়। নতুন ভার্সন তৈরি করুন।" />;

  const initialSpecies = version ? (cat.data.groups.find((g) => version.groupCodes.includes(g.code))?.speciesCode ?? "") : speciesList.length === 1 ? speciesList[0]! : "";
  const d = draft ?? toDraft(initialSpecies, version ?? rule.versions[0]);
  const chosenGroups = cat.data.groups.filter((g) => d.groupCodes.includes(g.code));
  const bodyApplies = chosenGroups.length > 0 && chosenGroups.every((g) => g.unit === "ANIMAL") && d.sex !== "MALE";
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft({ ...d, [k]: v });
  const groupsOfSpecies = linked.filter((g) => g.speciesCode === d.speciesCode);

  function save() {
    const e = validate(d, bodyApplies);
    setErrs(e);
    if (e.length) return;
    const body = toBody(d, { body: bodyApplies });
    void run(() => (versionId ? apiSend(`/rule-versions/${versionId}`, "PUT", body) : apiSend(`/rules/${ruleId}/versions`, "POST", body)), "ড্রাফট সংরক্ষিত হয়েছে", async () => { router.push("/admin/vaccination/rules"); });
  }

  return (
    <div className="space-y-6 pb-24" lang="bn">
      <AdminPageHeader
        title={`${rule.disease.nameBn} — ${version ? `ভার্সন ${version.versionNo} সম্পাদনা` : "নতুন ভার্সন"}`}
        description="একটি ভার্সন শুধু একটি প্রজাতির জন্য। সংরক্ষণ করলে ড্রাফট হবে; সক্রিয় করতে রিভিউ ও অনুমোদন লাগবে।"
        actions={<AdminActionButton href="/admin/vaccination/rules" variant="secondary">← রুল তালিকা</AdminActionButton>}
      />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />
      <AdminToastNotice message={errs.length ? errs.map(x => `• ${x}`).join("\n") : null} kind="error" duration={12000} onDismiss={() => setErrs([])} />

      <AdminFormSection title="১. প্রজাতি ও গ্রুপ" description="এই রোগের সাথে সংযুক্ত গ্রুপগুলোই এখানে আসে। অন্য প্রজাতির জন্য আলাদা ভার্সন বানাতে হবে।">
        {speciesList.length === 0 ? (
          <p className="text-sm text-amber-700">এই রোগ এখনো কোনো গ্রুপের সাথে যুক্ত নয়। আগে <Link className="underline" href="/admin/vaccination/catalog">গ্রুপ ও রোগ</Link> পেজে সংযুক্ত করুন।</p>
        ) : (
          <div className="space-y-4">
            <Field label="প্রজাতি" required>
              <div className="flex flex-wrap gap-2">
                {speciesList.map((sp) => (
                  <button key={sp} type="button" onClick={() => setDraft({ ...d, speciesCode: sp, groupCodes: [] })} className={`rounded-lg border px-4 py-2 text-sm ${d.speciesCode === sp ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)] text-[#ff6c2f]" : "border-[var(--pd-admin-border)]"}`}>{speciesName(sp)}</button>
                ))}
              </div>
            </Field>
            {d.speciesCode ? (
              <Field label={`${speciesName(d.speciesCode)}-এর কোন গ্রুপের জন্য`} required hint="এক বা একাধিক গ্রুপ বাছা যাবে (একই প্রজাতির)।">
                <div className="flex flex-wrap gap-3">
                  {groupsOfSpecies.map((g) => (
                    <label key={g.code} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={d.groupCodes.includes(g.code)} onChange={(e) => set("groupCodes", e.target.checked ? [...d.groupCodes, g.code] : d.groupCodes.filter((c) => c !== g.code))} />
                      {g.nameBn}
                    </label>
                  ))}
                </div>
              </Field>
            ) : null}
          </div>
        )}
      </AdminFormSection>

      <AdminFormSection title="২. কার জন্য প্রযোজ্য">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="লিঙ্গ"><select className={inputCls} value={d.sex} onChange={(e) => set("sex", e.target.value as Draft["sex"])}><option value="ALL">সব</option><option value="MALE">শুধু পুরুষ</option><option value="FEMALE">শুধু স্ত্রী</option></select></Field>
          <Field label="কমপক্ষে কত দিন বয়স থেকে" hint={humanDays(num(d.minAgeDays))}><input className={inputCls} inputMode="numeric" value={d.minAgeDays} onChange={(e) => set("minAgeDays", e.target.value)} /></Field>
          <Field label="সর্বোচ্চ কত দিন বয়স পর্যন্ত" hint={d.maxAgeDays ? humanDays(num(d.maxAgeDays)) : "ফাঁকা = সীমাহীন"}><input className={inputCls} inputMode="numeric" value={d.maxAgeDays} onChange={(e) => set("maxAgeDays", e.target.value)} /></Field>
        </div>
      </AdminFormSection>

      <AdminFormSection title="৩. ডোজের ক্রম">
        {d.doses.map((x, i) => (
          <div key={i} className="mb-2 grid items-end gap-2 sm:grid-cols-[5rem_1fr_1fr_auto]">
            <span className="pb-2 text-sm">{i + 1}ম ডোজ</span>
            {i === 0 ? <span className="pb-2 text-xs text-[var(--pd-admin-muted)]">শুরুর ডোজ (বয়সের সীমা থেকে)</span> : <Field label="আগের ডোজের কত দিন পরে" hint={humanDays(x.offsetDays)}><input className={inputCls} inputMode="numeric" value={str(x.offsetDays)} onChange={(e) => set("doses", d.doses.map((y, j) => (j === i ? { ...y, offsetDays: num(e.target.value) } : y)))} /></Field>}
            <Field label="দেরির সহনসীমা (দিন)"><input className={inputCls} inputMode="numeric" value={String(x.graceDays)} onChange={(e) => set("doses", d.doses.map((y, j) => (j === i ? { ...y, graceDays: num(e.target.value) ?? 0 } : y)))} /></Field>
            {i > 0 ? <button type="button" className={dangerBtn} onClick={() => set("doses", d.doses.filter((_, j) => j !== i))}>সরান</button> : <span />}
          </div>
        ))}
        <button type="button" className={smallBtn} onClick={() => set("doses", [...d.doses, { doseNo: d.doses.length + 1, offsetDays: null, graceDays: 0 }])}>+ ডোজ যোগ</button>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="পুনরাবৃত্তি: কত দিন পরপর" hint="বুস্টার/বার্ষিক টিকার জন্য; না থাকলে ফাঁকা"><input className={inputCls} inputMode="numeric" value={d.recurringIntervalDays} onChange={(e) => set("recurringIntervalDays", e.target.value)} /></Field>
          <Field label="পুনরাবৃত্তির সহনসীমা (দিন)"><input className={inputCls} inputMode="numeric" value={d.recurringGraceDays} onChange={(e) => set("recurringGraceDays", e.target.value)} /></Field>
        </div>
      </AdminFormSection>

      {bodyApplies ? (
        <AdminFormSection title="৪. গর্ভাবস্থা ও দুগ্ধবতী অবস্থা" description="স্ত্রী প্রাণীর ক্ষেত্রে এই টিকা দেওয়া যাবে কি না।">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="গর্ভাবস্থায় দেওয়া যাবে কি?" required={d.sex === "FEMALE"} hint={d.sex === "FEMALE" ? "শুধু স্ত্রী রুলে বাধ্যতামূলক" : undefined}><select className={inputCls} value={d.pregnancyPolicy} onChange={(e) => set("pregnancyPolicy", e.target.value)}>{POLICY_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="দুগ্ধবতী (দুধ দেওয়া) অবস্থায় দেওয়া যাবে কি?" hint="মালিককে অ্যাপে একবার জিজ্ঞেস করা হবে; উত্তর না থাকলে ডাক্তারের মূল্যায়নে যাবে।"><select className={inputCls} value={d.lactationPolicy} onChange={(e) => set("lactationPolicy", e.target.value)}>{POLICY_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          </div>
        </AdminFormSection>
      ) : null}

      <AdminFormSection title={`${bodyApplies ? "৫" : "৪"}. আগে দেওয়া হয়েছে কি না অজানা হলে`} description="মালিক আগের টিকার তথ্য না জানালে বা আংশিক জানালে এই টিকার ক্ষেত্রে কী হবে।">
        <div className="space-y-2">
          {UNKNOWN_OPTS.map(([v, l, h]) => (
            <label key={v || "none"} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${d.unknownHistoryPolicy === v ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)]"}`}>
              <input type="radio" name="uh" className="mt-1" checked={d.unknownHistoryPolicy === v} onChange={() => set("unknownHistoryPolicy", v)} />
              <span><span className="font-medium">{l}</span><span className="block text-xs text-[var(--pd-admin-muted)]">{h}</span></span>
            </label>
          ))}
        </div>
        {d.unknownHistoryPolicy === "" || d.unknownHistoryPolicy === "ALLOW_CATCH_UP" ? (
          <div className="mt-4">
            <div className="mb-1 text-sm font-semibold">বয়স-ব্যান্ড (বর্তমান বয়স অনুযায়ী কী করা হবে)</div>
            {d.catchUps.map((c, i) => (
              <div key={i} className="mb-2 grid items-end gap-2 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
                <Field label="বর্তমান বয়স থেকে (দিন)" hint={humanDays(c.minAgeDays)}><input className={inputCls} inputMode="numeric" value={String(c.minAgeDays)} onChange={(e) => set("catchUps", d.catchUps.map((y, j) => (j === i ? { ...y, minAgeDays: num(e.target.value) ?? 0 } : y)))} /></Field>
                <Field label="পর্যন্ত (দিন)" hint={c.maxAgeDays === null ? "ফাঁকা = সীমাহীন" : humanDays(c.maxAgeDays)}><input className={inputCls} inputMode="numeric" value={str(c.maxAgeDays)} onChange={(e) => set("catchUps", d.catchUps.map((y, j) => (j === i ? { ...y, maxAgeDays: num(e.target.value) } : y)))} /></Field>
                <Field label="কী করা হবে"><select className={inputCls} value={c.action} onChange={(e) => set("catchUps", d.catchUps.map((y, j) => (j === i ? { ...y, action: e.target.value as CatchUp["action"] } : y)))}>{(Object.keys(ACTION_BN) as CatchUp["action"][]).map((a) => <option key={a} value={a}>{ACTION_BN[a]}</option>)}</select></Field>
                <button type="button" className={dangerBtn} onClick={() => set("catchUps", d.catchUps.filter((_, j) => j !== i))}>সরান</button>
              </div>
            ))}
            <button type="button" className={smallBtn} onClick={() => set("catchUps", [...d.catchUps, { minAgeDays: 0, maxAgeDays: null, action: "VET_REVIEW", doseNo: null, noteBn: null }])}>+ বয়স-ব্যান্ড যোগ</button>
          </div>
        ) : null}
      </AdminFormSection>

      <AdminFormSection title={`${bodyApplies ? "৬" : "৫"}. নির্দেশনা ও সূত্র`}>
        <div className="space-y-3">
          <Field label="মালিকের জন্য নির্দেশনা (বাংলা)"><textarea className={inputCls} rows={3} value={d.instructionsBn} onChange={(e) => set("instructionsBn", e.target.value)} /></Field>
          <Field label="ক্লিনিক্যাল সূত্র" hint="কে/কবে অনুমোদন করেছেন, কোন রেফারেন্স"><input className={inputCls} value={d.sourceNote} onChange={(e) => set("sourceNote", e.target.value)} /></Field>
        </div>
      </AdminFormSection>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-6 py-3 md:left-64">
        <div className="flex justify-end gap-2">
          <AdminActionButton href="/admin/vaccination/rules" variant="secondary">বাতিল</AdminActionButton>
          <AdminActionButton disabled={busy} onClick={save}>{busy ? "সংরক্ষণ হচ্ছে…" : "ড্রাফট সংরক্ষণ"}</AdminActionButton>
        </div>
      </div>
    </div>
  );
}
