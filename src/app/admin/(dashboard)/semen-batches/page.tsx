import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { SemenBatchesAdmin } from "@/components/admin/portal/SemenBatchesAdmin";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="সিমেন ব্যাচ যাচাই" description="টেকনিশিয়ানের জানানো ব্যাচ অনুমোদন বা বাতিল করুন।" />
      <SemenBatchesAdmin />
    </div>
  );
}
