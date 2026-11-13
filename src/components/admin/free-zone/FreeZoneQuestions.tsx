"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { QUESTION_STATUS, StatusBadge, fmt, pointer, useAdminData } from "./fz-shared";

type Item = {
  id: string;
  status: string;
  isEmergency: boolean;
  symptoms: string | null;
  species: string;
  submittedAt: string;
  doctorName: string | null;
  commentCount: number;
  rating: number | null;
};

const PAGE = 30;
const field = "rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";

export function FreeZoneQuestions() {
  const sp = useSearchParams();
  const [status, setStatus] = useState(sp.get("status") ?? "");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [skip, setSkip] = useState(0);
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (query) params.set("q", query);
  params.set("skip", String(skip));
  const { data, error, reload } = useAdminData<{ total: number; items: Item[] }>(`/api/admin/free-zone-questions?${params.toString()}`);

  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="ফ্রি প্রশ্ন" description="গ্রাহকদের সব ফ্রি প্রশ্ন। বিস্তারিত পেজে মন্তব্য দেখে লুকানো বা ফিরিয়ে আনা যায়।" />
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSkip(0);
          setQuery(q.trim());
        }}
      >
        <select className={`${field} ${pointer}`} value={status} onChange={(e) => { setSkip(0); setStatus(e.target.value); }}>
          <option value="">সব অবস্থা</option>
          {Object.entries(QUESTION_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <input className={field} placeholder="লক্ষণ খুঁজুন" value={q} onChange={(e) => setQ(e.target.value)} />
        <AdminActionButton type="submit" variant="secondary" className={pointer}>খুঁজুন</AdminActionButton>
      </form>
      {!data ? (
        <AdminLoadingState message="লোড হচ্ছে…" />
      ) : (
        <AdminTable
          headers={["সময়", "প্রাণী", "লক্ষণ", "অবস্থা", "ডাক্তার", "মন্তব্য", "রেটিং", ""]}
          rows={data.items.map((r) => [
            fmt(r.submittedAt),
            r.species || "—",
            <span key="s" className="line-clamp-2 max-w-xs">{r.isEmergency ? "🚨 " : ""}{r.symptoms ?? "—"}</span>,
            <StatusBadge key="st" map={QUESTION_STATUS} value={r.status} />,
            r.doctorName ?? "—",
            r.commentCount.toLocaleString("bn-BD"),
            r.rating ? "★".repeat(r.rating) : "—",
            <Link key="l" href={`/admin/free-zone/questions/${r.id}`} className={`text-[#ff6c2f] hover:underline ${pointer}`}>বিস্তারিত</Link>,
          ])}
        />
      )}
      {data && data.items.length === 0 ? <p className="text-sm">কোনো প্রশ্ন নেই।</p> : null}
      {data ? (
        <div className="flex items-center justify-between text-sm">
          <span>মোট {data.total.toLocaleString("bn-BD")}টি</span>
          <div className="flex gap-2">
            <AdminActionButton variant="secondary" className={pointer} disabled={skip === 0} onClick={() => setSkip(Math.max(0, skip - PAGE))}>আগের</AdminActionButton>
            <AdminActionButton variant="secondary" className={pointer} disabled={skip + PAGE >= data.total} onClick={() => setSkip(skip + PAGE)}>পরের</AdminActionButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}
