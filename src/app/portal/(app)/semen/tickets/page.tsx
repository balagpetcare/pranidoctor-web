import type { Metadata } from "next";

import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";
import { SemenTicketsPanel } from "@/components/portal/semen/SemenTicketsPanel";

export const metadata: Metadata = { title: "Support tickets · Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="support.ticket.view">
      <SemenTicketsPanel />
    </SemenPageFrame>
  );
}
