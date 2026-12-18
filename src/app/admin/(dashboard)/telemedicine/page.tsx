import { USER_ROLE } from "@/lib/admin-auth/user-role";
import { ensureAdminRole } from "@/lib/admin-auth/dashboard-guard";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { TelemedicineOverview } from "@/components/admin/telemed/TelemedicineOverview";

export default async function TelemedicinePage() {
  await ensureAdminRole(USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN);
  return (
    <div className="mx-auto max-w-6xl space-y-6" lang="bn">
      <AdminPageHeader title="টেলিমেডিসিন পর্যবেক্ষণ" description="সেশন, কল ও লেনদেনের বর্তমান অবস্থা দেখুন।" />
      <TelemedicineOverview />
    </div>
  );
}
