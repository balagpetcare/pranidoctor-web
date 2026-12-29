"use client";

import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Fragment, useMemo, useState, type ReactNode } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { SolarIcon } from "./SolarIcon";
import { useAdminTheme } from "./useAdminTheme";
import {
  getAdminNavSectionsForSidebar,
} from "./admin-nav-sections";
import type { ShellNavGroup, ShellNavItem } from "./shell-nav";
import {
  filterAdminNavGroups,
  groupNavLinks,
  resolveAdminActiveHref,
  type AdminNavGroup,
  type AdminNavItem,
} from "./admin-nav";

type AdminSidebarGroup = AdminNavGroup & { iconName?: string };

export type AdminSidebarProps = Readonly<{
  groups: (AdminSidebarGroup | ShellNavGroup)[];
  pathname: string;
  /** Called after a link is followed (closes the mobile drawer). */
  onNavigate?: () => void;
  brandHref?: string;
  brandName?: string;
  portalMode?: boolean;
}>;

/**
 * Larkon vertical navigation (`.main-nav`, `.menu-title`, `.nav-item`, `.sub-navbar-nav`).
 * Markup/class names mirror the template; menu data comes from ADMIN_NAV_GROUPS.
 */
/** Items of one group split under their sub-headings (order of first appearance); items without a heading come first. */
function sectionedChildren(children: (AdminNavItem | ShellNavItem)[]): { title: string | null; items: (AdminNavItem | ShellNavItem)[] }[] {
  const parts: { title: string | null; items: (AdminNavItem | ShellNavItem)[] }[] = [];
  const index = new Map<string | null, number>();
  for (const c of children) {
    const key = c.section ?? null;
    const at = index.get(key);
    if (at === undefined) {
      index.set(key, parts.length);
      parts.push({ title: key, items: [c] });
    } else {
      parts[at]!.items.push(c);
    }
  }
  return parts.sort((a, b) => Number(a.title !== null) - Number(b.title !== null));
}

