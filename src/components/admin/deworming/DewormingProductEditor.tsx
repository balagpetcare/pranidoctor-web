"use client";

import { ArrowLeft, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminConfirmDialog } from "@/components/admin-ui/AdminConfirmDialog";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { CompanySelect, Field, MultiPick, autoCode } from "../vaccination/ui";
import { LabelPhotos, PolicyPick } from "../vaccination/VaccinationProductEditor";

import { DewormingDoseEditor } from "./DewormingDoseEditor";
import { PacksEditor } from "./DewormingPacksPrices";
import { draftToEntry, entryToDraft, type EntryDraft } from "./dose-shared";
import { StatusBadge, apiSend, dateOnly, inputCls, smallBtn, useApi, useFlash, type DewormCatalog } from "./api";
import { reviewHref } from "./verification-shared";
import { FORMS, USE_CATS, checks as buildChecks, type Product, type Repro } from "./product-shared";

const LIST = "/admin/deworming/products";

type Form = {
  code: string;
  brandNameBn: string; brandNameEn: string; genericNameBn: string; genericNameEn: string;
  companyId: string; targetCodes: string[]; groupCodes: string[]; useCategories: string[];
  dosageForm: string; strengthText: string; drugClass: string;
  routeBn: string; labelDoseText: string; ageRestrictionText: string;
  meatDays: string; meatProhibited: boolean; milkHours: string; milkProhibited: boolean; eggDays: string; eggProhibited: boolean;
  registrationNumber: string; registrationExpiryKey: string; labelVersion: string; labelUrl: string;
  pregnancyEarlyPolicy: Repro; pregnancyMidPolicy: Repro; pregnancyLatePolicy: Repro; lactationPolicy: Repro; reproNoteBn: string; labelImageFileIds: string[];
  doseDraft: EntryDraft[];
};
/** Same strict combination the server derives: all allowed => allowed; any prohibited => prohibited; any undecided => undecided. */
function overallPregnancy(f: Pick<Form, "pregnancyEarlyPolicy" | "pregnancyMidPolicy" | "pregnancyLatePolicy">): Repro {
  const a = [f.pregnancyEarlyPolicy, f.pregnancyMidPolicy, f.pregnancyLatePolicy];
  if (a.every((x) => x === "ALLOWED")) return "ALLOWED";
  if (a.includes("CONTRAINDICATED")) return "CONTRAINDICATED";
  if (a.includes("UNKNOWN")) return "UNKNOWN";
  return "DEFER";
}

const blank: Form = { code: "", brandNameBn: "", brandNameEn: "", genericNameBn: "", genericNameEn: "", companyId: "", targetCodes: [], groupCodes: [], useCategories: [], dosageForm: "", strengthText: "", drugClass: "", routeBn: "", labelDoseText: "", ageRestrictionText: "", meatDays: "", meatProhibited: false, milkHours: "", milkProhibited: false, eggDays: "", eggProhibited: false, registrationNumber: "", registrationExpiryKey: "", labelVersion: "", labelUrl: "", pregnancyEarlyPolicy: "UNKNOWN", pregnancyMidPolicy: "UNKNOWN", pregnancyLatePolicy: "UNKNOWN", lactationPolicy: "UNKNOWN", reproNoteBn: "", labelImageFileIds: [], doseDraft: [] };
const num = (n: number | null) => (n === null ? "" : String(n));
const fromProduct = (p: Product): Form => ({
  code: p.code, brandNameBn: p.brandNameBn, brandNameEn: p.brandNameEn, genericNameBn: p.genericNameBn, genericNameEn: p.genericNameEn,
  companyId: p.companyId ?? "", targetCodes: p.targetCodes, groupCodes: p.groupCodes, useCategories: p.useCategories ?? [],
  dosageForm: p.dosageForm ?? "", strengthText: p.strengthText ?? "", drugClass: p.drugClass ?? "",
  routeBn: p.routeBn ?? "", labelDoseText: p.labelDoseText ?? "", ageRestrictionText: p.ageRestrictionText ?? "",
  meatDays: num(p.meatDays), meatProhibited: p.meatProhibited, milkHours: num(p.milkHours), milkProhibited: p.milkProhibited, eggDays: num(p.eggDays), eggProhibited: p.eggProhibited,
  registrationNumber: p.registrationNumber ?? "", registrationExpiryKey: dateOnly(p.registrationExpiry), labelVersion: p.labelVersion ?? "", labelUrl: p.labelUrl ?? "",
  pregnancyEarlyPolicy: p.pregnancyEarlyPolicy ?? "UNKNOWN", pregnancyMidPolicy: p.pregnancyMidPolicy ?? "UNKNOWN", pregnancyLatePolicy: p.pregnancyLatePolicy ?? "UNKNOWN", lactationPolicy: p.lactationPolicy ?? "UNKNOWN", reproNoteBn: p.reproNoteBn ?? "", labelImageFileIds: p.labelImageFileIds ?? [],
  doseDraft: (p.doseSpec ?? []).map(entryToDraft),
});
const nz = (s: string) => (s.trim() === "" ? null : s.trim());
const toInt = (s: string): number | null => (s.trim() === "" ? null : Number(s));

