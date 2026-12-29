import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { AdminBullDossierFrame } from "@/components/admin/semen/AdminBullDossierFrame";
import "@/app/portal/portal-larkon.css";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("নতুন ষাঁড়", "New breeding bull");
}

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return <AdminBullDossierFrame />;
}
