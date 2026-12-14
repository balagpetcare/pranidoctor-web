import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { OrganizationsAdmin } from "@/components/admin/portal/OrganizationsAdmin";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="বাইরের প্রতিষ্ঠান" description="কোম্পানি ও কর্তৃপক্ষের পোর্টাল অ্যাকাউন্ট, সদস্য ও ডেটা অনুমোদন।" />
      <OrganizationsAdmin />
    </div>
  );
}
