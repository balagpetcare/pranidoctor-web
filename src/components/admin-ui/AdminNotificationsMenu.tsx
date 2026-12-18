"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { useAdminAuth } from "@/lib/admin-auth/AdminAuthProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { adminToast } from "@/lib/admin/toast";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { notificationCopy, notificationReason, type AdminNotification } from "@/lib/admin/notification-presentation";
import { NotificationLink } from "@/components/admin/notifications/NotificationLink";

import { SolarIcon } from "./SolarIcon";

type NotificationList = {
  items: AdminNotification[];
  total: number;
};

export function AdminNotificationsMenu() {
  const router = useRouter();
  const { t, n, lang, pick } = useAdminI18n();
  const { status: authStatus } = useAdminAuth();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const seenUnread = useRef<Set<string> | null>(null);
  const latestNotificationTime = useRef(0);
  const [open, setOpen] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState<number | null>(null);
  const [preview, setPreview] = useState<NotificationList["items"]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  useEffect(() => {
    if (authStatus !== "authenticated") {
      seenUnread.current = null;
      latestNotificationTime.current = 0;
      return;
    }
    const controller = new AbortController();
    const refreshUnread = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const response = await adminFetch(
          "/api/notifications?limit=5&offset=0&unreadOnly=true", { signal: controller.signal },
        );
        if (!response.ok) return;
        const data = await readAdminJson<NotificationList>(response);
        if (controller.signal.aborted) return;
        setUnreadTotal(data.total);
        if (seenUnread.current === null) {
          seenUnread.current = new Set(data.items.map(item => item.id));
          latestNotificationTime.current = Math.max(
            ...data.items.map(item => Date.parse(item.createdAt) || 0),
            data.items.length ? 0 : Date.now(),
          );
          return;
        }
        const incoming = data.items.filter(item =>
          !seenUnread.current!.has(item.id) &&
          (Date.parse(item.createdAt) || 0) >= latestNotificationTime.current,
        );
        for (const item of incoming.slice(0, 3).reverse()) {
          adminToast.info(notificationCopy(item.title, pick), {
            id: `admin-notification-${item.id}`,
            action: { label: t("notif.openPage"), onClick: () => router.push(`/admin/notifications/${encodeURIComponent(item.id)}`) },
          });
        }
        for (const item of data.items) {
          seenUnread.current.add(item.id);
          latestNotificationTime.current = Math.max(latestNotificationTime.current, Date.parse(item.createdAt) || 0);
        }
        if (seenUnread.current.size > 200) {
          seenUnread.current = new Set(Array.from(seenUnread.current).slice(-100));
        }
      } catch {
        // Opening the menu provides the retry and error state.
      }
    };
    void refreshUnread();
    const interval = window.setInterval(() => void refreshUnread(), 60_000);
    const onFocus = () => void refreshUnread();
    window.addEventListener("focus", onFocus);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [authStatus, router, t, pick]);

  const load = useCallback(async () => {
    setStatus("loading");
    try {
      const [unreadData, previewData] = await Promise.all([
        readAdminJson<NotificationList>(
          await adminFetch("/api/notifications?limit=1&offset=0&unreadOnly=true"),
        ),
        readAdminJson<NotificationList>(
          await adminFetch("/api/notifications?limit=5&offset=0&unreadOnly=false"),
        ),
      ]);
      setUnreadTotal(unreadData.total);
      setPreview(previewData.items.slice(0, 3));
      setStatus("idle");
    } catch {
      setUnreadTotal(null);
      setPreview([]);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    queueMicrotask(() => {
      void load();
    });
  }, [open, load]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onPointer = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
    };
  }, [open]);

  const showBadge = unreadTotal !== null && unreadTotal > 0;
  const badgeLabel = unreadTotal === null ? "" : unreadTotal > 99 ? "99+" : n(unreadTotal);

  return (
    <div ref={rootRef} className="pd-dropdown">
      <button
        type="button"
        className="topbar-button relative"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-label={t("notif.menu")}
        title={t("notif.menu")}
        onClick={() => setOpen((v) => !v)}
      >
        <SolarIcon name="bell-bing-bold-duotone" size={24} />
        {showBadge ? <span className="pd-topbar-badge">{badgeLabel}</span> : null}
      </button>
      {open ? (
        <div id={menuId} role="menu" className="pd-dd-menu pd-dd-lg" lang={lang}>
          <div className="pd-dd-head">
            <h6>{t("notif.menu")}</h6>
            <span>
              {unreadTotal !== null && unreadTotal > 0
                ? t("notif.unread", { n: unreadTotal > 99 ? "99+" : n(unreadTotal) })
                : t("notif.allRead")}
            </span>
          </div>
          {status === "loading" ? (
            <p className="pd-dd-note">{t("notif.loading")}</p>
          ) : status === "error" ? (
            <div className="pd-dd-note">
              <p>{t("notif.openHint")}</p>
              <Link href="/admin/notifications" role="menuitem" className="pd-btn-primary-sm" onClick={() => setOpen(false)}>
                {t("notif.openPage")}
              </Link>
            </div>
          ) : (
            <>
              {preview.length > 0 ? (
                <ul className="pd-dd-list">
                  {preview.map((item) => (
                    <li key={item.id}>
                      <NotificationLink item={item} role="menuitem" className="pd-dd-item" onNavigate={() => setOpen(false)}>
                        <span className="pd-dd-avatar" aria-hidden>
                          <SolarIcon name="bell-bing-bold-duotone" size={18} />
                        </span>
                        <span className="min-w-0">
                          <span className="pd-dd-title">{notificationCopy(item.title, pick)}</span>
                          <span className="block text-xs text-[var(--pd-admin-muted)]">{notificationReason(item, pick)}</span>
                          {!item.readAt ? <span className="pd-dd-tag">{t("notif.unreadTag")}</span> : null}
                        </span>
                      </NotificationLink>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="pd-dd-note">{t("notif.empty")}</p>
              )}
              <div className="pd-dd-foot">
                <Link href="/admin/notifications" role="menuitem" className="pd-btn-primary-sm" onClick={() => setOpen(false)}>
                  {t("notif.viewAll")}
                </Link>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}
