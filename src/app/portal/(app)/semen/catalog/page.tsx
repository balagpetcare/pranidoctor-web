import type { Metadata } from "next";

import { SemenCatalogPanel } from "@/components/portal/semen/SemenCatalogPanel";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "Semen catalogue · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="dashboard.view">
      <SemenCatalogPanel />
    </SemenPageFrame>
  );
}
