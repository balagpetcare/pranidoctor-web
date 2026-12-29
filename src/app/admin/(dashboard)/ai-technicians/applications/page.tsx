import type { Metadata } from "next";

import { ApplicationsList } from "@/components/admin/ai-technicians/ApplicationsList";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("এআই টেকনিশিয়ান আবেদন", "AI technician applications");
}

export default function Page() {
  return <ApplicationsList />;
}
