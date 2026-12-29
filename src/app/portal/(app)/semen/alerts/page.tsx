import type { Metadata } from "next";

import { SemenAlertsPanel } from "@/components/portal/semen/SemenAlertsPanel";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "Alerts · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.alerts.view">
      <SemenAlertsPanel />
    </SemenPageFrame>
  );
}
