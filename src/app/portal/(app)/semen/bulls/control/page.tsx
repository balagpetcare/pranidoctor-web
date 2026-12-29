import type { Metadata } from "next";

import { SemenBullControl } from "@/components/portal/semen/SemenBullControl";
import { SemenPageFrame } from "@/components/portal/semen/SemenPageFrame";

export const metadata: Metadata = { title: "Bull control — Semen portal" };

export default function Page() {
  return (
    <SemenPageFrame permission="semen.bulls.view">
      <SemenBullControl />
    </SemenPageFrame>
  );
}
