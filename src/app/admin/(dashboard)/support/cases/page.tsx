import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { CasesList } from "@/components/admin/support/CasesList";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT);
  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="সব কেস" description="সব ধরনের অভিযোগ ও বিরোধ এক তালিকায়।" />
      <CasesList />
    </div>
  );
}
