import type { Metadata } from "next";

import { SemenDashboardPanel } from "@/components/portal/semen/SemenDashboardPanel";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "Semen company portal" };

export default function PortalSemenPage() {
  return (
    <SemenPageFrame permission="dashboard.view">
      <SemenDashboardPanel />
    </SemenPageFrame>
  );
}
