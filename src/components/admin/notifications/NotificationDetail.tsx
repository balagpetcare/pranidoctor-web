"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Bell, CheckCheck } from "lucide-react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { findNotification, markNotificationRead } from "@/lib/admin/notification-client";
import { notificationAction, notificationCopy, notificationReason, notificationType, type AdminNotification } from "@/lib/admin/notification-presentation";
import { notificationDate } from "./NotificationInbox";
import { NotificationLink } from "./NotificationLink";

export function NotificationDetail({ id }: { id: string }) {
  const { pick, lang } = useAdminI18n();
  const [item, setItem] = useState<AdminNotification | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    void findNotification(id, controller.signal).then((result) => {
      if (!controller.signal.aborted) setItem(result);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [id, refresh]);

  async function markRead() {
    if (!item) return;
    setBusy(true);
    setError(false);
    try {
      await markNotificationRead(item.id);
      setRefresh((v) => v + 1);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  const action = item ? notificationAction(item, pick) : null;
  return (
    <div className="m-0 w-full max-w-none p-0 space-y-5" lang={lang}>
      <AdminPageHeader className="mb-0" title={pick("নোটিফিকেশনের বিবরণ", "Notification details")}
        description={pick("বার্তার কারণ ও সংশ্লিষ্ট কাজ দেখুন।", "Review the message and continue its related task.")}
        actions={<AdminActionButton href="/admin/notifications" variant="secondary"><ArrowLeft size={16} />{pick("ইনবক্সে ফিরুন", "Back to inbox")}</AdminActionButton>} />
      {loading ? <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} /> : error ?
        <AdminErrorState message={pick("নোটিফিকেশন আনা বা আপডেট করা যায়নি।", "Could not load or update notification.")}
          onRetry={() => setRefresh((v) => v + 1)} /> : !item ?
          <AdminEmptyState icon={Bell} title={pick("নোটিফিকেশন পাওয়া যায়নি", "Notification not found")}
            description={pick("এটি মুছে ফেলা হয়েছে অথবা আপনার ইনবক্সে নেই।", "It may have been removed or may not belong to your inbox.")} /> :
          <AdminFormSection title={notificationCopy(item.title, pick)} description={notificationDate(item.createdAt, lang)}>
            <div className="flex flex-wrap gap-2">
              <AdminBadge variant={item.readAt ? "neutral" : "warning"}>{item.readAt ? pick("পঠিত", "Read") : pick("অপঠিত", "Unread")}</AdminBadge>
              <AdminBadge variant="neutral">{notificationType(item.type, pick)}</AdminBadge>
            </div>
            <dl className="rounded-xl border border-[var(--pd-admin-border)] p-4">
              <dt className="text-sm text-[var(--pd-admin-muted)]">{pick("আসার কারণ", "Reason")}</dt>
              <dd className="mt-1 font-medium">{notificationReason(item, pick)}</dd>
            </dl>
            <div>
              <h3 className="mb-2 font-semibold">{pick("বার্তা", "Message")}</h3>
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-[var(--pd-admin-app-fg)]">{notificationCopy(item.body, pick)}</p>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-[var(--pd-admin-border)] pt-4">
              {action && <NotificationLink item={item} fallbackHref={action.href} className="inline-flex items-center gap-2 rounded-lg bg-[var(--pd-admin-primary)] px-4 py-2 text-sm font-medium text-white">
                <ArrowRight size={16} />{action.label}
              </NotificationLink>}
              {!item.readAt && <AdminActionButton variant="secondary" disabled={busy} onClick={() => void markRead()}><CheckCheck size={16} />{pick("পড়া চিহ্নিত করুন", "Mark as read")}</AdminActionButton>}
            </div>
          </AdminFormSection>}
    </div>
  );
}
