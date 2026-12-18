"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";

import { StatusBadge, apiSend, dangerBtn, inputCls, smallBtn, speciesName, useApi, useFlash, type CatalogGroup, type DewormCatalog } from "./api";
import { Field, Toolbar } from "../vaccination/ui";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

export function DewormingCatalog() {
  const cat = useApi<DewormCatalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const [code, setCode] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [nameEn, setNameEn] = useState("");

  if (cat.error) return <AdminErrorState message={cat.error} onRetry={() => void cat.reload()} />;
  if (!cat.data) return <AdminLoadingState />;

  const bySpecies = new Map<string, CatalogGroup[]>();
  for (const g of cat.data.groups) bySpecies.set(g.speciesCode, [...(bySpecies.get(g.speciesCode) ?? []), g]);
  const codeOk = /^[A-Z0-9_]{2,48}$/.test(code);

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="কৃমিনাশক — টার্গেট ও গ্রুপ" description="টার্গেট = কিসের চিকিৎসা (যেমন পরিপাকতন্ত্রের কৃমি)। গ্রুপ ভ্যাকসিনেশন ক্যাটালগের সাথে অভিন্ন — এখানে শুধু দেখা যায়।" />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <AdminFormSection title="টার্গেট">
        <div className="space-y-2">
          {cat.data.targets.length === 0 ? <p className="text-sm text-[var(--pd-admin-muted)]">কোনো টার্গেট নেই। রুল প্যাক ইমপোর্ট করলে বা নিচ থেকে যোগ করলে আসবে।</p> : null}
          {cat.data.targets.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--pd-admin-border)] p-3 text-sm">
              <span className="font-semibold">{t.nameBn}</span>
              <span className="text-xs text-[var(--pd-admin-muted)]">{t.nameEn} • {t.code} • রুল: {t._count.rules}</span>
              <StatusBadge status={t.status} />
              <span className="ml-auto flex flex-wrap gap-1">
                {t.status !== "PUBLISHED" ? <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/targets/${t.code}/status`, "POST", { status: "PUBLISHED" }), "প্রকাশিত", cat.reload)}>প্রকাশ</button> : null}
                {t.status !== "ARCHIVED" ? <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/targets/${t.code}/status`, "POST", { status: "ARCHIVED" }), "আর্কাইভ হয়েছে", cat.reload)}>আর্কাইভ</button> : null}
                <button className={dangerBtn} disabled={busy || t._count.rules > 0} title={t._count.rules > 0 ? "রুল আছে — মোছা যাবে না" : undefined} onClick={async () => { if (await adminConfirm("টার্গেট মুছবেন?")) void run(() => apiSend(`/targets/${t.code}`, "DELETE"), "মুছে ফেলা হয়েছে", cat.reload); }}>মুছুন</button>
              </span>
            </div>
          ))}
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1.2fr_1.2fr_auto] sm:items-end">
          <Field label="কোড" hint="বড় হাতের ইংরেজি/সংখ্যা/_" error={code && !codeOk ? "কোড সঠিক নয়" : null}><input className={inputCls} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} /></Field>
          <Field label="নাম (বাংলা)"><input className={inputCls} value={nameBn} onChange={(e) => setNameBn(e.target.value)} /></Field>
          <Field label="নাম (ইংরেজি)"><input className={inputCls} value={nameEn} onChange={(e) => setNameEn(e.target.value)} /></Field>
          <AdminActionButton disabled={busy || !codeOk || !nameBn.trim() || !nameEn.trim()} onClick={() => void run(() => apiSend("/targets", "POST", { code, nameBn: nameBn.trim(), nameEn: nameEn.trim() }), "টার্গেট যোগ হয়েছে", async () => { setCode(""); setNameBn(""); setNameEn(""); await cat.reload(); })}>যোগ করুন</AdminActionButton>
        </div>
      </AdminFormSection>

      <AdminFormSection title="গ্রুপ (শুধু দেখা)" description="নতুন গ্রুপ ভ্যাকসিনেশন → গ্রুপ ও রোগ পেজ থেকে যোগ করুন।">
        <Toolbar>
          {[...bySpecies.entries()].map(([sp, list]) => (
            <div key={sp} className="min-w-[14rem] flex-1 rounded-lg border border-[var(--pd-admin-border)] p-3 text-sm">
              <div className="mb-1 font-semibold">{speciesName(sp)}</div>
              <ul className="list-disc pl-5 text-xs text-[var(--pd-admin-muted)]">{list.map((g) => <li key={g.code}>{g.nameBn}{g.status === "ARCHIVED" ? " (আর্কাইভ)" : ""}</li>)}</ul>
            </div>
          ))}
        </Toolbar>
      </AdminFormSection>
    </div>
  );
}
