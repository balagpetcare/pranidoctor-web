import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { SemenOrgDetail } from "@/components/admin/portal/semen/SemenOrgDetail";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("সেবা কোম্পানির নিয়ন্ত্রণ", "Semen company control");
}

export default async function Page({ params }: Readonly<{ params: Promise<{ organizationId: string }> }>) {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);
  const { organizationId } = await params;

  return <SemenOrgDetail organizationId={organizationId} />;
}
