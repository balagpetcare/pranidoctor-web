import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { UnmatchedTermsAdmin } from "@/components/admin/portal/UnmatchedTermsAdmin";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return <UnmatchedTermsAdmin />;
}
