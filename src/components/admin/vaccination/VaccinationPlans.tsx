"use client";

import { ClipboardCheck, Eye, Search, ShieldCheck, Hourglass } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { bnNumber } from "@/components/admin/areas/area-api";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { inputCls, useApi } from "./shared";

export type PlanRow = {
  id: string;
  versionNo: number;
  status: "DRAFT" | "AUTHORIZED" | "SUPERSEDED" | "CANCELLED";
  createdAt: string;
  authorizedAt: string | null;
  authorizedBy: string | null;
  subjectKind: "ANIMAL" | "FLOCK";
  subjectName: string;
  customerName: string;
  groupCode: string | null;
  ageDays: number | null;
  sex: string | null;
  reproductiveState: string | null;
  lactationState: string | null;
  origin?: "SYSTEM" | "VET";
  itemCount: number;
  plannedCount: number;
  attentionCount: number;
  hasBlocker: boolean;
};
type PlanList = { rows: PlanRow[]; total: number; page: number; pageSize: number; counts: { DRAFT: number; AUTHORIZED: number }; canApprove: boolean };

export const ageText = (d: number | null): string => {
  if (d === null) return "অজানা";
  if (d < 31) return `${bnNumber(d)} দিন`;
  if (d < 730) return `${bnNumber(Math.floor(d / 30))} মাস`;
  const y = Math.floor(d / 365);
  const m = Math.floor((d % 365) / 30);
  return m ? `${bnNumber(y)} বছর ${bnNumber(m)} মাস` : `${bnNumber(y)} বছর`;
};
export const stateBn = (v: string | null, kind: "preg" | "lact"): { text: string; tone: "success" | "warning" | "neutral" | "info" } => {
  if (!v || v === "NOT_APPLICABLE") return { text: "প্রযোজ্য নয়", tone: "neutral" };
  if (v === "UNKNOWN") return { text: "অজানা", tone: "warning" };
  if (kind === "preg") return v === "PREGNANT" ? { text: "গর্ভবতী", tone: "info" } : { text: "গর্ভবতী নয়", tone: "success" };
  return v === "LACTATING" ? { text: "দুধ দিচ্ছে", tone: "info" } : { text: "দুধ দিচ্ছে না", tone: "success" };
};
export const dayLabel = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("bn-BD", { day: "numeric", month: "short", year: "numeric" }) : "—");

const TABS: { key: "DRAFT" | "AUTHORIZED" | "ALL"; label: string }[] = [
  { key: "DRAFT", label: "ডাক্তারের নজরে" },
  { key: "AUTHORIZED", label: "অনুমোদিত" },
  { key: "ALL", label: "সব" },
];

