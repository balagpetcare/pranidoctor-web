"use client";

import { Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

export type AdminSectionNavItem = Readonly<{
  /** The id of the section element this entry scrolls to. */
  id: string;
  label: string;
  icon: LucideIcon;
  /** Omit when the section has nothing to complete. */
  state?: "done" | "todo";
}>;

/** Keeps a section heading clear of the sticky topbar (and of a sticky action bar under it) when it is jumped to. */
export const adminSectionScrollClass = "scroll-mt-[calc(var(--bs-topbar-height)+5rem)]";

/**
 * In-page section menu for long records: sticky beside the content on wide screens, a scrolling row above it on
 * narrow ones. `className` sets the sticky offset when something else is pinned above it.
 */
export function AdminSectionNav({
  items,
  className,
}: Readonly<{ items: readonly AdminSectionNavItem[]; className?: string }>) {
  const { pick } = useAdminI18n();
  const [active, setActive] = useState(items[0]?.id ?? "");
  const ids = items.map((item) => item.id).join("|");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-180px 0px -55% 0px" },
    );
    for (const id of ids.split("|")) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [ids]);

  return (
    <nav
      aria-label={pick("এই পেজের অংশ", "Sections on this page")}
      className={cn(
        "flex gap-1 overflow-x-auto rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-surface)] p-2 shadow-[var(--pd-admin-card-shadow)]",
        "lg:sticky lg:top-[calc(var(--bs-topbar-height)+0.5rem)] lg:flex-col lg:self-start lg:overflow-visible",
        className,
      )}
    >
      {items.map(({ id, label, icon: Icon, state }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={active === id ? "location" : undefined}
          onClick={() => setActive(id)}
          className={cn(
            "flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium no-underline transition-colors",
            active === id
              ? "bg-[#ff6c2f]/10 text-[#ff6c2f]"
              : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
          )}
        >
          <Icon className="size-4 shrink-0" aria-hidden />
          <span className="whitespace-nowrap lg:flex-1 lg:whitespace-normal">{label}</span>
          {state === "done" ? (
            <Check className="size-4 shrink-0 text-green-600 dark:text-green-400" aria-label={pick("সম্পন্ন", "Done")} />
          ) : state === "todo" ? (
            <span
              role="img"
              aria-label={pick("বাকি", "To do")}
              title={pick("বাকি", "To do")}
              className="mx-1 size-2 shrink-0 rounded-full bg-amber-500"
            />
          ) : null}
        </a>
      ))}
    </nav>
  );
}
