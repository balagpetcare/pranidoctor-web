"use client";

import { ListTree, PawPrint, Target as TargetIcon } from "lucide-react";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { StatusBadge, apiSend, dangerBtn, inputCls, smallBtn, speciesName, useApi, useFlash, type CatalogGroup, type DewormCatalog } from "./api";
import { Field, Toolbar } from "../vaccination/ui";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

export function DewormingCatalog() {
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const [code, setCode] = useState("");
  const [codeTouched, setCodeTouched] = useState(false);
  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");

  if (cat.error) return <AdminErrorState message={cat.error} onRetry={() => void cat.reload()} />;
  if (!cat.data) return <AdminLoadingState />;

  const bySpecies = new Map<string, CatalogGroup[]>();
  for (const g of cat.data.groups) bySpecies.set(g.speciesCode, [...(bySpecies.get(g.speciesCode) ?? []), g]);
  const codeOk = /^[A-Z0-9_]{2,48}$/.test(code);
  /** Turns an English name into a code automatically — the admin never has to invent one by hand. */
  const slugify = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 48);
  const onNameEn = (v: string) => { setNameEn(v); if (!codeTouched) setCode(slugify(v)); };
  const resetForm = () => { setCode(""); setCodeTouched(false); setNameBn(""); setNameEn(""); };

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="কৃমিনাশক — টার্গেট ও গ্রুপ"
        description="টার্গেট মানে কিসের চিকিৎসা — যেমন 'পরিপাকতন্ত্রের কৃমি' বা 'ফিতাকৃমি'। প্রতিটা প্রাণীর প্রজাতি/শ্রেণির (গ্রুপ) জন্য সময়সূচি রুল একটা টার্গেটের সাথেই যুক্ত থাকে। গ্রুপের তালিকা টিকার মডিউল থেকে আসে — এখানে শুধু দেখা যায়, বদলানো যায় না।"
      />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <AdminFormSection title="টার্গেট" description="প্রতিটা টার্গেট একটা করে কৃমির ধরন বোঝায়। কোডটা শুধু সিস্টেমের ভেতরের পরিচয় — নিচের ফর্মে নাম লিখলে এটা নিজে থেকেই তৈরি হয়।">
        <div className="space-y-2">
          {cat.data.targets.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">কোনো টার্গেট নেই। রুল প্যাক ইমপোর্ট করলে বা নিচ থেকে যোগ করলে আসবে।</p> : null}
          {cat.data.targets.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--pd-admin-border)] p-3 text-sm">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#ff6c2f]/10 text-[#c2410c] dark:text-[#ff6c2f]" aria-hidden><TargetIcon className="size-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{t.nameBn} <span className="font-normal text-[var(--pd-admin-muted)]">· {t.nameEn}</span></span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--pd-admin-muted)]">
                  <code className="rounded-md bg-[var(--pd-admin-app-bg)] px-1.5 py-0.5 font-mono text-[0.6875rem]">{t.code}</code>
                  <span>{t._count.rules > 0 ? `${t._count.rules}টা সময়সূচি রুল এতে যুক্ত` : "এখনো কোনো রুল যুক্ত হয়নি"}</span>
                </span>
              </span>
              <StatusBadge status={t.status} />
              <span className="flex flex-wrap gap-1">
                {t.status !== "PUBLISHED" ? <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/targets/${t.code}/status`, "POST", { status: "PUBLISHED" }), "প্রকাশিত", cat.reload)}>প্রকাশ করুন</button> : null}
                {t.status !== "ARCHIVED" ? <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/targets/${t.code}/status`, "POST", { status: "ARCHIVED" }), "আর্কাইভ হয়েছে", cat.reload)}>আর্কাইভ করুন</button> : null}
                <button className={dangerBtn} disabled={busy || t._count.rules > 0} title={t._count.rules > 0 ? "রুল আছে — মোছা যাবে না" : undefined} onClick={async () => { if (await adminConfirm("টার্গেট মুছবেন?")) void run(() => apiSend(`/targets/${t.code}`, "DELETE"), "মুছে ফেলা হয়েছে", cat.reload); }}>মুছুন</button>
              </span>
            </div>
          ))}
        </div>
      </AdminFormSection>

      <AdminFormSection title="নতুন টার্গেট যোগ করুন" description="শুধু দুটো নাম লিখুন — কোড নিজে থেকেই তৈরি হয়ে যাবে, দরকার হলে পাশে গিয়ে বদলাতে পারেন।">
        <div className="grid gap-2 sm:grid-cols-[1.2fr_1.2fr_1fr_auto] sm:items-end">
          <Field label="নাম (বাংলা)"><input className={inputCls} value={nameBn} onChange={(e) => setNameBn(e.target.value)} placeholder="যেমন: ফিতাকৃমি" /></Field>
          <Field label="নাম (ইংরেজি)"><input className={inputCls} value={nameEn} onChange={(e) => onNameEn(e.target.value)} placeholder="যেমন: Tapeworms" /></Field>
          <Field label="কোড" hint="নিজে থেকেই তৈরি হয় — চাইলে বদলান" error={code && !codeOk ? "কোড সঠিক নয় (বড় হাতের ইংরেজি/সংখ্যা/_ )" : null}>
            <input className={inputCls} value={code} onChange={(e) => { setCodeTouched(true); setCode(e.target.value.toUpperCase()); }} placeholder="যেমন: TAPEWORMS" />
          </Field>
          <AdminActionButton disabled={busy || !codeOk || !nameBn.trim() || !nameEn.trim()} onClick={() => void run(() => apiSend("/targets", "POST", { code, nameBn: nameBn.trim(), nameEn: nameEn.trim() }), "টার্গেট যোগ হয়েছে", async () => { resetForm(); await cat.reload(); })}>যোগ করুন</AdminActionButton>
        </div>
      </AdminFormSection>

      <AdminFormSection title="গ্রুপ (শুধু দেখা)" description="প্রতিটা প্রজাতির ভেতরে বয়স/অবস্থাভিত্তিক শ্রেণি (গ্রুপ) — যেমন 'গরু — ডেইরি'। নতুন গ্রুপ টিকার মডিউলের 'গ্রুপ ও রোগ' পেজ থেকে যোগ করুন, এখান থেকে নয়।">
        <Toolbar>
          {[...bySpecies.entries()].map(([sp, list]) => (
            <div key={sp} className="min-w-[14rem] flex-1 rounded-xl border border-[var(--pd-admin-border)] p-3 text-sm">
              <div className="mb-2 flex items-center gap-2 font-semibold">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--pd-admin-app-bg)] text-[var(--pd-admin-muted)]" aria-hidden><PawPrint className="size-3.5" /></span>
                {speciesName(sp)}
              </div>
              <ul className="space-y-1 pl-9 text-xs text-[var(--pd-admin-muted)]">
                {list.map((g) => (
                  <li key={g.code} className="flex items-center gap-1.5">
                    <ListTree className="size-3 shrink-0" aria-hidden />
                    {g.nameBn}{g.status === "ARCHIVED" ? <span className="text-amber-700"> (আর্কাইভ)</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Toolbar>
      </AdminFormSection>
    </div>
  );
}
