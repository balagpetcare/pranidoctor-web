import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { SemenPortalAdmin } from "@/components/admin/portal/semen/SemenPortalAdmin";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("সেবা কোম্পানি পোর্টাল", "Semen company portal");
}

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return <SemenPortalAdmin />;
}