export function AdminSidebar({ groups, pathname, onNavigate, brandHref = "/admin", brandName, portalMode = false }: AdminSidebarProps) {
  const { t, lang, pick } = useAdminI18n();
  const { sidebarMode, setSidebarMode } = useAdminTheme();
  const normalized =
    pathname.endsWith("/") && pathname !== "/" ? pathname.slice(0, -1) : pathname;

  const filteredGroups = useMemo(() => filterAdminNavGroups(groups as AdminNavGroup[]), [groups]);
  const sections = useMemo(
    () => portalMode
      ? filteredGroups.map((group) => ({ id: group.id, titleBn: group.labelEn, titleKey: "sec.dash" as const, groups: [group] }))
      : getAdminNavSectionsForSidebar(filteredGroups),
    [filteredGroups, portalMode],
  );
  const activeHref = useMemo(
    () => resolveAdminActiveHref(normalized, filteredGroups.flatMap((g) => g.children)),
    [normalized, filteredGroups],
  );
  const activeGroupId = useMemo(
    () => filteredGroups.find((g) => g.children.some((c) => c.href === activeHref))?.id ?? null,
    [filteredGroups, activeHref],
  );

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const expansionKey = (id: string) => (activeHref ?? "") + ":" + id;
  const toggle = (id: string, active: boolean) =>
    setExpanded(prev => ({ ...prev, [expansionKey(id)]: !(prev[expansionKey(id)] ?? active) }));

  const entries: ReactNode[] = [];
  sections.forEach((section, idx) => {
    entries.push(
      <li key={`${section.id}-title`} className={cn("menu-title", idx !== 0 && "mt-2")}>
        {portalMode ? section.titleBn : t(section.titleKey)}
      </li>,
    );
    for (const group of section.groups) {
      const Icon = group.icon;
      const links = portalMode ? [] : groupNavLinks(group.children);
      if (portalMode ? group.children.length === 1 : links.length === 1) {
        const item = group.children[0]!;
        const ItemIcon = portalMode ? item.icon : Icon;
        const active = group.children.some((c) => c.href === activeHref);
        entries.push(
          <li key={group.id} className="nav-item">
            <Link
              href={item.href}
              className={cn("nav-link", active && "active")}
              aria-current={active ? "page" : undefined}
              title={portalMode ? pick(item.titleEn, item.labelBn) : pick(group.titleEn, group.labelBn)}
              onClick={onNavigate}
            >
              <span className="nav-icon">
                {portalMode && (item as ShellNavItem).iconName ? <SolarIcon name={(item as ShellNavItem).iconName!} size={20} /> : <ItemIcon aria-hidden />}
              </span>
              <span className="nav-text">
                {portalMode ? pick(item.labelBn, item.titleEn) : pick(group.labelBn, group.labelEn)}
              </span>
            </Link>
          </li>,
        );
        continue;
      }
      const hasActive = group.id === activeGroupId;
      const open = expanded[expansionKey(group.id)] ?? hasActive;
      entries.push(
        <li key={group.id} className="nav-item">
          <div
            role="button"
            tabIndex={0}
            aria-expanded={open}
            className={cn("nav-link", hasActive && "active")}
            title={pick(group.titleEn, group.labelBn)}
            onClick={() => toggle(group.id, hasActive)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggle(group.id, hasActive);
              }
            }}
          >
              <span className="nav-icon">
                {portalMode && (group as ShellNavGroup).iconName ? <SolarIcon name={(group as ShellNavGroup).iconName!} size={20} /> : <Icon aria-hidden />}
              </span>
            <span className="nav-text">{pick(group.labelBn, group.labelEn)}</span>
            <ChevronDown className="menu-arrow ms-auto" aria-hidden />
          </div>
          <div className={cn("collapse", open && "show")}>
            <ul className="nav sub-navbar-nav">
              {links.map((entry) => {
                const active = entry.items.some((c) => c.href === activeHref);
                return (
                  <li key={entry.id} className="sub-nav-item">
                    <Link
                      href={entry.items[0]!.href}
                      className={cn("sub-nav-link", active && "active")}
                      aria-current={active ? "page" : undefined}
                      title={entry.items.map((c) => pick(c.labelBn, c.titleEn)).join(", ")}
                      onClick={onNavigate}
                    >
                      <span className="nav-text">{pick(entry.labelBn, entry.labelEn)}</span>
                    </Link>
                  </li>
                );
              })}
              {(portalMode ? sectionedChildren(group.children) : []).map((part) => (
                <Fragment key={part.title ?? "_"}>
                  {part.title ? (
                    <li className="sub-nav-item" role="presentation" style={{ padding: "8px 14px 2px", fontSize: 11, letterSpacing: 0.3, opacity: 0.55, fontWeight: 600 }}>
                      {part.title}
                    </li>
                  ) : null}
                  {part.items.map((child) => (
                    <li key={child.href} className="sub-nav-item">
                      <Link
                        href={child.href}
                        className={cn("sub-nav-link", child.href === activeHref && "active")}
                        aria-current={child.href === activeHref ? "page" : undefined}
                        title={pick(child.titleEn, child.labelBn)}
                        onClick={onNavigate}
                      >
                        <span className="nav-text">{pick(child.labelBn, child.titleEn)}</span>
                      </Link>
                    </li>
                  ))}
                </Fragment>
              ))}
            </ul>
          </div>
        </li>,
      );
    }
  });

  return <div className="main-nav" lang={lang}>
      <div className="logo-box">
        <Link href={brandHref} className="pd-logo-link" aria-label={t("shell.homeAria")} onClick={onNavigate}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-sm.png" width={241} height={256} className="logo-sm" alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-full.png" width={900} height={253} className="logo-lg" alt={brandName ?? t("brand.name")} />
        </Link>
      </div>
      <button
        type="button"
        className="button-sm-hover"
        aria-label={t("shell.pinSidebar")}
        title={t("shell.pinSidebar")}
        onClick={() => setSidebarMode(sidebarMode === "hover" ? "hover-active" : "hover")}
      >
        <SolarIcon name="double-alt-arrow-right-bold-duotone" size={22} className="button-sm-hover-icon" />
      </button>
      <div className="scrollbar">
        <nav aria-label={t("shell.navLabel")}>
          <ul className="navbar-nav" id="navbar-nav">
            {entries}
          </ul>
        </nav>
      </div>
    </div>;
}
