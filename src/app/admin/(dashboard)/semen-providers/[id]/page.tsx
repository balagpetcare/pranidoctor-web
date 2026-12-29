import type { Metadata } from "next";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { adminPageMetadata } from "@/lib/admin-i18n/admin-page-metadata";

import { SemenProviderDetail } from "@/components/admin/semen/SemenProviderDetail";

export function generateMetadata(): Promise<Metadata> {
  return adminPageMetadata("সিমেন প্রদানকারীর বিস্তারিত", "Semen provider details");
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return <SemenProviderDetail providerId={id} />;
}
