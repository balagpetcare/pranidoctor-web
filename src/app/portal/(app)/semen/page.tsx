"use client";

import { UsageView } from "@/components/portal/UsageView";
import { usePortalLang } from "@/components/portal/usePortalLang";

export default function PortalSemenPage() {
  const { t, lang } = usePortalLang();
  const bn = lang === "bn";
  return (
    <UsageView
      endpoint="semen/usage"
      title={t.semenUsage}
      withPregnancy
      dimensions={[
        { value: "month", label: bn ? "মাস" : "Month" },
        { value: "bull", label: bn ? "ষাঁড়" : "Bull" },
        { value: "upazila", label: bn ? "উপজেলা" : "Upazila" },
        { value: "breed", label: bn ? "জাত" : "Breed" },
      ]}
    />
  );
}
