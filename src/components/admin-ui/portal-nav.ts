import { Activity, Beaker, ClipboardList, FileCheck, LayoutDashboard, Package, ShieldCheck, Ticket } from "lucide-react";
import type { ShellNavGroup, ShellNavItem } from "./shell-nav";

export type PortalOrganizationType = "MEDICINE_COMPANY" | "SEMEN_COMPANY" | "REGULATOR" | "GOVT_AUTHORITY";
const item = (href: string, titleEn: string, icon: ShellNavItem["icon"]): ShellNavItem => ({ href, titleEn, labelBn: titleEn, icon });
export function getPortalNavGroups(type: PortalOrganizationType): ShellNavGroup[] {
  const dashboard = item("/portal", "Dashboard", LayoutDashboard);
  const byType: Record<PortalOrganizationType, ShellNavItem[]> = {
    MEDICINE_COMPANY: [item("/portal/medicine", "Medicine usage", Activity), item("/portal/medicine/products", "Medicine catalogue", Package), item("/portal/medicine/reports", "Quality reports", FileCheck)],
    SEMEN_COMPANY: [item("/portal/semen", "Semen usage", Activity), item("/portal/semen/catalog", "Semen catalogue", Beaker), item("/portal/semen/tickets", "Support tickets", Ticket)],
    REGULATOR: [item("/portal/council/registry", "Doctor registry", ClipboardList), item("/portal/council/cases", "Council cases", FileCheck)],
    GOVT_AUTHORITY: [item("/portal/authority/disease-surveillance", "Disease surveillance", ShieldCheck)],
  };
  return [{ id: "portal-workspace", labelEn: "Workspace", labelBn: "Workspace", titleEn: "Portal workspace", icon: LayoutDashboard, children: [dashboard, ...byType[type]] }];
}
