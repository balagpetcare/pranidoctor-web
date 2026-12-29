import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { OrganizationDetail } from "@/components/admin/portal/OrganizationDetail";

export default async function Page({ params }: Readonly<{ params: Promise<{ orgId: string }> }>) {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);
  const { orgId } = await params;

  return <OrganizationDetail orgId={orgId} />;
}
