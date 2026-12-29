"use client";

import {
  CheckCircle,
  ClipboardList,
  Cpu,
  FileText,
  Siren,
  Stethoscope,
  Users,
  Wallet2,
  Workflow,
} from "lucide-react";

import { AdminStatCard, type AdminStatCardProps } from "@/components/admin-ui/AdminStatCard";
import type { AdminDashboardPageData } from "@/lib/admin/dashboard/dashboard-types";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export type AdminDashboardKpiSectionProps = {
  data: AdminDashboardPageData;
};

/** Larkon stat grid — every figure comes from `/api/admin/dashboard/page-data`. */
export function AdminDashboardKpiSection({ data }: AdminDashboardKpiSectionProps) {
  const { t, n, money } = useAdminI18n();
  const { stats, operations } = data;

  const emergency = operations?.emergencyOpen ?? 0;
  const paid = stats.paidRevenueBdt !== undefined ? money(stats.paidRevenueBdt) : stats.paidRevenueDisplay;
  const issued = stats.totalRevenueBdt !== undefined ? money(stats.totalRevenueBdt) : stats.totalRevenueDisplay;

  const cards: AdminStatCardProps[] = [
    { title: t("kpi.doctors"), value: n(stats.totalDoctors), description: t("kpi.doctorsHint"), icon: Stethoscope, tone: "orange", href: "/admin/doctors" },
    { title: t("kpi.ai"), value: n(stats.totalAiTechnicians), description: t("kpi.doctorsHint"), icon: Cpu, tone: "blue", href: "/admin/ai-technicians" },
    { title: t("kpi.customers"), value: n(stats.totalCustomers), description: t("kpi.customersHint"), icon: Users, tone: "purple", href: "/admin/customers" },
    { title: t("kpi.requests"), value: n(stats.totalServiceRequests), description: t("kpi.requestsHint"), icon: ClipboardList, tone: "cyan", href: "/admin/service-requests" },
    {
      title: t("kpi.operations"),
      value: n(stats.pendingRequests),
      description: emergency > 0 ? t("kpi.operationsEmergency", { n: n(emergency) }) : t("kpi.operationsHint"),
      icon: emergency > 0 ? Siren : Workflow,
      tone: emergency > 0 ? "red" : "yellow",
      href: "/admin/service-requests",
    },
    { title: t("kpi.completed"), value: n(stats.completedServiceRequests), description: t("kpi.completedHint"), icon: CheckCircle, tone: "green", href: "/admin/service-requests" },
    { title: t("kpi.clinical"), value: n(stats.completedTreatments), description: t("kpi.clinicalHint"), icon: FileText, tone: "blue", href: "/admin/service-requests" },
    { title: t("kpi.revenue"), value: paid, description: t("kpi.revenueHint", { v: issued }), icon: Wallet2, tone: "orange", href: "/admin/billing" },
  ];

  return (
    <section aria-label="KPI" className="pd-grid-stats">
      {cards.map((card) => (
        <AdminStatCard key={card.href + card.title} {...card} />
      ))}
    </section>
  );
}
