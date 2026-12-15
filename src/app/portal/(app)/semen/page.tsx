"use client";

import { UsageView } from "@/components/portal/UsageView";

export default function PortalSemenPage() {
  return <UsageView endpoint="semen/usage" title="Semen usage" withPregnancy dimensions={[{ value: "month", label: "Month" }, { value: "bull", label: "Bull" }, { value: "upazila", label: "Upazila" }, { value: "breed", label: "Breed" }]} />;
}
