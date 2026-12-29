import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { AdminBullDossierFrame } from "@/components/admin/semen/AdminBullDossierFrame";
import "@/app/portal/portal-larkon.css";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("ষাঁড় সম্পাদনা", "Edit breeding bull");
}

export default async function Page({ params }: Readonly<{ params: Promise<{ bullId: string }> }>) {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);
  const { bullId } = await params;

  return <AdminBullDossierFrame bullId={bullId} />;
}
