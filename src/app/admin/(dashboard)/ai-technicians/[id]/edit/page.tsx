import type { Metadata } from "next";

import { TechnicianPageHeading } from "@/components/admin/ai-technicians/TechnicianPageHeading";
import { TechnicianProfileForm } from "@/components/admin/ai-technicians/TechnicianProfileForm";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("এআই টেকনিশিয়ান সম্পাদনা", "Edit AI technician");
}

export default async function Page({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;

  return (
    <div className="space-y-5">
      <TechnicianPageHeading mode="edit" technicianId={id} />
      <TechnicianProfileForm mode="edit" technicianId={id} />
    </div>
  );
}
