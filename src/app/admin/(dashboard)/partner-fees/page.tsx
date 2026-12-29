import type { Metadata } from "next";

import { PartnerFeeSettings } from "@/components/admin/service-catalog/PartnerFeeSettings";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("এআই ফি নীতি", "AI fee policy");
}

export default function PartnerFeesPage() {
  return <PartnerFeeSettings />;
}
