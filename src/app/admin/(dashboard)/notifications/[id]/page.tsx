import { NotificationDetail } from "@/components/admin/notifications/NotificationDetail";

export default async function NotificationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <NotificationDetail id={id} />;
}
