import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import type { AdminNotification } from "./notification-presentation";

export type NotificationPage = { items: AdminNotification[]; total: number };

export async function listNotifications(offset: number, limit: number, unread: boolean, signal?: AbortSignal) {
  const query = new URLSearchParams({ offset: String(offset), limit: String(limit), unreadOnly: String(unread) });
  return readAdminJson<NotificationPage>(await adminFetch(`/api/notifications?${query}`, { signal }));
}

// The existing API exposes a viewer-scoped list. Keep detail lookup within that scope.
export async function findNotification(id: string, signal: AbortSignal) {
  let offset = 0;
  while (!signal.aborted) {
    const page = await listNotifications(offset, 100, false, signal);
    const match = page.items.find((item) => item.id === id);
    if (match) return match;
    offset += page.items.length;
    if (!page.items.length || offset >= page.total) return null;
  }
  return null;
}

export async function markNotificationRead(id: string) {
  await readAdminJson(await adminFetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" }));
}
