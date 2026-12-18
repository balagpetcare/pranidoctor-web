"use client";

import Link from "next/link";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { COMMENT_STATUS, StatusBadge, fmt, pointer, useAdminData } from "./fz-shared";

type Reported = {
  id: string;
  requestId: string;
  questionSymptoms: string | null;
  body: string;
  authorRole: string;
  authorName: string;
  status: string;
  createdAt: string;
  openReports: number;
  reasons: string[];
};

export function FreeZoneComments() {
  const { data, error, reload } = useAdminData<{ items: Reported[] }>("/api/admin/free-zone-comments");

  async function act(id: string, action: "HIDE" | "DISMISS") {
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/free-zone-comments/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        }),
      );
      toast.success(action === "HIDE" ? "মন্তব্য স্থায়ীভাবে লুকানো হয়েছে" : "রিপোর্ট খারিজ, মন্তব্য ফিরে এসেছে");
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি");
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void reload()} />;
  if (!data) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="রিপোর্টকৃত মন্তব্য"
        description="নীতিতে নির্ধারিত সংখ্যক রিপোর্ট হলে মন্তব্য আপনাআপনি লুকিয়ে যায়। এখানে চূড়ান্ত সিদ্ধান্ত নিন: খারিজ করলে মন্তব্য ফিরে আসে, লুকালে স্থায়ীভাবে লুকানো থাকে।"
      />
      <div className="space-y-3 text-sm">
        {data.items.length === 0 ? <p>কোনো খোলা রিপোর্ট নেই।</p> : null}
        {data.items.map((c) => (
          <div key={c.id} className="space-y-2 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">
                {c.authorName} <span className="opacity-70">({c.authorRole === "DOCTOR" ? "ডাক্তার" : "গ্রাহক"})</span> · {fmt(c.createdAt)}
              </p>
              <div className="flex items-center gap-2">
                <StatusBadge map={COMMENT_STATUS} value={c.status} />
                <span className="text-red-600">{c.openReports.toLocaleString("bn-BD")}টি রিপোর্ট</span>
              </div>
            </div>
            <p className="whitespace-pre-wrap">{c.body}</p>
            {c.reasons.length ? <p className="opacity-80">কারণ: {c.reasons.join(" · ")}</p> : null}
            <p className="opacity-80">
              প্রশ্ন: {c.questionSymptoms ?? "—"} ·{" "}
              <Link href={`/admin/free-zone/questions/${c.requestId}`} className={`text-[#ff6c2f] hover:underline ${pointer}`}>প্রশ্ন দেখুন</Link>
            </p>
            <div className="flex gap-2">
              <AdminActionButton variant="danger" className={pointer} onClick={() => void act(c.id, "HIDE")}>স্থায়ীভাবে লুকান</AdminActionButton>
              <AdminActionButton variant="secondary" className={pointer} onClick={() => void act(c.id, "DISMISS")}>রিপোর্ট খারিজ</AdminActionButton>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
