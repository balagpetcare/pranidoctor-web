"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Review = { id: string; doctorName: string; rating: number; comment: string | null; status: string; createdAt: string };

const btn = "rounded-lg border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-600";

export function FreeZoneReviews() {
  const [tab, setTab] = useState<"APPROVED" | "HIDDEN">("APPROVED");
  const [items, setItems] = useState<Review[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const r = await readAdminJson<{ items: Review[] }>(await adminFetch(`/api/admin/free-zone-reviews?status=${tab}`));
      setItems(r.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "লোড করা যায়নি");
    }
  }, [tab]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(id: string, status: "APPROVED" | "HIDDEN") {
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/free-zone-reviews/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }),
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "সংরক্ষণ করা যায়নি");
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!items) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6">
      <AdminPageHeader title="ফ্রি জোন রিভিউ" description="অনুপযুক্ত রিভিউ লুকালে তা ডাক্তারের পাবলিক গড় রেটিং থেকে বাদ যায়।" />
      <div className="flex gap-2">
        <button className={btn} onClick={() => setTab("APPROVED")} disabled={tab === "APPROVED"}>প্রদর্শিত</button>
        <button className={btn} onClick={() => setTab("HIDDEN")} disabled={tab === "HIDDEN"}>লুকানো</button>
      </div>
      <AdminFormSection title={tab === "APPROVED" ? "প্রদর্শিত রিভিউ" : "লুকানো রিভিউ"}>
        <div className="space-y-2 text-sm">
          {items.length === 0 ? <p>কোনো রিভিউ নেই।</p> : null}
          {items.map((r) => (
            <div key={r.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-zinc-200 p-2 dark:border-zinc-700">
              <div>
                <p>{r.doctorName} · {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</p>
                <p className="opacity-80">{r.comment ?? "(মন্তব্য নেই)"}</p>
              </div>
              {tab === "APPROVED" ? (
                <button className={btn} onClick={() => void setStatus(r.id, "HIDDEN")}>লুকান</button>
              ) : (
                <button className={btn} onClick={() => void setStatus(r.id, "APPROVED")}>আবার দেখান</button>
              )}
            </div>
          ))}
        </div>
      </AdminFormSection>
    </div>
  );
}
