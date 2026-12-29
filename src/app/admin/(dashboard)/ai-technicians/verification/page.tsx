import type { Metadata } from "next";

import { TechnicianVerificationQueue } from "@/components/admin/ai-technicians/TechnicianVerificationQueue";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("এআই টেকনিশিয়ান যাচাই", "AI technician verification");
}

export default function Page() {
  return <TechnicianVerificationQueue />;
}
