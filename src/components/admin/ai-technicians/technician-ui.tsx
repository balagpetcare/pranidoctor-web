"use client";

import { MoreHorizontal, Search, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import { cn } from "@/lib/cn";

export const TECHNICIAN_PAGE_SIZES = [20, 50, 100] as const;

export const technicianLinkClass = "font-medium text-[var(--pd-admin-app-fg)] hover:text-[#ff6c2f]";

export function technicianDate(iso: string | null, lang: AdminLang, withTime = true): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(lang === "en" ? "en-GB" : "bn-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}

/** Taka as entered: unlike `money()`, a fee with paisa is not rounded. */
export function technicianFee(bdt: string | null, n: (value: number) => string): string {
  if (bdt == null || bdt === "") return "—";
  const value = Number(bdt);
  return Number.isFinite(value) ? `৳ ${n(value)}` : bdt;
}

export function TechnicianAvatar({
  name,
  src,
  size = "sm",
}: Readonly<{ name: string | null; src?: string | null; size?: "sm" | "lg" }>) {
  const box = cn(
    "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ff6c2f]/15 font-semibold text-[#ff6c2f]",
    size === "lg" ? "size-20 text-2xl" : "size-10 text-sm",
  );
  if (src) {
    return (
      <span className={box}>
        {/* Authenticated same-origin file endpoint. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-full w-full object-cover" />
      </span>
    );
  }
  return (
    <span className={box} aria-hidden>
      {Array.from(name?.trim() ?? "")[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

/** Avatar, name (as a link) and contact lines: the first column of every technician table. */
export function TechnicianIdentity({
  name,
  href,
  email,
  phone,
}: Readonly<{ name: string | null; href: string; email: string | null; phone: string | null }>) {
  const { pick } = useAdminI18n();
  return (
    <span className="flex min-w-[15rem] items-center gap-3">
      <TechnicianAvatar name={name} />
      <span className="min-w-0">
        <Link href={href} className={technicianLinkClass}>
          {name?.trim() || pick("নাম দেওয়া হয়নি", "No name given")}
        </Link>
        <span className="block text-xs text-[var(--pd-admin-muted)]">{phone || pick("ফোন নেই", "No phone")}</span>
        {email ? <span className="block break-all text-xs text-[var(--pd-admin-muted)]">{email}</span> : null}
      </span>
    </span>
  );
}

export type TechnicianTab<K extends string> = Readonly<{ key: K; label: string; count?: number }>;

export function TechnicianTabs<K extends string>({
  tabs,
  value,
  label,
  onChange,
}: Readonly<{ tabs: readonly TechnicianTab<K>[]; value: K; label: string; onChange: (key: K) => void }>) {
  const { n } = useAdminI18n();
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {tabs.map((tab) => {
        const active = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(tab.key)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]",
              active
                ? "bg-orange-700 text-white"
                : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
            )}
          >
            {tab.label}
            {tab.count === undefined ? null : (
              <span
                className={cn(
                  "rounded-md px-1.5 text-xs tabular-nums",
                  active ? "bg-white/25" : "bg-[var(--pd-admin-app-bg)]",
                )}
              >
                {n(tab.count)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TechnicianSearch({
  applied,
  placeholder,
  onApply,
}: Readonly<{ applied: string; placeholder: string; onApply: (q: string) => void }>) {
  const { pick } = useAdminI18n();
  const [q, setQ] = useState(applied);
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onApply(q.trim());
      }}
    >
      <label className="min-w-[14rem] flex-1">
        <span className={adminLabelClass("mb-1.5")}>{pick("খুঁজুন", "Search")}</span>
        <input
          type="search"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder={placeholder}
          className={adminInputClass()}
        />
      </label>
      <AdminActionButton type="submit" className="min-h-[2.5rem]">
        <Search className="size-4" aria-hidden />
        {pick("খুঁজুন", "Search")}
      </AdminActionButton>
      {applied ? (
        <AdminActionButton
          variant="secondary"
          className="min-h-[2.5rem]"
          onClick={() => {
            setQ("");
            onApply("");
          }}
        >
          {pick("মুছুন", "Clear")}
        </AdminActionButton>
      ) : null}
    </form>
  );
}

export function FactList({ children }: Readonly<{ children: ReactNode }>) {
  return <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">{children}</dl>;
}

export function Fact({
  label,
  wide,
  children,
}: Readonly<{ label: string; wide?: boolean; children: ReactNode }>) {
  const empty = children === null || children === undefined || children === "";
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <dt className="text-xs text-[var(--pd-admin-muted)]">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-medium text-[var(--pd-admin-app-fg)]">
        {empty ? "—" : children}
      </dd>
    </div>
  );
}

export type RowMenuItem = Readonly<{
  key: string;
  label: string;
  icon: LucideIcon;
  danger?: boolean;
  href?: string;
  onSelect?: () => void;
}>;

const MENU_WIDTH = 220;

/** Overflow menu for a table row. Portalled, because the table scrolls and would clip it. */
export function RowMenu({
  label,
  items,
  disabled,
}: Readonly<{ label: string; items: readonly RowMenuItem[]; disabled?: boolean }>) {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!position) return;
    panel.current?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });
    const dismiss = () => setPosition(null);
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) dismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      dismiss();
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, [position]);

  if (items.length === 0) return null;

  const toggle = () => {
    if (position) {
      setPosition(null);
      return;
    }
    const rect = trigger.current!.getBoundingClientRect();
    const height = items.length * 40 + 16;
    setPosition({
      left: Math.max(8, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8)),
      top: rect.bottom + height + 8 < window.innerHeight ? rect.bottom + 4 : Math.max(8, rect.top - height - 4),
    });
  };

  const itemClass = (danger?: boolean) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm no-underline hover:bg-[var(--pd-admin-app-bg)] focus-visible:outline-2",
      danger ? "text-red-600 dark:text-red-400" : "text-[var(--pd-admin-app-fg)]",
    );

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="pd-larkon-action-btn"
        title={label}
        aria-label={label}
        aria-expanded={position !== null}
        disabled={disabled}
        onClick={toggle}
      >
        <MoreHorizontal className="size-4" aria-hidden />
      </button>
      {position
        ? createPortal(
            <div
              ref={panel}
              role="group"
              aria-label={label}
              style={{ position: "fixed", ...position, width: MENU_WIDTH, zIndex: 1050 }}
              className="rounded-xl border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-1.5 shadow-lg"
            >
              {items.map(({ key, label: text, icon: Icon, danger, href, onSelect }) =>
                href ? (
                  <Link key={key} href={href} className={itemClass(danger)}>
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {text}
                  </Link>
                ) : (
                  <button
                    key={key}
                    type="button"
                    className={itemClass(danger)}
                    onClick={() => {
                      setPosition(null);
                      onSelect?.();
                    }}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {text}
                  </button>
                ),
              )}
            </div>,
            document.getElementById("pd-admin-root") ?? document.body,
          )
        : null}
    </>
  );
}

