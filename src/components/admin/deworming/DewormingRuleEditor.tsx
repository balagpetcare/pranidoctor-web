"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import { MODE_BN, REPRO_BN, apiSend, bandsOf, dangerBtn, inputCls, smallBtn, speciesName, useApi, useFlash, type Band, type DewormCatalog, type DewormRule, type DewormVersion } from "./api";
import { Field, humanDays } from "../vaccination/ui";

type Draft = {
  speciesCode: string;
  groupCodes: string[];
  scheduleMode: "ROUTINE" | "ON_INDICATION";
  sex: "ALL" | "MALE" | "FEMALE";
  minAgeDays: string;
  maxAgeDays: string;
  bands: Band[];
  weightRequired: boolean;
  weightMaxAgeDays: string;
  pregnancyPolicy: string;
  lactationPolicy: string;
  unknownHistoryPolicy: string;
  instructionsBn: string;
  sourceNote: string;
};

const num = (s: string): number | null => (s.trim() === "" || Number.isNaN(Number(s)) ? null : Math.trunc(Number(s)));
const str = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));
const REPRO_OPTS: [string, string][] = [["", "উল্লেখ নেই"], ...Object.entries(REPRO_BN)];
const UH_OPTS: [string, string, string][] = [
  ["", "নির্ধারিত নয়", "রিভিউয়ের আগে একটি বাছতে হবে।"],
  ["DUE_NOW", "এখনই দেওয়ার তালিকায় আসবে", "আগের কৃমিনাশকের তথ্য না থাকলে বর্তমান বয়স দেখে এখনই প্রযোজ্য ধরা হবে।"],
  ["VET_REVIEW", "ডাক্তার দেখে সিদ্ধান্ত নেবেন", "অ্যাপে ‘ডাক্তারের মূল্যায়ন লাগবে’ দেখাবে।"],
];

function toDraft(species: string, v?: DewormVersion): Draft {
  return {
    speciesCode: species, groupCodes: v?.groupCodes ?? [], scheduleMode: v?.scheduleMode ?? "ROUTINE", sex: v?.sex ?? "ALL",
    minAgeDays: str(v?.minAgeDays), maxAgeDays: str(v?.maxAgeDays), bands: v ? bandsOf(v) : [{ fromAgeDays: 0, toAgeDays: null, intervalDays: null, graceDays: 0 }],
    weightRequired: v?.weightRequired ?? true, weightMaxAgeDays: str(v?.weightMaxAgeDays),
    pregnancyPolicy: v?.pregnancyPolicy ?? "", lactationPolicy: v?.lactationPolicy ?? "", unknownHistoryPolicy: v?.unknownHistoryPolicy ?? "",
    instructionsBn: v?.instructionsBn ?? "", sourceNote: v?.sourceNote ?? "",
  };
}

function toBody(d: Draft, bodyApplies: boolean) {
  return {
    groupCodes: d.groupCodes, scheduleMode: d.scheduleMode, sex: d.sex, minAgeDays: num(d.minAgeDays), maxAgeDays: num(d.maxAgeDays),
    bands: d.scheduleMode === "ROUTINE" ? d.bands : [],
    weightRequired: d.weightRequired, weightMaxAgeDays: d.weightRequired ? num(d.weightMaxAgeDays) : null,
    pregnancyPolicy: bodyApplies && d.pregnancyPolicy ? d.pregnancyPolicy : null,
    lactationPolicy: bodyApplies && d.lactationPolicy ? d.lactationPolicy : null,
    unknownHistoryPolicy: d.unknownHistoryPolicy === "" ? null : d.unknownHistoryPolicy,
    instructionsBn: d.instructionsBn.trim() === "" ? null : d.instructionsBn, sourceNote: d.sourceNote.trim() === "" ? null : d.sourceNote,
  };
}

function validate(d: Draft): string[] {
  const e: string[] = [];
  if (!d.speciesCode) e.push("প্রজাতি বাছুন।");
  if (d.groupCodes.length === 0) e.push("অন্তত একটি গ্রুপ বাছুন।");
  const lo = num(d.minAgeDays), hi = num(d.maxAgeDays);
  if (lo !== null && hi !== null && lo > hi) e.push("ন্যূনতম বয়স সর্বোচ্চ বয়সের চেয়ে বেশি হতে পারে না।");
  if (d.scheduleMode === "ROUTINE" && d.bands.length === 0) e.push("নিয়মিত সময়সূচির জন্য অন্তত একটি বয়স-ব্যান্ড দিন।");
  return e;
}

