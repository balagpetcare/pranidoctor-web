"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { BarChart3, Bell, ClipboardList, MapPin, Plus, Stethoscope, Wallet2 } from "lucide-react";

import { AdminCard } from "@/components/admin-ui/AdminCard";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";

type Action = { href: string; icon: LucideIcon; title: AdminMessageKey; sub: AdminMessageKey };

const ACTIONS: readonly Action[] = [
  { href: "/admin/service-requests", icon: ClipboardList, title: "qa.requests", sub: "qa.requestsSub" },
  { href: "/admin/partner-verifications", icon: Plus, title: "qa.verify", sub: "qa.verifySub" },
  { href: "/admin/doctors", icon: Stethoscope, title: "qa.doctors", sub: "qa.doctorsSub" },
  { href: "/admin/areas/new", icon: MapPin, title: "qa.area", sub: "qa.areaSub" },
  { href: "/admin/billing", icon: Wallet2, title: "qa.billing", sub: "qa.billingSub" },
  { href: "/admin/notifications", icon: Bell, title: "qa.notifications", sub: "qa.notificationsSub" },
  { href: "/admin/analytics", icon: BarChart3, title: "qa.analytics", sub: "qa.analyticsSub" },
  { href: "/admin/reports", icon: ClipboardList, title: "qa.records", sub: "qa.recordsSub" },
];

export function AdminDashboardQuickActionsSection() {
  const { t } = useAdminI18n();
  return (
    <AdminCard id="dash-quick-heading" title={t("qa.title")}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {ACTIONS.map(({ href, icon: Icon, title, sub }) => (
          <Link key={href + title} href={href} className="pd-quick">
            <span className="pd-quick-icon" aria-hidden>
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <p className="pd-quick-title">{t(title)}</p>
              <p className="pd-quick-sub">{t(sub)}</p>
            </span>
          </Link>
        ))}
      </div>
    </AdminCard>
  );
}
