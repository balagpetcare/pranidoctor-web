import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { OrganizationDetail } from "@/components/admin/portal/OrganizationDetail";

export default async function Page({ params }: Readonly<{ params: Promise<{ orgId: string }> }>) {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN);
  const { orgId } = await params;

  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="প্রতিষ্ঠানের বিস্তারিত" description="অবস্থা, সদস্য ও ডেটা অনুমোদন।" />
      <OrganizationDetail orgId={orgId} />
    </div>
  );
}
