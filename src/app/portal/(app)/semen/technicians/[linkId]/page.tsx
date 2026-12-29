import type { Metadata } from "next";

import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";
import { SemenTechnicianWorkspace } from "@/components/portal/semen/SemenTechnicianWorkspace";

export const metadata: Metadata = { title: "Technician · Semen portal" };

export default async function Page({ params }: Readonly<{ params: Promise<{ linkId: string }> }>) {
  const { linkId } = await params;
  return (
    <SemenPageFrame permission="semen.technicians.view">
      <SemenTechnicianWorkspace linkId={linkId} />
    </SemenPageFrame>
  );
}
