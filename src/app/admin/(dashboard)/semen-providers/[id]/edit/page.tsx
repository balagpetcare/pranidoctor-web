import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { SemenProviderForm } from "@/components/admin/semen/SemenProviderForm";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("প্রদানকারী সম্পাদনা", "Edit semen provider");
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return <SemenProviderForm mode="edit" providerId={id} />;
}
