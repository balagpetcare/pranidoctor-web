"use client";

import type { ReactNode } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { usePortalMe } from "../PortalShell";

/**
 * Page chrome for the semen portal: the permission gate, then the panel.
 *
 * Section navigation lives in the sidebar, so a page carries no tab strip of its own.
 *
 * The backend is the authority on permissions; this only keeps a page from rendering a form the person cannot
 * submit, so a member with read-only access sees a short explanation instead of a wall of 403s.
 */
export function SemenPageFrame({
  permission,
  children,
}: Readonly<{ permission?: string; children: ReactNode }>) {
  const { t } = useAdminI18n();
  const me = usePortalMe();
  const allowed = !permission || (me?.permissions.includes(permission) ?? false);

  if (allowed) return <>{children}</>;

  return (
    <div className="portal-card portal-card-body" role="alert">
      <h1 className="portal-page-title">{t("portal.noAccess.title")}</h1>
      <p className="portal-page-description">{t("portal.noAccess.body", { permission: permission ?? "" })}</p>
    </div>
  );
}

/** True when the signed-in member holds the permission. Used to hide actions inside a page they can open. */
export function usePortalPermission(permission: string): boolean {
  const me = usePortalMe();
  return me?.permissions.includes(permission) ?? false;
}
