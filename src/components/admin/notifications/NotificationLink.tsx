"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent, ReactNode } from "react";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { notificationAction, type AdminNotification } from "@/lib/admin/notification-presentation";

export function NotificationLink({ item, children, className, role, onNavigate, fallbackHref }: {
  item: AdminNotification; children: ReactNode; className?: string; role?: "menuitem"; onNavigate?: () => void;
  fallbackHref?: string;
}) {
  const router = useRouter();
  const { pick } = useAdminI18n();
  const fallback = `/admin/notifications/${encodeURIComponent(item.id)}`;
  async function follow(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate?.();
    let destination = fallback;
    if (item.metadataJson?.doctorReview || item.metadataJson?.providerServiceReview) {
      try {
        const result = await readAdminJson<{ href: string | null }>(
          await adminFetch(`/api/admin/notification-targets/${encodeURIComponent(item.id)}`),
        );
        if (result.href && (/^\/admin\/(doctors|services)\//.test(result.href) || result.href === "/admin/partner-media")) destination = result.href;
      } catch {
        // The notification detail remains available if the target was removed or cannot be resolved.
      }
      if (destination === fallback) destination = fallbackHref ?? fallback;
    } else {
      destination = notificationAction(item, pick)?.href ?? fallback;
    }
    router.push(destination);
  }
  return <Link href={fallback} role={role} className={className} onClick={(e) => void follow(e)}>{children}</Link>;
}
