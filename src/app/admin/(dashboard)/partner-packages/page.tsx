import type { Metadata } from "next";

import { PartnerPackagesAdmin } from "@/components/admin/partner-packages/PartnerPackagesAdmin";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("সেবাদাতার প্যাকেজ ও বিল", "Partner packages and bills");
}

export default function PartnerPackagesPage() {
  return <PartnerPackagesAdmin />;
}
