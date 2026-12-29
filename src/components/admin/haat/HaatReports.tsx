"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { haatApi, type HaatReport } from "@/lib/admin/haat-api";

import { HaatStatusBadge, useHaatAction, useHaatLoad, useHaatText } from "./haat-shared";

export function HaatReports() {
  const { pick, date } = useHaatText();
  const [all, setAll] = useState(false);
  const { data, error, reload } = useHaatLoad(useCallback(() => haatApi.reports(all ? undefined : "OPEN"), [all]));
  const { busy, run } = useHaatAction();

  const settle = async (r: HaatReport, status: "ACTIONED" | "DISMISSED") => {
    await run(() => haatApi.settleReport(r.id, status), pick("রিপোর্ট নিষ্পত্তি হয়েছে", "Report settled"));
    await reload();
  };
  const stop = async (r: HaatReport) => {
    const why = await adminPrompt(pick("বিক্রেতার সব চালু বিজ্ঞাপন স্থগিত হবে। কারণ লিখুন, বিক্রেতা দেখবেন।", "All live ads of this seller will be suspended. Write a reason; the seller will see it."));
    if (!why?.trim()) return;
    if (await run(() => haatApi.setSellerBan(r.listing.sellerId, true, why.trim()), pick("বিক্রেতার হাট বন্ধ হয়েছে", "Seller stopped"))) await settle(r, "ACTIONED");
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={pick("হাটের রিপোর্ট", "Haat reports")}
        description={pick("ব্যবহারকারীরা যেসব বিজ্ঞাপন নিয়ে অভিযোগ করেছেন", "Ads that users have complained about")}
        actions={<AdminActionButton variant="secondary" onClick={() => setAll((v) => !v)}>{all ? pick("শুধু খোলা দেখুন", "Open only") : pick("সব দেখুন", "Show all")}</AdminActionButton>}
      />
      {error ? <AdminErrorState message={error} onRetry={() => void reload()} /> : null}
      {!data ? (
        error ? null : <AdminLoadingState />
      ) : data.length === 0 ? (
        <AdminEmptyState title={pick("কোনো রিপোর্ট নেই", "No reports")} />
      ) : (
        data.map((r) => (
          <AdminCard
            key={r.id}
            title={<Link className="hover:underline" href={`/admin/haat/listings/${r.listing.id}`}>{r.listing.title}</Link>}
            subtitle={`${pick("বিক্রেতা", "Seller")}: ${r.listing.sellerName ?? "—"} • ${pick("জানিয়েছেন", "Reported by")}: ${r.reporterName ?? "—"} • ${date(r.createdAt, true)}`}
            action={<HaatStatusBadge status={r.listing.status} />}
          >
            <div className="space-y-4 text-sm">
              <p className="font-medium">{r.reason}</p>
              {r.messages.length > 0 ? (
                <details>
                  <summary className="cursor-pointer text-[var(--pd-admin-muted)]">{pick("দুজনের বার্তা দেখুন", "Show their messages")}</summary>
                  <ul className="mt-2 space-y-2">
                    {r.messages.map((m) => (
                      <li key={m.id}>
                        <span className="font-semibold">{m.senderId === r.reporterId ? pick("ক্রেতা", "Buyer") : pick("বিক্রেতা", "Seller")}: </span>
                        {m.body}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
              {r.status === "OPEN" ? (
                <div className="flex flex-wrap gap-2">
                  <AdminActionButton disabled={busy} onClick={() => void settle(r, "ACTIONED")}>{pick("ব্যবস্থা নেওয়া হয়েছে", "Action taken")}</AdminActionButton>
                  <AdminActionButton variant="secondary" disabled={busy} onClick={() => void settle(r, "DISMISSED")}>{pick("সমস্যা নেই", "No problem found")}</AdminActionButton>
                  {r.listing.sellerBanned ? null : <AdminActionButton variant="danger" disabled={busy} onClick={() => void stop(r)}>{pick("বিক্রেতার হাট বন্ধ করুন", "Stop this seller")}</AdminActionButton>}
                </div>
              ) : (
                <AdminBadge variant={r.status === "DISMISSED" ? "neutral" : "success"}>{r.status === "DISMISSED" ? pick("সমস্যা পাওয়া যায়নি", "No problem found") : pick("ব্যবস্থা নেওয়া হয়েছে", "Action taken")}</AdminBadge>
              )}
            </div>
          </AdminCard>
        ))
      )}
    </div>
  );
}
