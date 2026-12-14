import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";

import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { TicketDetail } from "@/components/admin/support/TicketDetail";

export default async function Page({ params }: { params: Promise<{ ticketId: string }> }) {
  const actor = await ensureAdminRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT);
  const { ticketId } = await params;
  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="টিকেটের বিবরণ" description="উত্তর, অভ্যন্তরীণ নোট ও অবস্থা পরিবর্তন।" />
      <TicketDetail ticketId={ticketId} viewerRole={actor.role} />
    </div>
  );
}
