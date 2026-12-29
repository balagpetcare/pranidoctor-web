import type { Metadata } from "next";

import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";
import { SemenReportsPanel } from "@/components/portal/semen/SemenReportsPanel";

export const metadata: Metadata = { title: "Reports · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="usage.export">
      <SemenReportsPanel />
    </SemenPageFrame>
  );
}
