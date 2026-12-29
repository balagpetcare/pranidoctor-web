import type { Metadata } from "next";

import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";
import { SemenTechnicianRequests } from "@/components/portal/semen/SemenTechnicianRequests";

export const metadata: Metadata = { title: "Technician requests · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.technicians.view">
      <SemenTechnicianRequests />
    </SemenPageFrame>
  );
}