/**
 * Loads one admin list. The answer to an older request is dropped, so switching tabs quickly never shows the wrong
 * rows, and the raw error is kept so the page can translate it when the language changes without loading again.
 */
export function useAdminList<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const id = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const next = await readAdminJson<T>(await adminFetch(url));
      if (id === latest.current) setData(next);
    } catch (e) {
      if (id !== latest.current) return;
      setData(null);
      setError(e);
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    void reload();
    return () => {
      latest.current += 1;
    };
  }, [reload]);

  return { data, error, loading, reload };
}

/**
 * Totals per status, read from the list endpoint itself (`limit=1`), so a count always equals what its tab shows.
 * A status whose request fails has no count: a missing figure is honest, a zero is not.
 */
export function useStatusCounts<K extends string>(
  statuses: readonly K[],
  urlFor: (status: K) => string,
  totalOf: (data: unknown) => number,
) {
  const [counts, setCounts] = useState<Partial<Record<K, number>>>({});
  const reload = useCallback(async () => {
    const entries = await Promise.all(
      statuses.map(async (status) => {
        try {
          return [status, totalOf(await readAdminJson<unknown>(await adminFetch(urlFor(status))))] as const;
        } catch {
          return [status, undefined] as const;
        }
      }),
    );
    setCounts(Object.fromEntries(entries) as Partial<Record<K, number>>);
  }, [statuses, urlFor, totalOf]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { counts, reload };
}

/** Sum of the given counts, or undefined while any of them is unknown. */
export function sumCounts(...values: (number | undefined)[]): number | undefined {
  return values.some((value) => value === undefined)
    ? undefined
    : values.reduce<number>((total, value) => total + (value ?? 0), 0);
}