export function VaccinationPlans() {
  const router = useRouter();
  const [tab, setTab] = useState<"DRAFT" | "AUTHORIZED" | "ALL">("DRAFT");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const path = `/plans?status=${tab}&page=${page}${q.trim() ? `&q=${encodeURIComponent(q.trim())}` : ""}`;
  const { data, error, reload } = useApi<PlanList>(path);

  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!data) return <AdminLoadingState />;
  const pages = Math.max(Math.ceil(data.total / data.pageSize), 1);
  const open = (id: string) => router.push(`/admin/vaccination/plans/${id}`);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="টিকা পরিকল্পনা অনুমোদন"
        description="সুস্থ প্রাণীর সাধারণ টিকার সূচি সিস্টেম নিজেই মালিককে দেখায়, একবারে একটি করে। যেখানে গর্ভাবস্থা, দুগ্ধবতী অবস্থা, অজানা ইতিহাস বা রুলের সংঘাত আছে, সেই পরিকল্পনা এখানে ডাক্তারের পর্যালোচনার জন্য আসে।"
      />
      {!data.canApprove ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200" role="status">
          আপনার অ্যাকাউন্টে যাচাইকৃত ডাক্তারের প্রোফাইল নেই, তাই এখানে শুধু দেখতে পারবেন। পর্যালোচনা ও অনুমোদন যাচাইকৃত ডাক্তার করবেন (ডাক্তারের অ্যাপ থেকেও করা যায়)।
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AdminStatCard title="ডাক্তারের নজরে" titleEn="Needs a vet" value={bnNumber(data.counts.DRAFT)} description="নজর দরকার বা ডাক্তার শুরু করেছেন" icon={Hourglass} tone="yellow" />
        <AdminStatCard title="অনুমোদিত (চালু)" titleEn="Authorized" value={bnNumber(data.counts.AUTHORIZED)} description="ডাক্তারের অনুমোদনসহ চালু" icon={ShieldCheck} tone="green" />
        <AdminStatCard title="এই তালিকায়" titleEn="Listed" value={bnNumber(data.total)} description={TABS.find((t) => t.key === tab)?.label ?? ""} icon={ClipboardCheck} tone="orange" />
      </div>

      <AdminTable
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900">
              {TABS.map((t) => (
                <button key={t.key} type="button" onClick={() => { setTab(t.key); setPage(1); }} className={`rounded-md px-3 py-1.5 text-sm font-medium ${tab === t.key ? "bg-white text-[#ff6c2f] shadow dark:bg-zinc-800" : "text-[var(--pd-admin-muted)]"}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="relative ml-auto w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-zinc-400" aria-hidden />
              <input className={`${inputCls} pl-9`} placeholder="প্রাণী, ফ্লক বা মালিকের নাম" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            </div>
          </div>
        }
        headers={["প্রাণী / ফ্লক", "মালিক", "বয়স ও অবস্থা", "পরিকল্পনা", "অবস্থা", "তারিখ", "অ্যাকশন"]}
        rows={data.rows.map((p) => {
          const preg = stateBn(p.reproductiveState, "preg");
          const lact = stateBn(p.lactationState, "lact");
          return [
            <button key="n" type="button" className="text-left" onClick={() => open(p.id)}>
              <div className="font-semibold hover:text-[#ff6c2f]">{p.subjectName || "নামহীন"}</div>
              <div className="text-xs text-[var(--pd-admin-muted)]">{p.subjectKind === "FLOCK" ? "ফ্লক" : "প্রাণী"} • {p.groupCode ?? "গ্রুপ নেই"} • সংস্করণ {bnNumber(p.versionNo)}</div>
            </button>,
            p.customerName || "—",
            <div key="a" className="space-y-1 text-sm">
              <div>{ageText(p.ageDays)}</div>
              {p.subjectKind === "ANIMAL" && p.sex !== "MALE" ? (
                <div className="flex flex-wrap gap-1">
                  <AdminBadge variant={preg.tone}>{preg.text}</AdminBadge>
                  <AdminBadge variant={lact.tone}>{lact.text}</AdminBadge>
                </div>
              ) : null}
            </div>,
            <div key="i" className="text-sm">
              <div>{bnNumber(p.plannedCount)}টি টিকা নির্ধারিত</div>
              {p.attentionCount > 0 ? <div className="text-xs text-amber-700">{bnNumber(p.attentionCount)}টিতে নজর দরকার</div> : null}
            </div>,
            <div key="s" className="space-y-1">
              {p.status === "DRAFT" ? <AdminBadge variant="warning">অপেক্ষায়</AdminBadge> : p.status === "AUTHORIZED" ? <AdminBadge variant="success">অনুমোদিত</AdminBadge> : <AdminBadge variant="neutral">{p.status === "SUPERSEDED" ? "বাতিল (নতুন সংস্করণ)" : "বাতিল"}</AdminBadge>}
              {p.status === "DRAFT" && p.hasBlocker ? <div><AdminBadge variant="danger">অনুমোদনে বাধা আছে</AdminBadge></div> : null}
            </div>,
            <div key="d" className="text-xs text-[var(--pd-admin-muted)]">
              <div>তৈরি: {dayLabel(p.createdAt)}</div>
              {p.authorizedAt ? <div>অনুমোদন: {dayLabel(p.authorizedAt)}</div> : null}
            </div>,
            <AdminRowActions key="x">
              <AdminIconButton icon={Eye} label={p.status === "DRAFT" ? "পর্যালোচনা" : "দেখুন"} tone="info" onClick={() => open(p.id)} />
            </AdminRowActions>,
          ];
        })}
      />

      {data.rows.length === 0 ? (
        <AdminEmptyState
          title={tab === "DRAFT" ? "ডাক্তারের নজরে কোনো পরিকল্পনা নেই" : "কোনো পরিকল্পনা পাওয়া যায়নি"}
          description="কোনো পরিকল্পনায় ডাক্তারের মূল্যায়ন লাগলে বা ডাক্তার নিজে পরিকল্পনা শুরু করলে এখানে আসবে। রুল ACTIVE না থাকলে সূচি খালি আসে।"
          icon={ClipboardCheck}
        />
      ) : null}

      {pages > 1 ? (
        <div className="flex items-center justify-end gap-2 text-sm">
          <AdminActionButton variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>আগের</AdminActionButton>
          <span>{bnNumber(page)} / {bnNumber(pages)}</span>
          <AdminActionButton variant="secondary" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>পরের</AdminActionButton>
        </div>
      ) : null}
    </div>
  );
}
