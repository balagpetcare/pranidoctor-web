import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { SemenProviderForm } from "@/components/admin/semen/SemenProviderForm";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("নতুন সিমেন প্রদানকারী", "New semen provider");
}

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return <SemenProviderForm mode="create" />;
}
