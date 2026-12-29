"use client";

import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Inbox,
  Info,
  Mail,
  RefreshCw,
  Search,
  ServerCog,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TimerOff,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { AdminMailOutboxTable } from "./AdminMailOutboxTable";
import { DevLogNotice } from "./DevLogNotice";
import { expiryState, formatLogTime, relativeTime } from "./dev-log-format";
import { filterDevMail, useDevMailOutbox } from "./use-dev-mail-outbox";

type MobileEntry = {
  id: string;
  createdAtIso: string;
  phoneNormalized: string;
  phoneMasked: string;
  otpPlain: string | null;
  expiresAtIso: string;
  status: string;
};

type PortalEntry = {
  id: string;
  createdAtIso: string;
  emailNormalized: string;
  emailMasked: string;
  purpose: "LOGIN" | "STEP_UP";
  otpPlain: string | null;
  expiresAtIso: string;
  mailOk: boolean;
  ipAddress: string | null;
};

type Payload = {
  otpMode: string;
  entries: MobileEntry[];
  portal: { entries: PortalEntry[]; exposePlain: boolean };
  mail: { provider: string; devOutboxEnabled: boolean };
};

type ApiOk = { ok: true; data: Payload };

type Channel = "portal" | "mobile" | "outbox";

const TICK_MS = 1_000;
const AUTO_REFRESH_MS = 20_000;
const PAGE_SIZE = 25;
/** A code inside this window is about to expire — the pill turns amber before it dies. */
const EXPIRY_WARNING_SECONDS = 30;

const HEAD_CELL = "px-4 py-3 text-[0.8125rem] font-semibold text-[var(--pd-admin-app-fg)]";
const CELL = "px-4 py-3 align-middle";
/** Row hover comes from the Larkon table-layer CSS, which out-specifies any utility here. */
const ROW_HOVER = "transition-colors";
const FOCUS_RING =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6c2f]";

function MetaCell({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) {
  return (
    <div className="min-w-0 bg-[var(--pd-admin-surface)] px-4 py-3">
      <dt className="text-[0.6875rem] font-medium text-[var(--pd-admin-muted)]">{label}</dt>
      <dd className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--pd-admin-app-fg)]">
        {children}
      </dd>
    </div>
  );
}

function LogPager({
  page,
  total,
  onPage,
  disabled,
}: Readonly<{ page: number; total: number; onPage: (page: number) => void; disabled: boolean }>) {
  const { pick, n } = useAdminI18n();
  // A single page needs no pager; the toolbar already carries the entry count.
  if (total <= PAGE_SIZE) return null;
  const last = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  return (
    <nav
      className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pd-admin-border)] px-4 py-3"
      aria-label={pick("লগের পাতা", "Log pages")}
    >
      <p className="text-xs text-[var(--pd-admin-muted)]">
        {pick(`${n(from)}–${n(to)} দেখানো হচ্ছে / ${n(total)}`, `Showing ${n(from)}–${n(to)} of ${n(total)}`)}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className={cn("pd-area-page-btn", FOCUS_RING)}
          onClick={() => onPage(page - 1)}
          disabled={disabled || page <= 1}
          aria-label={pick("আগের পাতা", "Previous page")}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <span className="px-2 text-xs tabular-nums text-[var(--pd-admin-muted)]">
          {n(page)} / {n(last)}
        </span>
        <button
          type="button"
          className={cn("pd-area-page-btn", FOCUS_RING)}
          onClick={() => onPage(page + 1)}
          disabled={disabled || page >= last}
          aria-label={pick("পরের পাতা", "Next page")}
        >
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </nav>
  );
}

