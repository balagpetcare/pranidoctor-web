import type { LucideIcon } from "lucide-react";

export type ShellNavItem = {
  href: string;
  labelBn: string;
  titleEn: string;
  icon?: LucideIcon;
  iconName?: string;
  section?: string;
  roles?: readonly string[];
  capability?: string;
  permission?: string | string[];
};
export type ShellNavGroup = {
  id: string;
  labelEn: string;
  labelBn: string;
  titleEn: string;
  icon?: LucideIcon;
  iconName?: string;
  roles?: readonly string[];
  children: ShellNavItem[];
};
export function filterShellNavGroups(groups: ShellNavGroup[]): ShellNavGroup[] {
  return groups.map((group) => ({ ...group, children: group.children.slice() })).filter((group) => group.children.length > 0);
}
export function resolveShellActiveHref(pathname: string, items: ShellNavItem[]): string | null {
  for (const item of [...items].sort((a, b) => b.href.length - a.href.length)) {
    if (item.href === "/admin" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`)) return item.href;
  }
  return null;
}
