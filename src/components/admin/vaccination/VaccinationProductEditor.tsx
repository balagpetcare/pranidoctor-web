"use client";

import { ArrowLeft, ImagePlus, ShieldAlert, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type ReactNode } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminConfirmDialog } from "@/components/admin-ui/AdminConfirmDialog";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { uploadAdminSemenFileWithProgress } from "@/lib/admin-semen/semen-media-upload";

import { StatusBadge, apiSend, dateOnly, inputCls, smallBtn, useApi, useFlash, type Catalog, type Product, type ReproPolicy, type Sponsorship } from "./shared";
import { CompanySelect, Field, MultiPick, autoCode } from "./ui";

const LIST = "/admin/vaccination/products";

type Form = {
  code: string;
  brandNameBn: string; brandNameEn: string; genericNameBn: string; genericNameEn: string;
  companyId: string; diseaseCodes: string[]; groupCodes: string[];
  routeBn: string; doseText: string; ageRestrictionText: string; storageText: string;
  registrationNumber: string; registrationExpiryKey: string; labelVersion: string; labelUrl: string;
  pregnancyPolicy: ReproPolicy; lactationPolicy: ReproPolicy; reproNoteBn: string; milkWithdrawalDays: string; meatWithdrawalDays: string;
  labelImageFileIds: string[];
  availabilityChannels: string[]; availabilityNoteBn: string;
};

const CHANNELS: { code: string; label: string }[] = [
  { code: "LOCAL_SHOP", label: "স্থানীয় ভেট ফার্মেসি / দোকানে পাওয়া যায়" },
  { code: "GOVT_FACILITY", label: "সরকারি পশু হাসপাতাল / প্রাণিসম্পদ অফিসে পাওয়া যায়" },
  { code: "VET_CLINIC", label: "ডাক্তার / ক্লিনিকের মাধ্যমে পাওয়া যায়" },
  { code: "COMPANY_DEALER", label: "কোম্পানির ডিলার/প্রতিনিধির কাছে অর্ডার দিতে হয়" },
];

const blank: Form = { code: "", brandNameBn: "", brandNameEn: "", genericNameBn: "", genericNameEn: "", companyId: "", diseaseCodes: [], groupCodes: [], routeBn: "", doseText: "", ageRestrictionText: "", storageText: "", registrationNumber: "", registrationExpiryKey: "", labelVersion: "", labelUrl: "", pregnancyPolicy: "UNKNOWN", lactationPolicy: "UNKNOWN", reproNoteBn: "", milkWithdrawalDays: "", meatWithdrawalDays: "", labelImageFileIds: [], availabilityChannels: [], availabilityNoteBn: "" };

const fromProduct = (p: Product): Form => ({
  code: p.code, brandNameBn: p.brandNameBn, brandNameEn: p.brandNameEn, genericNameBn: p.genericNameBn, genericNameEn: p.genericNameEn,
  companyId: p.companyId ?? "", diseaseCodes: p.diseaseCodes, groupCodes: p.groupCodes, routeBn: p.routeBn ?? "", doseText: p.doseText ?? "",
  ageRestrictionText: p.ageRestrictionText ?? "", storageText: p.storageText ?? "", registrationNumber: p.registrationNumber ?? "",
  registrationExpiryKey: dateOnly(p.registrationExpiry), labelVersion: p.labelVersion ?? "", labelUrl: p.labelUrl ?? "",
  pregnancyPolicy: p.pregnancyPolicy ?? "UNKNOWN", lactationPolicy: p.lactationPolicy ?? "UNKNOWN", reproNoteBn: p.reproNoteBn ?? "",
  milkWithdrawalDays: p.milkWithdrawalDays == null ? "" : String(p.milkWithdrawalDays), meatWithdrawalDays: p.meatWithdrawalDays == null ? "" : String(p.meatWithdrawalDays),
  labelImageFileIds: p.labelImageFileIds ?? [],
  availabilityChannels: p.availabilityChannels ?? [], availabilityNoteBn: p.availabilityNoteBn ?? "",
});

const nz = (s: string) => (s.trim() === "" ? null : s.trim());
const num = (s: string) => (s.trim() === "" ? null : Number(s));

