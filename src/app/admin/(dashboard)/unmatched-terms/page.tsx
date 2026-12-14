import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { UnmatchedTermsAdmin } from "@/components/admin/portal/UnmatchedTermsAdmin";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="অমিল ওষুধ ও রোগের নাম" description="ডাক্তাররা ক্যাটালগের বাইরে যা লিখেছেন — বেশি বারেরগুলো আগে।" />
      <UnmatchedTermsAdmin />
    </div>
  );
}