function PanelSkeleton() {
  const bar = "animate-pulse rounded bg-[var(--pd-admin-border)] motion-reduce:animate-none";
  return (
    <div className="space-y-5" aria-hidden>
      <div className="pd-card pd-overflow-hidden">
        <div className="grid grid-cols-2 gap-px bg-[var(--pd-admin-border)] sm:grid-cols-3 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2 bg-[var(--pd-admin-surface)] px-4 py-3">
              <div className={cn(bar, "h-2.5 w-16")} />
              <div className={cn(bar, "h-4 w-20")} />
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="pd-stat">
            <div className="pd-stat-body">
              <div className={cn(bar, "h-12 w-12 shrink-0 rounded-[var(--pd-admin-radius-sm)]")} />
              <div className="pd-stat-text ms-auto space-y-2">
                <div className={cn(bar, "h-3 w-24")} />
                <div className={cn(bar, "ms-auto h-6 w-14")} />
              </div>
            </div>
            <div className="pd-stat-footer">
              <div className={cn(bar, "h-2.5 w-32")} />
            </div>
          </div>
        ))}
      </div>
      <div className="pd-card pd-overflow-hidden">
        <div className="space-y-3 p-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={cn(bar, "h-4")} style={{ width: `${100 - i * 9}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminOtpDevLogsPanel() {
  const { lang, pick, n } = useAdminI18n();

  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [channel, setChannel] = useState<Channel>("portal");
  const [q, setQ] = useState("");
  const [auto, setAuto] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const outbox = useDevMailOutbox();
  const { reload: reloadOutbox } = outbox;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dev-tools/otp-logs", {
        credentials: "include",
        cache: "no-store",
      });
      const json: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          json && typeof json === "object" && "error" in json
            ? ((json as { error?: { message?: string } }).error?.message ?? null)
            : null;
        setError(message ?? pick("ডেটা লোড করা যায়নি।", "Could not load the log."));
        return;
      }
      const body = json as ApiOk | null;
      if (!body?.ok) {
        setError(pick("অনুমতি নেই বা সেশন মেয়াদ শেষ।", "Not permitted, or the session has ended."));
        return;
      }
      setData(body.data);
      setError(null);
    } catch {
      setError(pick("নেটওয়ার্ক ত্রুটি।", "Network error."));
    } finally {
      setLoading(false);
    }
  }, [pick]);

  const refreshAll = useCallback(() => {
    void load();
    reloadOutbox();
  }, [load, reloadOutbox]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!auto) return;
    const id = window.setInterval(refreshAll, AUTO_REFRESH_MS);
    return () => window.clearInterval(id);
  }, [auto, refreshAll]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setPage(1);
  }, [channel, q]);

  const portalEntries = useMemo(() => data?.portal.entries ?? [], [data]);
  const mobileEntries = useMemo(() => data?.entries ?? [], [data]);

  const stats = useMemo(() => {
    const livePortal = portalEntries.filter((e) => new Date(e.expiresAtIso).getTime() > now).length;
    const liveMobile = mobileEntries.filter((e) => new Date(e.expiresAtIso).getTime() > now).length;
    const mailFailed = portalEntries.filter((e) => !e.mailOk).length;
    const last = [...portalEntries, ...mobileEntries]
      .map((e) => e.createdAtIso)
      .sort()
      .at(-1);
    return { livePortal, liveMobile, mailFailed, last };
  }, [portalEntries, mobileEntries, now]);

  const visiblePortal = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return portalEntries;
    return portalEntries.filter(
      (e) =>
        e.emailNormalized.toLowerCase().includes(needle) ||
        e.emailMasked.toLowerCase().includes(needle) ||
        (e.otpPlain?.includes(needle) ?? false),
    );
  }, [portalEntries, q]);

  const visibleMobile = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return mobileEntries;
    return mobileEntries.filter(
      (e) =>
        e.phoneMasked.toLowerCase().includes(needle) ||
        e.phoneNormalized.toLowerCase().includes(needle) ||
        (e.otpPlain?.includes(needle) ?? false),
    );
  }, [mobileEntries, q]);

  const visibleMail = useMemo(() => filterDevMail(outbox.messages, q), [outbox.messages, q]);

  const channelTabs = useMemo(
    () =>
      [
        { key: "portal" as const, label: pick("পোর্টাল ইমেইল", "Portal e-mail"), icon: Mail, count: portalEntries.length },
        { key: "mobile" as const, label: pick("মোবাইল এসএমএস", "Mobile SMS"), icon: Smartphone, count: mobileEntries.length },
        { key: "outbox" as const, label: pick("মেইল আউটবক্স", "Mail outbox"), icon: Inbox, count: outbox.messages.length },
      ] satisfies Array<{ key: Channel; label: string; icon: LucideIcon; count: number }>,
    [pick, portalEntries.length, mobileEntries.length, outbox.messages.length],
  );

  async function copy(entryId: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(entryId);
      window.setTimeout(() => setCopied((current) => (current === entryId ? null : current)), 1_500);
    } catch {
      setCopied(null);
    }
  }

  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = channelTabs.length - 1;
    let next: number | null = null;
    if (event.key === "ArrowRight") next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    if (next === null) return;
    event.preventDefault();
    setChannel(channelTabs[next]!.key);
    tabRefs.current[next]?.focus();
  }

  const refreshButton = (
    <AdminActionButton
      variant="secondary"
      onClick={refreshAll}
      disabled={loading}
      className="h-9 px-3"
      monitorAction="admin.otp_dev_logs.refresh"
    >
      <RefreshCw className={cn("h-4 w-4", loading && "animate-spin motion-reduce:animate-none")} aria-hidden />
      {pick("রিফ্রেশ", "Refresh")}
    </AdminActionButton>
  );

  if (data === null && !error) {
    return (
      <div className="space-y-5">
        <div className="flex justify-end">{refreshButton}</div>
        <PanelSkeleton />
      </div>
    );
  }

  if (data === null) {
    return (
      <AdminCard
        title={pick("লগ লোড করা যায়নি", "The log could not be loaded")}
        subtitle={pick(
          "সেশন মেয়াদ শেষ হলে বা নেটওয়ার্ক ব্যর্থ হলে আবার চেষ্টা করুন; সমস্যা থাকলে সার্ভার লগ দেখুন।",
          "Retry once the session has settled; if it keeps failing, check the server log.",
        )}
      >
        <DevLogNotice
          tone="danger"
          icon={AlertTriangle}
          title={error ?? pick("ডেটা লোড করা যায়নি।", "Could not load the log.")}
          description={pick(
            "একই কোড দুইবার দেখানো হয় না — লগটি মেমরি-ভিত্তিক এবং সেশন মেয়াদ শেষ হলে ৪০১ ফেরে।",
            "Codes are never shown twice — the log is memory-only and answers 401 once the session ends.",
          )}
          action={refreshButton}
        />
      </AdminCard>
    );
  }

  const total =
    channel === "portal" ? visiblePortal.length : channel === "mobile" ? visibleMobile.length : visibleMail.length;
  const pageRows =
    channel === "portal"
      ? visiblePortal.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
      : channel === "mobile"
        ? visibleMobile.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
        : visibleMail.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const searchPlaceholder =
    channel === "outbox"
      ? pick("প্রাপক, বিষয় বা বার্তার অংশ", "Recipient, subject or body fragment")
      : pick("ইমেইল, নম্বর বা কোড", "E-mail, number or code");

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--pd-admin-radius)] bg-[var(--pd-admin-border)] shadow-[var(--pd-admin-card-shadow)] sm:grid-cols-3 xl:grid-cols-5">
        <MetaCell label={pick("OTP মোড", "OTP mode")}>
          <AdminBadge variant={data.otpMode === "live" ? "success" : "warning"}>
            {data.otpMode.toUpperCase()}
          </AdminBadge>
          <span className="text-xs font-normal text-[var(--pd-admin-muted)]">
            {data.otpMode === "live" ? pick("রিয়েল এসএমএস", "real SMS") : pick("রিয়েল এসএমএস নয়", "no real SMS")}
          </span>
        </MetaCell>
        <MetaCell label={pick("প্লেইন কোড", "Plain codes")}>
          {data.portal.exposePlain ? (
            <>
              <ShieldAlert className="h-4 w-4 text-[#c98a0a]" aria-hidden />
              <span>{pick("দৃশ্যমান", "visible")}</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-4 w-4 text-[#16a34a]" aria-hidden />
              <span>{pick("লুকানো", "hidden")}</span>
            </>
          )}
        </MetaCell>
        <MetaCell label={pick("মেইল প্রোভাইডার", "Mail provider")}>
          <ServerCog className="h-4 w-4 text-[var(--pd-admin-muted)]" aria-hidden />
          <span className="font-mono text-xs">{data.mail.provider}</span>
        </MetaCell>
        <MetaCell label={pick("ডেভ আউটবক্স", "Dev outbox")}>
          <AdminBadge variant={data.mail.devOutboxEnabled ? "info" : "neutral"}>
            {data.mail.devOutboxEnabled ? pick("সক্রিয়", "enabled") : pick("বন্ধ", "off")}
          </AdminBadge>
        </MetaCell>
        <MetaCell label={pick("রিটেনশন", "Retention")}>
          <span className="text-xs font-normal text-[var(--pd-admin-muted)]">
            {pick("কোড ১০০/চ্যানেল · মেইল ৫০ (১ ঘণ্টা)", "100 codes/channel · 50 mail (1 hour)")}
          </span>
        </MetaCell>
      </dl>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          title={pick("পোর্টাল কোড (সক্রিয়)", "Portal codes (live)")}
          value={n(stats.livePortal)}
          description={pick(`${n(portalEntries.length)}টি সাম্প্রতিক পাঠানো`, `${n(portalEntries.length)} recent sends`)}
          icon={Mail}
          tone={stats.livePortal > 0 ? "blue" : "cyan"}
        />
        <AdminStatCard
          title={pick("মোবাইল কোড (সক্রিয়)", "Mobile codes (live)")}
          value={n(stats.liveMobile)}
          description={pick(`${n(mobileEntries.length)}টি সাম্প্রতিক পাঠানো`, `${n(mobileEntries.length)} recent sends`)}
          icon={Smartphone}
          tone={stats.liveMobile > 0 ? "purple" : "cyan"}
        />
        <AdminStatCard
          title={pick("ডেলিভারি ব্যর্থ", "Delivery failed")}
          value={n(stats.mailFailed)}
          description={
            stats.mailFailed > 0
              ? pick("মেইল সার্ভার প্রত্যাখ্যান করেছে", "The mail server rejected these")
              : pick("সব মেইল গৃহীত", "All mail accepted")
          }
          icon={TimerOff}
          tone={stats.mailFailed > 0 ? "red" : "green"}
        />
        <AdminStatCard
          title={pick("আউটবক্সে মেইল", "Mail in outbox")}
          value={n(outbox.messages.length)}
          description={
            outbox.phase === "ready"
              ? pick("ডেভ কিউ, শেষ ১ ঘণ্টা", "Dev queue, last hour")
              : outbox.phase === "loading"
                ? pick("লোড হচ্ছে…", "Loading…")
                : pick("আউটবক্স পাওয়া যায়নি", "Outbox unavailable")
          }
          icon={Inbox}
          tone={outbox.phase === "ready" && outbox.messages.length > 0 ? "orange" : "yellow"}
        />
      </div>

      <AdminCard
        title={pick("আউটবাউন্ড কোড ও মেইল", "Outbound codes and mail")}
        subtitle={pick(
          "পোর্টাল সাইন-ইন ও স্টেপ-আপ ইমেইল কোড, মোবাইল অ্যাপের এসএমএস কোড, এবং ডেভ মেইল আউটবক্স — একই লগে।",
          "Portal sign-in and step-up e-mail codes, the mobile app's SMS codes, and the dev mail outbox — in one place.",
        )}
        flush
      >
        <div
          className="flex flex-wrap gap-1 border-b border-[var(--pd-admin-border)] px-4 pt-3"
          role="tablist"
          aria-label={pick("আউটবাউন্ড চ্যানেল", "Outbound channel")}
        >
          {channelTabs.map(({ key, label, count, icon: Icon }, index) => {
            const selected = channel === key;
            return (
              <button
                key={key}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={`otp-tab-${key}`}
                aria-selected={selected}
                aria-controls={`otp-panel-${key}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setChannel(key)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-t-[var(--pd-admin-radius-sm)] border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                  FOCUS_RING,
                  selected
                    ? "border-[#ff6c2f] text-[#c2410c] dark:text-orange-300"
                    : "border-transparent text-[var(--pd-admin-muted)] hover:text-[var(--pd-admin-app-fg)]",
                )}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums",
                    selected
                      ? "bg-[#ff6c2f]/15 text-[#c2410c] dark:text-orange-200"
                      : "bg-[var(--pd-admin-border)] text-[var(--pd-admin-muted)]",
                  )}
                >
                  {n(count)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pd-admin-border)] px-4 py-3">
          <label className="relative block w-full sm:max-w-sm">
            <span className="sr-only">{pick("লগ খুঁজুন", "Search the log")}</span>
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pd-admin-muted)]"
              aria-hidden
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              className={cn(
                "h-9 w-full rounded-[var(--pd-admin-radius-sm)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-app-bg)] pe-9 ps-9 text-sm text-[var(--pd-admin-app-fg)] outline-none placeholder:text-[var(--pd-admin-muted)]",
                FOCUS_RING,
              )}
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label={pick("সার্চ মুছুন", "Clear the search")}
                className={cn(
                  "absolute end-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-[var(--pd-admin-radius-sm)] text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]",
                  FOCUS_RING,
                )}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : null}
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs tabular-nums text-[var(--pd-admin-muted)]">
              {q
                ? pick(`${n(total)}টি মিল`, `${n(total)} matches`)
                : pick(`${n(total)}টি এন্ট্রি`, `${n(total)} entries`)}
            </span>
            <label className="flex items-center gap-2 text-xs text-[var(--pd-admin-muted)]">
              <button
                type="button"
                role="switch"
                aria-checked={auto}
                onClick={() => setAuto((value) => !value)}
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors motion-reduce:transition-none",
                  FOCUS_RING,
                  auto ? "bg-[#ff6c2f]" : "bg-[var(--pd-admin-border)]",
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none",
                    auto ? "translate-x-[1.125rem]" : "translate-x-0.5",
                  )}
                  aria-hidden
                />
              </button>
              {pick("স্বয়ংক্রিয় রিফ্রেশ", "Auto-refresh")}
            </label>
            {refreshButton}
          </div>
        </div>

        <div role="tabpanel" id={`otp-panel-${channel}`} aria-labelledby={`otp-tab-${channel}`}>
          {channel === "portal" ? (
            visiblePortal.length === 0 ? (
              <div className="p-4">
                <AdminEmptyState
                  className="shadow-none"
                  icon={Mail}
                  title={
                    portalEntries.length === 0
                      ? pick("কোনো পোর্টাল কোড পাঠানো হয়নি", "No portal code sent yet")
                      : pick("কোনো মিল নেই", "No matches")
                  }
                  description={
                    portalEntries.length === 0
                      ? pick(
                          "পোর্টালে ইমেইল ও পাসওয়ার্ড দিয়ে সাইন-ইন করলে পাঠানো কোড এখানে সাথে সাথে দেখা যাবে।",
                          "Sign in to the portal with e-mail and password and the code it mails shows up here immediately.",
                        )
                      : pick("অন্য ইমেইল, নম্বর বা কোড দিয়ে খুঁজুন।", "Try another e-mail, number or code.")
                  }
                />
              </div>
            ) : (
              <AdminTable caption={pick("পোর্টাল OTP লগ", "Portal OTP log")}>
                <thead className="bg-[var(--pd-admin-app-bg)]">
                  <tr>
                    <th scope="col" className={cn(HEAD_CELL, "whitespace-nowrap")}>
                      {pick("সময়", "Time")}
                    </th>
                    <th scope="col" className={HEAD_CELL}>
                      {pick("প্রাপক", "Recipient")}
                    </th>
                    <th scope="col" className={HEAD_CELL}>
                      {pick("ধরন", "Purpose")}
                    </th>
                    <th scope="col" className={HEAD_CELL}>
                      {pick("কোড", "Code")}
                    </th>
                    <th scope="col" className={cn(HEAD_CELL, "whitespace-nowrap")}>
                      {pick("মেয়াদ", "Expires in")}
                    </th>
                    <th scope="col" className={HEAD_CELL}>
                      {pick("ডেলিভারি", "Delivery")}
                    </th>
                    <th scope="col" className={HEAD_CELL}>
                      IP
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {(pageRows as PortalEntry[]).map((entry) => {
                    const expires = expiryState(entry.expiresAtIso, now, lang);
                    return (
                      <tr
                        key={entry.id}
                        className={cn(ROW_HOVER, !expires.live && "opacity-60")}
                      >
                        <td className={cn(CELL, "whitespace-nowrap")}>
                          <span className="block tabular-nums text-[var(--pd-admin-app-fg)]">
                            {formatLogTime(entry.createdAtIso, lang)}
                          </span>
                          <span className="block text-xs text-[var(--pd-admin-muted)]">
                            {relativeTime(entry.createdAtIso, now, lang, n)}
                          </span>
                        </td>
                        <td className={CELL}>
                          <span className="block font-mono text-xs text-[var(--pd-admin-app-fg)]">
                            {entry.emailNormalized}
                          </span>
                          {entry.emailMasked !== entry.emailNormalized ? (
                            <span className="block text-xs text-[var(--pd-admin-muted)]">{entry.emailMasked}</span>
                          ) : null}
                        </td>
                        <td className={CELL}>
                          <AdminBadge variant={entry.purpose === "LOGIN" ? "info" : "neutral"}>
                            {entry.purpose === "LOGIN" ? pick("সাইন-ইন", "Sign-in") : pick("স্টেপ-আপ", "Step-up")}
                          </AdminBadge>
                        </td>
                        <td className={CELL}>
                          {entry.otpPlain ? (
                            <span className="inline-flex items-center gap-2">
                              <span className="rounded-[var(--pd-admin-radius-sm)] bg-[var(--pd-admin-app-bg)] px-2 py-1 font-mono text-sm font-semibold tabular-nums tracking-[0.25em] text-[var(--pd-admin-app-fg)]">
                                {entry.otpPlain}
                              </span>
                              <button
                                type="button"
                                onClick={() => void copy(entry.id, entry.otpPlain ?? "")}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-[var(--pd-admin-radius-sm)] px-1.5 py-1 text-xs text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]",
                                  FOCUS_RING,
                                )}
                                aria-label={pick("কোড কপি করুন", "Copy the code")}
                              >
                                {copied === entry.id ? (
                                  <Check className="h-3.5 w-3.5" aria-hidden />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" aria-hidden />
                                )}
                                {copied === entry.id ? pick("কপি হয়েছে", "Copied") : pick("কপি", "Copy")}
                              </button>
                            </span>
                          ) : (
                            <span className="text-xs text-[var(--pd-admin-muted)]">
                              {pick("লুকানো (প্রোডাকশন বিল্ড)", "hidden (production build)")}
                            </span>
                          )}
                        </td>
                        <td className={cn(CELL, "whitespace-nowrap")}>
                          <AdminBadge
                            variant={!expires.live ? "neutral" : expires.secondsLeft <= EXPIRY_WARNING_SECONDS ? "warning" : "success"}
                          >
                            {expires.text}
                          </AdminBadge>
                        </td>
                        <td className={CELL}>
                          <AdminBadge variant={entry.mailOk ? "success" : "danger"}>
                            {entry.mailOk ? pick("গৃহীত", "Accepted") : pick("ব্যর্থ", "Failed")}
                          </AdminBadge>
                        </td>
                        <td className={cn(CELL, "font-mono text-xs text-[var(--pd-admin-muted)]")}>
                          {entry.ipAddress ?? "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </AdminTable>
            )
          ) : null}

          {channel === "mobile" ? (
            visibleMobile.length === 0 ? (
              <div className="p-4">
                <AdminEmptyState
                  className="shadow-none"
                  icon={Smartphone}
                  title={
                    mobileEntries.length === 0
                      ? pick("কোনো মোবাইল OTP পাঠানো হয়নি", "No mobile OTP sent yet")
                      : pick("কোনো মিল নেই", "No matches")
                  }
                  description={
                    mobileEntries.length === 0
                      ? pick(
                          "মোবাইল অ্যাপ থেকে কোড চাইলে এখানে দেখা যাবে। কোড কেবল ডেভ মোডে দেখা যায়।",
                          "Request a code from the mobile app and it appears here. Codes are only visible in dev mode.",
                        )
                      : pick("অন্য নম্বর বা কোড দিয়ে খুঁজুন।", "Try another number or code.")
                  }
                />
              </div>
            ) : (
              <AdminTable caption={pick("মোবাইল OTP লগ", "Mobile OTP log")}>
                <thead className="bg-[var(--pd-admin-app-bg)]">
                  <tr>
                    <th scope="col" className={cn(HEAD_CELL, "whitespace-nowrap")}>
                      {pick("সময়", "Time")}
                    </th>
                    <th scope="col" className={HEAD_CELL}>
                      {pick("নম্বর", "Number")}
                    </th>
                    <th scope="col" className={HEAD_CELL}>
                      {pick("কোড", "Code")}
                    </th>
                    <th scope="col" className={cn(HEAD_CELL, "whitespace-nowrap")}>
                      {pick("মেয়াদ", "Expires in")}
                    </th>
                    <th scope="col" className={HEAD_CELL}>
                      {pick("স্ট্যাটাস", "Status")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {(pageRows as MobileEntry[]).map((entry) => {
                    const expires = expiryState(entry.expiresAtIso, now, lang);
                    return (
                      <tr key={entry.id} className={cn(ROW_HOVER, !expires.live && "opacity-60")}>
                        <td className={cn(CELL, "whitespace-nowrap")}>
                          <span className="block tabular-nums text-[var(--pd-admin-app-fg)]">
                            {formatLogTime(entry.createdAtIso, lang)}
                          </span>
                          <span className="block text-xs text-[var(--pd-admin-muted)]">
                            {relativeTime(entry.createdAtIso, now, lang, n)}
                          </span>
                        </td>
                        <td className={CELL}>
                          <span className="block font-mono text-xs text-[var(--pd-admin-app-fg)]">
                            {entry.phoneNormalized}
                          </span>
                          {entry.phoneMasked !== entry.phoneNormalized ? (
                            <span className="block text-xs text-[var(--pd-admin-muted)]">{entry.phoneMasked}</span>
                          ) : null}
                        </td>
                        <td className={CELL}>
                          {entry.otpPlain ? (
                            <span className="inline-flex items-center gap-2">
                              <span className="rounded-[var(--pd-admin-radius-sm)] bg-[var(--pd-admin-app-bg)] px-2 py-1 font-mono text-sm font-semibold tabular-nums tracking-[0.25em] text-[var(--pd-admin-app-fg)]">
                                {entry.otpPlain}
                              </span>
                              <button
                                type="button"
                                onClick={() => void copy(entry.id, entry.otpPlain ?? "")}
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-[var(--pd-admin-radius-sm)] px-1.5 py-1 text-xs text-[var(--pd-admin-muted)] hover:text-[#ff6c2f]",
                                  FOCUS_RING,
                                )}
                                aria-label={pick("কোড কপি করুন", "Copy the code")}
                              >
                                {copied === entry.id ? (
                                  <Check className="h-3.5 w-3.5" aria-hidden />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" aria-hidden />
                                )}
                                {copied === entry.id ? pick("কপি হয়েছে", "Copied") : pick("কপি", "Copy")}
                              </button>
                            </span>
                          ) : (
                            <span className="text-xs text-[var(--pd-admin-muted)]">
                              {pick("লুকানো / লাইভ", "hidden / live")}
                            </span>
                          )}
                        </td>
                        <td className={cn(CELL, "whitespace-nowrap")}>
                          <AdminBadge
                            variant={!expires.live ? "neutral" : expires.secondsLeft <= EXPIRY_WARNING_SECONDS ? "warning" : "success"}
                          >
                            {expires.text}
                          </AdminBadge>
                        </td>
                        <td className={CELL}>
                          <AdminBadge variant={entry.status === "sent" ? "success" : "neutral"}>{entry.status}</AdminBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </AdminTable>
            )
          ) : null}

          {channel === "outbox" ? (
            <>
              {outbox.phase === "disabled" ? (
                <DevLogNotice
                  className="m-4"
                  tone="warning"
                  icon={Info}
                  title={pick("ডেভ মেইল আউটবক্স বন্ধ", "The dev mail outbox is off")}
                  description={
                    outbox.hint ??
                    pick(
                      "ব্যাকএন্ড NODE_ENV=development ও EMAIL_PROVIDER=dev-outbox দিয়ে চালু করে রিস্টার্ট করুন।",
                      "Restart the backend with NODE_ENV=development and EMAIL_PROVIDER=dev-outbox.",
                    )
                  }
                  action={refreshButton}
                />
              ) : null}
              {outbox.phase === "forbidden" ? (
                <DevLogNotice
                  className="m-4"
                  tone="warning"
                  icon={ShieldAlert}
                  title={pick("শুধু SUPER_ADMIN আউটবক্স দেখতে পারেন", "Only a SUPER_ADMIN can read the outbox")}
                  description={
                    outbox.hint ??
                    pick("সুপার অ্যাডমিন অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।", "Sign in with a super admin account.")
                  }
                />
              ) : null}
              {outbox.phase === "error" ? (
                <DevLogNotice
                  className="m-4"
                  tone="danger"
                  icon={AlertTriangle}
                  title={pick("আউটবক্স লোড করা যায়নি", "The outbox could not be loaded")}
                  description={
                    outbox.hint ??
                    pick("নেটওয়ার্ক বা ব্যাকএন্ড ত্রুটি। আবার চেষ্টা করুন।", "Network or backend error. Try again.")
                  }
                  action={refreshButton}
                />
              ) : null}
              {outbox.phase === "loading" ? (
                <div className="space-y-3 p-4" aria-hidden>
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-4 animate-pulse rounded bg-[var(--pd-admin-border)] motion-reduce:animate-none"
                      style={{ width: `${100 - i * 11}%` }}
                    />
                  ))}
                </div>
              ) : null}
              {outbox.phase === "ready" ? (
                <AdminMailOutboxTable
                  messages={visibleMail}
                  total={outbox.messages.length}
                  query={q}
                  now={now}
                />
              ) : null}
            </>
          ) : null}
        </div>

        <LogPager page={page} total={total} onPage={setPage} disabled={loading} />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--pd-admin-border)] bg-[var(--pd-admin-app-bg)] px-4 py-2 text-xs text-[var(--pd-admin-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ClipboardCheck className="h-3.5 w-3.5" aria-hidden />
            {pick("মেমরি-ভিত্তিক লগ, রিস্টার্টে মুছে যায়", "Memory-only log, cleared on restart")}
          </span>
          <span>
            {pick("সর্বশেষ কোড:", "Last code sent:")}{" "}
            <span className="font-medium text-[var(--pd-admin-app-fg)]">
              {stats.last ? formatLogTime(stats.last, lang) : "—"}
            </span>
          </span>
          <span className="ms-auto tabular-nums">
            {pick("স্বয়ংক্রিয় রিফ্রেশ", "Auto-refresh")}: {n(AUTO_REFRESH_MS / 1000)}{" "}
            {pick("সেকেন্ড", "s")}
          </span>
        </div>
      </AdminCard>
    </div>
  );
}
