"use client";

import { Menu, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { useState } from "react";

import type { AdminNavGroup } from "./admin-nav";
import { AdminNavSearch } from "./AdminNavSearch";
import { AdminNotificationsMenu } from "./AdminNotificationsMenu";
import { AdminPermissionMenu } from "./AdminPermissionMenu";
import { AdminProfileMenu } from "./AdminProfileMenu";
import { AdminThemeCustomizer } from "./AdminThemeCustomizer";
import { useAdminTheme } from "./useAdminTheme";

export type AdminTopbarProps = Readonly<{
  sectionTitle: string;
  navGroups: AdminNavGroup[];
  /** True when the resolved appearance is dark. */
  isDark: boolean;
  onToggleMenu: () => void;
  onSignOut: () => void | Promise<void>;
}>;

/** Larkon topbar: `header.topbar > .navbar-header` with `.topbar-item` buttons. */
export function AdminTopbar({
  sectionTitle,
  navGroups,
  isDark,
  onToggleMenu,
  onSignOut,
}: AdminTopbarProps) {
  const [themeOpen, setThemeOpen] = useState(false);
  const { setAppearance } = useAdminTheme();

  return (
    <>
      <header className="topbar" lang="bn">
        <div className="navbar-header">
          <div className="flex items-center">
            <div className="topbar-item">
              <button
                type="button"
                className="button-toggle-menu me-2"
                style={{ marginRight: "0.5rem" }}
                onClick={onToggleMenu}
                aria-label="মেনু টগল করুন"
              >
                <Menu aria-hidden />
              </button>
            </div>
            <div className="topbar-item">
              <h4
                className="topbar-button pointer-events-none m-0 truncate text-base font-bold uppercase"
                style={{ maxWidth: "40vw" }}
              >
                {sectionTitle}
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
                aria-label={isDark ? "লাইট মোড" : "ডার্ক মোড"}
                title={isDark ? "লাইট মোড" : "ডার্ক মোড"}
              >
                {isDark ? <Sun aria-hidden /> : <Moon aria-hidden />}
              </button>
            </div>
            <div className="topbar-item">
              <AdminNotificationsMenu />
            </div>
            <div className="topbar-item">
              <AdminPermissionMenu />
            </div>
            <div className="topbar-item">
              <button
                type="button"
                className="topbar-button"
                onClick={() => setThemeOpen(true)}
                aria-label="থিম সেটিংস"
                title="থিম সেটিংস"
              >
                <SlidersHorizontal aria-hidden />
              </button>
            </div>
            <div className="topbar-item">
              <AdminProfileMenu onSignOut={onSignOut} />
            </div>
            <div className="app-search ms-2 hidden md:block" style={{ marginLeft: "0.5rem" }}>
              <AdminNavSearch groups={navGroups} className="pd-larkon-search flex" />
            </div>
            <div className="md:hidden">
              <AdminNavSearch groups={navGroups} compact />
            </div>
          </div>
        </div>
      </header>
      <AdminThemeCustomizer open={themeOpen} onClose={() => setThemeOpen(false)} />
    </>
  );
}
