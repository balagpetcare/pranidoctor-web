"use client";

import type { AdminDashboardCharts, AdminDashboardTrends } from "@/lib/admin/dashboard/dashboard-types";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";

import { AdminBarChart, AdminDonutChart, type AdminChartSlice } from "./AdminChartPrimitives";
import { AdminTrendChart } from "./AdminTrendChart";

export type AdminDashboardChartsSectionProps = {
  charts: AdminDashboardCharts | undefined;
  trends?: AdminDashboardTrends;
};

export function AdminDashboardChartsSection({ charts, trends }: AdminDashboardChartsSectionProps) {
  const { t, n } = useAdminI18n();

  if (!charts) {
    return (
      <AdminCard title={t("chart.charts")}>
        <p className="text-sm text-[var(--pd-admin-muted)]">{t("chart.unavailable")}</p>
      </AdminCard>
    );
  }

  /** Slice labels arrive from the API; translate the known enum keys, keep anything else as sent. */
  const label = (prefix: "st" | "ty" | "team", s: AdminChartSlice): AdminChartSlice => {
    const key = `${prefix}.${s.key}` as AdminMessageKey;
    return { ...s, label: key in DICT_KEYS ? t(key) : s.label };
  };

  const byStatus = charts.serviceRequestsByStatus.map((s) => label("st", s));
  const byType = charts.serviceRequestsByType.map((s) => label("ty", s));
  const team = charts.teamComposition.map((s) => label("team", s));
  const statusTotal = byStatus.reduce((s, x) => s + x.value, 0);
  const teamTotal = team.reduce((s, x) => s + x.value, 0);

  return (
    <section aria-labelledby="dash-charts-heading" className="grid gap-6 lg:grid-cols-3">
      <h2 id="dash-charts-heading" className="sr-only">
        {t("chart.charts")}
      </h2>

      <AdminCard className="lg:col-span-2" title={t("chart.trendTitle")} subtitle={t("chart.trendDesc")}>
        <AdminTrendChart points={trends?.requestsDaily ?? []} />
      </AdminCard>

      <AdminCard title={t("chart.team")} subtitle={t("chart.teamDesc")}>
        <AdminDonutChart slices={team} centerLabel={t("chart.total")} centerValue={n(teamTotal)} />
      </AdminCard>

      <AdminCard title={t("chart.byStatus")} subtitle={t("chart.byStatusDesc")}>
        <AdminBarChart slices={byStatus} />
      </AdminCard>

      <AdminCard title={t("chart.byType")} subtitle={t("chart.byTypeDesc")}>
        <AdminBarChart slices={byType} />
      </AdminCard>

      <AdminCard title={t("chart.pipeline")} subtitle={t("chart.pipelineDesc", { n: n(statusTotal) })}>
        <AdminDonutChart
          slices={byStatus.filter((s) => s.value > 0)}
          centerLabel={t("chart.requestsLabel")}
          centerValue={n(statusTotal)}
        />
      </AdminCard>
    </section>
  );
}

const DICT_KEYS: Record<string, true> = {
  "st.PENDING": true,
  "st.ACCEPTED": true,
  "st.ASSIGNED": true,
  "st.IN_PROGRESS": true,
  "st.COMPLETED": true,
  "st.CANCELLED": true,
  "st.REJECTED": true,
  "ty.DOCTOR_HOME_VISIT": true,
  "ty.EMERGENCY_DOCTOR": true,
  "ty.AI_SERVICE": true,
  "ty.ONLINE_CONSULTATION_LATER": true,
  "team.doctors": true,
  "team.aiTechnicians": true,
  "team.customers": true,
};
