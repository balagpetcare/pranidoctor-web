"use client";

import { Menu, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/cn";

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
  onOpenMobileMenu: () => void;
  onSignOut: () => void | Promise<void>;
}>;

function TopbarActions({
  onSignOut,
  onOpenTheme,
}: Readonly<{
  onSignOut: () => void | Promise<void>;
  onOpenTheme: () => void;
}>) {
  return (
    <>
      <AdminNotificationsMenu />
      <AdminPermissionMenu />
      <button
        type="button"
        className="pd-larkon-icon-btn"
        onClick={onOpenTheme}
        aria-label="থিম সেটিংস"
        title="থিম সেটিংস"
      >
        <SlidersHorizontal className="h-5 w-5" aria-hidden />
      </button>
      <AdminProfileMenu onSignOut={onSignOut} />
    </>
  );
}

export function AdminTopbar({
  sectionTitle,
  navGroups,
  onOpenMobileMenu,
  onSignOut,
}: AdminTopbarProps) {
  const [themeCustomizerOpen, setThemeCustomizerOpen] = useState(false);
  const { sidebarMode, setSidebarMode, topbarSticky } = useAdminTheme();
  const sidebarCollapsed = sidebarMode === "collapsed";

  const stickyClass = topbarSticky ? "sticky top-0 z-30" : "relative z-30";

  return (
    <>
      <header
        className={cn(
          stickyClass,
          "flex h-[var(--pd-admin-topbar-h,3.75rem)] shrink-0 items-center gap-1.5 border-b border-[var(--pd-admin-border)] bg-[var(--pd-admin-topbar-bg)] px-2 backdrop-blur sm:gap-2 sm:px-3 md:hidden dark:border-zinc-800",
        )}
        lang="bn"
      >
        <button
          type="button"
          className="shrink-0 rounded-[var(--pd-admin-radius-sm)] p-2 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
          onClick={onOpenMobileMenu}
          aria-label="মেনু খুলুন"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-center text-sm font-semibold leading-snug text-zinc-900 dark:text-zinc-50">
          {sectionTitle}
        </h1>
        <div className="flex shrink-0 items-center gap-0.5">
          <AdminNavSearch groups={navGroups} compact />
          <TopbarActions
            onSignOut={onSignOut}
            onOpenTheme={() => setThemeCustomizerOpen(true)}
          />
        </div>
      </header>

      <header
        className={cn(
          "pd-admin-topbar-desktop hidden min-h-[var(--pd-admin-topbar-h,3.75rem)] shrink-0 flex-col border-b border-[var(--pd-admin-border)] bg-[var(--pd-admin-topbar-bg)] backdrop-blur md:flex dark:border-zinc-800",
          topbarSticky && "pd-admin-topbar-desktop sticky top-0 z-30",
        )}
        lang="bn"
      >
        <div className="flex h-[var(--pd-admin-topbar-h,3.75rem)] items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            className="pd-larkon-toggle hidden shrink-0 md:inline-flex"
            onClick={() => setSidebarMode(sidebarCollapsed ? "expanded" : "collapsed")}
            aria-label={sidebarCollapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
            title={sidebarCollapsed ? "সাইডবার বড় করুন" : "সাইডবার ছোট করুন"}
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>
          <span className="sr-only">{sectionTitle}</span>
          <AdminNavSearch groups={navGroups} className="pd-larkon-search hidden md:flex" />
          <div className="pd-larkon-topbar-actions ml-auto flex shrink-0 items-center gap-2">
            <TopbarActions
              onSignOut={onSignOut}
              onOpenTheme={() => setThemeCustomizerOpen(true)}
            />
          </div>
        </div>
      </header>

      <AdminThemeCustomizer
        open={themeCustomizerOpen}
        onClose={() => setThemeCustomizerOpen(false)}
      />
    </>
  );
}
