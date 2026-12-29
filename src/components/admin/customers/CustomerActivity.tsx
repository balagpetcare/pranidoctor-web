"use client";

import {
  Beef, ClipboardList, Coins, FileCheck, Flag, KeyRound, LifeBuoy, Package, ShieldAlert, ShoppingBag, Star, Syringe, Tractor, UserCog, Video, Wallet, Wheat, type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { statusVariant, type RecordRow } from "./customer-api";
import { LoadingRows, MoreButton, useRecordPages } from "./CustomerRecords";
import { useCustomerFormat } from "./customer-ui";

type ActivityRow = RecordRow & { source: string };
type ActivityPage = { rows: ActivityRow[]; next: string | null };

/** What happened, and which cells say it best. `code` cells are translated. */
export type TimelineSource = { icon: LucideIcon; label: readonly [bn: string, en: string]; text?: string[]; code?: string[]; /** The text cells are numbers in this unit. */ unit?: readonly [bn: string, en: string]; /** The time is a calendar day. */ dayOnly?: boolean };
const SOURCE: Record<string, TimelineSource> = {
  farms: { icon: Tractor, label: ["খামার যোগ করেছেন", "Added a farm"], text: ["name"] },
  flocks: { icon: Tractor, label: ["হাঁস-মুরগির ব্যাচ যোগ করেছেন", "Added a flock"], text: ["name"] },
  animals: { icon: Beef, label: ["পশু নিবন্ধন করেছেন", "Registered an animal"], text: ["name"] },
  vaccinations: { icon: Syringe, label: ["টিকার তথ্য দিয়েছেন", "Recorded a vaccination"], text: ["name"] },
  dewormings: { icon: Syringe, label: ["কৃমিনাশকের তথ্য দিয়েছেন", "Recorded a deworming"], text: ["name"] },
  rations: { icon: Wheat, label: ["রেশন চালু করেছেন", "Started a ration"], text: ["animal"] },
  serviceRequests: { icon: ClipboardList, label: ["সেবা চেয়েছেন", "Requested a service"], text: ["title", "provider"] },
  aiRequests: { icon: ClipboardList, label: ["প্রজনন সেবা চেয়েছেন", "Requested insemination"], code: ["animal"], text: ["provider"] },
  consultations: { icon: Video, label: ["অনলাইন পরামর্শ নিয়েছেন", "Booked an online consultation"], text: ["provider"] },
  reviews: { icon: Star, label: ["রিভিউ দিয়েছেন", "Wrote a review"], text: ["title"] },
  work: { icon: ClipboardList, label: ["সেবাদাতা হিসেবে কাজ পেয়েছেন", "Received a job as provider"], text: ["title", "customer"] },
  aiWork: { icon: ClipboardList, label: ["প্রজনন সেবার কাজ পেয়েছেন", "Received an insemination job"], code: ["animal"], text: ["place"] },
  doctorCalls: { icon: Video, label: ["অনলাইনে রোগী দেখেছেন", "Online patient as doctor"], text: ["customer"] },
  shopOrders: { icon: ShoppingBag, label: ["শপে অর্ডার করেছেন", "Placed a shop order"], text: ["no"] },
  shopReturns: { icon: Package, label: ["পণ্য ফেরত চেয়েছেন", "Asked to return a product"], text: ["no"] },
  pdOrders: { icon: ShoppingBag, label: ["প্রাণী ডাক্তার পণ্য অর্ডার করেছেন", "Ordered a Prani Doctor product"], text: ["title"] },
  walletTxns: { icon: Wallet, label: ["ওয়ালেট লেনদেন", "Wallet transaction"], code: ["kind", "reason"] },
  topUps: { icon: Coins, label: ["ওয়ালেটে টাকা যোগ", "Wallet top-up"], text: ["no"] },
  payments: { icon: Coins, label: ["সেবার পেমেন্ট", "Service payment"], code: ["method"] },
  tickets: { icon: LifeBuoy, label: ["সাপোর্ট টিকেট খুলেছেন", "Opened a support ticket"], text: ["title"] },
  complaints: { icon: Flag, label: ["অভিযোগ করেছেন", "Filed a complaint"], text: ["provider"] },
  violations: { icon: ShieldAlert, label: ["যোগাযোগ নিয়মভঙ্গ ধরা পড়েছে", "Contact rule violation"], text: ["kinds"] },
  logins: { icon: KeyRound, label: ["লগইন", "Sign-in"], code: ["action", "channel"] },
  consents: { icon: FileCheck, label: ["শর্তে সম্মতি দিয়েছেন", "Accepted terms"], code: ["title"] },
  staffActions: { icon: UserCog, label: ["স্টাফের কাজ", "Staff action"], code: ["action"], text: ["actor", "reason"] },
};

const GROUPS = [
  { key: "", label: ["সব", "All"] },
  { key: "farm", label: ["খামার", "Farm"] },
  { key: "service", label: ["সেবা", "Services"] },
  { key: "money", label: ["লেনদেন", "Money"] },
  { key: "support", label: ["সাপোর্ট", "Support"] },
  { key: "security", label: ["লগইন", "Sign-in"] },
  { key: "admin", label: ["অ্যাডমিন", "Admin"] },
] as const;

export function CustomerActivity({ userId, seePrivate, limit, compact = false }: Readonly<{ userId: string; seePrivate: boolean; limit?: number; compact?: boolean }>) {
  const { pick } = useAdminI18n();
  const [group, setGroup] = useState("");
  const query = new URLSearchParams({ ...(group ? { group } : {}), ...(limit ? { limit: String(limit) } : {}) }).toString();
  return (
    <AdminCard
      flush
      title={compact ? pick("সাম্প্রতিক কার্যক্রম", "Recent activity") : pick("সব কার্যক্রম", "All activity")}
      subtitle={compact ? undefined : pick("খামার, সেবা, লেনদেন, লগইন ও স্টাফের কাজ, নতুন থেকে পুরোনো।", "Farm, services, money, sign-ins and staff actions, newest first.")}
    >
      {compact ? null : (
        <ChipGroup label={pick("কার্যক্রমের ধরন", "Kind of activity")} items={GROUPS.filter((g) => seePrivate || g.key !== "admin")} value={group} onChange={setGroup} />
      )}
      <Timeline key={query} path={`customers/${userId}/activity${query ? `?${query}` : ""}`} sources={SOURCE} compact={compact} />
    </AdminCard>
  );
}

export function ChipGroup({ label, items, value, onChange }: Readonly<{ label: string; items: readonly { key: string; label: readonly [bn: string, en: string] }[]; value: string; onChange: (key: string) => void }>) {
  const { pick } = useAdminI18n();
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5 border-b border-[var(--pd-admin-border)] px-5 py-3">
      {items.map((g) => (
        <button
          key={g.key}
          type="button"
          aria-pressed={value === g.key}
          onClick={() => onChange(g.key)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]",
            value === g.key ? "bg-orange-700 text-white" : "text-[var(--pd-admin-muted)] hover:bg-[var(--pd-admin-app-bg)] hover:text-[var(--pd-admin-app-fg)]",
          )}
        >
          {pick(g.label[0], g.label[1])}
        </button>
      ))}
    </div>
  );
}