const POLICY: { v: ReproPolicy; label: string; hint: string; cls: string }[] = [
  { v: "ALLOWED", label: "অনুমোদিত", hint: "লেবেলে স্পষ্ট লেখা আছে যে এই অবস্থায় দেওয়া যায়", cls: "border-green-500 bg-green-50 text-green-800 dark:bg-green-950/30 dark:text-green-200" },
  { v: "DEFER", label: "স্থগিত", hint: "এখন নয় — প্রসব/দুধ ছাড়ার পর দিতে হবে", cls: "border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-200" },
  { v: "CONTRAINDICATED", label: "নিষিদ্ধ", hint: "এই অবস্থায় কখনোই নয়", cls: "border-red-500 bg-red-50 text-red-800 dark:bg-red-950/30 dark:text-red-200" },
  { v: "UNKNOWN", label: "ঠিক হয়নি", hint: "লেবেলে নেই/দেখা হয়নি — অ্যাপে আটকানো থাকবে", cls: "border-zinc-400 bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200" },
];

export function PolicyPick({ label, value, onChange }: Readonly<{ label: string; value: ReproPolicy; onChange: (v: ReproPolicy) => void }>) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {POLICY.map((o) => (
          <button key={o.v} type="button" onClick={() => onChange(o.v)} aria-pressed={value === o.v} className={`rounded-lg border-2 px-3 py-2 text-left text-sm transition ${value === o.v ? o.cls : "border-[var(--pd-admin-border)] hover:border-zinc-400"}`}>
            <span className="block font-semibold">{o.label}</span>
            <span className="block text-xs opacity-80">{o.hint}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Card({ title, description, tone, children }: Readonly<{ title: string; description?: string; tone?: "danger"; children: ReactNode }>) {
  return (
    <section className={`rounded-xl border p-5 shadow-[var(--pd-admin-card-shadow)] ${tone === "danger" ? "border-red-300 bg-red-50/40 dark:border-red-900 dark:bg-red-950/10" : "border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)]"}`}>
      <h2 className="text-base font-semibold">{title}</h2>
      {description ? <p className="mb-4 mt-1 text-sm text-[var(--pd-admin-muted)]">{description}</p> : <div className="mb-3" />}
      <div className="space-y-4">{children}</div>
    </section>
  );
}

const MAX_LABEL_PHOTOS = 8;
const MAX_MB = 5;

/** Label/insert photos. Uploads go to the admin upload endpoint; the product stores only the file ids. */
export function LabelPhotos({ ids, onChange, onError, purpose = "ADMIN_VACCINE_LABEL" }: Readonly<{ ids: string[]; onChange: (ids: string[]) => void; onError: (m: string | null) => void; purpose?: "ADMIN_VACCINE_LABEL" | "ADMIN_DEWORM_LABEL" }>) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [zoom, setZoom] = useState<string | null>(null);
  const busy = Object.keys(progress).length > 0;

  async function pick(files: FileList | null) {
    if (!files || files.length === 0) return;
    onError(null);
    const room = MAX_LABEL_PHOTOS - ids.length;
    const chosen = [...files].slice(0, Math.max(0, room));
    if (files.length > room) onError(`সর্বোচ্চ ${MAX_LABEL_PHOTOS}টি ছবি; বাকিগুলো বাদ গেছে।`);
    let next = [...ids];
    for (const file of chosen) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { onError(`“${file.name}” — শুধু JPG, PNG বা WebP ছবি দেওয়া যাবে।`); continue; }
      if (file.size > MAX_MB * 1024 * 1024) { onError(`“${file.name}” — ছবি ${MAX_MB} MB এর বেশি।`); continue; }
      const key = `${file.name}-${file.size}-${file.lastModified}`;
      setProgress((p) => ({ ...p, [key]: 0 }));
      try {
        const r = await uploadAdminSemenFileWithProgress({ file, fileName: file.name, purpose, onProgress: (pc) => setProgress((p) => ({ ...p, [key]: pc })) });
        next = [...next, r.fileId];
        onChange(next);
      } catch (e) {
        onError(`“${file.name}” আপলোড হয়নি: ${e instanceof Error ? e.message : "ত্রুটি"}`);
      } finally {
        setProgress((p) => { const { [key]: _drop, ...rest } = p; return rest; });
      }
    }
    if (input.current) input.current.value = "";
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {ids.map((id) => (
          <div key={id} className="group relative aspect-square overflow-hidden rounded-lg border border-[var(--pd-admin-border)] bg-zinc-50 dark:bg-zinc-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/admin/uploads/${id}`} alt="লেবেলের ছবি" className="h-full w-full cursor-zoom-in object-cover" onClick={() => setZoom(id)} />
            <button type="button" aria-label="ছবি সরান" className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100" onClick={() => onChange(ids.filter((x) => x !== id))}><X className="size-3.5" aria-hidden /></button>
          </div>
        ))}
        {Object.entries(progress).map(([k, pc]) => (
          <div key={k} className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--pd-admin-border)] text-xs text-[var(--pd-admin-muted)]">
            আপলোড হচ্ছে… {pc}%
            <div className="h-1 w-3/4 overflow-hidden rounded bg-zinc-200"><div className="h-full bg-[#ff6c2f]" style={{ width: `${pc}%` }} /></div>
          </div>
        ))}
        {ids.length + Object.keys(progress).length < MAX_LABEL_PHOTOS ? (
          <button type="button" onClick={() => input.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-[var(--pd-admin-border)] text-sm text-[var(--pd-admin-muted)] hover:border-[#ff6c2f] hover:text-[#ff6c2f]">
            <ImagePlus className="size-6" aria-hidden />ছবি যোগ করুন
          </button>
        ) : null}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => void pick(e.target.files)} />
      <p className="text-xs text-[var(--pd-admin-muted)]">প্যাকেটের সামনে-পিছনের লেবেল ও ভেতরের ইনসার্টের ছবি দিন (JPG/PNG/WebP, প্রতিটি সর্বোচ্চ {MAX_MB} MB, মোট {MAX_LABEL_PHOTOS}টি)। ছবিগুলো যাচাইয়ের প্রমাণ হিসেবে থাকে; অ্যাপে দেখানো হয় না।{busy ? " আপলোড শেষ না হওয়া পর্যন্ত সংরক্ষণ করবেন না।" : ""}</p>
      {zoom ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-6" role="presentation" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/admin/uploads/${zoom}`} alt="লেবেলের ছবি (বড়)" className="max-h-full max-w-full rounded-lg" />
        </div>
      ) : null}
    </div>
  );
}

