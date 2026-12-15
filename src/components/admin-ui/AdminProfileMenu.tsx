"use client";

import Link from "next/link";
import { LogOut, UserCircle, Wallet } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { useAdminAuth } from "@/lib/admin-auth/AdminAuthProvider";
import { cn } from "@/lib/cn";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

const panelClass = "pd-dd-menu pd-profile-menu";
const itemClass = "dropdown-item";

export type AdminProfileMenuProps = Readonly<{
  onSignOut: () => void | Promise<void>;
  identity?: { name: string; email: string; role?: string; settingsHref?: string };
  portalEmail?: string;
}>;

export function AdminProfileMenu({ onSignOut, identity, portalEmail }: AdminProfileMenuProps) {
  const { user, syncing, syncProfile } = useAdminAuth();
  const { t, lang } = useAdminI18n();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    void syncProfile();
  }, [open, syncProfile]);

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

  const primaryLabel = identity?.name || user?.displayName?.trim() || user?.email || null;
  const secondaryLabel = identity?.email || portalEmail || (user?.displayName?.trim() && user.email ? user.email : null);

  const name = identity?.name || user?.displayName?.trim() || user?.email || t("profile.admin");

  return (
    <div ref={rootRef} className="pd-dropdown">
      <button
        type="button"
        className="topbar-button pd-profile-btn"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={open ? menuId : undefined}
        aria-label={t("profile.menu")}
        title={name}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="pd-larkon-avatar" aria-hidden>
          {(primaryLabel ?? "A").trim().charAt(0).toUpperCase()}
        </span>
      </button>
      {open ? (
        <div id={menuId} role="menu" className={panelClass} lang={lang}>
          <h6 className="dropdown-header">
            {syncing && !user ? t("profile.loading") : t("profile.welcome", { name })}
          </h6>
          {secondaryLabel ? <p className="pd-profile-menu-sub">{secondaryLabel}</p> : null}
          <Link href={identity?.settingsHref ?? "/admin/settings"} role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
            <UserCircle className="pd-dd-icon" aria-hidden />
            <span className="align-middle">{t("profile.settings")}</span>
          </Link>
          {identity?.role ? <p className="pd-profile-menu-sub">{identity.role}</p> : null}
          <Link href={identity?.settingsHref ?? "/admin/settings/billing"} role="menuitem" className={itemClass} onClick={() => setOpen(false)}>
            <Wallet className="pd-dd-icon" aria-hidden />
            <span className="align-middle">{t("profile.billingSettings")}</span>
          </Link>
          <div className="dropdown-divider my-1" />
          <button
            type="button"
            role="menuitem"
            className={cn(itemClass, "text-danger")}
            onClick={() => {
              setOpen(false);
              void onSignOut();
            }}
          >
            <LogOut className="pd-dd-icon" aria-hidden />
            <span className="align-middle">{t("profile.logout")}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
