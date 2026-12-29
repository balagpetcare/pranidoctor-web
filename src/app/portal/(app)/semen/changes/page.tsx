import type { Metadata } from "next";

import { SemenChangesPanel } from "@/components/portal/semen/SemenChangesPanel";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "My requests · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.bulls.view">
      <SemenChangesPanel />
    </SemenPageFrame>
  );
}
