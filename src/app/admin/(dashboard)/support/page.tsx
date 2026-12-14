import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { SupportDashboard } from "@/components/admin/support/SupportDashboard";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT);
  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="সাপোর্ট সেন্টার" description="টিকেট, অভিযোগ ও অ্যাকাউন্ট সহায়তা — এক জায়গা থেকে।" />
      <SupportDashboard />
    </div>
  );
}