export function Timeline({ path, sources, compact }: Readonly<{ path: string; sources: Record<string, TimelineSource>; compact: boolean }>) {
  const { pick } = useAdminI18n();
  const f = useCustomerFormat();
  const { data, error, busy, more, retry } = useRecordPages<ActivityPage>(path);
  const rows = data?.rows as ActivityRow[] | undefined;
  if (error && !rows) return <div className="p-5"><AdminErrorState message={error} onRetry={retry} /></div>;
  if (!rows) return <LoadingRows />;
  if (rows.length === 0) return <p className="px-6 py-8 text-center text-sm text-[var(--pd-admin-muted)]">{pick("কোনো কার্যক্রম নেই", "No activity")}</p>;
  return (
    <>
      <ol className="divide-y divide-[var(--pd-admin-border)]">
        {rows.map((row) => {
          const s = sources[row.source];
          const Icon = s?.icon ?? ClipboardList;
          const parts = [
            ...(s?.code ?? []).flatMap((k) => (row[k] ? [f.code(String(row[k]))] : [])),
            ...(s?.text ?? []).flatMap((k) => (row[k] ? [s?.unit ? `${f.n(Number(row[k]))} ${pick(s.unit[0], s.unit[1])}` : String(row[k])] : [])),
          ];
          return (
            <li key={`${row.source}-${row.id}`} className="flex items-start gap-3 px-5 py-3">
              <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#ff6c2f]/10 text-[#c2410c] dark:text-[#ff6c2f]">
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[var(--pd-admin-app-fg)]">{s ? pick(s.label[0], s.label[1]) : f.code(row.source)}</p>
                {parts.length ? <p className="break-words text-sm text-[var(--pd-admin-muted)]">{parts.join(" · ")}</p> : null}
                <time dateTime={row.at} className="text-xs text-[var(--pd-admin-muted)]">{f.date(row.at, !s?.dayOnly)}</time>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {row.amount != null ? <span className="text-sm font-semibold tabular-nums text-[var(--pd-admin-app-fg)]">{f.taka(String(row.amount))}</span> : null}
                {typeof row.status === "string" ? <AdminBadge variant={statusVariant(row.status)}>{f.code(row.status)}</AdminBadge> : null}
              </div>
            </li>
          );
        })}
      </ol>
      {data?.next && !compact ? <MoreButton busy={busy} onClick={() => void more()} /> : null}
    </>
  );
}
