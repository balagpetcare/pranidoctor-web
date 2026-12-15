import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { PortalOverview } from "@/components/admin/portal/PortalOverview";

export default async function Page() {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT);
  return <div className="mx-auto max-w-6xl space-y-6" lang="bn"><AdminPageHeader title="পোর্টাল ওভারভিউ" description="প্রতিষ্ঠান, সদস্য, সেশন, অ্যাক্সেস ও খোলা কাজের সামগ্রিক নজরদারি।" /><PortalOverview /></div>;
}
