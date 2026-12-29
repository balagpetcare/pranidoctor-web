import type { Metadata } from "next";

import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";
import { SemenUsagePanel } from "@/components/portal/semen/SemenUsagePanel";

export const metadata: Metadata = { title: "Usage · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.usage.view">
      <SemenUsagePanel />
    </SemenPageFrame>
  );
}
