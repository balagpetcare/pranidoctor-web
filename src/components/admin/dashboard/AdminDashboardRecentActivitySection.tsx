"use client";

import Link from "next/link";

import type { AdminDashboardRecentRequestRow } from "@/lib/admin/dashboard/dashboard-types";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { serviceRequestStatusBadgeVariant } from "@/components/admin/service-requests/service-request-labels";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";

export type AdminDashboardRecentActivitySectionProps = {
  recentRequests: AdminDashboardRecentRequestRow[];
};

export function AdminDashboardRecentActivitySection({
  recentRequests,
}: AdminDashboardRecentActivitySectionProps) {
  const { t, lang } = useAdminI18n();
  const dateFmt = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "bn-BD", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  });

  return (
    <AdminCard
      id="dash-activity-heading"
      title={t("act.title")}
      flush
      action={
        <Link href="/admin/service-requests" className="pd-btn-soft">
          {t("dash.viewAll")}
        </Link>
      }
    >
      {recentRequests.length === 0 ? (
        <div className="pd-empty">
          <p className="pd-card-title">{t("act.emptyTitle")}</p>
          <p className="pd-card-sub">{t("act.emptyDesc")}</p>
          <Link href="/admin/service-requests" className="pd-btn-soft mt-4">
            {t("act.panel")}
          </Link>
        </div>
      ) : (
        <div className="pd-table-wrap">
          <table className="pd-table">
            <thead>
              <tr>
                <th>{t("act.request")}</th>
                <th>{t("act.customer")}</th>
                <th className="hidden sm:table-cell">{t("act.type")}</th>
                <th>{t("act.status")}</th>
                <th className="text-end">{t("act.time")}</th>
              </tr>
            </thead>
            <tbody>
              {recentRequests.map((row) => (
                <tr key={row.id}>
                  <td>
                    <Link href={`/admin/service-requests/${row.id}`} className="pd-link font-mono text-xs font-medium">
                      {row.id.slice(0, 8)}…
                    </Link>
                  </td>
                  <td className="max-w-[12rem] truncate">{row.customerDisplayName ?? "—"}</td>
                  <td className="hidden sm:table-cell">{t(`ty.${row.serviceType}` as AdminMessageKey)}</td>
                  <td>
                    <AdminBadge variant={serviceRequestStatusBadgeVariant(row.status)}>
                      {t(`st.${row.status}` as AdminMessageKey)}
                    </AdminBadge>
                  </td>
                  <td className="whitespace-nowrap text-end text-xs">{dateFmt.format(new Date(row.submittedAt))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminCard>
  );
}
