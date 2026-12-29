"use client";

import Link from "next/link";
import { useMemo } from "react";

import { useAdminAuth } from "@/lib/admin-auth/AdminAuthProvider";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { ADMIN_NAV_GROUPS, resolveAdminPageTabs } from "./admin-nav";
import { filterAdminNavGroupsForActor } from "./admin-nav-permissions";

/** Tabs for the pages that share one sidebar link. Shows only pages the signed-in admin may open. */
export function AdminPageTabs({ pathname }: Readonly<{ pathname: string }>) {
  const { user, status } = useAdminAuth();
  const { pick } = useAdminI18n();
  const authLoading = status === "loading";
  const tabs = useMemo(
    () => (authLoading ? [] : resolveAdminPageTabs(pathname, filterAdminNavGroupsForActor(ADMIN_NAV_GROUPS, user))),
    [authLoading, pathname, user],
  );
  if (tabs.length === 0) return null;
  const link = tabs[0]!.link!;
  return (
    <nav
      aria-label={pick(link.labelBn, link.labelEn)}
      className="mb-4 flex gap-1.5 overflow-x-auto rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] p-2 shadow-[var(--pd-admin-card-shadow)]"
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href || pathname === `${tab.href}/` || (tab.href.startsWith("/enterprise/") && pathname.startsWith(`${tab.href}/`));
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            title={pick(tab.labelBn, tab.titleEn)}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]",
              active
                ? "bg-orange-700 text-white"
                : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
            )}
          >
            {tab.tab ? pick(tab.tab[0], tab.tab[1]) : pick(tab.labelBn, tab.titleEn)}
          </Link>
        );
      })}
    </nav>
  );
}
