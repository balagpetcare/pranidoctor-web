import type { Metadata } from "next";

import { SemenBullsPanel } from "@/components/portal/semen/SemenBullsPanel";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "Bulls · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.bulls.view">
      <SemenBullsPanel />
    </SemenPageFrame>
  );
}
