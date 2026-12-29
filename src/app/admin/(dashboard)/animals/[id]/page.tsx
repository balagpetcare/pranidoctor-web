import type { Metadata } from "next";
import { Suspense } from "react";

import { AnimalDetailView } from "@/components/admin/animals/AnimalDetailView";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("প্রাণীর বিস্তারিত", "Animal details");
}

export default async function Page({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return (
    <Suspense>
      <AnimalDetailView key={id} animalId={id} />
    </Suspense>
  );
}
