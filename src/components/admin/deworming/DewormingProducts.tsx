"use client";

import { useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminModal } from "@/components/admin-ui/AdminModal";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { CompanySelect, Field, MultiPick, Toolbar, autoCode } from "../vaccination/ui";

import { StatusBadge, apiSend, dangerBtn, dateOnly, inputCls, smallBtn, useApi, useFlash, type DewormCatalog } from "./api";

type Product = {
  id: string;
  code: string;
  brandNameBn: string;
  brandNameEn: string;
  genericNameBn: string;
  genericNameEn: string;
  companyId: string | null;
  company: { id: string; nameBn: string; nameEn: string } | null;
  targetCodes: string[];
  groupCodes: string[];
  drugClass: string | null;
  routeBn: string | null;
  labelDoseText: string | null;
  ageRestrictionText: string | null;
  meatDays: number | null;
  meatProhibited: boolean;
  milkHours: number | null;
  milkProhibited: boolean;
  eggDays: number | null;
  eggProhibited: boolean;
  registrationNumber: string | null;
  registrationExpiry: string | null;
  labelVersion: string | null;
  labelUrl: string | null;
  verification: "UNVERIFIED" | "VERIFIED" | "WITHDRAWN";
  isActive: boolean;
};

type Form = {
  id: string | null;
  code: string;
  brandNameBn: string;
  brandNameEn: string;
  genericNameBn: string;
  genericNameEn: string;
  companyId: string;
  targetCodes: string[];
  groupCodes: string[];
  drugClass: string;
  routeBn: string;
  labelDoseText: string;
  ageRestrictionText: string;
  meatDays: string;
  meatProhibited: boolean;
  milkHours: string;
  milkProhibited: boolean;
  eggDays: string;
  eggProhibited: boolean;
  registrationNumber: string;
  registrationExpiryKey: string;
  labelVersion: string;
  labelUrl: string;
};

const blank: Form = { id: null, code: "", brandNameBn: "", brandNameEn: "", genericNameBn: "", genericNameEn: "", companyId: "", targetCodes: [], groupCodes: [], drugClass: "", routeBn: "", labelDoseText: "", ageRestrictionText: "", meatDays: "", meatProhibited: false, milkHours: "", milkProhibited: false, eggDays: "", eggProhibited: false, registrationNumber: "", registrationExpiryKey: "", labelVersion: "", labelUrl: "" };

const num = (n: number | null) => (n === null ? "" : String(n));
const fromProduct = (p: Product): Form => ({
  id: p.id, code: p.code, brandNameBn: p.brandNameBn, brandNameEn: p.brandNameEn, genericNameBn: p.genericNameBn, genericNameEn: p.genericNameEn,
  companyId: p.companyId ?? "", targetCodes: p.targetCodes, groupCodes: p.groupCodes, drugClass: p.drugClass ?? "", routeBn: p.routeBn ?? "",
  labelDoseText: p.labelDoseText ?? "", ageRestrictionText: p.ageRestrictionText ?? "",
  meatDays: num(p.meatDays), meatProhibited: p.meatProhibited, milkHours: num(p.milkHours), milkProhibited: p.milkProhibited, eggDays: num(p.eggDays), eggProhibited: p.eggProhibited,
  registrationNumber: p.registrationNumber ?? "", registrationExpiryKey: dateOnly(p.registrationExpiry), labelVersion: p.labelVersion ?? "", labelUrl: p.labelUrl ?? "",
});

const nz = (s: string) => (s.trim() === "" ? null : s.trim());
const toInt = (s: string): number | null => (s.trim() === "" ? null : Number(s));

/** Withdrawal as shown in the table: blank = unknown (never "0"). */
function wd(days: number | null, prohibited: boolean, unit: string): string {
  return prohibited ? "নিষিদ্ধ" : days === null ? "অজানা" : `${days} ${unit}`;
}

