"use client";

import { CheckCircle2, Clock, Flag, ShoppingBasket } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { haatApi } from "@/lib/admin/haat-api";

import { useHaatLoad, useHaatText } from "./haat-shared";

export function HaatOverview() {
  const { pick, n, money, label, area, date } = useHaatText();
  const { data, error, reload } = useHaatLoad(useCallback(() => haatApi.listings({ status: "PENDING", pageSize: 10 }), []));
  const LIST = "/admin/haat/listings";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={pick("হাট", "Haat")}
        description={pick("ব্যবহারকারীদের বিক্রির বিজ্ঞাপন দেখা ও অনুমোদন", "Review and approve what users put up for sale")}
        actions={<AdminActionButton href={`${LIST}?status=PENDING`}>{pick("অনুমোদন করুন", "Review ads")}</AdminActionButton>}
      />
      {error ? <AdminErrorState message={error} onRetry={() => void reload()} /> : null}
      {!data ? (
        error ? null : <AdminLoadingState />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard title={pick("অনুমোদনের অপেক্ষায়", "Waiting for approval")} value={n(data.counts.pending)} tone="yellow" icon={Clock} href={`${LIST}?status=PENDING`} />
            <AdminStatCard title={pick("চালু বিজ্ঞাপন", "Live ads")} value={n(data.counts.active)} tone="green" icon={ShoppingBasket} href={`${LIST}?status=ACTIVE`} />
            <AdminStatCard title={pick("বিক্রি হয়েছে", "Sold")} value={n(data.counts.sold)} tone="blue" icon={CheckCircle2} href={`${LIST}?status=SOLD`} />
            <AdminStatCard title={pick("খোলা রিপোর্ট", "Open reports")} value={n(data.counts.reports)} tone="red" icon={Flag} href="/admin/haat/reports" />
          </div>
          {data.listings.length === 0 ? (
            <AdminEmptyState title={pick("অপেক্ষায় কোনো বিজ্ঞাপন নেই", "Nothing is waiting")} description={pick("নতুন বিজ্ঞাপন এলে এখানে দেখা যাবে।", "New ads will appear here.")} />
          ) : (
            <AdminCard flush title={pick("আগে এসেছে, আগে দেখুন", "Oldest first")}>
              <AdminTable
                headers={[pick("বিজ্ঞাপন", "Ad"), pick("বিভাগ", "Category"), pick("এলাকা", "Area"), pick("দাম", "Price"), pick("পাঠানো হয়েছে", "Sent")]}
                rows={data.listings.map((row) => [
                  <Link key="t" href={`${LIST}/${row.id}`} className="font-semibold text-[var(--pd-admin-primary)] hover:underline">{row.title}</Link>,
                  label(row.category),
                  area(row.area) || "—",
                  row.priceBdt === null ? "—" : money(row.priceBdt),
                  date(row.updatedAt, true),
                ])}
              />
            </AdminCard>
          )}
        </>
      )}
    </div>
  );
}
