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

import { StatusBadge, apiSend, dangerBtn, dateOnly, inputCls, smallBtn, useApi, useFlash, type Catalog, type Product, type Sponsorship } from "./shared";
import { CompanySelect, Field, MultiPick, Toolbar, autoCode } from "./ui";

type Form = {
  id: string | null;
  code: string;
  brandNameBn: string;
  brandNameEn: string;
  genericNameBn: string;
  genericNameEn: string;
  companyId: string;
  diseaseCodes: string[];
  groupCodes: string[];
  routeBn: string;
  doseText: string;
  ageRestrictionText: string;
  storageText: string;
  registrationNumber: string;
  registrationExpiryKey: string;
  labelVersion: string;
  labelUrl: string;
};

const blank: Form = { id: null, code: "", brandNameBn: "", brandNameEn: "", genericNameBn: "", genericNameEn: "", companyId: "", diseaseCodes: [], groupCodes: [], routeBn: "", doseText: "", ageRestrictionText: "", storageText: "", registrationNumber: "", registrationExpiryKey: "", labelVersion: "", labelUrl: "" };

const fromProduct = (p: Product): Form => ({
  id: p.id, code: p.code, brandNameBn: p.brandNameBn, brandNameEn: p.brandNameEn, genericNameBn: p.genericNameBn, genericNameEn: p.genericNameEn,
  companyId: p.companyId ?? "", diseaseCodes: p.diseaseCodes, groupCodes: p.groupCodes, routeBn: p.routeBn ?? "", doseText: p.doseText ?? "",
  ageRestrictionText: p.ageRestrictionText ?? "", storageText: p.storageText ?? "", registrationNumber: p.registrationNumber ?? "",
  registrationExpiryKey: dateOnly(p.registrationExpiry), labelVersion: p.labelVersion ?? "", labelUrl: p.labelUrl ?? "",
});

const nz = (s: string) => (s.trim() === "" ? null : s.trim());

/** What must be filled before a product is worth verifying. */
function gaps(p: Product): string[] {
  const g: string[] = [];
  if (!p.companyId) g.push("কোম্পানি");
  if (p.diseaseCodes.length === 0) g.push("রোগ");
  if (p.groupCodes.length === 0) g.push("গ্রুপ");
  if (!p.registrationNumber) g.push("রেজিস্ট্রেশন নম্বর");
  if (!p.registrationExpiry) g.push("মেয়াদ");
  if (!p.doseText) g.push("মাত্রা");
  return g;
}

