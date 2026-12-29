import {
  Activity,
  AlertTriangle,
  Beaker,
  ClipboardList,
  FileCheck,
  FlaskConical,
  LayoutDashboard,
  Layers,
  Package,
  ShieldCheck,
  Ticket,
  UserCog,
  Users,
} from "lucide-react";

import type { AdminMessageKey } from "@/lib/admin-i18n/messages";

import type { ShellNavGroup, ShellNavItem } from "./shell-nav";

export type PortalOrganizationType = "MEDICINE_COMPANY" | "SEMEN_COMPANY" | "REGULATOR" | "GOVT_AUTHORITY";

type PortalNavItem = { href: string; titleKey: AdminMessageKey; icon: ShellNavItem["icon"]; permission?: string };

/**
 * One dropdown in the portal sidebar. A group with a single item renders as a plain link (the shell flattens it), so
 * a section that holds one page does not need an expander nobody would open.
 */
type PortalNavGroup = { id: string; labelKey: AdminMessageKey; icon: ShellNavItem["icon"]; items: PortalNavItem[] };

/**
 * Labels arrive already translated, so both slots carry the same string: the sidebar shell picks `labelBn` for
 * Bengali and `titleEn` for English, and doing the translation here keeps the shell untouched.
 */
function toNavItem({ href, titleKey, icon, permission }: PortalNavItem, t: (key: AdminMessageKey) => string): ShellNavItem {
  const label = t(titleKey);
  return { href, titleEn: label, labelBn: label, icon, ...(permission ? { permission } : {}) };
}

function toNavGroup(group: PortalNavGroup, t: (key: AdminMessageKey) => string): ShellNavGroup {
  const label = t(group.labelKey);
  return {
    id: group.id,
    labelEn: label,
    labelBn: label,
    titleEn: label,
    icon: group.icon,
    children: group.items.map((item) => toNavItem(item, t)),
  };
}

const dashboard: PortalNavItem = { href: "/portal", titleKey: "portal.nav.dashboard", icon: LayoutDashboard };

/**
 * The portal menu, grouped by what the work is rather than by which page was written first: production, the field
 * team, oversight of what is waiting on someone else, and administration. `permissions` narrows the menu to what the
 * signed-in member may open; omit it to list every section.
 */
export function getPortalNavGroups(
  type: PortalOrganizationType,
  t: (key: AdminMessageKey) => string,
  permissions?: readonly string[],
): ShellNavGroup[] {
  const groupsByType: Record<PortalOrganizationType, PortalNavGroup[]> = {
    MEDICINE_COMPANY: [
      { id: "portal-workspace", labelKey: "portal.nav.workspace", icon: LayoutDashboard, items: [dashboard] },
      {
        id: "portal-medicine",
        labelKey: "portal.nav.groupMedicine",
        icon: Package,
        items: [
          { href: "/portal/medicine", titleKey: "portal.nav.medicineUsage", icon: Activity },
          { href: "/portal/medicine/products", titleKey: "portal.nav.medicineCatalogue", icon: Package },
          { href: "/portal/medicine/reports", titleKey: "portal.nav.qualityReports", icon: FileCheck },
        ],
      },
    ],
    SEMEN_COMPANY: [
      { id: "portal-workspace", labelKey: "portal.nav.workspace", icon: LayoutDashboard, items: [dashboard] },
      {
        id: "portal-production",
        labelKey: "portal.nav.groupProduction",
        icon: FlaskConical,
        items: [
          { href: "/portal/semen", titleKey: "portal.nav.overview", icon: Activity, permission: "dashboard.view" },
          { href: "/portal/semen/bulls", titleKey: "portal.nav.bulls", icon: Beaker, permission: "semen.bulls.view" },
          {
            href: "/portal/semen/bulls/control",
            titleKey: "portal.nav.bullControl",
            icon: Layers,
            permission: "semen.bulls.view",
          },
          {
            href: "/portal/semen/batches",
            titleKey: "portal.nav.batches",
            icon: FlaskConical,
            permission: "semen.batches.manage",
          },
          { href: "/portal/semen/stock", titleKey: "portal.nav.centralStock", icon: Package, permission: "semen.stock.view" },
          { href: "/portal/semen/catalog", titleKey: "portal.nav.semenCatalogue", icon: Beaker },
        ],
      },
      {
        id: "portal-field",
        labelKey: "portal.nav.groupField",
        icon: Users,
        items: [
          { href: "/portal/semen/technicians", titleKey: "portal.nav.technicians", icon: Users, permission: "semen.technicians.view" },
          {
            href: "/portal/semen/technicians/holdings",
            titleKey: "portal.nav.technicianHoldings",
            icon: Package,
            permission: "semen.technicians.view",
          },
          {
            href: "/portal/semen/technicians/requests",
            titleKey: "portal.nav.technicianRequests",
            icon: ClipboardList,
            permission: "semen.technicians.view",
          },
          { href: "/portal/semen/usage", titleKey: "portal.nav.usage", icon: Activity, permission: "semen.usage.view" },
        ],
      },
      {
        id: "portal-oversight",
        labelKey: "portal.nav.groupOversight",
        icon: AlertTriangle,
        items: [
          { href: "/portal/semen/alerts", titleKey: "portal.nav.alerts", icon: AlertTriangle, permission: "semen.alerts.view" },
          { href: "/portal/semen/changes", titleKey: "portal.nav.myRequests", icon: ClipboardList, permission: "semen.bulls.view" },
          { href: "/portal/semen/reports", titleKey: "portal.nav.reports", icon: FileCheck, permission: "usage.export" },
        ],
      },
      {
        id: "portal-administration",
        labelKey: "portal.nav.groupAdministration",
        icon: UserCog,
        items: [
          { href: "/portal/semen/members", titleKey: "portal.nav.members", icon: UserCog, permission: "dashboard.view" },
          { href: "/portal/semen/tickets", titleKey: "portal.nav.supportTickets", icon: Ticket },
        ],
      },
    ],
    REGULATOR: [
      { id: "portal-workspace", labelKey: "portal.nav.workspace", icon: LayoutDashboard, items: [dashboard] },
      {
        id: "portal-council",
        labelKey: "portal.nav.groupCouncil",
        icon: ClipboardList,
        items: [
          { href: "/portal/council/registry", titleKey: "portal.nav.doctorRegistry", icon: ClipboardList },
          { href: "/portal/council/cases", titleKey: "portal.nav.councilCases", icon: FileCheck },
        ],
      },
    ],
    GOVT_AUTHORITY: [
      { id: "portal-workspace", labelKey: "portal.nav.workspace", icon: LayoutDashboard, items: [dashboard] },
      {
        id: "portal-authority",
        labelKey: "portal.nav.diseaseSurveillance",
        icon: ShieldCheck,
        items: [{ href: "/portal/authority/disease-surveillance", titleKey: "portal.nav.diseaseSurveillance", icon: ShieldCheck }],
      },
    ],
  };

  const allowed = (entry: PortalNavItem) => !permissions || !entry.permission || permissions.includes(entry.permission);

  return groupsByType[type]
    .map((group) => ({ ...group, items: group.items.filter(allowed) }))
    .filter((group) => group.items.length > 0)
    .map((group) => toNavGroup(group, t));
}
