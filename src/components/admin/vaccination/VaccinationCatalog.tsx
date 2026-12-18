"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { StatusBadge, apiSend, dangerBtn, inputCls, smallBtn, useApi, useFlash, type Catalog, type CatalogStatus } from "./shared";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

const nextStatuses: CatalogStatus[] = ["DRAFT", "PUBLISHED", "ARCHIVED"];

export function VaccinationCatalog() {
  const { data, error, reload } = useApi<Catalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const [g, setG] = useState({ code: "", speciesCode: "", unit: "ANIMAL", nameBn: "", nameEn: "" });
  const [d, setD] = useState({ code: "", nameBn: "", nameEn: "" });
  const [link, setLink] = useState({ groupCode: "", diseaseCode: "" });

  if (error) return <AdminErrorState message={error} onRetry={reload} />;
  if (!data) return <AdminLoadingState />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="গ্রুপ ও রোগ" description="প্রজাতি/গ্রুপ (যেমন ডেইরি গরু, লেয়ার মুরগি) ও রোগের তালিকা। শুধু ‘প্রকাশিত’ গ্রুপ অ্যাপে দেখা যায়।" />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />

      <AdminFormSection title="গ্রুপ">
        <AdminTable
          headers={["কোড", "নাম", "প্রজাতি/ইউনিট", "সংযুক্ত রোগ", "ফ্লক", "অবস্থা", "অ্যাকশন"]}
          rows={data.groups.map((x) => [
            x.code,
            x.nameBn,
            `${x.speciesCode} / ${x.unit === "FLOCK" ? "ফ্লক" : "প্রাণী"}`,
            x.diseases.length,
            x._count.flocks,
            <StatusBadge key="s" status={x.status} />,
            <div key="a" className="flex flex-wrap gap-1">
              {nextStatuses.filter((s) => s !== x.status).map((s) => (
                <button key={s} className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/groups/${x.code}/status`, "POST", { status: s }), "অবস্থা বদলেছে", reload)}>
                  {s === "PUBLISHED" ? "প্রকাশ" : s === "DRAFT" ? "ড্রাফট" : "আর্কাইভ"}
                </button>
              ))}
              <button className={dangerBtn} disabled={busy} onClick={async () => { if (await adminConfirm(`${x.nameBn} মুছবেন?`)) void run(() => apiSend(`/groups/${x.code}`, "DELETE"), "মুছে ফেলা হয়েছে", reload); }}>মুছুন</button>
            </div>,
          ])}
        />
        <form className="mt-4 grid gap-2 sm:grid-cols-6" onSubmit={(e) => { e.preventDefault(); void run(() => apiSend("/groups", "POST", g), "গ্রুপ যোগ হয়েছে", reload); }}>
          <input className={inputCls} placeholder="কোড (CATTLE_DAIRY)" value={g.code} onChange={(e) => setG({ ...g, code: e.target.value })} required />
          <input className={inputCls} placeholder="প্রজাতি (CATTLE)" value={g.speciesCode} onChange={(e) => setG({ ...g, speciesCode: e.target.value })} required />
          <select className={inputCls} value={g.unit} onChange={(e) => setG({ ...g, unit: e.target.value })}><option value="ANIMAL">প্রাণী</option><option value="FLOCK">ফ্লক</option></select>
          <input className={inputCls} placeholder="নাম (বাংলা)" value={g.nameBn} onChange={(e) => setG({ ...g, nameBn: e.target.value })} required />
          <input className={inputCls} placeholder="Name (English)" value={g.nameEn} onChange={(e) => setG({ ...g, nameEn: e.target.value })} required />
          <button className={smallBtn} disabled={busy}>গ্রুপ যোগ করুন</button>
        </form>
      </AdminFormSection>

      <AdminFormSection title="রোগ">
        <AdminTable
          headers={["কোড", "নাম", "অবস্থা", "অ্যাকশন"]}
          rows={data.diseases.map((x) => [
            x.code,
            `${x.nameBn} (${x.nameEn})`,
            <StatusBadge key="s" status={x.status} />,
            <div key="a" className="flex flex-wrap gap-1">
              {nextStatuses.filter((s) => s !== x.status).map((s) => (
                <button key={s} className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/diseases/${x.code}/status`, "POST", { status: s }), "অবস্থা বদলেছে", reload)}>
                  {s === "PUBLISHED" ? "প্রকাশ" : s === "DRAFT" ? "ড্রাফট" : "আর্কাইভ"}
                </button>
              ))}
              <button className={dangerBtn} disabled={busy} onClick={async () => { if (await adminConfirm(`${x.nameBn} মুছবেন?`)) void run(() => apiSend(`/diseases/${x.code}`, "DELETE"), "মুছে ফেলা হয়েছে", reload); }}>মুছুন</button>
            </div>,
          ])}
        />
        <form className="mt-4 grid gap-2 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); void run(() => apiSend("/diseases", "POST", d), "রোগ যোগ হয়েছে", reload); }}>
          <input className={inputCls} placeholder="কোড (FMD)" value={d.code} onChange={(e) => setD({ ...d, code: e.target.value })} required />
          <input className={inputCls} placeholder="নাম (বাংলা)" value={d.nameBn} onChange={(e) => setD({ ...d, nameBn: e.target.value })} required />
          <input className={inputCls} placeholder="Name (English)" value={d.nameEn} onChange={(e) => setD({ ...d, nameEn: e.target.value })} required />
          <button className={smallBtn} disabled={busy}>রোগ যোগ করুন</button>
        </form>
      </AdminFormSection>

      <AdminFormSection title="গ্রুপ ↔ রোগ সংযোগ" description="কোন গ্রুপে কোন রোগের টিকা প্রযোজ্য।">
        <AdminTable
          headers={["গ্রুপ", "সংযুক্ত রোগ"]}
          rows={data.groups.map((x) => [
            x.nameBn,
            <div key="l" className="flex flex-wrap gap-1">
              {x.diseases.length === 0 ? <span className="text-xs text-[var(--pd-admin-muted)]">কোনোটি নেই</span> : null}
              {x.diseases.map((l) => (
                <span key={l.disease.code} className="inline-flex items-center gap-1 rounded-full border border-[var(--pd-admin-border)] px-2 py-0.5 text-xs">
                  {l.disease.nameBn} <StatusBadge status={l.status} />
                  <button title="সরান" className="text-red-600" disabled={busy} onClick={() => void run(() => apiSend("/links", "DELETE", { groupCode: x.code, diseaseCode: l.disease.code }), "সংযোগ সরানো হয়েছে", reload)}>×</button>
                </span>
              ))}
            </div>,
          ])}
        />
        <form className="mt-4 grid gap-2 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); void run(() => apiSend("/links", "POST", link), "সংযোগ হয়েছে", reload); }}>
          <select className={inputCls} value={link.groupCode} onChange={(e) => setLink({ ...link, groupCode: e.target.value })} required>
            <option value="">গ্রুপ বাছুন</option>{data.groups.map((x) => <option key={x.code} value={x.code}>{x.nameBn}</option>)}
          </select>
          <select className={inputCls} value={link.diseaseCode} onChange={(e) => setLink({ ...link, diseaseCode: e.target.value })} required>
            <option value="">রোগ বাছুন</option>{data.diseases.map((x) => <option key={x.code} value={x.code}>{x.nameBn}</option>)}
          </select>
          <button className={smallBtn} disabled={busy}>সংযুক্ত করুন</button>
        </form>
      </AdminFormSection>
    </div>
  );
}
