import type { Metadata } from "next";

import { AiTechnicianComplaintsAdmin } from "@/components/admin/ai-technicians/AiTechnicianComplaintsAdmin";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("এআই টেকনিশিয়ান অভিযোগ", "AI technician complaints");
}

export default function Page() {
  return <AiTechnicianComplaintsAdmin />;
}
