import {
  Bell,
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

const nf = new Intl.NumberFormat("bn-BD");
const n = (v: number) => nf.format(v);

export type AdminDashboardKpiSectionProps = {
  data: AdminDashboardPageData;
};

/** Larkon KPI grid — every figure comes from `/api/admin/dashboard/page-data`. */
export function AdminDashboardKpiSection({ data }: AdminDashboardKpiSectionProps) {
  const { stats, unreadNotifications, operations } = data;

  const cards: AdminStatCardProps[] = [
    { title: "ডাক্তার", titleEn: "Doctors", value: n(stats.totalDoctors), description: "নিবন্ধিত প্রোফাইল", icon: Stethoscope, tone: "orange", href: "/admin/doctors" },
    { title: "এআই টেকনিশিয়ান", titleEn: "AI Technicians", value: n(stats.totalAiTechnicians), description: "নিবন্ধিত প্রোফাইল", icon: Cpu, tone: "blue", href: "/admin/ai-technicians" },
    { title: "গ্রাহক", titleEn: "Clients", value: n(stats.totalCustomers), description: "কাস্টমার প্রোফাইল", icon: Users, tone: "purple", href: "/admin/customers" },
    { title: "সেবা অনুরোধ", titleEn: "Service Requests", value: n(stats.totalServiceRequests), description: "সব স্ট্যাটাস", icon: ClipboardList, tone: "cyan", href: "/admin/service-requests" },
    {
      title: "অপারেশন",
      titleEn: "Operations",
      value: n(stats.pendingRequests),
      description: operations ? `চলমান পাইপলাইন · জরুরি ${n(operations.emergencyOpen)}` : "চলমান পাইপলাইন",
      icon: operations && operations.emergencyOpen > 0 ? Siren : Workflow,
      tone: operations && operations.emergencyOpen > 0 ? "red" : "yellow",
      href: "/admin/service-requests",
    },
    { title: "সম্পন্ন সেবা", titleEn: "Completed", value: n(stats.completedServiceRequests), description: "সম্পন্ন অনুরোধ", icon: CheckCircle, tone: "green", href: "/admin/service-requests" },
    { title: "ক্লিনিক্যাল রেকর্ড", titleEn: "Clinical Records", value: n(stats.completedTreatments), description: "ফাইনালাইজড কেস", icon: FileText, tone: "blue", href: "/admin/cases" },
    { title: "পরিশোধিত আয়", titleEn: "Revenue", value: stats.paidRevenueDisplay, description: `মোট ইস্যু: ${stats.totalRevenueDisplay}`, icon: Wallet2, tone: "orange", href: "/admin/billing" },
  ];

  return (
    <section aria-label="KPI" className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <AdminStatCard key={card.title} {...card} />
        ))}
      </div>
      <AdminStatCard
        title="অপঠিত নোটিফিকেশন"
        titleEn="Notifications"
        value={n(unreadNotifications)}
        description="আপনার অ্যাকাউন্ট — দেখতে ক্লিক করুন"
        icon={Bell}
        tone={unreadNotifications > 0 ? "red" : "green"}
        href="/admin/notifications"
        className="sm:max-w-md"
      />
    </section>
  );
}
