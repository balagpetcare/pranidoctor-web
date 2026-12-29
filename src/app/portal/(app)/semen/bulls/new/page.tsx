import type { Metadata } from "next";

import { BullDossierEditor } from "@/components/portal/semen/BullDossierEditor";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "New bull · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.bulls.edit">
      <BullDossierEditor />
    </SemenPageFrame>
  );
}
