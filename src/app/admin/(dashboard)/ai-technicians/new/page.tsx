import type { Metadata } from "next";

import { TechnicianPageHeading } from "@/components/admin/ai-technicians/TechnicianPageHeading";
import { TechnicianProfileForm } from "@/components/admin/ai-technicians/TechnicianProfileForm";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("নতুন এআই টেকনিশিয়ান", "New AI technician");
}

export default function Page() {
  return (
    <div className="space-y-5">
      <TechnicianPageHeading mode="new" />
      <TechnicianProfileForm mode="create" />
    </div>
  );
}
