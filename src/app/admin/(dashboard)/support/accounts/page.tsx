import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AccountsSupport } from "@/components/admin/support/AccountsSupport";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const actor = await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT);
  const sp = await searchParams;
  const q = Array.isArray(sp.q) ? (sp.q[0] ?? "") : (sp.q ?? "");
  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="অ্যাকাউন্ট সহায়তা" description="অ্যাকাউন্ট খুঁজুন, ব্যবহারকারীর দৃশ্য দেখুন, সাময়িক লক করুন। প্রতিটি কাজ অডিট লগে থাকে।" />
      <AccountsSupport viewerRole={actor.role} initialQuery={q} />
    </div>
  );
}
