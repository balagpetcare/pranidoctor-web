import type { Metadata } from "next";
import { Suspense } from "react";

import { CustomerDirectory } from "@/components/admin/customers/CustomerDirectory";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("ইউজার ও কাস্টমার", "Users and customers");
}

export default function Page() {
  return (
    <Suspense>
      <CustomerDirectory />
    </Suspense>
  );
}
