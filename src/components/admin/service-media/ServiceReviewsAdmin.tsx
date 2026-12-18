"use client";

import { adminToast as toast } from "@/lib/admin/toast";
import { useCallback, useEffect, useState } from "react";

import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { cn } from "@/lib/cn";

type Status = "APPROVED" | "HIDDEN";
type Row = {
  id: string;
  rating: number;
  tags: string[];
  comment: string | null;
  reply: string | null;
  status: Status;
  createdAt: string;
  customerName: string;
  serviceTitle: string;
  providerName: string;
};

const TABS: [Status, string][] = [
  ["APPROVED", "প্রকাশিত"],
  ["HIDDEN", "লুকানো"],
];

export function ServiceReviewsAdmin() {
  const [tab, setTab] = useState<Status>("APPROVED");
  const [data, setData] = useState<{ rows: Row[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const setMsg = (m: string | null) => { if (m) toast.error(m); };
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await readAdminJson(await adminFetch(`/api/admin/service-reviews?status=${tab}&limit=50`)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [tab]);
  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(id: string, status: Status) {
    setBusy(true);
    setMsg(null);
    try {
      await readAdminJson(
        await adminFetch(`/api/admin/service-reviews/${id}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }),
      );
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "কাজটি সম্পন্ন হয়নি");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="সেবার রিভিউ ও রেটিং"
        description="অনুপযুক্ত রিভিউ লুকিয়ে ফেললে গড় রেটিং নতুন করে হিসাব হয়।"
      />
      <div className="flex gap-2">
        {TABS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium ring-1",
              tab === k ? "bg-emerald-600 text-white ring-emerald-700" : "bg-zinc-100 ring-zinc-200 dark:bg-zinc-800 dark:ring-zinc-700",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {error ? <AdminErrorState message={error} onRetry={() => void load()} /> : null}
      {!data && !error ? <AdminLoadingState message="লোড হচ্ছে…" /> : null}
      {data ? (
        <AdminFormSection title="রিভিউ তালিকা" description={`মোট ${data.total}`}>
          {data.rows.length === 0 ? (
            <AdminEmptyState title="কোনো রিভিউ নেই" description="এই অবস্থায় কিছু মেলেনি।" />
          ) : (
            <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {data.rows.map((r) => (
                <li key={r.id} className="space-y-1 py-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium">
                      {r.serviceTitle} <span className="text-xs font-normal text-zinc-500">· {r.providerName}</span>
                    </p>
                    <span className="text-amber-500" aria-label={`${r.rating} তারা`}>
                      {"★".repeat(r.rating)}
                      <span className="text-zinc-300">{"★".repeat(5 - r.rating)}</span>
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">
                    {r.customerName} · {new Date(r.createdAt).toLocaleDateString("bn-BD")}
                  </p>
                  {r.comment ? <p>{r.comment}</p> : null}
                  {r.reply ? <p className="text-xs text-zinc-500">সেবাদাতার উত্তর: {r.reply}</p> : null}
                  <button
                    type="button"
                    disabled={busy}
                    className={cn(
                      "rounded-md px-3 py-1 text-xs font-medium text-white disabled:opacity-50",
                      r.status === "APPROVED" ? "bg-red-600" : "bg-emerald-600",
                    )}
                    onClick={() => void setStatus(r.id, r.status === "APPROVED" ? "HIDDEN" : "APPROVED")}
                  >
                    {r.status === "APPROVED" ? "লুকান" : "আবার প্রকাশ করুন"}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </AdminFormSection>
      ) : null}
    </div>
  );
}
