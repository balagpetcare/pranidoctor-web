"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminTable } from "@/components/admin-ui/AdminTable";

import { fmt, pointer, useAdminData } from "./fz-shared";

type Slot = {
  id: string;
  doctorName: string;
  startsAt: string;
  endsAt: string;
  mode: string;
  capacity: number;
  bookedCount: number;
  animalTypes: string[];
  note: string | null;
};

const MODE: Record<string, string> = { TEXT: "চ্যাট", AUDIO: "অডিও", VIDEO: "ভিডিও" };

export function FreeZoneSlots() {
  const [scope, setScope] = useState<"upcoming" | "past">("upcoming");
  const { data, error, reload } = useAdminData<{ items: Slot[] }>(`/api/admin/free-zone-slots?scope=${scope}`);

  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title="ফ্রি স্লট ও বুকিং" description="ডাক্তারদের প্রকাশিত ফ্রি স্লট এবং গ্রাহকদের বুকিং সংখ্যা।" />
      <div className="flex gap-2">
        <AdminActionButton variant={scope === "upcoming" ? "primary" : "secondary"} className={pointer} onClick={() => setScope("upcoming")}>আসন্ন</AdminActionButton>
        <AdminActionButton variant={scope === "past" ? "primary" : "secondary"} className={pointer} onClick={() => setScope("past")}>অতীত</AdminActionButton>
      </div>
      {!data ? (
        <AdminLoadingState message="লোড হচ্ছে…" />
      ) : (
        <AdminTable
          headers={["ডাক্তার", "শুরু", "শেষ", "মাধ্যম", "বুকড / আসন", "প্রাণীর ধরন", "নোট"]}
          rows={data.items.map((s) => [
            s.doctorName,
            fmt(s.startsAt),
            fmt(s.endsAt),
            MODE[s.mode] ?? s.mode,
            `${s.bookedCount.toLocaleString("bn-BD")} / ${s.capacity.toLocaleString("bn-BD")}`,
            s.animalTypes.length ? s.animalTypes.join(", ") : "সব",
            s.note ?? "—",
          ])}
        />
      )}
      {data && data.items.length === 0 ? <p className="text-sm">কোনো স্লট নেই।</p> : null}
    </div>
  );
}
