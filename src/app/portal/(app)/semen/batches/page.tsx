import type { Metadata } from "next";

import { SemenBatchesPanel } from "@/components/portal/semen/SemenBatchesPanel";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "Batches · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.batches.manage">
      <SemenBatchesPanel />
    </SemenPageFrame>
  );
}