function gaps(p: Product): string[] {
  const g: string[] = [];
  if (!p.registrationNumber) g.push("রেজিস্ট্রেশন নম্বর");
  if (!p.registrationExpiry) g.push("মেয়াদ");
  if (!p.labelVersion) g.push("লেবেল সংস্করণ");
  if (!p.labelDoseText) g.push("লেবেলের মাত্রা");
  return g;
}

export function DewormingProducts() {
  const prods = useApi<{ products: Product[] }>("/products");
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, busy, run } = useFlash();
  const [q, setQ] = useState("");
  const [ver, setVer] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);

  const targetName = useMemo(() => new Map((cat.data?.targets ?? []).map((t) => [t.code, t.nameBn])), [cat.data]);
  const groupName = useMemo(() => new Map((cat.data?.groups ?? []).map((g) => [g.code, g.nameBn])), [cat.data]);

  if (prods.error || cat.error) return <AdminErrorState message={(prods.error ?? cat.error) as string} onRetry={() => { void prods.reload(); void cat.reload(); }} />;
  if (!prods.data || !cat.data) return <AdminLoadingState />;

  const list = prods.data.products.filter((p) => {
    const t = q.trim().toLowerCase();
    const hit = !t || [p.brandNameBn, p.brandNameEn, p.genericNameBn, p.genericNameEn, p.company?.nameBn ?? "", p.company?.nameEn ?? ""].some((x) => x.toLowerCase().includes(t));
    return hit && (!ver || p.verification === ver);
  });

  const counts = {
    total: prods.data.products.length,
    verified: prods.data.products.filter((p) => p.verification === "VERIFIED").length,
    incomplete: prods.data.products.filter((p) => gaps(p).length > 0).length,
  };

  function save() {
    if (!form) return;
    const missing: string[] = [];
    if (!form.brandNameBn.trim() || !form.brandNameEn.trim()) missing.push("ব্র্যান্ডের নাম (বাংলা ও ইংরেজি)");
    if (!form.genericNameBn.trim() || !form.genericNameEn.trim()) missing.push("জেনেরিক নাম (বাংলা ও ইংরেজি)");
    if (form.targetCodes.length === 0) missing.push("অন্তত একটি কৃমির ধরন");
    if (form.groupCodes.length === 0) missing.push("অন্তত একটি গ্রুপ");
    for (const [label, v] of [["মাংসের অপেক্ষা", form.meatDays], ["দুধের অপেক্ষা", form.milkHours], ["ডিমের অপেক্ষা", form.eggDays]] as const) {
      if (v.trim() !== "" && !/^\d+$/.test(v.trim())) missing.push(`${label} (ফাঁকা বা পূর্ণসংখ্যা)`);
    }
    if (missing.length) { setFormErr(`এগুলো ঠিক করুন: ${missing.join(", ")}`); return; }
    setFormErr(null);
    const body = {
      code: form.code || autoCode("DP", form.brandNameEn),
      brandNameBn: form.brandNameBn.trim(), brandNameEn: form.brandNameEn.trim(), genericNameBn: form.genericNameBn.trim(), genericNameEn: form.genericNameEn.trim(),
      companyId: nz(form.companyId), targetCodes: form.targetCodes, groupCodes: form.groupCodes,
      drugClass: nz(form.drugClass), routeBn: nz(form.routeBn), labelDoseText: nz(form.labelDoseText), ageRestrictionText: nz(form.ageRestrictionText),
      meatDays: toInt(form.meatDays), meatProhibited: form.meatProhibited, milkHours: toInt(form.milkHours), milkProhibited: form.milkProhibited, eggDays: toInt(form.eggDays), eggProhibited: form.eggProhibited,
      registrationNumber: nz(form.registrationNumber), registrationExpiryKey: nz(form.registrationExpiryKey), labelVersion: nz(form.labelVersion), labelUrl: nz(form.labelUrl),
    };
    void run(
      () => (form.id ? apiSend(`/products/${form.id}`, "PUT", body) : apiSend("/products", "POST", body)),
      form.id ? "প্রোডাক্ট হালনাগাদ হয়েছে (যাচাইকৃত ছিল হলে আবার অযাচাইকৃত)" : "প্রোডাক্ট যোগ হয়েছে (অযাচাইকৃত — যাচাই না করা পর্যন্ত ডাক্তারের তালিকায় আসবে না)",
      async () => { await prods.reload(); setForm(null); },
    );
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const wdField = (label: string, unit: string, dayKey: "meatDays" | "milkHours" | "eggDays", prohKey: "meatProhibited" | "milkProhibited" | "eggProhibited") => (
    <Field label={label} hint={`লেবেলে যা আছে তা-ই (${unit})। ফাঁকা = অজানা, শূন্য নয়।`}>
      <div className="flex items-center gap-2">
        <input className={`${inputCls} max-w-[7rem]`} inputMode="numeric" disabled={form?.[prohKey]} value={form?.[dayKey] ?? ""} onChange={(e) => set(dayKey, e.target.value)} />
        <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={form?.[prohKey] ?? false} onChange={(e) => set(prohKey, e.target.checked)} />এই ব্যবহার নিষিদ্ধ</label>
      </div>
    </Field>
  );

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="কৃমিনাশকের প্রোডাক্ট"
        description="লেবেলের মাত্রা ও অপেক্ষার সময় (withdrawal) এখানেই থাকে — রুল বা কোডে নয়। শুধু যাচাইকৃত, সক্রিয়, নিবন্ধনের মেয়াদ বহাল এবং ওই কৃমির ধরন ও গ্রুপের জন্য নিবন্ধিত প্রোডাক্ট ডাক্তারকে দেখানো হয়। মালিকের কাছে প্রোডাক্ট তালিকা যায় না।"
        actions={<AdminActionButton onClick={() => { setForm({ ...blank }); setFormErr(null); }}>+ নতুন প্রোডাক্ট</AdminActionButton>}
      />
      {msg ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900">{msg}</p> : null}

      <div className="grid gap-3 sm:grid-cols-3">
        {[["মোট প্রোডাক্ট", counts.total], ["যাচাইকৃত", counts.verified], ["তথ্য অসম্পূর্ণ", counts.incomplete]].map(([k, v]) => (
          <div key={String(k)} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4"><div className="text-xs text-[var(--pd-admin-muted)]">{k}</div><div className="mt-1 text-2xl font-semibold">{v}</div></div>
        ))}
      </div>

      <AdminFormSection title="প্রোডাক্ট তালিকা" description="প্রোডাক্ট সম্পাদনা করলে যাচাইকৃত অবস্থা আবার ‘অযাচাইকৃত’ হয়ে যায় — লেবেলের সাথে মিলিয়ে নতুন করে যাচাই করুন।">
        <Toolbar>
          <input className={`${inputCls} max-w-xs`} placeholder="ব্র্যান্ড, জেনেরিক বা কোম্পানি খুঁজুন…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={`${inputCls} max-w-[11rem]`} value={ver} onChange={(e) => setVer(e.target.value)}><option value="">সব অবস্থা</option><option value="VERIFIED">যাচাইকৃত</option><option value="UNVERIFIED">অযাচাইকৃত</option><option value="WITHDRAWN">প্রত্যাহার</option></select>
        </Toolbar>
        <div className="mt-3">
          {list.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--pd-admin-muted)]">{prods.data.products.length === 0 ? "এখনো কোনো প্রোডাক্ট নেই। “+ নতুন প্রোডাক্ট” দিয়ে শুরু করুন।" : "ফিল্টারের সাথে মিলে এমন প্রোডাক্ট নেই।"}</p>
          ) : (
            <AdminTable
              headers={["প্রোডাক্ট", "কোম্পানি", "কৃমির ধরন ও গ্রুপ", "অপেক্ষার সময়", "অবস্থা", "অ্যাকশন"]}
              rows={list.map((p) => {
                const g = gaps(p);
                return [
                  <div key="n"><div className="font-medium">{p.brandNameBn}</div><div className="text-xs text-[var(--pd-admin-muted)]">{p.genericNameBn}</div></div>,
                  p.company?.nameBn || p.company?.nameEn || "—",
                  <div key="d" className="max-w-xs text-xs"><div>{p.targetCodes.map((c) => targetName.get(c) ?? c).join(", ")}</div><div className="text-[var(--pd-admin-muted)]">{p.groupCodes.map((c) => groupName.get(c) ?? c).join(", ")}</div></div>,
                  <div key="w" className="text-xs"><div>মাংস: {wd(p.meatDays, p.meatProhibited, "দিন")}</div><div>দুধ: {wd(p.milkHours, p.milkProhibited, "ঘণ্টা")}</div><div>ডিম: {wd(p.eggDays, p.eggProhibited, "দিন")}</div></div>,
                  <div key="s" className="space-y-1"><StatusBadge status={p.verification} />{!p.isActive ? <div><AdminBadge variant="neutral">নিষ্ক্রিয়</AdminBadge></div> : null}{g.length ? <div className="text-xs text-amber-700">যাচাইয়ের আগে লাগবে: {g.join(", ")}</div> : null}</div>,
                  <div key="a" className="flex flex-wrap gap-1">
                    <button className={smallBtn} onClick={() => { setForm(fromProduct(p)); setFormErr(null); }}>সম্পাদনা</button>
                    {p.verification !== "VERIFIED"
                      ? <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/products/${p.id}/verify`, "POST", { to: "VERIFIED" }), "যাচাই হয়েছে", prods.reload)}>যাচাই করুন</button>
                      : <button className={smallBtn} disabled={busy} onClick={() => { if (confirm("প্রত্যাহার করলে ডাক্তারের তালিকায় আর আসবে না। নিশ্চিত?")) void run(() => apiSend(`/products/${p.id}/verify`, "POST", { to: "WITHDRAWN" }), "প্রত্যাহার হয়েছে", prods.reload); }}>প্রত্যাহার</button>}
                    <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/products/${p.id}/active`, "POST", { isActive: !p.isActive }), p.isActive ? "নিষ্ক্রিয় হয়েছে" : "সক্রিয় হয়েছে", prods.reload)}>{p.isActive ? "নিষ্ক্রিয়" : "সক্রিয়"}</button>
                    <button className={dangerBtn} disabled={busy} onClick={() => { if (confirm(`“${p.brandNameBn}” মুছবেন?`)) void run(() => apiSend(`/products/${p.id}`, "DELETE"), "মুছে ফেলা হয়েছে", prods.reload); }}>মুছুন</button>
                  </div>,
                ];
              })}
            />
          )}
        </div>
      </AdminFormSection>

      {form ? (
        <AdminModal
          title={form.id ? "প্রোডাক্ট সম্পাদনা" : "নতুন কৃমিনাশক প্রোডাক্ট"}
          description="সব তথ্য নিবন্ধিত লেবেল থেকে নিন; অনুমান করে কিছু লিখবেন না। কোড নিজে থেকে তৈরি হয়।"
          onClose={() => setForm(null)}
          footer={<div className="flex justify-end gap-2"><AdminActionButton variant="secondary" onClick={() => setForm(null)}>বাতিল</AdminActionButton><AdminActionButton disabled={busy} onClick={save}>{busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ"}</AdminActionButton></div>}
        >
          <div className="space-y-4">
            {formErr ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">{formErr}</p> : null}
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-1 text-sm font-semibold">নাম</legend>
              <Field label="ব্র্যান্ড (বাংলা)" required><input className={inputCls} value={form.brandNameBn} onChange={(e) => set("brandNameBn", e.target.value)} /></Field>
              <Field label="ব্র্যান্ড (English)" required><input className={inputCls} value={form.brandNameEn} onChange={(e) => set("brandNameEn", e.target.value)} /></Field>
              <Field label="জেনেরিক (বাংলা)" required><input className={inputCls} value={form.genericNameBn} onChange={(e) => set("genericNameBn", e.target.value)} /></Field>
              <Field label="জেনেরিক (English)" required><input className={inputCls} value={form.genericNameEn} onChange={(e) => set("genericNameEn", e.target.value)} /></Field>
            </fieldset>
            <Field label="উৎপাদনকারী কোম্পানি"><CompanySelect value={form.companyId} onChange={(v) => set("companyId", v)} /></Field>
            <Field label="কোন কৃমির ধরনের জন্য নিবন্ধিত" required><MultiPick options={cat.data.targets.map((t) => ({ value: t.code, label: t.nameBn }))} value={form.targetCodes} onChange={(v) => set("targetCodes", v)} /></Field>
            <Field label="কোন গ্রুপের জন্য নিবন্ধিত" required><MultiPick options={cat.data.groups.map((g) => ({ value: g.code, label: g.nameBn }))} value={form.groupCodes} onChange={(v) => set("groupCodes", v)} /></Field>
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-1 text-sm font-semibold">লেবেল অনুযায়ী ব্যবহারবিধি</legend>
              <Field label="লেবেলের মাত্রা" hint="প্যাকেটে যেভাবে লেখা আছে হুবহু। ইঞ্জিন নিজে কোনো মাত্রা হিসাব করে না।"><textarea className={inputCls} rows={2} value={form.labelDoseText} onChange={(e) => set("labelDoseText", e.target.value)} /></Field>
              <Field label="প্রয়োগ পদ্ধতি"><input className={inputCls} value={form.routeBn} onChange={(e) => set("routeBn", e.target.value)} /></Field>
              <Field label="বয়স/অবস্থাগত সীমা"><input className={inputCls} value={form.ageRestrictionText} onChange={(e) => set("ageRestrictionText", e.target.value)} /></Field>
              <Field label="ওষুধের শ্রেণি (রোটেশনের জন্য)" hint="যেমন রাসায়নিক পরিবারের নাম — আপনি যে নামে চেনেন"><input className={inputCls} value={form.drugClass} onChange={(e) => set("drugClass", e.target.value)} /></Field>
            </fieldset>
            <fieldset className="grid gap-3 sm:grid-cols-3">
              <legend className="mb-1 text-sm font-semibold">অপেক্ষার সময় (withdrawal)</legend>
              {wdField("মাংস", "দিন", "meatDays", "meatProhibited")}
              {wdField("দুধ", "ঘণ্টা", "milkHours", "milkProhibited")}
              {wdField("ডিম", "দিন", "eggDays", "eggProhibited")}
            </fieldset>
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-1 text-sm font-semibold">নিবন্ধন ও লেবেল (যাচাইয়ের জন্য আবশ্যক)</legend>
              <Field label="রেজিস্ট্রেশন নম্বর"><input className={inputCls} value={form.registrationNumber} onChange={(e) => set("registrationNumber", e.target.value)} /></Field>
              <Field label="রেজিস্ট্রেশনের মেয়াদ"><input type="date" className={inputCls} value={form.registrationExpiryKey} onChange={(e) => set("registrationExpiryKey", e.target.value)} /></Field>
              <Field label="লেবেল সংস্করণ"><input className={inputCls} value={form.labelVersion} onChange={(e) => set("labelVersion", e.target.value)} /></Field>
              <Field label="লেবেলের লিংক (URL)"><input className={inputCls} value={form.labelUrl} onChange={(e) => set("labelUrl", e.target.value)} /></Field>
            </fieldset>
          </div>
        </AdminModal>
      ) : null}
    </div>
  );
}
