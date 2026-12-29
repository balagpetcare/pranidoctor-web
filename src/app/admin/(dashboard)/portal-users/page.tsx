import { redirect } from "next/navigation";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

/**
 * Superseded by `/admin/portal-admins`, which shows the same cross-type list and adds the per-member actions and the
 * create form on top of it. Kept as a redirect because the old URL is linked from earlier reports and tickets; two
 * live pages over one list is what the consolidation was meant to remove.
 */
export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);
  redirect("/admin/portal-admins");
}
