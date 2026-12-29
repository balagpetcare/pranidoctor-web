import type { Metadata } from "next";

import { BullDossierEditor } from "@/components/portal/semen/BullDossierEditor";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "Bull dossier · Semen portal" };

export default async function Page({ params }: Readonly<{ params: Promise<{ bullId: string }> }>) {
  const { bullId } = await params;

  return (
    <SemenPageFrame permission="semen.bulls.view">
      <BullDossierEditor bullId={bullId} />
    </SemenPageFrame>
  );
}
