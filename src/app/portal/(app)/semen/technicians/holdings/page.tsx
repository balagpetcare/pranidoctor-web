import type { Metadata } from "next";

import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";
import { SemenTechnicianHoldings } from "@/components/portal/semen/SemenTechnicianHoldings";

export const metadata: Metadata = { title: "Technician holdings · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.technicians.view">
      <SemenTechnicianHoldings />
    </SemenPageFrame>
  );
}
