import type { Metadata } from "next";

import { CustomerEditForm } from "@/components/admin/customers/CustomerEditForm";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("ব্যবহারকারীর তথ্য সম্পাদনা", "Edit user details");
}

export default async function Page({ params }: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  return <CustomerEditForm key={id} userId={id} />;
}
