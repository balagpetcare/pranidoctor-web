import type { Metadata } from "next";
import { Suspense } from "react";

import { AnimalDirectory } from "@/components/admin/animals/AnimalDirectory";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("প্রাণীর প্রোফাইল", "Animal profiles");
}

export default function Page() {
  return (
    <Suspense>
      <AnimalDirectory />
    </Suspense>
  );
}