/** Dedicated product page: create (productId = null) or edit. */
export function VaccinationProductEditor({ productId }: Readonly<{ productId: string | null }>) {
  const router = useRouter();
  const prods = useApi<{ products: Product[] }>("/products");
  const cat = useApi<Catalog>("/catalog");
  const { msg, setMsg, busy, run } = useFlash();
  const [form, setForm] = useState<Form | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; message: string; danger?: boolean; label: string; onConfirm: () => void } | null>(null);
  const [sp, setSp] = useState({ sponsorCompanyId: "", boostScore: "5", effectiveFromKey: new Date().toISOString().slice(0, 10) });

  const product = productId ? prods.data?.products.find((p) => p.id === productId) ?? null : null;
  const animalGroups = useMemo(() => new Set((cat.data?.groups ?? []).filter((g) => g.unit === "ANIMAL").map((g) => g.code)), [cat.data]);

  if (prods.error || cat.error) return <AdminErrorState message={(prods.error ?? cat.error) as string} onRetry={() => { void prods.reload(); void cat.reload(); }} />;
  if (!prods.data || !cat.data) return <AdminLoadingState />;
  if (productId && !product) return <AdminErrorState message="প্রোডাক্ট পাওয়া যায়নি (মুছে গেছে হতে পারে)।" onRetry={() => router.push(LIST)} />;

  const f: Form = form ?? (product ? fromProduct(product) : blank);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm({ ...f, [k]: v });
  const dirty = form !== null;
  const needsRepro = f.groupCodes.some((g) => animalGroups.has(g));
  const reproMissing = needsRepro && (f.pregnancyPolicy === "UNKNOWN" || f.lactationPolicy === "UNKNOWN");

  const checks = [
    { label: "কোম্পানি", ok: !!f.companyId },
    { label: "রোগ ও গ্রুপ", ok: f.diseaseCodes.length > 0 && f.groupCodes.length > 0 },
    { label: "রেজিস্ট্রেশন নম্বর", ok: !!f.registrationNumber.trim() },
    { label: "রেজিস্ট্রেশনের মেয়াদ", ok: !!f.registrationExpiryKey },
    { label: "লেবেল সংস্করণ", ok: !!f.labelVersion.trim() },
    { label: "লেবেলের ছবি (অন্তত ১টি)", ok: f.labelImageFileIds.length > 0 },
    { label: "গর্ভাবস্থা ও দুগ্ধবতী নীতি", ok: !reproMissing },
  ];
  const ready = checks.every((c) => c.ok);

  function save() {
    const missing: string[] = [];
    if (!f.brandNameBn.trim() || !f.brandNameEn.trim()) missing.push("ব্র্যান্ডের নাম (বাংলা ও ইংরেজি)");
    if (!f.genericNameBn.trim() || !f.genericNameEn.trim()) missing.push("জেনেরিক নাম (বাংলা ও ইংরেজি)");
    if (f.diseaseCodes.length === 0) missing.push("অন্তত একটি রোগ");
    if (f.groupCodes.length === 0) missing.push("অন্তত একটি গ্রুপ");
    if (missing.length) { setErr(`এগুলো দিন: ${missing.join(", ")}`); return; }
    for (const [k, v] of [["দুধের উইথড্রয়াল", f.milkWithdrawalDays], ["মাংসের উইথড্রয়াল", f.meatWithdrawalDays]] as const) {
      const n = num(v);
      if (n !== null && (!Number.isInteger(n) || n < 0 || n > 365)) { setErr(`${k} ০–৩৬৫ এর পূর্ণসংখ্যা হতে হবে`); return; }
    }
    setErr(null);
    const body = {
      code: f.code || autoCode("VP", f.brandNameEn),
      brandNameBn: f.brandNameBn.trim(), brandNameEn: f.brandNameEn.trim(), genericNameBn: f.genericNameBn.trim(), genericNameEn: f.genericNameEn.trim(),
      companyId: nz(f.companyId), diseaseCodes: f.diseaseCodes, groupCodes: f.groupCodes,
      routeBn: nz(f.routeBn), doseText: nz(f.doseText), ageRestrictionText: nz(f.ageRestrictionText), storageText: nz(f.storageText),
      registrationNumber: nz(f.registrationNumber), registrationExpiryKey: nz(f.registrationExpiryKey), labelVersion: nz(f.labelVersion), labelUrl: nz(f.labelUrl),
      pregnancyPolicy: f.pregnancyPolicy, lactationPolicy: f.lactationPolicy, reproNoteBn: nz(f.reproNoteBn), milkWithdrawalDays: num(f.milkWithdrawalDays), meatWithdrawalDays: num(f.meatWithdrawalDays), labelImageFileIds: f.labelImageFileIds,
      availabilityChannels: f.availabilityChannels, availabilityNoteBn: nz(f.availabilityNoteBn),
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
  const p = product;

  return (
    <div className="space-y-6" lang="bn">
      <div>
        <Link href={LIST} className="inline-flex items-center gap-1 text-sm text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]"><ArrowLeft className="size-4" aria-hidden />প্রোডাক্ট তালিকা</Link>
      </div>
      <AdminPageHeader
        title={productId ? (f.brandNameEn || "প্রোডাক্ট") : "নতুন টিকার প্রোডাক্ট"}
        description={productId ? `${f.brandNameBn} • ${p?.company?.nameBn || p?.company?.nameEn || "কোম্পানি নেই"} • ${f.code}` : "কোড নিজে থেকে তৈরি হয়। নতুন প্রোডাক্ট ‘অযাচাইকৃত’ হিসেবে তৈরি হবে এবং যাচাই না হওয়া পর্যন্ত অ্যাপে আসবে না।"}
        actions={<div className="flex items-center gap-2">{p ? <StatusBadge status={p.verification} /> : null}{p && !p.isActive ? <AdminBadge variant="neutral">নিষ্ক্রিয়</AdminBadge> : null}<AdminActionButton variant="secondary" onClick={() => router.push(LIST)}>বাতিল</AdminActionButton><AdminActionButton disabled={busy || (!dirty && !!productId)} onClick={save}>{busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ"}</AdminActionButton></div>}
      />
      {msg ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900" role="status">{msg}</p> : null}
      {err ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200" role="alert">{err}</p> : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card title="নাম" description="অ্যাপে প্রথমে ব্র্যান্ড, নিচে জেনেরিক দেখানো হয়।">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="ব্র্যান্ড (বাংলা)" required><input className={inputCls} value={f.brandNameBn} onChange={(e) => set("brandNameBn", e.target.value)} /></Field>
              <Field label="ব্র্যান্ড (English)" required><input className={inputCls} value={f.brandNameEn} onChange={(e) => set("brandNameEn", e.target.value)} /></Field>
              <Field label="জেনেরিক (বাংলা)" required><input className={inputCls} value={f.genericNameBn} onChange={(e) => set("genericNameBn", e.target.value)} /></Field>
              <Field label="জেনেরিক (English)" required><input className={inputCls} value={f.genericNameEn} onChange={(e) => set("genericNameEn", e.target.value)} /></Field>
            </div>
          </Card>

          <Card title="কোম্পানি ও প্রযোজ্যতা">
            <Field label="উৎপাদনকারী/আমদানিকারক কোম্পানি" hint="কোম্পানি রেজিস্ট্রি থেকে বাছুন।"><CompanySelect value={f.companyId} onChange={(v) => set("companyId", v)} /></Field>
            <Field label="কোন রোগের টিকা" required><MultiPick options={cat.data.diseases.map((d) => ({ value: d.code, label: d.nameBn }))} value={f.diseaseCodes} onChange={(v) => set("diseaseCodes", v)} /></Field>
            <Field label="কোন গ্রুপের জন্য প্রযোজ্য" required><MultiPick options={cat.data.groups.map((g) => ({ value: g.code, label: g.nameBn }))} value={f.groupCodes} onChange={(v) => set("groupCodes", v)} /></Field>
          </Card>

          <Card title="গর্ভাবস্থা ও দুগ্ধবতী অবস্থার নিরাপত্তা" description="লেবেল দেখে ঠিক করুন। অ্যাপ/প্ল্যানে গর্ভবতী, দুগ্ধবতী বা অবস্থা অজানা প্রাণীর জন্য কেবল ‘অনুমোদিত’ প্রোডাক্টই আসবে। ‘ঠিক হয়নি’ হলেও আটকানো থাকবে।" tone="danger">
            <div className="flex items-start gap-2 rounded-lg bg-white/70 p-3 text-sm dark:bg-zinc-950/40">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden />
              <p>স্পন্সরশিপ বা অগ্রাধিকার এই নিয়ম পাল্টাতে পারে না। পশুর গ্রুপ (গরু, কুকুর, বিড়াল ইত্যাদি) থাকলে এই দুটি নীতি ঠিক না করে প্রোডাক্ট যাচাই করা যাবে না।{!needsRepro ? " (এখন শুধু পোল্ট্রি/ফ্লক গ্রুপ বাছা — বাধ্যতামূলক নয়, কিন্তু চাইলে দিতে পারেন।)" : ""}</p>
            </div>
            <PolicyPick label="গর্ভাবস্থায় ব্যবহার" value={f.pregnancyPolicy} onChange={(v) => set("pregnancyPolicy", v)} />
            <PolicyPick label="দুগ্ধবতী অবস্থায় ব্যবহার" value={f.lactationPolicy} onChange={(v) => set("lactationPolicy", v)} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="দুধ ফেলে দেওয়ার সময় (দিন)" hint="লেবেলে থাকলে"><input inputMode="numeric" className={inputCls} value={f.milkWithdrawalDays} onChange={(e) => set("milkWithdrawalDays", e.target.value)} /></Field>
              <Field label="মাংস খাওয়ার আগে অপেক্ষা (দিন)" hint="লেবেলে থাকলে"><input inputMode="numeric" className={inputCls} value={f.meatWithdrawalDays} onChange={(e) => set("meatWithdrawalDays", e.target.value)} /></Field>
            </div>
            <Field label="লেবেল অনুযায়ী নোট" hint="যেমন: গর্ভকালের কোন মাস থেকে নিষেধ, বিশেষ সতর্কতা"><textarea rows={3} className={inputCls} value={f.reproNoteBn} onChange={(e) => set("reproNoteBn", e.target.value)} /></Field>
          </Card>

          <Card title="লেবেল অনুযায়ী ব্যবহারবিধি">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="মাত্রা" hint="প্যাকেটের লেবেলে যা লেখা আছে সেটাই দিন"><input className={inputCls} value={f.doseText} onChange={(e) => set("doseText", e.target.value)} /></Field>
              <Field label="প্রয়োগ পদ্ধতি"><input className={inputCls} value={f.routeBn} onChange={(e) => set("routeBn", e.target.value)} /></Field>
              <Field label="বয়স/অবস্থাগত সীমা"><input className={inputCls} value={f.ageRestrictionText} onChange={(e) => set("ageRestrictionText", e.target.value)} /></Field>
              <Field label="সংরক্ষণ"><input className={inputCls} value={f.storageText} onChange={(e) => set("storageText", e.target.value)} /></Field>
            </div>
          </Card>

          <Card title="কোথায় পাওয়া যায়" description="খামারি অ্যাপে এটি দেখবে। যা নিশ্চিত জানেন শুধু সেটাই টিক দিন; না জানলে খালি রাখুন (অ্যাপ তখন সাধারণ পরামর্শ দেখাবে)।">
            <div className="space-y-2">
              {CHANNELS.map((c) => (
                <label key={c.code} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={f.availabilityChannels.includes(c.code)} onChange={(e) => set("availabilityChannels", e.target.checked ? [...f.availabilityChannels, c.code] : f.availabilityChannels.filter((x) => x !== c.code))} />
                  {c.label}
                </label>
              ))}
              <Field label="খামারির জন্য নোট (ঐচ্ছিক)" hint="যেমন: উপজেলা পশু হাসপাতালে মৌসুমে পাওয়া যায়; স্থানীয় দোকানে না মিললে ডাক্তারকে বলুন"><input className={inputCls} maxLength={300} value={f.availabilityNoteBn} onChange={(e) => set("availabilityNoteBn", e.target.value)} /></Field>
            </div>
          </Card>

          <Card title="লেবেলের ছবি" description="যাচাইয়ের প্রমাণ — অন্তত একটি ছবি লাগবে। ছবি দেখে রেজিস্ট্রেশন নম্বর, গর্ভাবস্থা/দুগ্ধবতী নীতি ও মাত্রা মিলিয়ে নিন।">
            <LabelPhotos ids={f.labelImageFileIds} onChange={(v) => set("labelImageFileIds", v)} onError={setErr} />
          </Card>

          <Card title="নিবন্ধন ও লেবেল" description="যাচাইয়ের জন্য আবশ্যক।">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="রেজিস্ট্রেশন নম্বর"><input className={inputCls} value={f.registrationNumber} onChange={(e) => set("registrationNumber", e.target.value)} /></Field>
              <Field label="রেজিস্ট্রেশনের মেয়াদ"><input type="date" className={inputCls} value={f.registrationExpiryKey} onChange={(e) => set("registrationExpiryKey", e.target.value)} /></Field>
              <Field label="লেবেল সংস্করণ"><input className={inputCls} value={f.labelVersion} onChange={(e) => set("labelVersion", e.target.value)} /></Field>
              <Field label="লেবেল/সূত্রের লিংক (URL)"><input className={inputCls} value={f.labelUrl} onChange={(e) => set("labelUrl", e.target.value)} /></Field>
            </div>
          </Card>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-4 lg:self-start">
          <Card title="যাচাইয়ের প্রস্তুতি">
            <ul className="space-y-1.5">
              {checks.map((c) => <li key={c.label} className={`flex items-center gap-2 text-sm ${c.ok ? "text-green-700" : "text-red-700"}`}><span aria-hidden>{c.ok ? "✓" : "✗"}</span>{c.label}</li>)}
            </ul>
            {dirty ? <p className="text-xs text-amber-700">অসংরক্ষিত পরিবর্তন আছে — আগে সংরক্ষণ করুন।</p> : null}
            {p ? (
              <div className="flex flex-wrap gap-2 pt-1">
                {p.verification === "VERIFIED" ? (
                  <AdminActionButton variant="secondary" disabled={busy} onClick={() => ask({ title: "প্রত্যাহার", label: "প্রত্যাহার", danger: true, message: "প্রত্যাহার করলে অ্যাপে আর দেখাবে না। নিশ্চিত?", onConfirm: () => { setConfirm(null); void run(() => apiSend(`/products/${p.id}/verify`, "POST", { to: "WITHDRAWN" }), "প্রত্যাহার হয়েছে", prods.reload); } })}>প্রত্যাহার</AdminActionButton>
                ) : (
                  <AdminActionButton disabled={busy || dirty || !ready} onClick={() => ask({ title: "প্রোডাক্ট যাচাই", label: "যাচাই করুন", message: "রেজিস্ট্রেশন, মেয়াদ, লেবেল এবং গর্ভাবস্থা/দুগ্ধবতী নীতি লেবেলের সাথে মিলিয়ে দেখেছেন তো?", onConfirm: () => { setConfirm(null); void run(() => apiSend(`/products/${p.id}/verify`, "POST", { to: "VERIFIED" }), "যাচাই হয়েছে", prods.reload); } })}>যাচাই করুন</AdminActionButton>
                )}
                <AdminActionButton variant="secondary" disabled={busy} onClick={() => void run(() => apiSend(`/products/${p.id}/active`, "POST", { isActive: !p.isActive }), p.isActive ? "নিষ্ক্রিয় হয়েছে" : "সক্রিয় হয়েছে", prods.reload)}>{p.isActive ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}</AdminActionButton>
                <button className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-700" disabled={busy} onClick={() => ask({ title: "প্রোডাক্ট মুছুন", label: "মুছুন", danger: true, message: `“${p.brandNameBn}” স্থায়ীভাবে মুছে যাবে (ইতিহাসে ব্যবহৃত থাকলে সার্ভার আটকাবে)।`, onConfirm: () => { setConfirm(null); void run(() => apiSend(`/products/${p.id}`, "DELETE"), "মুছে ফেলা হয়েছে", async () => { router.push(LIST); }); } })}>মুছুন</button>
              </div>
            ) : null}
          </Card>

          {p ? (
            <Card title="স্পন্সরশিপ" description="শুধু অ্যাডমিন দেখে; অ্যাপে কোনো চিহ্ন নেই।">
              {p.sponsorships.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">কোনো স্পন্সরশিপ নেই।</p> : p.sponsorships.map((s: Sponsorship) => (
                <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] p-2 text-xs">
                  <AdminBadge variant={s.isActive ? "success" : "neutral"}>{s.isActive ? "চালু" : "বন্ধ"}</AdminBadge>
                  <span>{s.sponsorCompany?.nameBn || s.sponsorCompany?.nameEn} • স্কোর {String(s.boostScore)}</span>
                  <button className={`${smallBtn} ml-auto`} disabled={busy} onClick={() => void run(() => apiSend(`/sponsorships/${s.id}/active`, "POST", { isActive: !s.isActive }), "আপডেট হয়েছে", prods.reload)}>{s.isActive ? "বন্ধ" : "চালু"}</button>
                  <button className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700" disabled={busy} onClick={() => ask({ title: "স্পন্সরশিপ মুছুন", label: "মুছুন", danger: true, message: "এই স্পন্সরশিপ মুছবেন?", onConfirm: () => { setConfirm(null); void run(() => apiSend(`/sponsorships/${s.id}`, "DELETE"), "মুছে ফেলা হয়েছে", prods.reload); } })}>×</button>
                </div>
              ))}
              <div className="space-y-2 border-t border-[var(--pd-admin-border)] pt-3">
                <Field label="স্পন্সর কোম্পানি"><CompanySelect value={sp.sponsorCompanyId} onChange={(v) => setSp({ ...sp, sponsorCompanyId: v })} /></Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="স্কোর"><input inputMode="numeric" className={inputCls} value={sp.boostScore} onChange={(e) => setSp({ ...sp, boostScore: e.target.value })} /></Field>
                  <Field label="শুরু"><input type="date" className={inputCls} value={sp.effectiveFromKey} onChange={(e) => setSp({ ...sp, effectiveFromKey: e.target.value })} /></Field>
                </div>
                <AdminActionButton variant="secondary" disabled={busy || !sp.sponsorCompanyId} onClick={() => void run(() => apiSend("/sponsorships", "POST", { productId: p.id, sponsorCompanyId: sp.sponsorCompanyId, boostScore: Number(sp.boostScore) || 0, effectiveFromKey: sp.effectiveFromKey }), "স্পন্সরশিপ যোগ হয়েছে", prods.reload)}>+ যোগ করুন</AdminActionButton>
              </div>
            </Card>
          ) : null}
        </aside>
      </div>

      {confirm ? <AdminConfirmDialog title={confirm.title} message={confirm.message} danger={confirm.danger ?? false} confirmLabel={confirm.label} busy={busy} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} /> : null}
      {msg === null ? null : <span className="sr-only" onClick={() => setMsg(null)} />}
    </div>
  );
}
