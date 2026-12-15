"use client";

import { UsageView } from "@/components/portal/UsageView";

export default function PortalMedicinePage() {
  return (
    <UsageView
      endpoint="medicine/usage"
      title="Medicine usage"
      dimensions={[
        { value: "month", label: "Month" },
        { value: "brand", label: "Brand" },
        { value: "upazila", label: "Upazila" },
        { value: "species", label: "Species" },
      ]}
    />
  );
}
