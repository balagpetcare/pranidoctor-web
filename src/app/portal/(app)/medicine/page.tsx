"use client";

import { UsageView } from "@/components/portal/UsageView";

export default function PortalMedicinePage() {
  return (
    <UsageView
      endpoint="medicine/usage"
      titleKey="portal.usage.title"
      dimensions={[
        { value: "month", labelKey: "portal.usage.dim.month" },
        { value: "brand", labelKey: "portal.usage.dim.brand" },
        { value: "upazila", labelKey: "portal.usage.dim.upazila" },
        { value: "species", labelKey: "portal.usage.dim.species" },
      ]}
    />
  );
}
