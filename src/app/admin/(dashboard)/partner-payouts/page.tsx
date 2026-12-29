import type { Metadata } from "next";

import { PartnerPayoutsAdmin } from "@/components/admin/partner-payouts/PartnerPayoutsAdmin";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("পার্টনার পেআউট", "Partner payouts");
}

export default function PartnerPayoutsPage() {
  return <PartnerPayoutsAdmin />;
}
