import type { Metadata } from "next";

import { ApplicationReviewPanel } from "@/components/admin/ai-technicians/ApplicationReviewPanel";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("আবেদন পর্যালোচনা", "Application review");
}

export default async function Page({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;

  return <ApplicationReviewPanel applicationId={id} />;
}
