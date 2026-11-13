"use client";

import { CalendarClock, Flag, MessageSquare, Star, Trophy, Users } from "lucide-react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";

import { QUESTION_STATUS, useAdminData } from "./fz-shared";

type Overview = {
  questions: { total: number; byStatus: Record<string, number> };
  comments: { total: number; openReports: number };
  slots: { upcoming: number; activeBookings: number };
  points: { awarded: number };
  rewards: { activePeriods: number };
  reviews: { approved: number; hidden: number };
};

const bn = (n: number) => n.toLocaleString("bn-BD");

export function FreeZoneOverview() {
  const { data: d, error, reload } = useAdminData<Overview>("/api/admin/free-zone-overview");
  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!d) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="ফ্রি জোন — ওভারভিউ" description="ফ্রি প্রশ্ন, মন্তব্য, স্লট, পয়েন্ট ও পুরস্কারের সারসংক্ষেপ।" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AdminStatCard title="মোট ফ্রি প্রশ্ন" titleEn="Free questions" value={bn(d.questions.total)} icon={Users} tone="blue" href="/admin/free-zone/questions" />
        <AdminStatCard
          title="অপেক্ষমাণ প্রশ্ন"
          titleEn="Waiting for a doctor"
          value={bn(d.questions.byStatus.PENDING ?? 0)}
          icon={CalendarClock}
          tone="yellow"
          href="/admin/free-zone/questions?status=PENDING"
        />
        <AdminStatCard
          title="রিপোর্টকৃত মন্তব্য (খোলা)"
          titleEn="Open comment reports"
          value={bn(d.comments.openReports)}
          description={`মোট মন্তব্য ${bn(d.comments.total)}`}
          icon={Flag}
          tone="red"
          href="/admin/free-zone/comments"
        />
        <AdminStatCard
          title="আসন্ন ফ্রি স্লট"
          titleEn="Upcoming slots"
          value={bn(d.slots.upcoming)}
          description={`সক্রিয় বুকিং ${bn(d.slots.activeBookings)}`}
          icon={CalendarClock}
          tone="green"
          href="/admin/free-zone/slots"
        />
        <AdminStatCard title="বিতরণকৃত পয়েন্ট" titleEn="Points awarded" value={bn(d.points.awarded)} icon={Trophy} tone="purple" href="/admin/free-zone/points" />
        <AdminStatCard
          title="রিভিউ"
          titleEn="Reviews"
          value={bn(d.reviews.approved)}
          description={`লুকানো ${bn(d.reviews.hidden)} · সক্রিয় পুরস্কার পিরিয়ড ${bn(d.rewards.activePeriods)}`}
          icon={Star}
          tone="orange"
          href="/admin/free-zone-reviews"
        />
      </div>
      <div className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
          <MessageSquare className="h-4 w-4" /> প্রশ্নের অবস্থা অনুযায়ী
        </h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(QUESTION_STATUS).map(([k, v]) => (
            <li key={k} className="flex items-center justify-between rounded-lg border border-[var(--pd-admin-border)] px-3 py-2">
              <span>{v.label}</span>
              <strong>{bn(d.questions.byStatus[k] ?? 0)}</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
