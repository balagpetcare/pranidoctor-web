"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { SolarIcon } from "./SolarIcon";

type NotificationList = {
  items: Array<{
    id: string;
    title: string;
    readAt: string | null;
    createdAt: string;
  }>;
  total: number;
};

export function AdminNotificationsMenu() {
  const { t, n, lang } = useAdminI18n();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [unreadTotal, setUnreadTotal] = useState<number | null>(null);
  const [preview, setPreview] = useState<NotificationList["items"]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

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
                      <Link href="/admin/notifications" role="menuitem" className="pd-dd-item" onClick={() => setOpen(false)}>
                        <span className="pd-dd-avatar" aria-hidden>
                          <SolarIcon name="bell-bing-bold-duotone" size={18} />
                        </span>
                        <span className="min-w-0">
                          <span className="pd-dd-title">{item.title}</span>
                          {!item.readAt ? <span className="pd-dd-tag">{t("notif.unreadTag")}</span> : null}
                        </span>
                      </Link>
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
