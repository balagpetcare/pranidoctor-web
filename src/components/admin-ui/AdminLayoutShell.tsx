"use client";

import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Toaster } from "sonner";

import { AdminAuthProvider, useAdminAuth } from "@/lib/admin-auth/AdminAuthProvider";
import { AdminLanguageProvider, useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import { cn } from "@/lib/cn";

import {
  ADMIN_NAV_GROUPS,
  filterAdminNavGroups,
  getSectionTitleFromPath,
} from "./admin-nav";
import type { AdminNavGroup } from "./admin-nav";
import type { ShellNavGroup } from "./shell-nav";
import { filterAdminNavGroupsForActor } from "./admin-nav-permissions";
import { AdminDialogHost } from "./admin-dialogs";
import { AdminFooter } from "./AdminFooter";
import { AdminSidebar } from "./AdminSidebar";
import { AdminThemeProvider } from "./AdminThemeProvider";
import { AdminTopbar } from "./AdminTopbar";
import { AdminWorkspace } from "./AdminWorkspace";
import { AdminMonitoringProvider } from "./AdminMonitoringProvider";
import { AdminLegalGate } from "@/components/admin/legal/AdminLegalGate";
import { useAdminTheme } from "./useAdminTheme";

function AdminLayoutShellInner({
  children,
  navGroups: providedNavGroups,
  portalMode = false,
  organizationName,
  organizationType,
  brandHref,
  brandName,
  onPortalSignOut,
  portalEmail,
}: Readonly<{
  children: React.ReactNode;
  navGroups?: ShellNavGroup[];
  portalMode?: boolean;
  organizationName?: string;
  organizationType?: string;
  brandHref?: string;
  brandName?: string;
  onPortalSignOut?: () => void | Promise<void>;
  portalEmail?: string;
}>) {
  const { logout, user, status } = useAdminAuth();
  const pathname = usePathname() ?? "/admin";
  const isEnterprise = pathname.startsWith("/enterprise");
  const [mobilePath, setMobilePath] = useState(pathname);
  const [mobileOpen, setMobileOpen] = useState(false);
  if (mobilePath !== pathname) {
    setMobilePath(pathname);
    if (mobileOpen) setMobileOpen(false);
  }
  const { t, lang } = useAdminI18n();
  const sectionTitle = portalMode ? "Workspace" : getSectionTitleFromPath(pathname, lang);
  const authLoading = status === "loading";
  const { appearance, sidebarMode, sidebarTheme, topbarTheme, topbarSticky, footerVisible, contentWidth, setSidebarMode } =
    useAdminTheme();

  const [systemDark, setSystemDark] = useState(false);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const small = window.matchMedia("(max-width: 1140px)");
    const sync = () => {
      setSystemDark(dark.matches);
      setNarrow(small.matches);
    };
    sync();
    dark.addEventListener("change", sync);
    small.addEventListener("change", sync);
    return () => {
      dark.removeEventListener("change", sync);
      small.removeEventListener("change", sync);
    };
  }, []);
  const isDark = appearance === "dark" || (appearance === "system" && systemDark);
  const menuSize = narrow
    ? "hidden"
    : sidebarMode === "collapsed"
      ? "condensed"
      : sidebarMode === "hover"
        ? "sm-hover"
        : sidebarMode === "hover-active"
          ? "sm-hover-active"
          : "default";

  const navGroups = useMemo(() => {
    if (portalMode) return providedNavGroups ?? [];
    const base = filterAdminNavGroups(ADMIN_NAV_GROUPS);
    return filterAdminNavGroupsForActor(base, user, { authLoading });
  }, [providedNavGroups, portalMode, user, authLoading]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  return (
    <div
      id="pd-admin-root"
      data-pd-admin="shell"
      data-enterprise={isEnterprise ? "true" : "false"}
      data-admin-appearance={appearance}
      data-bs-theme={isDark ? "dark" : "light"}
      data-menu-color={isDark ? "dark" : sidebarTheme}
      data-topbar-color={isDark ? "dark" : topbarTheme}
      data-topbar-sticky={topbarSticky ? "true" : "false"}
      lang={lang}
      data-menu-size={menuSize}
      data-content-width={contentWidth}
      className={cn(mobileOpen && "sidebar-enable")}
    >
      <div className="wrapper">
        <AdminTopbar
          sectionTitle={sectionTitle}
          navGroups={navGroups}
          isDark={isDark}
          onToggleMenu={() => {
            if (narrow) setMobileOpen((v) => !v);
            else setSidebarMode(sidebarMode === "collapsed" ? "expanded" : "collapsed");
          }}
          onSignOut={() => void (onPortalSignOut ? onPortalSignOut() : logout("manual"))}
          portalMode={portalMode}
          organizationName={organizationName}
          organizationType={organizationType}
          portalEmail={portalEmail}
        />
        <AdminSidebar
          groups={navGroups}
          pathname={pathname}
          onNavigate={() => setMobileOpen(false)}
          portalMode={portalMode}
          brandHref={brandHref}
          brandName={brandName}
        />
        {mobileOpen ? (
          <button
            type="button"
            className="pd-backdrop"
            aria-label={t("shell.menuClose")}
            onClick={() => setMobileOpen(false)}
          />
        ) : null}
        <div className="page-content">
          <AdminWorkspace
            pathname={pathname}
            contained={contentWidth === "contained" && !isEnterprise}
            portalMode={portalMode}
          >
            {children}
          </AdminWorkspace>
          {footerVisible ? <AdminFooter portalMode={portalMode} /> : null}
        </div>
        <AdminDialogHost />
        <Toaster
          richColors
          closeButton
          position="top-right"
          theme={isDark ? "dark" : "light"}
        />
      </div>
    </div>
  );
}

export function AdminLayoutShell({
  children,
  initialLang = "bn",
  navGroups,
  portalMode = false,
  organizationName,
  organizationType,
  brandHref,
  brandName,
  onPortalSignOut,
  portalEmail,
}: Readonly<{
  children: React.ReactNode;
  initialLang?: AdminLang;
  navGroups?: ShellNavGroup[];
  portalMode?: boolean;
  organizationName?: string;
  organizationType?: string;
  brandHref?: string;
  brandName?: string;
  onPortalSignOut?: () => void | Promise<void>;
  portalEmail?: string;
}>) {
  return (
    <AdminLanguageProvider initialLang={initialLang}>
    <AdminThemeProvider>
      <AdminAuthProvider active={!portalMode}>
        <AdminMonitoringProvider>
          <AdminLayoutShellInner navGroups={navGroups} portalMode={portalMode} organizationName={organizationName} organizationType={organizationType} brandHref={brandHref} brandName={brandName} onPortalSignOut={onPortalSignOut} portalEmail={portalEmail}>{children}</AdminLayoutShellInner>
          <AdminLegalGate />
        </AdminMonitoringProvider>
      </AdminAuthProvider>
    </AdminThemeProvider>
    </AdminLanguageProvider>
  );
}
