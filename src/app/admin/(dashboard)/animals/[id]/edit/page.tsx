import type { Metadata } from "next";

import { AnimalEditForm } from "@/components/admin/animals/AnimalEditForm";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("প্রাণীর তথ্য সম্পাদনা", "Edit animal details");
}

export default async function Page({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <AnimalEditForm key={id} animalId={id} />;
}
