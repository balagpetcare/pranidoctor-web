"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { StatusBadge, apiSend, dangerBtn, inputCls, smallBtn, useApi, useFlash, type Catalog, type CoAdmin } from "./shared";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

const STATES: [string, string][] = [
  ["ALLOWED_SAME_VISIT", "একই ভিজিটে দেওয়া যাবে"],
  ["ALLOWED_WITH_CONDITIONS", "শর্তসাপেক্ষে একসাথে"],
  ["SEPARATE_VISIT_REQUIRED", "আলাদা ভিজিট দরকার"],
  ["DO_NOT_COADMINISTER", "একসাথে দেওয়া যাবে না"],
  ["EVIDENCE_INSUFFICIENT", "প্রমাণ অপর্যাপ্ত"],
];

export function VaccinationCoAdmin() {
  const list = useApi<{ rules: CoAdmin[] }>("/co-admin");
  const cat = useApi<Catalog>("/catalog");
  const { msg, msgKind, setMsg, busy, run } = useFlash();
  const [f, setF] = useState({ diseaseCodeA: "", diseaseCodeB: "", groupCode: "", state: "SEPARATE_VISIT_REQUIRED", conditionsBn: "", sourceNote: "" });

  if (list.error || cat.error) return <AdminErrorState message={(list.error ?? cat.error) as string} onRetry={() => { void list.reload(); void cat.reload(); }} />;
  if (!list.data || !cat.data) return <AdminLoadingState />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="একসাথে দেওয়ার নিয়ম" description="দুই রোগের টিকা একই ভিজিটে দেওয়া যাবে কি না। নিয়ম না থাকলে (অজানা জোড়া) কখনো একসাথে ধরা হয় না।" />
      <AdminToastNotice message={msg} kind={msgKind} onDismiss={() => setMsg(null)} />
      <AdminFormSection title="নিয়মসমূহ">
        <AdminTable
          headers={["রোগ A", "রোগ B", "গ্রুপ", "অবস্থা", "শর্ত", "স্ট্যাটাস", "অ্যাকশন"]}
          rows={list.data.rules.map((r) => [
            r.diseaseA.nameBn,
            r.diseaseB.nameBn,
            r.groupCode ?? "সব",
            STATES.find(([k]) => k === r.state)?.[1] ?? r.state,
            r.conditionsBn ?? "—",
            <StatusBadge key="s" status={r.status} />,
            <div key="a" className="flex gap-1">
              {r.status !== "PUBLISHED" ? <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/co-admin/${r.id}/status`, "POST", { status: "PUBLISHED" }), "প্রকাশিত", list.reload)}>প্রকাশ</button> : <button className={smallBtn} disabled={busy} onClick={() => void run(() => apiSend(`/co-admin/${r.id}/status`, "POST", { status: "ARCHIVED" }), "আর্কাইভ", list.reload)}>আর্কাইভ</button>}
              <button className={dangerBtn} disabled={busy} onClick={async () => { if (await adminConfirm("মুছবেন?")) void run(() => apiSend(`/co-admin/${r.id}`, "DELETE"), "মুছে ফেলা হয়েছে", list.reload); }}>মুছুন</button>
            </div>,
          ])}
        />
      </AdminFormSection>
      <AdminFormSection title="নতুন নিয়ম (ড্রাফট হিসেবে তৈরি হবে)">
        <form
          className="grid gap-2 sm:grid-cols-3"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => apiSend("/co-admin", "POST", { diseaseCodeA: f.diseaseCodeA, diseaseCodeB: f.diseaseCodeB, groupCode: f.groupCode || null, state: f.state, conditionsBn: f.conditionsBn || null, sourceNote: f.sourceNote || null }), "নিয়ম যোগ হয়েছে", list.reload);
          }}
        >
          <select className={inputCls} value={f.diseaseCodeA} onChange={(e) => setF({ ...f, diseaseCodeA: e.target.value })} required><option value="">রোগ A</option>{cat.data.diseases.map((x) => <option key={x.code} value={x.code}>{x.nameBn}</option>)}</select>
          <select className={inputCls} value={f.diseaseCodeB} onChange={(e) => setF({ ...f, diseaseCodeB: e.target.value })} required><option value="">রোগ B</option>{cat.data.diseases.map((x) => <option key={x.code} value={x.code}>{x.nameBn}</option>)}</select>
          <select className={inputCls} value={f.groupCode} onChange={(e) => setF({ ...f, groupCode: e.target.value })}><option value="">সব গ্রুপ</option>{cat.data.groups.map((x) => <option key={x.code} value={x.code}>{x.nameBn}</option>)}</select>
          <select className={inputCls} value={f.state} onChange={(e) => setF({ ...f, state: e.target.value })}>{STATES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <input className={inputCls} placeholder="শর্ত (বাংলা)" value={f.conditionsBn} onChange={(e) => setF({ ...f, conditionsBn: e.target.value })} />
          <input className={inputCls} placeholder="সূত্র/নোট" value={f.sourceNote} onChange={(e) => setF({ ...f, sourceNote: e.target.value })} />
          <button className={smallBtn} disabled={busy}>যোগ করুন</button>
        </form>
      </AdminFormSection>
    </div>
  );
}
