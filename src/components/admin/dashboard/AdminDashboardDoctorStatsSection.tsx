"use client";

import Link from "next/link";

import type { AdminDashboardDoctorStats } from "@/lib/admin/dashboard/dashboard-types";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export type AdminDashboardDoctorStatsSectionProps = {
  doctorStats: AdminDashboardDoctorStats | undefined;
  totalFromKpi: number;
};

export function AdminDashboardDoctorStatsSection({
  doctorStats,
  totalFromKpi,
}: AdminDashboardDoctorStatsSectionProps) {
  const { t, n } = useAdminI18n();
  const stats = doctorStats ?? {
    total: totalFromKpi,
    active: 0,
    pendingVerification: 0,
    suspended: 0,
    rejected: 0,
  };

  const activePct = stats.total > 0 ? Math.round((stats.active / stats.total) * 100) : 0;

  return (
    <section aria-labelledby="dash-doctor-heading" className="pd-stack">
      <AdminCard
        id="dash-doctor-heading"
        title={t("doc.title")}
        action={
          <Link href="/admin/doctors" className="pd-btn-soft">
            {t("doc.all")}
          </Link>
        }
      >
        <div className="pd-grid-stats">
          <AdminStatCard title={t("doc.total")} value={n(stats.total)} description={t("doc.totalHint")} tone="orange" />
          <AdminStatCard
            title={t("doc.active")}
            value={n(stats.active)}
            description={t("doc.activeHint", { p: n(activePct) })}
            tone="green"
          />
          <AdminStatCard
            title={t("doc.pending")}
            value={n(stats.pendingVerification)}
            description={t("doc.pendingHint")}
            tone="yellow"
            href="/admin/partner-verifications?role=DOCTOR"
          />
          <AdminStatCard
            title={t("doc.blocked")}
            value={n(stats.suspended + stats.rejected)}
            description={t("doc.blockedHint", { s: n(stats.suspended), r: n(stats.rejected) })}
            tone="red"
          />
        </div>
      </AdminCard>

      <AdminCard
        title={t("doc.quick")}
        subtitle={t("doc.quickDesc")}
        action={
          <Link href="/admin/partner-verifications?role=DOCTOR" className="pd-btn-soft">
            {t("doc.verify")}
          </Link>
        }
      >
        <ul className="pd-list">
          <li>
            <span>{t("doc.active")}</span>
            <AdminBadge variant="success">{n(stats.active)}</AdminBadge>
          </li>
          <li>
            <span>{t("doc.pending")}</span>
            <AdminBadge variant="warning">{n(stats.pendingVerification)}</AdminBadge>
          </li>
          <li>
            <span>{t("doc.suspended")}</span>
            <AdminBadge variant="neutral">{n(stats.suspended)}</AdminBadge>
          </li>
          <li>
            <span>{t("doc.rejected")}</span>
            <AdminBadge variant="danger">{n(stats.rejected)}</AdminBadge>
          </li>
        </ul>
      </AdminCard>
    </section>
  );
}
