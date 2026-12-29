import type { Metadata } from "next";

import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";
import { SemenTechniciansPanel } from "@/components/portal/semen/SemenTechniciansPanel";

export const metadata: Metadata = { title: "Technicians · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.technicians.view">
      <SemenTechniciansPanel />
    </SemenPageFrame>
  );
}
