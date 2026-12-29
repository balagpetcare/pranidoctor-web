import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { PortalOverview } from "@/components/admin/portal/PortalOverview";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT);
  return <PortalOverview />;
}
