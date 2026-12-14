"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { useAdminAuth } from "@/lib/admin-auth/AdminAuthProvider";
import { cn } from "@/lib/cn";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { SolarIcon } from "./SolarIcon";

import {
  getAdminCapabilitySummaries,
  roleLabelBn,
} from "./admin-nav-permissions";

export function AdminPermissionMenu() {
  const { user, can } = useAdminAuth();
  const { t, lang } = useAdminI18n();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const capabilities = getAdminCapabilitySummaries(user);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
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

  if (!user) return null;

  return (
    <div ref={rootRef} className="pd-dropdown">
      <button
        type="button"
        className="topbar-button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-label={t("perm.aria")}
        title={t("perm.aria")}
        onClick={() => setOpen((v) => !v)}
      >
        <SolarIcon name="shield-check-bold-duotone" size={24} />
      </button>
      {open ? (
        <div id={menuId} role="menu" className="pd-dd-menu pd-dd-lg" lang={lang}>
          <div className="pd-dd-head">
            <h6>{t("perm.role")}</h6>
            <span>{roleLabelBn(user.role)}</span>
          </div>
          <div className="pd-dd-section">
            <p>{t("perm.caps")}</p>
            <ul>
              {capabilities.map((cap) => (
                <li key={cap.id} className={cn("pd-cap", cap.granted && "pd-cap-on")}>
                  {cap.labelBn}
                </li>
              ))}
            </ul>
          </div>
          {can("serviceInstance.view") ? (
            <Link href="/enterprise/services/review" role="menuitem" className="pd-dd-item" onClick={() => setOpen(false)}>
              {t("perm.review")}
            </Link>
          ) : null}
          <Link href="/admin/settings" role="menuitem" className="pd-dd-item" onClick={() => setOpen(false)}>
            {t("profile.settings")}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
