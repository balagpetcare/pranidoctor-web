"use client";

import { NotificationLink } from "./NotificationLink";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, CheckCheck, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { listNotifications } from "@/lib/admin/notification-client";
import { notificationCopy, notificationReason, notificationType, type AdminNotification } from "@/lib/admin/notification-presentation";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export function notificationDate(value: string, lang: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(lang === "bn" ? "bn-BD" : "en-GB", {
    dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
  }).format(date);
}

const PAGE_SIZE = 20;

export function NotificationInbox() {
  const { pick, lang, n } = useAdminI18n();
  const [items, setItems] = useState<AdminNotification[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [unread, setUnread] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(false);
    void listNotifications(offset, PAGE_SIZE, unread, controller.signal).then((data) => {
      if (!controller.signal.aborted) { setItems(data.items); setTotal(data.total); }
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [offset, unread, refresh]);

  async function markAll() {
    setBusy(true);
    try {
      await readAdminJson(await adminFetch("/api/notifications/read-all", { method: "PATCH" }));
      setOffset(0);
      setRefresh((v) => v + 1);
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  return (
    <AdminFormSection title={pick("নোটিফিকেশন ইনবক্স", "Notification inbox")}
      description={pick("বার্তার ধরন ও কারণ দেখে ডিটেইলসে যান। সেখান থেকে সংশ্লিষ্ট কাজ খুলুন।", "Review the type and reason, then open a notification to continue its related task.")}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--pd-admin-border)] p-3">
        <div className="flex flex-wrap gap-2">
          {[false, true].map((value) => <AdminActionButton key={String(value)} variant={unread === value ? "primary" : "secondary"}
            aria-pressed={unread === value} onClick={() => { setUnread(value); setOffset(0); }}>
            {value ? pick("অপঠিত", "Unread") : pick("সব", "All")}
          </AdminActionButton>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminActionButton variant="secondary" disabled={loading} onClick={() => setRefresh((v) => v + 1)}>
            <RefreshCw size={16} aria-hidden />{pick("রিফ্রেশ", "Refresh")}
          </AdminActionButton>
          <AdminActionButton variant="secondary" disabled={busy || loading || !total} onClick={() => void markAll()}>
            <CheckCheck size={16} aria-hidden />{pick("সব পড়া চিহ্নিত করুন", "Mark all as read")}
          </AdminActionButton>
        </div>
      </div>
      {error && <AdminErrorState message={pick("নোটিফিকেশন আনা বা আপডেট করা যায়নি।", "Could not load or update notifications.")}
        onRetry={() => setRefresh((v) => v + 1)} />}
      {loading ? <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} /> : !error && !items.length ?
        <AdminEmptyState title={pick("কোনো নোটিফিকেশন নেই", "No notifications")} icon={Bell}
          description={pick("নতুন আবেদন ও সিস্টেম আপডেট এখানে আসবে।", "New applications and system updates will appear here.")} /> : null}
      {!loading && !error && <div className="space-y-3">
        {items.map((item) => <NotificationLink key={item.id} item={item}
          className="flex items-start gap-4 rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-4 transition-colors hover:bg-[var(--pd-admin-primary-soft)] focus-visible:outline-2 focus-visible:outline-[var(--pd-admin-primary)]">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--pd-admin-primary-soft)] text-[var(--pd-admin-primary)]"><Bell size={20} aria-hidden /></span>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <AdminBadge variant={item.readAt ? "neutral" : "warning"}>{item.readAt ? pick("পঠিত", "Read") : pick("অপঠিত", "Unread")}</AdminBadge>
              <AdminBadge variant="neutral">{notificationType(item.type, pick)}</AdminBadge>
            </div>
            <h3 className="break-words font-semibold text-[var(--pd-admin-app-fg)]">{notificationCopy(item.title, pick)}</h3>
            <p className="text-sm text-[var(--pd-admin-muted)]">{notificationReason(item, pick)} · {notificationDate(item.createdAt, lang)}</p>
            <p className="line-clamp-2 text-sm leading-relaxed text-[var(--pd-admin-muted)]">{notificationCopy(item.body, pick)}</p>
          </div>
          <ArrowRight size={18} className="mt-2 shrink-0 text-[var(--pd-admin-muted)]" aria-hidden />
        </NotificationLink>)}
      </div>}
      {!loading && !error && total > 0 && <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-[var(--pd-admin-muted)]">{n(offset + 1)}–{n(Math.min(offset + PAGE_SIZE, total))} / {n(total)}</span>
        <div className="flex gap-2">
          <AdminActionButton variant="secondary" disabled={!offset} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}><ChevronLeft size={16} />{pick("আগের", "Previous")}</AdminActionButton>
          <AdminActionButton variant="secondary" disabled={offset + PAGE_SIZE >= total} onClick={() => setOffset(offset + PAGE_SIZE)}>{pick("পরের", "Next")}<ChevronRight size={16} /></AdminActionButton>
        </div>
      </div>}
    </AdminFormSection>
  );
}
