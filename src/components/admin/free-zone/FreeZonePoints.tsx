"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { fmt, pointer, useAdminData } from "./fz-shared";

type Period = "week" | "month" | "all";
type Data = {
  period: Period;
  since: string;
  leaderboard: { rank: number; name: string; verified: boolean; points: number }[];
  ledger: { id: string; name: string; eventType: string; points: number; createdAt: string }[];
};

const PERIOD: Record<Period, string> = { week: "এই সপ্তাহ", month: "এই মাস", all: "সর্বকালের" };
const EVENT: Record<string, string> = {
  FREE_CONSULTATION_COMPLETED: "ফ্রি পরামর্শ সম্পন্ন",
  FIVE_STAR_RATING: "৫ তারা রেটিং",
};

export function FreeZonePoints() {
  const [period, setPeriod] = useState<Period>("week");
  const { data, error, reload } = useAdminData<Data>(`/api/admin/free-zone-ledger?period=${period}`);

  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="পয়েন্ট ও লিডারবোর্ড"
        description="ডাক্তারদের অর্জিত পয়েন্টের র‍্যাংকিং ও সাম্প্রতিক এন্ট্রি। পয়েন্টের মান ও পুরস্কার 'পয়েন্ট ও পুরস্কার' পেজ থেকে বদলানো যায়।"
      />
      <div className="flex gap-2">
        {(Object.keys(PERIOD) as Period[]).map((p) => (
          <AdminActionButton key={p} variant={period === p ? "primary" : "secondary"} className={pointer} onClick={() => setPeriod(p)}>
            {PERIOD[p]}
          </AdminActionButton>
        ))}
      </div>
      {!data ? (
        <AdminLoadingState message="লোড হচ্ছে…" />
      ) : (
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">লিডারবোর্ড</h2>
            <AdminTable
              headers={["র‍্যাংক", "ডাক্তার", "পয়েন্ট"]}
              rows={data.leaderboard.map((r) => [
                r.rank.toLocaleString("bn-BD"),
                <span key="n">{r.name} {r.verified ? <AdminBadge variant="success">ভেরিফায়েড</AdminBadge> : null}</span>,
                r.points.toLocaleString("bn-BD"),
              ])}
            />
            {data.leaderboard.length === 0 ? <p className="text-sm">এই সময়ে কোনো পয়েন্ট নেই।</p> : null}
          </div>
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">সাম্প্রতিক পয়েন্ট এন্ট্রি</h2>
            <AdminTable
              headers={["সময়", "ডাক্তার", "কারণ", "পয়েন্ট"]}
              rows={data.ledger.map((l) => [fmt(l.createdAt), l.name, EVENT[l.eventType] ?? l.eventType, `+${l.points.toLocaleString("bn-BD")}`])}
            />
          </div>
        </div>
      )}
    </div>
  );
}
