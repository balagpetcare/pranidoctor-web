import type { Metadata } from "next";

import { TechniciansList } from "@/components/admin/ai-technicians/TechniciansList";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("এআই টেকনিশিয়ান", "AI technicians");
}

export default function Page() {
  return <TechniciansList />;
}
