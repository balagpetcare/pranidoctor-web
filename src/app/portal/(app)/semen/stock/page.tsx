import type { Metadata } from "next";

import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";
import { SemenStockPanel } from "@/components/portal/semen/SemenStockPanel";

export const metadata: Metadata = { title: "Central stock · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.stock.view">
      <SemenStockPanel />
    </SemenPageFrame>
  );
}
