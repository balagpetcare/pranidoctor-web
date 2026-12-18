"use client";

import { AlertTriangle, CalendarClock, CheckCircle2, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { useApi } from "./shared";

type DiseaseCount = { code: string; nameBn: string; items: number; subjects: number };
type Row = { subjectKind: "ANIMAL" | "FLOCK"; subjectId: string; subjectName: string; customerName: string; diseaseNameBn: string; doseNo: number | null; plannedOnKey: string; state: "OVERDUE" | "DUE" | "UPCOMING"; vetApproved: boolean };
type Summary = {
  todayKey: string;
  scheduleToKey: string;
  givenFromKey: string;
  scheduled: { items: number; animals: number; flocks: number; byDisease: DiseaseCount[] };
  overdue: { items: number; subjects: number };
  given: { events: number; animals: number; flocks: number; byDisease: DiseaseCount[] };
  coverage: { vetAuthorizedPlans: number; systemPlans: number; waitingForVet: number };
  rows: Row[];
  rowsTruncated: boolean;
};

const day = (key: string) => new Date(`${key}T00:00:00`).toLocaleDateString("bn-BD", { day: "numeric", month: "short" });

function DiseaseList({ title, list, empty }: { title: string; list: DiseaseCount[]; empty: string }) {
  return (
    <div className="rounded-xl border border-[var(--pd-admin-border,#e4e4e7)] p-4">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {list.length === 0 ? (
        <p className="text-sm text-[var(--pd-admin-muted)]">{empty}</p>
      ) : (
        <ul className="space-y-1.5 text-sm">
          {list.map((d) => (
            <li key={d.code} className="flex items-center justify-between gap-3">
              <span>{d.nameBn}</span>
              <span className="text-[var(--pd-admin-muted)]">{bnNumber(d.subjects)}টি প্রাণী/ফ্লক • {bnNumber(d.items)}টি ডোজ</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function VaccinationWeekly() {
  const { data, error, reload } = useApi<Summary>("/weekly");
  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!data) return <AdminLoadingState />;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="এই সপ্তাহের টিকা"
        description={`আগামী ৭ দিনে (${day(data.todayKey)} – ${day(data.scheduleToKey)}) কোন প্রাণীতে কোন টিকা নির্ধারিত, কোনটি দেরি হয়েছে, আর গত ৭ দিনে (${day(data.givenFromKey)} থেকে) কী কী দেওয়া হয়েছে।`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard title="এই সপ্তাহে নির্ধারিত" titleEn="Scheduled" value={bnNumber(data.scheduled.animals + data.scheduled.flocks)} description={`${bnNumber(data.scheduled.animals)}টি প্রাণী, ${bnNumber(data.scheduled.flocks)}টি ফ্লক • ${bnNumber(data.scheduled.items)}টি ডোজ`} icon={CalendarClock} tone="orange" />
        <AdminStatCard title="দেরি হয়ে গেছে" titleEn="Overdue" value={bnNumber(data.overdue.subjects)} description={`${bnNumber(data.overdue.items)}টি ডোজ বাকি`} icon={AlertTriangle} tone="red" />
        <AdminStatCard title="গত ৭ দিনে দেওয়া" titleEn="Given" value={bnNumber(data.given.animals + data.given.flocks)} description={`${bnNumber(data.given.animals)}টি প্রাণী, ${bnNumber(data.given.flocks)}টি ফ্লক • ${bnNumber(data.given.events)}টি রেকর্ড`} icon={CheckCircle2} tone="green" />
        <AdminStatCard title="সূচি চালু" titleEn="Plans live" value={bnNumber(data.coverage.vetAuthorizedPlans + data.coverage.systemPlans)} description={`ডাক্তার অনুমোদিত ${bnNumber(data.coverage.vetAuthorizedPlans)} • সিস্টেম ${bnNumber(data.coverage.systemPlans)}`} icon={ShieldCheck} tone="blue" />
      </div>

      {data.coverage.waitingForVet > 0 ? (
        <div>
          <AdminToastNotice kind="warning" message={`${bnNumber(data.coverage.waitingForVet)}টি পরিকল্পনায় ডাক্তারের নজর লাগবে (গর্ভাবস্থা, অজানা ইতিহাস বা রুলের সংঘাত)।`} />
          <Link href="/admin/vaccination/plans" className="font-semibold underline">তালিকা দেখুন</Link>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <DiseaseList title="এই সপ্তাহে কোন টিকা কতজনে" list={data.scheduled.byDisease} empty="এই সপ্তাহে কোনো টিকা নির্ধারিত নেই।" />
        <DiseaseList title="গত ৭ দিনে কোন টিকা দেওয়া হয়েছে" list={data.given.byDisease} empty="গত ৭ দিনে কোনো টিকার রেকর্ড নেই।" />
      </div>

      <AdminTable
        headers={["তারিখ", "প্রাণী / ফ্লক", "মালিক", "টিকা", "অবস্থা", "সূচির উৎস"]}
        rows={data.rows.map((r) => [
          day(r.plannedOnKey),
          <div key="n"><div className="font-semibold">{r.subjectName || "নামহীন"}</div><div className="text-xs text-[var(--pd-admin-muted)]">{r.subjectKind === "FLOCK" ? "ফ্লক" : "প্রাণী"}</div></div>,
          r.customerName || "—",
          `${r.diseaseNameBn}${r.doseNo ? ` — ডোজ ${bnNumber(r.doseNo)}` : ""}`,
          r.state === "OVERDUE" ? <AdminBadge key="s" variant="danger">দেরি</AdminBadge> : r.state === "DUE" ? <AdminBadge key="s" variant="warning">এখন দেওয়ার সময়</AdminBadge> : <AdminBadge key="s" variant="info">আসছে</AdminBadge>,
          r.vetApproved ? <AdminBadge key="v" variant="success">ডাক্তার অনুমোদিত</AdminBadge> : <AdminBadge key="v" variant="neutral">সিস্টেম</AdminBadge>,
        ])}
      />
      {data.rows.length === 0 ? <AdminEmptyState title="কোনো নির্ধারিত বা বাকি টিকা নেই" description="রুল ACTIVE হলে এবং প্রাণীর তথ্য দেওয়া হলে সূচি এখানে আসবে।" icon={CalendarClock} /> : null}
      {data.rowsTruncated ? <p className="text-xs text-[var(--pd-admin-muted)]">প্রথম ৩০০টি সারি দেখানো হয়েছে; সারাংশের সংখ্যা সম্পূর্ণ।</p> : null}
    </div>
  );
}
