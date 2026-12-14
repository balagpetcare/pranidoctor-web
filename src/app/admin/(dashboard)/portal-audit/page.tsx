import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminAuditEvents } from "@/components/admin/portal/AdminAuditEvents";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);

  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="পোর্টাল ও অ্যাডমিন অডিট" description="কে কী পরিবর্তন করেছেন — প্রতিষ্ঠান, অনুমোদন, ব্যাচ, ক্যাটালগ।" />
      <AdminAuditEvents />
    </div>
  );
}