export function VaccinationProducts() {
  const prods = useApi<{ products: Product[] }>("/products");
  const cat = useApi<Catalog>("/catalog");
  const { msg, busy, run } = useFlash();
  const [q, setQ] = useState("");
  const [ver, setVer] = useState("");
  const [grp, setGrp] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [spFor, setSpFor] = useState<Product | null>(null);
  const [sp, setSp] = useState({ sponsorCompanyId: "", boostScore: "5", effectiveFromKey: new Date().toISOString().slice(0, 10), effectiveUntilKey: "", noteInternal: "" });

  const diseaseName = useMemo(() => new Map((cat.data?.diseases ?? []).map((d) => [d.code, d.nameBn])), [cat.data]);
  const groupName = useMemo(() => new Map((cat.data?.groups ?? []).map((g) => [g.code, g.nameBn])), [cat.data]);

  if (prods.error || cat.error) return <AdminErrorState message={(prods.error ?? cat.error) as string} onRetry={() => { void prods.reload(); void cat.reload(); }} />;
  if (!prods.data || !cat.data) return <AdminLoadingState />;

  const list = prods.data.products.filter((p) => {
    const t = q.trim().toLowerCase();
    const hit = !t || [p.brandNameBn, p.brandNameEn, p.genericNameBn, p.genericNameEn, p.company?.nameBn ?? "", p.company?.nameEn ?? ""].some((x) => x.toLowerCase().includes(t));
    return hit && (!ver || p.verification === ver) && (!grp || p.groupCodes.includes(grp));
  });

  const counts = {
    total: prods.data.products.length,
    verified: prods.data.products.filter((p) => p.verification === "VERIFIED").length,
    sponsored: prods.data.products.filter((p) => p.sponsorships.some((s) => s.isActive)).length,
    incomplete: prods.data.products.filter((p) => gaps(p).length > 0).length,
  };

  function save() {
    if (!form) return;
    const missing: string[] = [];
    if (!form.brandNameBn.trim() || !form.brandNameEn.trim()) missing.push("ব্র্যান্ডের নাম (বাংলা ও ইংরেজি)");
    if (!form.genericNameBn.trim() || !form.genericNameEn.trim()) missing.push("জেনেরিক নাম (বাংলা ও ইংরেজি)");
    if (form.diseaseCodes.length === 0) missing.push("অন্তত একটি রোগ");
    if (form.groupCodes.length === 0) missing.push("অন্তত একটি গ্রুপ");
    if (missing.length) { setFormErr(`এগুলো দিন: ${missing.join(", ")}`); return; }
    setFormErr(null);
    const body = {
      code: form.code || autoCode("VP", form.brandNameEn),
      brandNameBn: form.brandNameBn.trim(), brandNameEn: form.brandNameEn.trim(), genericNameBn: form.genericNameBn.trim(), genericNameEn: form.genericNameEn.trim(),
      companyId: nz(form.companyId), diseaseCodes: form.diseaseCodes, groupCodes: form.groupCodes,
      routeBn: nz(form.routeBn), doseText: nz(form.doseText), ageRestrictionText: nz(form.ageRestrictionText), storageText: nz(form.storageText),
      registrationNumber: nz(form.registrationNumber), registrationExpiryKey: nz(form.registrationExpiryKey), labelVersion: nz(form.labelVersion), labelUrl: nz(form.labelUrl),
    };
    void run(
      () => (form.id ? apiSend(`/products/${form.id}`, "PUT", body) : apiSend("/products", "POST", body)),
      form.id ? "প্রোডাক্ট হালনাগাদ হয়েছে" : "প্রোডাক্ট যোগ হয়েছে (অযাচাইকৃত — যাচাই না করা পর্যন্ত অ্যাপে আসবে না)",
      async () => { await prods.reload(); setForm(null); },
    );
  }

  function saveSponsor() {
    if (!spFor) return;
    if (!sp.sponsorCompanyId) { setFormErr("স্পন্সর কোম্পানি বাছুন"); return; }
    setFormErr(null);
    void run(
      () => apiSend("/sponsorships", "POST", { productId: spFor.id, sponsorCompanyId: sp.sponsorCompanyId, boostScore: Number(sp.boostScore) || 0, effectiveFromKey: sp.effectiveFromKey, effectiveUntilKey: nz(sp.effectiveUntilKey), noteInternal: nz(sp.noteInternal) }),
      "স্পন্সরশিপ যোগ হয়েছে",
      async () => { await prods.reload(); setSpFor(null); },
    );
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="টিকার প্রোডাক্ট ও স্পন্সরশিপ"
        description="অ্যাপে প্রথমে ব্র্যান্ডের নাম, নিচে জেনেরিক নাম দেখানো হয়। স্পন্সরশিপ শুধু অ্যাডমিন দেখে এবং কেবল যাচাইকৃত ও ক্লিনিক্যালি উপযুক্ত প্রোডাক্টের মধ্যে অগ্রাধিকার বদলায় — অ্যাপে কোনো চিহ্ন দেখা যায় না।"
        actions={<AdminActionButton onClick={() => { setForm({ ...blank }); setFormErr(null); }}>+ নতুন প্রোডাক্ট</AdminActionButton>}
      />
      {msg ? <p className="rounded-lg bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-900">{msg}</p> : null}

      <div className="grid gap-3 sm:grid-cols-4">
        {[["মোট প্রোডাক্ট", counts.total], ["যাচাইকৃত", counts.verified], ["সক্রিয় স্পন্সরশিপসহ", counts.sponsored], ["তথ্য অসম্পূর্ণ", counts.incomplete]].map(([k, v]) => (
          <div key={String(k)} className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4"><div className="text-xs text-[var(--pd-admin-muted)]">{k}</div><div className="mt-1 text-2xl font-semibold">{v}</div></div>
        ))}
      </div>

      <AdminFormSection title="প্রোডাক্ট তালিকা" description="কোম্পানির তথ্য কোম্পানি রেজিস্ট্রি থেকে আসে; এখানে শুধু বাছাই করা হয়।">
        <Toolbar>
          <input className={`${inputCls} max-w-xs`} placeholder="ব্র্যান্ড, জেনেরিক বা কোম্পানি খুঁজুন…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={`${inputCls} max-w-[11rem]`} value={ver} onChange={(e) => setVer(e.target.value)}><option value="">সব অবস্থা</option><option value="VERIFIED">যাচাইকৃত</option><option value="UNVERIFIED">অযাচাইকৃত</option><option value="WITHDRAWN">প্রত্যাহার</option></select>
          <select className={`${inputCls} max-w-[13rem]`} value={grp} onChange={(e) => setGrp(e.target.value)}><option value="">সব গ্রুপ</option>{cat.data.groups.map((g) => <option key={g.code} value={g.code}>{g.nameBn}</option>)}</select>
        </Toolbar>
        <div className="mt-3">
          {list.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--pd-admin-muted)]">{prods.data.products.length === 0 ? "এখনো কোনো প্রোডাক্ট নেই। ওপরের “+ নতুন প্রোডাক্ট” দিয়ে শুরু করুন।" : "ফিল্টারের সাথে মিলে এমন প্রোডাক্ট নেই।"}</p>
          ) : (
            <AdminTable
              headers={["প্রোডাক্ট", "কোম্পানি", "প্রযোজ্য রোগ ও গ্রুপ", "অবস্থা", "স্পন্সরশিপ", "অ্যাকশন"]}
              rows={list.map((p) => {
                const g = gaps(p);
                return [
                  <div key="n"><div className="font-medium">{p.brandNameBn}</div><div className="text-xs text-[var(--pd-admin-muted)]">{p.genericNameBn}</div></div>,
                  p.company?.nameBn || p.company?.nameEn || <span className="text-amber-700">নির্বাচিত নয়</span>,
                  <div key="d" className="max-w-xs text-xs"><div>{p.diseaseCodes.map((c) => diseaseName.get(c) ?? c).join(", ") || "—"}</div><div className="text-[var(--pd-admin-muted)]">{p.groupCodes.map((c) => groupName.get(c) ?? c).join(", ") || "—"}</div></div>,
                  <div key="s" className="space-y-1"><StatusBadge status={p.verification} />{!p.isActive ? <div><AdminBadge variant="neutral">নিষ্ক্রিয়</AdminBadge></div> : null}{g.length ? <div className="text-xs text-amber-700" title={g.join(", ")}>অসম্পূর্ণ: {g.join(", ")}</div> : null}</div>,
                  p.sponsorships.length === 0 ? "—" : <SponsorList key="sp" items={p.sponsorships} busy={busy} onToggle={(s) => void run(() => apiSend(`/sponsorships/${s.id}/active`, "POST", { isActive: !s.isActive }), "আপডেট হয়েছে", prods.reload)} onDelete={(s) => { if (confirm("এই স্পন্সরশিপ মুছবেন?")) void run(() => apiSend(`/sponsorships/${s.id}`, "DELETE"), "মুছে ফেলা হয়েছে", prods.reload); }} />,
                  <div key="a" className="flex flex-wrap gap-1">
                    <button className={smallBtn} onClick={() => { setForm(fromProduct(p)); setFormErr(null); }}>সম্পাদনা</button>
                    {p.verification !== "VERIFIED" ? <button className={smallBtn} disabled={busy} onClick={() => { if (g.length && !confirm(`এখনো অসম্পূর্ণ: ${g.join(", ")}। তবুও যাচাই করবেন?`)) return; void run(() => apiSend(`/products/${p.id}/verify`, "POST", { to: "VERIFIED" }), "যাচাই হয়েছে", prods.reload); }}>যাচাই করুন</button> : <button className={smallBtn} disabled={busy} onClick={() => { if (confirm("প্রত্যাহার করলে অ্যাপে আর দেখাবে না। নিশ্চিত?")) void run(() => apiSend(`/products/${p.id}/verify`, "POST", { to: "WITHDRAWN" }), "প্রত্যাহার হয়েছে", prods.reload); }}>প্রত্যাহার</button>}
                    <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/products/${p.id}/active`, "POST", { isActive: !p.isActive }), p.isActive ? "নিষ্ক্রিয় হয়েছে" : "সক্রিয় হয়েছে", prods.reload)}>{p.isActive ? "নিষ্ক্রিয়" : "সক্রিয়"}</button>
                    <button className={smallBtn} onClick={() => { setSpFor(p); setFormErr(null); }}>+ স্পন্সরশিপ</button>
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
          title={form.id ? "প্রোডাক্ট সম্পাদনা" : "নতুন টিকার প্রোডাক্ট"}
          description="কোড নিজে থেকে তৈরি হয়। নতুন প্রোডাক্ট ‘অযাচাইকৃত’ হিসেবে তৈরি হবে।"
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
            <Field label="উৎপাদনকারী কোম্পানি" hint="কোম্পানি রেজিস্ট্রি থেকে বাছুন। তালিকায় না থাকলে আগে রেজিস্ট্রিতে কোম্পানি যোগ করুন।"><CompanySelect value={form.companyId} onChange={(v) => set("companyId", v)} /></Field>
            <Field label="কোন রোগের টিকা" required><MultiPick options={cat.data.diseases.map((d) => ({ value: d.code, label: d.nameBn }))} value={form.diseaseCodes} onChange={(v) => set("diseaseCodes", v)} /></Field>
            <Field label="কোন গ্রুপের জন্য প্রযোজ্য" required><MultiPick options={cat.data.groups.map((g) => ({ value: g.code, label: g.nameBn }))} value={form.groupCodes} onChange={(v) => set("groupCodes", v)} /></Field>
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-1 text-sm font-semibold">লেবেল অনুযায়ী ব্যবহারবিধি</legend>
              <Field label="মাত্রা" hint="প্যাকেটের লেবেলে যা লেখা আছে সেটাই দিন"><input className={inputCls} value={form.doseText} onChange={(e) => set("doseText", e.target.value)} /></Field>
              <Field label="প্রয়োগ পদ্ধতি"><input className={inputCls} value={form.routeBn} onChange={(e) => set("routeBn", e.target.value)} /></Field>
              <Field label="বয়স/অবস্থাগত সীমা"><input className={inputCls} value={form.ageRestrictionText} onChange={(e) => set("ageRestrictionText", e.target.value)} /></Field>
              <Field label="সংরক্ষণ"><input className={inputCls} value={form.storageText} onChange={(e) => set("storageText", e.target.value)} /></Field>
            </fieldset>
            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-1 text-sm font-semibold">নিবন্ধন ও লেবেল</legend>
              <Field label="রেজিস্ট্রেশন নম্বর"><input className={inputCls} value={form.registrationNumber} onChange={(e) => set("registrationNumber", e.target.value)} /></Field>
              <Field label="রেজিস্ট্রেশনের মেয়াদ"><input type="date" className={inputCls} value={form.registrationExpiryKey} onChange={(e) => set("registrationExpiryKey", e.target.value)} /></Field>
              <Field label="লেবেল সংস্করণ"><input className={inputCls} value={form.labelVersion} onChange={(e) => set("labelVersion", e.target.value)} /></Field>
              <Field label="লেবেলের লিংক (URL)"><input className={inputCls} value={form.labelUrl} onChange={(e) => set("labelUrl", e.target.value)} /></Field>
            </fieldset>
          </div>
        </AdminModal>
      ) : null}

      {spFor ? (
        <AdminModal
          title={`স্পন্সরশিপ যোগ — ${spFor.brandNameBn}`}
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
                  <button key={v} type="button" onClick={() => setSp({ ...sp, boostScore: v })} className={`rounded-lg border px-3 py-1 text-sm ${sp.boostScore === v ? "border-[#ff6c2f] text-[#ff6c2f]" : "border-[var(--pd-admin-border)]"}`}>{l}</button>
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

function SponsorList({ items, busy, onToggle, onDelete }: Readonly<{ items: Sponsorship[]; busy: boolean; onToggle: (s: Sponsorship) => void; onDelete: (s: Sponsorship) => void }>) {
  return (
    <div className="space-y-1">
      {items.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center gap-1 text-xs">
          <AdminBadge variant={s.isActive ? "success" : "neutral"}>{s.isActive ? "চালু" : "বন্ধ"}</AdminBadge>
          <span>{s.sponsorCompany?.nameBn || s.sponsorCompany?.nameEn || "—"} • স্কোর {String(s.boostScore)} • {dateOnly(s.effectiveFrom)}{s.effectiveUntil ? ` – ${dateOnly(s.effectiveUntil)}` : " –"}</span>
          <button className={smallBtn} disabled={busy} onClick={() => onToggle(s)}>{s.isActive ? "বন্ধ করুন" : "চালু করুন"}</button>
          <button className={dangerBtn} disabled={busy} onClick={() => onDelete(s)}>×</button>
        </div>
      ))}
    </div>
  );
}
