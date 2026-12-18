import { NotificationOverview } from "@/components/admin/notifications/NotificationOverview";
import { getSmsAdminStatusSnapshot } from "@/lib/sms/service";

export default function AdminNotificationsPage() {
  const smsSnapshot = getSmsAdminStatusSnapshot();

  return (
    <NotificationOverview snapshot={smsSnapshot} />
  );
}
