"use client";

import { Star } from "lucide-react";
import { useState, type ReactNode } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cleanApiMessage } from "@/lib/admin/toast";
import { cn } from "@/lib/cn";

import { ACCOUNT_KIND, ACCOUNT_STATUS, codeLabel, statusVariant, type AccountKind, type AccountStatus, type RecordRow } from "./customer-api";
import type { Column } from "./customer-sections";

/** The sentence for the admin, without the API's error code in front of it. */
export const errorText = (e: unknown): string => cleanApiMessage(e instanceof Error ? e.message : String(e));

const dayPart = (hour: number): string =>
  hour < 4 ? "রাত" : hour < 6 ? "ভোর" : hour < 12 ? "সকাল" : hour < 15 ? "দুপুর" : hour < 18 ? "বিকাল" : hour < 20 ? "সন্ধ্যা" : "রাত";

export function useCustomerFormat() {
  const { lang, n, pick } = useAdminI18n();
  const date = (iso: string | null, withTime = false): string => {
    if (!iso) return "—";
    const at = new Date(iso);
    const zone = { timeZone: "Asia/Dhaka" } as const;
    const day = at.toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD", { ...zone, day: "numeric", month: "short", year: "numeric" });
    if (!withTime) return day;
    if (lang === "en") return `${day}, ${at.toLocaleTimeString("en-GB", { ...zone, hour: "numeric", minute: "2-digit", hour12: true })}`;
    // Browsers write "PM" inside Bengali dates, so the part of the day is written out here.
    const hour = Number(at.toLocaleTimeString("en-GB", { ...zone, hour: "2-digit", hourCycle: "h23" }).slice(0, 2));
    const minute = at.toLocaleTimeString("en-GB", { ...zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).slice(3, 5);
    return `${day}, ${dayPart(hour)} ${n(hour % 12 || 12)}:${minute.replace(/\d/g, (d) => n(Number(d)))}`;
  };
  /** Keeps paisa when there is any: a balance must not be rounded. */
  const taka = (value: string | null): string => {
    const v = Number(value);
    return value === null || !Number.isFinite(v) ? "—" : `৳ ${n(v)}`;
  };
  return { date, taka, n, pick, code: (value: string) => codeLabel(value, pick) };
}

export function CustomerAvatar({ name, src, large = false, square = false }: Readonly<{ name: string | null; src: string | null; large?: boolean; square?: boolean }>) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#ff6c2f]/15 font-semibold text-[#c2410c] dark:text-[#ff6c2f]", square ? "rounded-lg" : "rounded-full", large ? "size-16 text-xl" : "size-10 text-sm")} aria-hidden>
      {src && !broken ? (
        // Authenticated same-origin file endpoint; the initial stands in when a photo is gone.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover" onError={() => setBroken(true)} />
      ) : (
        (Array.from(name?.trim() ?? "")[0]?.toUpperCase() ?? "?")
      )}
    </span>
  );
}

export function StatusBadge({ status }: Readonly<{ status: AccountStatus }>) {
  const { pick } = useAdminI18n();
  const s = ACCOUNT_STATUS[status] ?? ACCOUNT_STATUS.PENDING_VERIFICATION;
  return <AdminBadge variant={s.variant}>{pick(s.label[0], s.label[1])}</AdminBadge>;
}

export function KindBadges({ kinds }: Readonly<{ kinds: AccountKind[] }>) {
  const { pick } = useAdminI18n();
  return (
    <span className="flex flex-wrap gap-1">
      {kinds.map((k) => (
        <AdminBadge key={k} variant={k === "CUSTOMER" ? "neutral" : "info"}>
          {pick(ACCOUNT_KIND[k][0], ACCOUNT_KIND[k][1])}
        </AdminBadge>
      ))}
    </span>
  );
}

/** One value of a record row, drawn by its column's kind. */
export function RecordCell({ row, column }: Readonly<{ row: RecordRow; column: Column }>): ReactNode {
  const f = useCustomerFormat();
  const { lang } = useAdminI18n();
  const raw = (lang === "en" && column.en ? row[column.en] : null) ?? row[column.key];
  if (raw === null || raw === undefined || raw === "") return <span className="text-[var(--pd-admin-muted)]">—</span>;
  const text = String(raw);
  switch (column.kind) {
    case "status":
      return <AdminBadge variant={statusVariant(text)}>{f.code(text)}</AdminBadge>;
    case "code":
      return f.code(text);
    case "codes":
      return text.split(",").map(f.code).join(", ");
    case "money":
      return <span className="whitespace-nowrap tabular-nums">{f.taka(text)}</span>;
    case "date":
      return <span className="whitespace-nowrap">{f.date(text)}</span>;
    case "datetime":
      return <span className="whitespace-nowrap">{f.date(text, true)}</span>;
    case "number":
      return <span className="tabular-nums">{f.n(Number(text))}</span>;
    case "yesno":
      return raw ? f.pick("হ্যাঁ", "Yes") : f.pick("না", "No");
    case "stars":
      return (
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
          {f.n(Number(text))}
        </span>
      );
    default:
      return <span className="break-words">{text}</span>;
  }
}

/** Label and value pairs, two columns where there is room. */
export function Facts({ items }: Readonly<{ items: [label: string, value: ReactNode][] }>) {
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-[var(--pd-admin-muted)]">{label}</dt>
          <dd className="mt-1 break-words text-sm font-medium text-[var(--pd-admin-app-fg)]">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
