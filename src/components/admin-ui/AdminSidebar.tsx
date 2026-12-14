"use client";

import Link from "next/link";
import { ChevronDown, PawPrint } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

import { getAdminNavSectionsForSidebar } from "./admin-nav-sections";
import {
  filterAdminNavGroups,
  resolveAdminActiveHref,
  type AdminNavGroup,
} from "./admin-nav";

export type AdminSidebarProps = Readonly<{
  groups: AdminNavGroup[];
  pathname: string;
  /** Called after a link is followed (closes the mobile drawer). */
  onNavigate?: () => void;
}>;

/**
 * Larkon vertical navigation (`.main-nav`, `.menu-title`, `.nav-item`, `.sub-navbar-nav`).
 * Markup/class names mirror the template; menu data comes from ADMIN_NAV_GROUPS.
 */
export function AdminSidebar({ groups, pathname, onNavigate }: AdminSidebarProps) {
  const normalized =
    pathname.endsWith("/") && pathname !== "/" ? pathname.slice(0, -1) : pathname;

  const filteredGroups = useMemo(() => filterAdminNavGroups(groups), [groups]);
  const sections = useMemo(
    () => getAdminNavSectionsForSidebar(filteredGroups),
    [filteredGroups],
  );
  const activeHref = useMemo(
    () => resolveAdminActiveHref(normalized, filteredGroups.flatMap((g) => g.children)),
    [normalized, filteredGroups],
  );
  const activeGroupId = useMemo(
    () => filteredGroups.find((g) => g.children.some((c) => c.href === activeHref))?.id ?? null,
    [filteredGroups, activeHref],
  );

  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const entries: ReactNode[] = [];
  sections.forEach((section, idx) => {
    entries.push(
      <li key={`${section.id}-title`} className={cn("menu-title", idx !== 0 && "mt-2")}>
        {section.titleBn}
      </li>,
    );
    for (const group of section.groups) {
      const Icon = group.icon;
      if (group.children.length === 1) {
        const item = group.children[0]!;
        const ItemIcon = item.icon;
        entries.push(
          <li key={group.id} className="nav-item">
            <Link
              href={item.href}
              className={cn("nav-link", item.href === activeHref && "active")}
              aria-current={item.href === activeHref ? "page" : undefined}
              title={item.titleEn}
              onClick={onNavigate}
            >
              <span className="nav-icon">
                <ItemIcon aria-hidden />
              </span>
              <span className="nav-text">{item.labelBn}</span>
            </Link>
          </li>,
        );
        continue;
      }
      const hasActive = group.id === activeGroupId;
      const open = hasActive || expanded.has(group.id);
      entries.push(
        <li key={group.id} className="nav-item">
          <div
            role="button"
            tabIndex={0}
            aria-expanded={open}
            className={cn("nav-link", hasActive && "active")}
            title={group.titleEn}
            onClick={() => toggle(group.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggle(group.id);
              }
            }}
          >
            <span className="nav-icon">
              <Icon aria-hidden />
            </span>
            <span className="nav-text">{group.labelBn}</span>
            <ChevronDown className="menu-arrow ms-auto" aria-hidden />
          </div>
          <div className={cn("collapse", open && "show")}>
            <ul className="nav sub-navbar-nav">
              {group.children.map((child) => (
                <li key={child.href} className="sub-nav-item">
                  <Link
                    href={child.href}
                    className={cn("sub-nav-link", child.href === activeHref && "active")}
                    aria-current={child.href === activeHref ? "page" : undefined}
                    title={child.titleEn}
                    onClick={onNavigate}
                  >
                    <span className="nav-text">{child.labelBn}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </li>,
      );
    }
  });

  return (
    <div className="main-nav" lang="bn">
      <div className="logo-box">
        <Link href="/admin" className="pd-brand" aria-label="প্রাণী ডাক্তার অ্যাডমিন — হোম" onClick={onNavigate}>
          <span className="pd-brand-mark logo-sm">
            <PawPrint size={20} aria-hidden />
          </span>
          <span className="logo-lg">
            <span className="pd-brand-mark">
              <PawPrint size={20} aria-hidden />
            </span>
            <span style={{ display: "flex", flexDirection: "column" }}>
              <span className="pd-brand-text">প্রাণী ডাক্তার</span>
              <span className="pd-brand-sub">অ্যাডমিন · Prani Doctor</span>
            </span>
          </span>
        </Link>
      </div>
      <div className="scrollbar">
        <nav aria-label="অ্যাডমিন মেনু">
          <ul className="navbar-nav" id="navbar-nav">
            {entries}
          </ul>
        </nav>
      </div>
    </div>
  );
}
