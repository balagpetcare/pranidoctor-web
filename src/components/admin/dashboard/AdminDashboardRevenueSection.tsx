"use client";

import Link from "next/link";

import type { AdminDashboardRevenue, AdminDashboardStats } from "@/lib/admin/dashboard/dashboard-types";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { AdminBarChart } from "./AdminChartPrimitives";

export type AdminDashboardRevenueSectionProps = {
  revenue: AdminDashboardRevenue | undefined;
  stats: AdminDashboardStats;
};

function fallbackRevenue(stats: AdminDashboardStats): AdminDashboardRevenue {
  return {
    totalBdt: stats.totalRevenueBdt ?? 0,
    paidBdt: stats.paidRevenueBdt ?? 0,
    unpaidBdt: stats.unpaidRevenueBdt ?? 0,
    totalDisplay: stats.totalRevenueDisplay,
    paidDisplay: stats.paidRevenueDisplay,
    unpaidDisplay: "—",
  };
}

export function AdminDashboardRevenueSection({ revenue, stats }: AdminDashboardRevenueSectionProps) {
  const { t, n, money } = useAdminI18n();
  const r = revenue ?? fallbackRevenue(stats);
  const paidPct = r.totalBdt > 0 ? Math.round((r.paidBdt / r.totalBdt) * 100) : 0;

  return (
    <section aria-labelledby="dash-revenue-heading" className="pd-stack">
      <AdminCard
        id="dash-revenue-heading"
        title={t("rev.title")}
        action={
          <Link href="/admin/billing" className="pd-btn-soft">
            {t("rev.list")}
          </Link>
        }
      >
        <div className="grid gap-6 md:grid-cols-3">
          <AdminStatCard title={t("rev.issued")} value={money(r.totalBdt)} description={t("rev.issuedHint")} tone="orange" />
          <AdminStatCard
            title={t("rev.paid")}
            value={money(r.paidBdt)}
            description={t("rev.paidHint", { p: n(paidPct) })}
            tone="green"
          />
          <AdminStatCard title={t("rev.due")} value={money(r.unpaidBdt)} description={t("rev.dueHint")} tone="yellow" />
        </div>
      </AdminCard>

      <AdminCard title={t("rev.split")} subtitle={t("rev.splitDesc")}>
        <AdminBarChart
          slices={[
            { key: "paid", label: t("rev.paid"), value: r.paidBdt, colorClass: "bg-[#22c55e]" },
            { key: "unpaid", label: t("rev.due"), value: r.unpaidBdt, colorClass: "bg-[#f9b931]" },
          ]}
        />
      </AdminCard>
    </section>
  );
}
