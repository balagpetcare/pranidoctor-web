import type { Metadata } from "next";
import { Suspense } from "react";

import { CustomerDetailView } from "@/components/admin/customers/CustomerDetailView";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("ব্যবহারকারীর বিস্তারিত", "User details");
}

export default async function Page({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return (
    <Suspense>
      <CustomerDetailView key={id} userId={id} />
    </Suspense>
  );
}