function Card({ title, description, tone, children }: Readonly<{ title: string; description?: string; tone?: "danger"; children: ReactNode }>) {
  return (
    <section className={`rounded-xl border p-5 shadow-[var(--pd-admin-card-shadow)] ${tone === "danger" ? "border-red-300 bg-red-50/40 dark:border-red-900 dark:bg-red-950/10" : "border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]"}`}>
      <h2 className="text-base font-semibold">{title}</h2>
      {description ? <p className="mb-4 mt-1 text-sm text-[var(--pd-admin-muted)]">{description}</p> : <div className="mb-3" />}
      <div className="space-y-4">{children}</div>
    </section>
  );
}

/** Dedicated product page: create (productId = null) or edit. */
export function DewormingProductEditor({ productId }: Readonly<{ productId: string | null }>) {
  const router = useRouter();
  const prods = useApi<{ products: Product[] }>("/products");
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, busy, run } = useFlash();
  const [form, setForm] = useState<Form | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; message: string; danger?: boolean; label: string; onConfirm: () => void } | null>(null);

  const product = productId ? prods.data?.products.find((p) => p.id === productId) ?? null : null;
  const animalGroups = useMemo(() => new Set((cat.data?.groups ?? []).filter((g) => g.unit === "ANIMAL").map((g) => g.code)), [cat.data]);

  if (prods.error || cat.error) return <AdminErrorState message={(prods.error ?? cat.error) as string} onRetry={() => { void prods.reload(); void cat.reload(); }} />;
  if (!prods.data || !cat.data) return <AdminLoadingState />;
  if (productId && !product) return <AdminErrorState message="প্রোডাক্ট পাওয়া যায়নি (মুছে গেছে হতে পারে)।" onRetry={() => router.push(LIST)} />;

  const f: Form = form ?? (product ? fromProduct(product) : blank);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...f, [k]: v });
  const dirty = form !== null;
  const p = product;
  const sug = product?.reproSuggestion ?? null;

  // Live readiness from the form (what will be saved), packs from the saved product.
  const live: Product = {
    ...(p ?? ({ id: "", verification: "UNVERIFIED", isActive: true, packs: [], company: null, registrationExpiry: null, sourceNote: null, sourceConfidence: null, parasiteClasses: [], meatDays: null, milkHours: null, eggDays: null, meatProhibited: false, milkProhibited: false, eggProhibited: false, labelUrl: null } as unknown as Product)),
    code: f.code, companyId: f.companyId || null, targetCodes: f.targetCodes, groupCodes: f.groupCodes, registrationNumber: f.registrationNumber.trim() || null,
    registrationExpiry: f.registrationExpiryKey || null, labelVersion: f.labelVersion.trim() || null, labelDoseText: f.labelDoseText.trim() || null, routeBn: f.routeBn.trim() || null,
    labelImageFileIds: f.labelImageFileIds, pregnancyPolicy: overallPregnancy(f), pregnancyEarlyPolicy: f.pregnancyEarlyPolicy, pregnancyMidPolicy: f.pregnancyMidPolicy, pregnancyLatePolicy: f.pregnancyLatePolicy, lactationPolicy: f.lactationPolicy,
  };
  const checkList = buildChecks(live, animalGroups);
  const ready = checkList.filter((c) => c.required).every((c) => c.ok);
  const needsRepro = f.groupCodes.some((g) => animalGroups.has(g));

  function save() {
    const missing: string[] = [];
    if (!f.brandNameBn.trim() || !f.brandNameEn.trim()) missing.push("ব্র্যান্ডের নাম (বাংলা ও ইংরেজি)");
    if (!f.genericNameBn.trim() || !f.genericNameEn.trim()) missing.push("জেনেরিক নাম (বাংলা ও ইংরেজি)");
    if (f.targetCodes.length === 0) missing.push("অন্তত একটি কৃমির ধরন");
    if (f.groupCodes.length === 0) missing.push("অন্তত একটি গ্রুপ");
    for (const [label, v] of [["মাংসের অপেক্ষা", f.meatDays], ["দুধের অপেক্ষা", f.milkHours], ["ডিমের অপেক্ষা", f.eggDays]] as const) {
      if (v.trim() !== "" && !/^\d+$/.test(v.trim())) missing.push(`${label} (ফাঁকা বা পূর্ণসংখ্যা)`);
    }
    if (missing.length) { setErr(`এগুলো ঠিক করুন: ${missing.join(", ")}`); return; }
    setErr(null);
    const body = {
      code: f.code || autoCode("DP", f.brandNameEn),
      brandNameBn: f.brandNameBn.trim(), brandNameEn: f.brandNameEn.trim(), genericNameBn: f.genericNameBn.trim(), genericNameEn: f.genericNameEn.trim(),
      companyId: nz(f.companyId), targetCodes: f.targetCodes, groupCodes: f.groupCodes,
      drugClass: nz(f.drugClass), routeBn: nz(f.routeBn), labelDoseText: nz(f.labelDoseText), ageRestrictionText: nz(f.ageRestrictionText),
      meatDays: toInt(f.meatDays), meatProhibited: f.meatProhibited, milkHours: toInt(f.milkHours), milkProhibited: f.milkProhibited, eggDays: toInt(f.eggDays), eggProhibited: f.eggProhibited,
      registrationNumber: nz(f.registrationNumber), registrationExpiryKey: nz(f.registrationExpiryKey), labelVersion: nz(f.labelVersion), labelUrl: nz(f.labelUrl),
      pregnancyEarlyPolicy: f.pregnancyEarlyPolicy, pregnancyMidPolicy: f.pregnancyMidPolicy, pregnancyLatePolicy: f.pregnancyLatePolicy, pregnancyPolicy: overallPregnancy(f), lactationPolicy: f.lactationPolicy, reproNoteBn: nz(f.reproNoteBn), useCategories: f.useCategories, dosageForm: nz(f.dosageForm), strengthText: nz(f.strengthText), labelImageFileIds: f.labelImageFileIds,
      doseSpec: f.doseDraft.length ? f.doseDraft.map(draftToEntry) : null,
    };
    void run(
      async () => {
        if (productId) { await apiSend(`/products/${productId}`, "PUT", body); return; }
        const r = await apiSend<{ id?: string } | undefined>("/products", "POST", body);
        router.push(r?.id ? `${LIST}/${r.id}` : LIST);
      },
      productId ? "সংরক্ষণ হয়েছে (যাচাইকৃত প্রোডাক্ট সম্পাদনা করলে আবার যাচাই করতে হয়)" : "প্রোডাক্ট তৈরি হয়েছে",
      async () => { await prods.reload(); setForm(null); },
    );
  }
  const ask = (c: NonNullable<typeof confirm>) => setConfirm(c);

  const wdField = (label: string, unit: string, dayKey: "meatDays" | "milkHours" | "eggDays", prohKey: "meatProhibited" | "milkProhibited" | "eggProhibited") => (
    <Field label={label} hint={`লেবেলে যা আছে তা-ই (${unit})। ফাঁকা = অজানা, শূন্য নয়।`}>
      <div className="flex items-center gap-2">
        <input className={`${inputCls} max-w-[7rem]`} inputMode="numeric" disabled={f[prohKey]} value={f[dayKey]} onChange={(e) => set(dayKey, e.target.value)} />
        <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={f[prohKey]} onChange={(e) => set(prohKey, e.target.checked)} />নিষিদ্ধ</label>
      </div>
    </Field>
  );

  return (
    <div className="space-y-6" lang="bn">
      <div><Link href={LIST} className="inline-flex items-center gap-1 text-sm text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]"><ArrowLeft className="size-4" aria-hidden />প্রোডাক্ট তালিকা</Link></div>
      <AdminPageHeader
        title={productId ? (f.brandNameEn || "প্রোডাক্ট") : "নতুন কৃমিনাশক প্রোডাক্ট"}
        description={productId ? `${f.brandNameBn} • ${p?.company?.nameBn || p?.company?.nameEn || "কোম্পানি নেই"} • ${f.code}` : "কোড নিজে থেকে তৈরি হয়। নতুন প্রোডাক্ট ‘অযাচাইকৃত’ হিসেবে তৈরি হবে এবং যাচাই না হওয়া পর্যন্ত ডাক্তারের তালিকায় আসবে না। প্যাক ও দাম প্রথম সংরক্ষণের পর যোগ করা যাবে।"}
        actions={<div className="flex items-center gap-2">{p ? <StatusBadge status={p.verification} /> : null}{p && !p.isActive ? <AdminBadge variant="neutral">নিষ্ক্রিয়</AdminBadge> : null}<AdminActionButton variant="secondary" onClick={() => router.push(LIST)}>বাতিল</AdminActionButton><AdminActionButton disabled={busy || (!dirty && !!productId)} onClick={save}>{busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ"}</AdminActionButton></div>}
      />
      {msg ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900" role="status">{msg}</p> : null}
      {err ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200" role="alert">{err}</p> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card title="নাম" description="ডাক্তারের তালিকায় প্রথমে ব্র্যান্ড, নিচে জেনেরিক দেখানো হয়।">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="ব্র্যান্ড (বাংলা)" required><input className={inputCls} value={f.brandNameBn} onChange={(e) => set("brandNameBn", e.target.value)} /></Field>
              <Field label="ব্র্যান্ড (English)" required><input className={inputCls} value={f.brandNameEn} onChange={(e) => set("brandNameEn", e.target.value)} /></Field>
              <Field label="জেনেরিক (বাংলা)" required><input className={inputCls} value={f.genericNameBn} onChange={(e) => set("genericNameBn", e.target.value)} /></Field>
              <Field label="জেনেরিক (English)" required><input className={inputCls} value={f.genericNameEn} onChange={(e) => set("genericNameEn", e.target.value)} /></Field>
            </div>
          </Card>

          {p?.sourceNote ? (
            <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
              <h2 className="mb-1 font-semibold">উৎসের তথ্য — লেবেলের সাথে মিলিয়ে নিন</h2>
              <p className="whitespace-pre-line text-xs">{p.sourceNote}</p>
              <p className="mt-2 text-xs opacity-80">এগুলো ওষুধ-স্তরের তথ্য (ফর্মুলারি), এই ব্র্যান্ডের লেবেল নয়। নিচের নীতি ও অপেক্ষার সময় লেবেল দেখে নিজে বসান।</p>
            </section>
          ) : null}

          <Card title="কোম্পানি, ফর্ম ও প্রযোজ্যতা">
            <Field label="উৎপাদনকারী কোম্পানি" hint="কোম্পানি রেজিস্ট্রি থেকে বাছুন।"><CompanySelect value={f.companyId} onChange={(v) => set("companyId", v)} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="ডোজ ফর্ম"><select className={inputCls} value={f.dosageForm} onChange={(e) => set("dosageForm", e.target.value)}><option value="">—</option>{FORMS.map((x) => <option key={x} value={x}>{x}</option>)}</select></Field>
              <Field label="শক্তি (strength)"><input className={inputCls} value={f.strengthText} onChange={(e) => set("strengthText", e.target.value)} /></Field>
              <Field label="ওষুধের শ্রেণি" hint="রোটেশনের জন্য"><input className={inputCls} value={f.drugClass} onChange={(e) => set("drugClass", e.target.value)} /></Field>
            </div>
            <Field label="কোন প্রজাতির জন্য"><MultiPick options={USE_CATS} value={f.useCategories} onChange={(v) => set("useCategories", v)} /></Field>
            <Field label="কোন কৃমির ধরনের জন্য নিবন্ধিত" required><MultiPick options={cat.data.targets.map((t) => ({ value: t.code, label: t.nameBn }))} value={f.targetCodes} onChange={(v) => set("targetCodes", v)} /></Field>
            <Field label="কোন গ্রুপের জন্য নিবন্ধিত" required><MultiPick options={cat.data.groups.map((g) => ({ value: g.code, label: g.nameBn }))} value={f.groupCodes} onChange={(v) => set("groupCodes", v)} /></Field>
          </Card>

          <Card title="গর্ভাবস্থা ও দুগ্ধকালের নিরাপত্তা" description="লেবেল দেখে ঠিক করুন। গর্ভবতী, দুগ্ধবতী বা অবস্থা অজানা প্রাণীর জন্য কেবল ‘অনুমোদিত’ প্রোডাক্টই আসবে; ‘ঠিক হয়নি’ হলেও আটকানো থাকবে।" tone="danger">
            <div className="flex items-start gap-2 rounded-lg bg-white/70 p-3 text-sm dark:bg-zinc-950/40">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden />
              <p>পশুর গ্রুপ (গরু, ছাগল, কুকুর ইত্যাদি) থাকলে এই দুটি নীতি ঠিক না করে যাচাই করা যাবে না।{!needsRepro ? " (এখন শুধু ফ্লক গ্রুপ বাছা — বাধ্যতামূলক নয়।)" : ""}</p>
            </div>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">গর্ভকাল তিন ভাগে দেখা হয়। কিছু ওষুধ প্রথম বা শেষ ভাগে নিষিদ্ধ কিন্তু মাঝের ভাগে চলে — লেবেল দেখে প্রতিটি ভাগ আলাদা ঠিক করুন। পশুর গর্ভের মাস জানা না থাকলে সবচেয়ে কড়া নীতি ধরা হয়।</p>
            {sug && sug.hintsBn.length > 0 ? (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-100">
                <p className="font-medium">প্রস্তাবিত — উৎসের বাক্য থেকে। লেবেলের সাথে মিলিয়ে নিন, নিজে থেকে বসানো হয়নি।</p>
                <ul className="mt-1 list-disc pl-4">{sug.hintsBn.map((h) => <li key={h}>{h}</li>)}</ul>
                <button type="button" className={smallBtn} onClick={() => setForm({ ...f, pregnancyEarlyPolicy: sug.pregnancy.early, pregnancyMidPolicy: sug.pregnancy.mid, pregnancyLatePolicy: sug.pregnancy.late, lactationPolicy: sug.lactation !== "UNKNOWN" ? sug.lactation : f.lactationPolicy })}>প্রস্তাব বসান (পরে বদলানো যাবে)</button>
              </div>
            ) : null}
            <PolicyPick label="গর্ভের প্রথম ভাগ" value={f.pregnancyEarlyPolicy} onChange={(v) => set("pregnancyEarlyPolicy", v)} />
            <PolicyPick label="গর্ভের মাঝের ভাগ" value={f.pregnancyMidPolicy} onChange={(v) => set("pregnancyMidPolicy", v)} />
            <PolicyPick label="গর্ভের শেষ ভাগ" value={f.pregnancyLatePolicy} onChange={(v) => set("pregnancyLatePolicy", v)} />
            <PolicyPick label="দুগ্ধবতী অবস্থায় ব্যবহার" value={f.lactationPolicy} onChange={(v) => set("lactationPolicy", v)} />
            <Field label="লেবেল অনুযায়ী নোট" hint="যেমন: গর্ভকালের প্রথম ৩ মাসে নয়"><textarea rows={2} className={inputCls} value={f.reproNoteBn} onChange={(e) => set("reproNoteBn", e.target.value)} /></Field>
          </Card>

          <Card title="ওজন অনুযায়ী ডোজ (অ্যাপ নিজে হিসাব করবে)" description="লেবেলের মান এখানে ঢোকান। বোলাস/ট্যাবলেট শুধু পূর্ণ বা অর্ধেক হয়; ইনজেকশন/সিরাপ মি.লি.-এ। প্রিভিউ সার্ভারের আসল নিয়ম দিয়ে হয়। সংরক্ষণ করলে যাচাই আবার লাগবে।">
            <DewormingDoseEditor drafts={f.doseDraft} onChange={(d) => set("doseDraft", d)} />
          </Card>

          <Card title="লেবেল অনুযায়ী ব্যবহারবিধি">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="লেবেলের মাত্রা" hint="প্যাকেটে যেভাবে লেখা আছে হুবহু। ইঞ্জিন নিজে কোনো মাত্রা হিসাব করে না।"><textarea className={inputCls} rows={2} value={f.labelDoseText} onChange={(e) => set("labelDoseText", e.target.value)} /></Field>
              <Field label="প্রয়োগ পদ্ধতি"><input className={inputCls} value={f.routeBn} onChange={(e) => set("routeBn", e.target.value)} /></Field>
              <Field label="বয়স/অবস্থাগত সীমা"><input className={inputCls} value={f.ageRestrictionText} onChange={(e) => set("ageRestrictionText", e.target.value)} /></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {wdField("মাংস অপেক্ষা", "দিন", "meatDays", "meatProhibited")}
              {wdField("দুধ অপেক্ষা", "ঘণ্টা", "milkHours", "milkProhibited")}
              {wdField("ডিম অপেক্ষা", "দিন", "eggDays", "eggProhibited")}
            </div>
          </Card>

          <Card title="লেবেলের ছবি" description="যাচাইয়ের প্রমাণ — অন্তত একটি ছবি লাগবে। ছবি দেখে রেজিস্ট্রেশন নম্বর, নীতি, মাত্রা ও অপেক্ষার সময় মিলিয়ে নিন।">
            <LabelPhotos ids={f.labelImageFileIds} onChange={(v) => set("labelImageFileIds", v)} onError={setErr} purpose="ADMIN_DEWORM_LABEL" />
          </Card>

          <Card title="নিবন্ধন ও লেবেল" description="যাচাইয়ের জন্য আবশ্যক।">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="রেজিস্ট্রেশন নম্বর"><input className={inputCls} value={f.registrationNumber} onChange={(e) => set("registrationNumber", e.target.value)} /></Field>
              <Field label="রেজিস্ট্রেশনের মেয়াদ"><input type="date" className={inputCls} value={f.registrationExpiryKey} onChange={(e) => set("registrationExpiryKey", e.target.value)} /></Field>
              <Field label="লেবেল সংস্করণ"><input className={inputCls} value={f.labelVersion} onChange={(e) => set("labelVersion", e.target.value)} /></Field>
              <Field label="লেবেল/সূত্রের লিংক (URL)"><input className={inputCls} value={f.labelUrl} onChange={(e) => set("labelUrl", e.target.value)} /></Field>
            </div>
          </Card>

          <Card title="প্যাক ও দাম" description="ভায়াল/বোতল/প্যাকেটের পরিমাণ এবং আনুমানিক MRP (৳)। প্রতিবার নতুন তারিখসহ দাম যোগ করুন; পুরনো দাম ইতিহাসে থাকে। দাম সাজেশনের ক্রম বদলায় না।">
            {p ? <PacksEditor productId={p.id} packs={p.packs ?? []} onChanged={prods.reload} /> : <p className="text-sm text-[var(--pd-admin-muted)]">প্রোডাক্ট সংরক্ষণ করার পর প্যাক ও দাম যোগ করতে পারবেন।</p>}
          </Card>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-4 lg:self-start">
          <Card title="যাচাইয়ের প্রস্তুতি">
            <ul className="space-y-1.5">
              {checkList.map((c) => <li key={c.key} className={`flex items-center gap-2 text-sm ${c.ok ? "text-green-700" : c.required ? "text-red-700" : "text-amber-700"}`}><span aria-hidden>{c.ok ? "✓" : c.required ? "✗" : "○"}</span>{c.label}{c.required ? "" : " (ঐচ্ছিক)"}</li>)}
            </ul>
            <p className={`text-xs ${ready ? "text-green-700" : "text-red-700"}`}>{ready ? "আবশ্যক সব তথ্য আছে — রিভিউয়ে পাঠানো যাবে।" : "আবশ্যক তথ্য বাকি — রিভিউয়ে পাঠানো যাবে না।"}</p>
            {dirty ? <p className="text-xs text-amber-700">অসংরক্ষিত পরিবর্তন আছে — আগে সংরক্ষণ করুন।</p> : null}
            {p ? (
              <div className="flex flex-wrap gap-2 pt-1">
                <AdminActionButton disabled={dirty} onClick={() => router.push(reviewHref("PRODUCT", p.id))}>{p.verification === "VERIFIED" ? "যাচাইয়ের ইতিহাস / প্রত্যাহার" : "ভেরিফিকেশন সেন্টারে পাঠান / রিভিউ"}</AdminActionButton>
                <AdminActionButton variant="secondary" disabled={busy} onClick={() => void run(() => apiSend(`/products/${p.id}/active`, "POST", { isActive: !p.isActive }), p.isActive ? "নিষ্ক্রিয় হয়েছে" : "সক্রিয় হয়েছে", prods.reload)}>{p.isActive ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}</AdminActionButton>
                <button className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-700" disabled={busy} onClick={() => ask({ title: "প্রোডাক্ট মুছুন", label: "মুছুন", danger: true, message: `“${p.brandNameBn}” স্থায়ীভাবে মুছে যাবে (ইতিহাসে ব্যবহৃত থাকলে সার্ভার আটকাবে)।`, onConfirm: () => { setConfirm(null); void run(() => apiSend(`/products/${p.id}`, "DELETE"), "মুছে ফেলা হয়েছে", async () => { router.push(LIST); }); } })}>মুছুন</button>
              </div>
            ) : null}
          </Card>
        </aside>
      </div>
      {confirm ? <AdminConfirmDialog title={confirm.title} message={confirm.message} danger={confirm.danger ?? false} confirmLabel={confirm.label} busy={busy} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} /> : null}
    </div>
  );
}
