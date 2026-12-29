import type { Metadata } from "next";

import { SemenMembersPanel } from "@/components/portal/semen/SemenMembersPanel";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "Members · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="dashboard.view">
      <SemenMembersPanel />
    </SemenPageFrame>
  );
}
