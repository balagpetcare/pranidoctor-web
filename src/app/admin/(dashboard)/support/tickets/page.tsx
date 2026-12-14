import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { TicketsList } from "@/components/admin/support/TicketsList";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? ""));

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT);
  const sp = await searchParams;
  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="সাপোর্ট টিকেট" description="ফিল্টার করে টিকেট খুঁজুন, উত্তর দিন ও দায়িত্ব ভাগ করুন।" />
      <TicketsList
        initial={{
          status: one(sp.status),
          priority: one(sp.priority),
          category: one(sp.category),
          requesterType: one(sp.requesterType),
          assignee: one(sp.assignee),
          escalated: one(sp.escalated) === "1",
          overdue: one(sp.overdue) === "1",
          q: one(sp.q),
        }}
      />
    </div>
  );
}
