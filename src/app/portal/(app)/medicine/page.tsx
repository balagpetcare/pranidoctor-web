"use client";

import { UsageView } from "@/components/portal/UsageView";
import { usePortalLang } from "@/components/portal/usePortalLang";

export default function PortalMedicinePage() {
  const { t, lang } = usePortalLang();
  const bn = lang === "bn";
  return (
    <UsageView
      endpoint="medicine/usage"
      title={t.medicineUsage}
      dimensions={[
        { value: "month", label: bn ? "মাস" : "Month" },
        { value: "brand", label: bn ? "ব্র্যান্ড" : "Brand" },
        { value: "upazila", label: bn ? "উপজেলা" : "Upazila" },
        { value: "species", label: bn ? "প্রজাতি" : "Species" },
      ]}
    />
  );
}