export function DewormingRuleEditor({ ruleId, versionId }: Readonly<{ ruleId: string; versionId: string | null }>) {
  const router = useRouter();
  const rules = useApi<{ rules: DewormRule[] }>("/rules");
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, busy, run } = useFlash();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errs, setErrs] = useState<string[]>([]);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [issues, setIssues] = useState<string[]>([]);

  const rule = rules.data?.rules.find((r) => r.id === ruleId);
  const currentId = savedId ?? versionId;
  const version = rule?.versions.find((v) => v.id === versionId);
  const groups = useMemo(() => (cat.data?.groups ?? []).filter((g) => g.status !== "ARCHIVED"), [cat.data]);
  const speciesList = useMemo(() => [...new Set(groups.map((g) => g.speciesCode))], [groups]);

  if (rules.error || cat.error) return <AdminErrorState message={(rules.error ?? cat.error) as string} onRetry={() => { void rules.reload(); void cat.reload(); }} />;
  if (!rules.data || !cat.data) return <AdminLoadingState />;
  if (!rule) return <AdminErrorState message="রুলটি পাওয়া যায়নি।" />;
  if (versionId && !version) return <AdminErrorState message="ভার্সনটি পাওয়া যায়নি।" />;
  if (version && version.status !== "DRAFT") return <AdminErrorState title="সম্পাদনা করা যাবে না" message="শুধু ড্রাফট ভার্সন সম্পাদনা করা যায়। নতুন ভার্সন তৈরি করুন।" />;

  const src = version ?? rule.versions[0];
  const initialSpecies = src ? (groups.find((g) => src.groupCodes.includes(g.code))?.speciesCode ?? "") : "";
  const d = draft ?? toDraft(initialSpecies, src);
  const chosen = groups.filter((g) => d.groupCodes.includes(g.code));
  const bodyApplies = chosen.length > 0 && chosen.every((g) => g.unit === "ANIMAL") && d.sex !== "MALE";
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft({ ...d, [k]: v });
  const groupsOfSpecies = groups.filter((g) => g.speciesCode === d.speciesCode);

  function save() {
    const e = validate(d);
    setErrs(e);
    if (e.length) return;
    const body = toBody(d, bodyApplies);
    void run(async () => {
      const res: { id?: string; issues: { messageBn: string }[] } = currentId
        ? await apiSend<{ issues: { messageBn: string }[] }>(`/rule-versions/${currentId}`, "PUT", body)
        : await apiSend<{ id: string; issues: { messageBn: string }[] }>(`/rules/${ruleId}/versions`, "POST", body);
      if (typeof res.id === "string") setSavedId(res.id);
      const list = res.issues.map((i) => i.messageBn);
      setIssues(list);
      if (list.length === 0) router.push("/admin/deworming/rules");
    }, "ড্রাফট সংরক্ষিত হয়েছে");
  }

  return (
    <div className="space-y-6 pb-24" lang="bn">
      <AdminPageHeader
        title={`${rule.target.nameBn} — ${version ? `ভার্সন ${version.versionNo} সম্পাদনা` : "নতুন ভার্সন"}`}
        description="একটি ভার্সন শুধু একটি প্রজাতির জন্য। সংরক্ষণ করলে ড্রাফট হবে; সক্রিয় করতে রিভিউ ও অনুমোদন লাগবে।"
        actions={<AdminActionButton href="/admin/deworming/rules" variant="secondary">← রুল তালিকা</AdminActionButton>}
      />
      {msg ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900">{msg}</p> : null}
      {errs.length ? <ul className="list-disc rounded-lg bg-red-50 px-6 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{errs.map((x) => <li key={x}>{x}</li>)}</ul> : null}
      {issues.length ? (
        <div className="rounded-lg bg-amber-50 px-6 py-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          ড্রাফট সংরক্ষিত, কিন্তু রিভিউয়ে পাঠানোর আগে এগুলো ঠিক করতে হবে:
          <ul className="list-disc pl-5">{issues.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      ) : null}

      <AdminFormSection title="১. প্রজাতি ও গ্রুপ">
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
      </AdminFormSection>

      <AdminFormSection title="২. সময়সূচির ধরন ও কার জন্য প্রযোজ্য">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(["ROUTINE", "ON_INDICATION"] as const).map((m) => (
              <button key={m} type="button" onClick={() => set("scheduleMode", m)} className={`rounded-lg border px-4 py-2 text-sm ${d.scheduleMode === m ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)] text-[#ff6c2f]" : "border-[var(--pd-admin-border)]"}`}>{MODE_BN[m]}</button>
            ))}
          </div>
          {d.scheduleMode === "ON_INDICATION" ? <p className="text-xs text-[var(--pd-admin-muted)]">এই ধরনে ক্যালেন্ডার তারিখ তৈরি হয় না; অ্যাপ বলবে ‘উপসর্গ/পরীক্ষা দেখে ডাক্তারের সিদ্ধান্ত’।</p> : null}
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="লিঙ্গ"><select className={inputCls} value={d.sex} onChange={(e) => set("sex", e.target.value as Draft["sex"])}><option value="ALL">সব</option><option value="MALE">শুধু পুরুষ</option><option value="FEMALE">শুধু স্ত্রী</option></select></Field>
            <Field label="কমপক্ষে কত দিন বয়স থেকে" hint={humanDays(num(d.minAgeDays))}><input className={inputCls} inputMode="numeric" value={d.minAgeDays} onChange={(e) => set("minAgeDays", e.target.value)} /></Field>
            <Field label="সর্বোচ্চ কত দিন বয়স পর্যন্ত" hint={d.maxAgeDays ? humanDays(num(d.maxAgeDays)) : "ফাঁকা = সীমাহীন"}><input className={inputCls} inputMode="numeric" value={d.maxAgeDays} onChange={(e) => set("maxAgeDays", e.target.value)} /></Field>
          </div>
        </div>
      </AdminFormSection>

      {d.scheduleMode === "ROUTINE" ? (
        <AdminFormSection title="৩. বয়স-ব্যান্ড ও ব্যবধান" description="প্রতিটি ব্যান্ডে কত দিন পরপর কৃমিনাশক। শেষ ব্যান্ড সীমাহীন (‘পর্যন্ত’ ফাঁকা) হতে হবে; ব্যবধান ফাঁকা = এর পর আর নিয়মিত নয়।">
          {d.bands.map((b, i) => (
            <div key={i} className="mb-2 grid items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]">
              <Field label="বয়স থেকে (দিন)" hint={humanDays(b.fromAgeDays)}><input className={inputCls} inputMode="numeric" value={String(b.fromAgeDays)} onChange={(e) => set("bands", d.bands.map((y, j) => (j === i ? { ...y, fromAgeDays: num(e.target.value) ?? 0 } : y)))} /></Field>
              <Field label="পর্যন্ত (দিন)" hint={b.toAgeDays === null ? "ফাঁকা = সীমাহীন" : humanDays(b.toAgeDays)}><input className={inputCls} inputMode="numeric" value={str(b.toAgeDays)} onChange={(e) => set("bands", d.bands.map((y, j) => (j === i ? { ...y, toAgeDays: num(e.target.value) } : y)))} /></Field>
              <Field label="কত দিন পরপর" hint={b.intervalDays === null ? "ফাঁকা = আর নয়" : humanDays(b.intervalDays)}><input className={inputCls} inputMode="numeric" value={str(b.intervalDays)} onChange={(e) => set("bands", d.bands.map((y, j) => (j === i ? { ...y, intervalDays: num(e.target.value) } : y)))} /></Field>
              <Field label="দেরির সহনসীমা (দিন)"><input className={inputCls} inputMode="numeric" value={String(b.graceDays)} onChange={(e) => set("bands", d.bands.map((y, j) => (j === i ? { ...y, graceDays: num(e.target.value) ?? 0 } : y)))} /></Field>
              <button type="button" className={dangerBtn} onClick={() => set("bands", d.bands.filter((_, j) => j !== i))}>সরান</button>
            </div>
          ))}
          <button type="button" className={smallBtn} onClick={() => set("bands", [...d.bands, { fromAgeDays: 0, toAgeDays: null, intervalDays: null, graceDays: 0 }])}>+ ব্যান্ড যোগ</button>
        </AdminFormSection>
      ) : null}

      <AdminFormSection title="৪. ওজন" description="ডোজ ওজনের ওপর নির্ভর করলে সাম্প্রতিক ওজন ছাড়া সুপারিশ চূড়ান্ত হবে না। ডোজ সংখ্যা এখানে নয় — ওষুধের লেবেল থেকে আসে।">
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.weightRequired} onChange={(e) => set("weightRequired", e.target.checked)} /> ওজন আবশ্যক</label>
          {d.weightRequired ? <Field label="ওজন কত দিনের পুরোনো পর্যন্ত গ্রহণযোগ্য" hint={d.weightMaxAgeDays ? humanDays(num(d.weightMaxAgeDays)) : "ফাঁকা = যেকোনো রেকর্ডকৃত ওজন"}><input className={`${inputCls} max-w-xs`} inputMode="numeric" value={d.weightMaxAgeDays} onChange={(e) => set("weightMaxAgeDays", e.target.value)} /></Field> : null}
        </div>
      </AdminFormSection>

      {bodyApplies ? (
        <AdminFormSection title="৫. গর্ভাবস্থা ও দুগ্ধবতী অবস্থা">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="গর্ভাবস্থায়"><select className={inputCls} value={d.pregnancyPolicy} onChange={(e) => set("pregnancyPolicy", e.target.value)}>{REPRO_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="দুগ্ধবতী (দুধ দেওয়া) অবস্থায়"><select className={inputCls} value={d.lactationPolicy} onChange={(e) => set("lactationPolicy", e.target.value)}>{REPRO_OPTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          </div>
        </AdminFormSection>
      ) : null}

      <AdminFormSection title={`${bodyApplies ? "৬" : "৫"}. আগের কৃমিনাশকের ইতিহাস অজানা হলে`}>
        <div className="space-y-2">
          {UH_OPTS.map(([v, l, h]) => (
            <label key={v || "none"} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm ${d.unknownHistoryPolicy === v ? "border-[#ff6c2f] bg-[var(--pd-admin-primary-soft)]" : "border-[var(--pd-admin-border)]"}`}>
              <input type="radio" name="uh" className="mt-1" checked={d.unknownHistoryPolicy === v} onChange={() => set("unknownHistoryPolicy", v)} />
              <span><span className="font-medium">{l}</span><span className="block text-xs text-[var(--pd-admin-muted)]">{h}</span></span>
            </label>
          ))}
        </div>
      </AdminFormSection>

      <AdminFormSection title={`${bodyApplies ? "৭" : "৬"}. নির্দেশনা ও সূত্র`}>
        <div className="space-y-3">
          <Field label="মালিকের জন্য নির্দেশনা (বাংলা)" hint="ডোজ/ওষুধের নাম নয় — লেবেল দেখার কথা, অপেক্ষার সময় (উইথড্রয়াল) ইত্যাদি।"><textarea className={inputCls} rows={3} value={d.instructionsBn} onChange={(e) => set("instructionsBn", e.target.value)} /></Field>
          <Field label="ক্লিনিক্যাল সূত্র" required hint="কে/কবে অনুমোদন করেছেন, কোন রেফারেন্স"><input className={inputCls} value={d.sourceNote} onChange={(e) => set("sourceNote", e.target.value)} /></Field>
        </div>
      </AdminFormSection>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-6 py-3 md:left-64">
        <div className="flex justify-end gap-2">
          <AdminActionButton href="/admin/deworming/rules" variant="secondary">{savedId ? "রুল তালিকায় ফিরুন" : "বাতিল"}</AdminActionButton>
          <AdminActionButton disabled={busy} onClick={save}>{busy ? "সংরক্ষণ হচ্ছে…" : "ড্রাফট সংরক্ষণ"}</AdminActionButton>
        </div>
      </div>
    </div>
  );
}
