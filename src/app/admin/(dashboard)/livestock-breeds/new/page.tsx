import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { LivestockBreedForm } from "@/components/admin/semen/LivestockBreedForm";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("নতুন জাত", "New livestock breed");
}

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return <LivestockBreedForm mode="create" />;
}
