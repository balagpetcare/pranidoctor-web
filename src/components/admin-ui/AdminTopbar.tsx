"use client";

import { useState } from "react";
import { Bell } from "lucide-react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import type { AdminNavGroup } from "./admin-nav";
import type { ShellNavGroup } from "./shell-nav";
import { AdminLanguageSwitch } from "./AdminLanguageSwitch";
import { AdminNavSearch } from "./AdminNavSearch";
import { AdminNotificationsMenu } from "./AdminNotificationsMenu";
import { AdminPermissionMenu } from "./AdminPermissionMenu";
import { AdminProfileMenu } from "./AdminProfileMenu";
import { AdminThemeCustomizer } from "./AdminThemeCustomizer";
import { SolarIcon } from "./SolarIcon";
import { useAdminTheme } from "./useAdminTheme";

function PortalNotificationsMenu() {
  const [open, setOpen] = useState(false);
  return <div className="pd-dropdown"><button type="button" className="topbar-button" aria-label="Notifications" aria-expanded={open} onClick={() => setOpen((value) => !value)}><Bell size={22} aria-hidden /></button>{open ? <div className="pd-dd-menu" role="menu"><p className="pd-dd-note">No new notifications.</p></div> : null}</div>;
}
export type AdminTopbarProps = Readonly<{
  sectionTitle: string;
  navGroups: (AdminNavGroup | ShellNavGroup)[];
  /** True when the resolved appearance is dark. */
  isDark: boolean;
  onToggleMenu: () => void;
  onSignOut: () => void | Promise<void>;
  portalMode?: boolean;
  organizationName?: string;
  organizationType?: string;
  portalEmail?: string;
}>;

/** Larkon topbar: `header.topbar > .navbar-header` with `.topbar-item` buttons. */
export function AdminTopbar({
  sectionTitle,
  navGroups,
  isDark,
  onToggleMenu,
  onSignOut,
  organizationName,
  organizationType,
  portalEmail,
  portalMode = false,
}: AdminTopbarProps) {
  const [themeOpen, setThemeOpen] = useState(false);
  const { setAppearance } = useAdminTheme();
  const { t, lang } = useAdminI18n();

  return (
    <>
      <header className="topbar" lang={lang}>
        <div className="navbar-header">
          <div className="flex min-w-0 items-center">
            <div className="topbar-item">
              <button type="button" className="button-toggle-menu me-2" onClick={onToggleMenu} aria-label={t("shell.menuToggle")}>
                <SolarIcon name="hamburger-menu-broken" size={24} />
              </button>
            </div>
            <div className="topbar-item">
              <h4 className="topbar-button pointer-events-none m-0 truncate text-base font-bold uppercase" style={{ maxWidth: "40vw" }}>
                {organizationName ? `${organizationName} · ` : ""}{sectionTitle}
              </h4>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <div className="topbar-item">
              <button
                type="button"
                className="topbar-button"
                id="light-dark-mode"
                onClick={() => setAppearance(isDark ? "light" : "dark")}
                aria-label={isDark ? t("shell.lightMode") : t("shell.darkMode")}
                title={isDark ? t("shell.lightMode") : t("shell.darkMode")}
              >
                <SolarIcon name={isDark ? "sun-bold-duotone" : "moon-bold-duotone"} size={24} />
              </button>
            </div>
      {!portalMode ? <div className="topbar-item">
              <AdminLanguageSwitch />
            </div> : null}
            <div className="topbar-item">
              {portalMode ? <PortalNotificationsMenu /> : <AdminNotificationsMenu />}
            </div>
            {!portalMode ? <div className="topbar-item pd-hide-sm">
              <AdminPermissionMenu />
            </div> : null}
            <div className="topbar-item pd-hide-sm">
              <button
                type="button"
                className="topbar-button"
                onClick={() => setThemeOpen(true)}
                aria-label={t("shell.themeSettings")}
                title={t("shell.themeSettings")}
              >
                <SolarIcon name="settings-bold-duotone" size={24} />
              </button>
            </div>
            <div className="topbar-item">
              <AdminProfileMenu onSignOut={onSignOut} portalEmail={portalEmail} identity={organizationName ? { name: organizationName, email: portalEmail ?? "", role: organizationType, settingsHref: "/portal/settings" } : undefined} />
            </div>
            <div className="app-search pd-topbar-search ms-2">
              <AdminNavSearch groups={navGroups} className="pd-larkon-search" portalMode={portalMode} />
            </div>
            {!portalMode ? <div className="topbar-item pd-topbar-search-compact">
              <AdminNavSearch groups={navGroups} compact className="topbar-button" />
            </div> : null}
          </div>
        </div>
      </header>
      <AdminThemeCustomizer open={themeOpen} onClose={() => setThemeOpen(false)} portalMode={portalMode} portalEmail={portalEmail} organizationName={organizationName} organizationType={organizationType} />
    </>
  );
}
