import type { Metadata } from "next";

import { TechnicianDetailPanel } from "@/components/admin/ai-technicians/TechnicianDetailPanel";
import { TechnicianPageHeading } from "@/components/admin/ai-technicians/TechnicianPageHeading";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("এআই টেকনিশিয়ান প্রোফাইল", "AI technician profile");
}

export default async function Page({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;

  return (
    <div className="space-y-5">
      <TechnicianPageHeading mode="detail" technicianId={id} />
      <TechnicianDetailPanel technicianId={id} />
    </div>
  );
}
