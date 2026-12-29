import type { Metadata } from "next";

import { PartnerApplicationDetail } from "@/components/admin/partner-verification/PartnerApplicationDetail";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("আবেদন যাচাই", "Application review");
}

type Props = { params: Promise<{ role: string; id: string }> };

export default async function PartnerApplicationPage({ params }: Props) {
  const { role, id } = await params;
  return <PartnerApplicationDetail role={role} id={id} />;
}
