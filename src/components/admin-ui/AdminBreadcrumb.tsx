"use client";

import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { useMemo } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { buildAdminBreadcrumbs } from "./admin-breadcrumbs";

export type AdminBreadcrumbProps = Readonly<{
  pathname: string;
  className?: string;
  portalMode?: boolean;
}>;

const PORTAL_LABELS: Record<string, string> = {
  portal: "Portal", medicine: "Medicine", usage: "Usage", products: "Catalogue", reports: "Reports",
  semen: "Semen", catalog: "Catalogue", tickets: "Support tickets", council: "Council", registry: "Doctor registry",
  cases: "Council cases", authority: "Authority", "disease-surveillance": "Disease surveillance",
  bulls: "Bulls", batches: "Batches & production", stock: "Central stock", technicians: "Technicians",
  alerts: "Alerts", changes: "My requests", members: "Members",
};

function buildPortalBreadcrumbs(pathname: string): { href?: string; label: string }[] {
  const parts = pathname.replace(/^\/+/, "").split("/").filter(Boolean);
  const crumbs: { href?: string; label: string }[] = [{ href: "/portal", label: "Portal" }];
  if (parts.length <= 1) return [...crumbs, { label: "Dashboard" }];
  parts.slice(1).forEach((part, index, list) => {
    crumbs.push({ href: index === list.length - 1 ? undefined : `/${parts.slice(0, index + 2).join("/")}`, label: PORTAL_LABELS[part] ?? part.replace(/-/g, " ") });
  });
  return crumbs;
}

export function AdminBreadcrumb({ pathname, className, portalMode = false }: AdminBreadcrumbProps) {
  const { t, lang } = useAdminI18n();
  const crumbs = useMemo(() => portalMode ? buildPortalBreadcrumbs(pathname) : buildAdminBreadcrumbs(pathname, lang), [pathname, portalMode, lang]);

  if (crumbs.length <= 1) {
    return null;
  }

  const last = crumbs.length - 1;
  // On small screens keep: home › … › parent › current. Middle crumbs are hidden from `sm` down.
  const isMiddle = (i: number) => crumbs.length > 3 && i > 0 && i < last - 1;

  return (
    <nav
      aria-label={t("shell.breadcrumb")}
      className={cn(
        "pd-admin-breadcrumb flex min-w-0 max-w-full flex-nowrap items-center gap-1 overflow-hidden text-xs text-[var(--pd-admin-muted)] sm:text-sm",
        className,
      )}
      lang={lang}
    >
      {crumbs.map((crumb, index) => {
        const isLast = index === last;
        const isFirst = index === 0;
        const middle = isMiddle(index);
        return (
          <span
            key={`${crumb.label}-${index}`}
            className={cn(
              "min-w-0 items-center gap-1",
              middle ? "hidden sm:inline-flex" : "inline-flex",
              isLast ? "flex-1 shrink" : "shrink-0 max-sm:shrink",
            )}
          >
            {index > 0 ? (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
            ) : null}
            {crumb.href && !isLast ? (
              <Link
                href={crumb.href}
                className="inline-flex min-w-0 max-w-[9rem] items-center gap-1 rounded-sm text-emerald-800 underline-offset-2 transition-colors hover:text-emerald-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300 sm:max-w-[16rem]"
                title={crumb.label}
              >
                {isFirst ? <Home className="h-3.5 w-3.5 shrink-0" aria-hidden /> : null}
                <span className="truncate">{crumb.label}</span>
              </Link>
            ) : (
              <span
                className={cn(
                  "inline-flex min-w-0 items-center gap-1",
                  isLast && "font-medium text-zinc-800 dark:text-zinc-100",
                )}
                aria-current={isLast ? "page" : undefined}
                title={crumb.label}
              >
                {isFirst ? <Home className="h-3.5 w-3.5 shrink-0" aria-hidden /> : null}
                <span className="truncate">{crumb.label}</span>
              </span>
            )}
            {index === 0 && crumbs.length > 3 ? (
              <span className="inline-flex items-center gap-1 sm:hidden" aria-hidden>
                <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                <span>…</span>
              </span>
            ) : null}
          </span>
        );
      })}
    </nav>
  );
}
