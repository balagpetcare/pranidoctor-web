"use client";

import {
  AlertTriangle,
  Boxes,
  LayoutDashboard,
  Link2,
  RefreshCw,
  ScrollText,
  SlidersHorizontal,
  Tags,
  Users,
  BarChart3,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard, type AdminStatTone } from "@/components/admin-ui/AdminStatCard";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { semenAdminApi, type Overview } from "./api";
import { orgStatusLabel, orgStatusVariant, orgTypeLabel } from "../portal-labels";
import { SemenOrgAlerts } from "./SemenOrgAlerts";
import { SemenOrgAudit } from "./SemenOrgAudit";
import { SemenOrgBulls } from "./SemenOrgBulls";
import { SemenOrgConfig } from "./SemenOrgConfig";
import { SemenOrgLinks } from "./SemenOrgLinks";
import { SemenOrgMembers } from "./SemenOrgMembers";
import { SemenOrgStock } from "./SemenOrgStock";
import { SemenOrgUsage } from "./SemenOrgUsage";

type Tab = "overview" | "config" | "bulls" | "stock" | "links" | "usage" | "alerts" | "members" | "audit";

type TabSpec = Readonly<{
  key: Tab;
  bn: string;
  en: string;
  icon: typeof LayoutDashboard;
  /** Count shown on the tab; `warn` paints it as something that needs attention. */
  count?: (overview: Overview) => { value: number; total?: number; warn?: boolean };
}>;

const TABS: readonly TabSpec[] = [
  { key: "overview", bn: "সারসংক্ষেপ", en: "Overview", icon: LayoutDashboard },
  { key: "config", bn: "নিয়ন্ত্রণ", en: "Config", icon: SlidersHorizontal },
  { key: "bulls", bn: "প্রতি-ষাঁড় নিয়ন্ত্রণ", en: "Per bull", icon: Tags },
  { key: "stock", bn: "স্টক ও লেজার", en: "Stock and ledger", icon: Boxes },
  { key: "links", bn: "টেকনিশিয়ান লিংক", en: "Technician links", icon: Link2 },
  { key: "usage", bn: "ব্যবহার", en: "Usage", icon: BarChart3 },
  {
    key: "alerts",
    bn: "সতর্কতা",
    en: "Alerts",
    icon: AlertTriangle,
    count: (overview) => ({ value: overview.counts.openAlerts, warn: overview.counts.openAlerts > 0 }),
  },
  {
    key: "members",
    bn: "সদস্য",
    en: "Members",
    icon: Users,
    count: (overview) => ({ value: overview.activeMembers, total: overview.maxMembers }),
  },
  { key: "audit", bn: "অডিট", en: "Audit", icon: ScrollText },
];

/** Overview panel for one company: the numbers an admin checks before touching anything. */
export function SemenOrgOverview({ overview }: Readonly<{ overview: Overview }>) {
  const { lang, pick, n } = useAdminI18n();

  const cards: { bn: string; en: string; value: string; hint: string; tone: AdminStatTone }[] = [
    {
      bn: "ষাঁড়",
      en: "Bulls",
      value: n(overview.counts.bulls),
      hint: pick(`${n(overview.counts.bullsPending)} যাচাইয়ের অপেক্ষায়`, `${n(overview.counts.bullsPending)} awaiting verification`),
      tone: "blue",
    },
    {
      bn: "ব্যাচ",
      en: "Batches",
      value: n(overview.counts.batches),
      hint: pick(
        `${n(overview.counts.batchesPending)} যাচাইয়ের অপেক্ষায়`,
        `${n(overview.counts.batchesPending)} awaiting verification`,
      ),
      tone: "purple",
    },
    {
      bn: "কেন্দ্রীয় স্টক",
      en: "Central stock",
      value: n(overview.counts.centralStraws),
      hint: pick("স্ট্র", "straws"),
      tone: "green",
    },
    {
      bn: "সক্রিয় টেকনিশিয়ান",
      en: "Active technicians",
      value: n(overview.counts.linksActive),
      hint: pick(`${n(overview.counts.linksInvited)} আমন্ত্রণ খোলা`, `${n(overview.counts.linksInvited)} open invitations`),
      tone: "cyan",
    },
    {
      bn: "পথে থাকা ইস্যু",
      en: "Issues in transit",
      value: n(overview.counts.issuesInTransit),
      hint: pick("নিশ্চিতকরণের অপেক্ষায়", "awaiting confirmation"),
      tone: "yellow",
    },
    {
      bn: "খোলা সতর্কতা",
      en: "Open alerts",
      value: n(overview.counts.openAlerts),
      hint: pick("স্টক, মেয়াদ ও চাহিদা", "stock, expiry and demand"),
      tone: "red",
    },
    {
      bn: "অনুরোধ",
      en: "Requests",
      value: n(overview.counts.pendingChanges),
      hint: pick("সংশোধনের অপেক্ষায়", "awaiting correction"),
      tone: "orange",
    },
    {
      bn: "সদস্য",
      en: "Members",
      value: `${n(overview.activeMembers)} / ${n(overview.maxMembers)}`,
      hint: pick("সক্রিয় / সীমা", "active / limit"),
      tone: "blue",
    },
  ];

  const onModules = overview.moduleFlags.filter((flag) => flag.enabled).length;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <AdminStatCard
            key={card.en}
            title={pick(card.bn, card.en)}
            value={card.value}
            description={card.hint}
            tone={card.tone}
          />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminCard
          title={pick("মডিউল", "Modules")}
          subtitle={pick(
            `${n(onModules)} / ${n(overview.moduleFlags.length)} চালু`,
            `${n(onModules)} of ${n(overview.moduleFlags.length)} enabled`,
          )}
        >
          <div className="flex flex-wrap gap-2">
            {overview.moduleFlags.map((flag) => (
              <AdminBadge key={flag.module} variant={flag.enabled ? "success" : "neutral"}>
                {flag.module} · {flag.enabled ? pick("চালু", "on") : pick("বন্ধ", "off")}
              </AdminBadge>
            ))}
          </div>
          <p className="mt-3 text-xs text-[var(--pd-admin-muted)]">
            {pick(
              "বন্ধ মডিউলের রুট ৪০৩ MODULE_DISABLED ফেরত দেয়, পর্দা খোলা থাকলেও।",
              "A disabled module's routes answer 403 MODULE_DISABLED even when the screen is open.",
            )}
          </p>
        </AdminCard>

        <AdminCard
          title={pick("প্রবেশাধিকার", "Access")}
          subtitle={pick(
            "সিলিং ও প্রোভাইডার সংযোগ — কোনওটাই এই পাতায় বদলানো যায় না।",
            "Ceiling and provider link — neither is edited from this page.",
          )}
        >
          <dl className="space-y-3 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-[var(--pd-admin-muted)]">{pick("সিলিং", "Ceiling")}</dt>
              <dd className="text-end">
                {overview.permissionCeiling.length === 0 ? (
                  <AdminBadge variant="success">{pick("সীমা নেই", "No ceiling")}</AdminBadge>
                ) : (
                  <span className="font-mono text-xs">{overview.permissionCeiling.join(", ")}</span>
                )}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-[var(--pd-admin-muted)]">{pick("প্রোভাইডার", "Provider")}</dt>
              <dd>
                {overview.providerName ?? (
                  <AdminBadge variant="warning">{pick("সংযুক্ত নয়", "Not linked")}</AdminBadge>
                )}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <dt className="text-[var(--pd-admin-muted)]">{pick("প্রতিষ্ঠানের আইডি", "Organisation id")}</dt>
              <dd className="font-mono text-xs" dir="ltr">
                {overview.organizationId}
              </dd>
            </div>
          </dl>
        </AdminCard>
      </div>
    </div>
  );
}

/**
 * Container for one company's control tabs.
 *
 * The overview loads once here because every tab needs the seat count and module state to explain itself; the other
 * tabs load their own data when they open. The identity line above the tabs is the one place that answers "which
 * company am I about to change" for all eight tabs.
 */
export function SemenOrgDetail({ organizationId }: Readonly<{ organizationId: string }>) {
  const { lang, pick, n } = useAdminI18n();
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const load = useCallback(async () => {
    try {
      setOverview(await semenAdminApi.overview(organizationId));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
    }
  }, [organizationId, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }

  /** Roving focus: a tab strip is one stop in the tab order, and arrows move inside it. */
  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (delta === 0 && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? TABS.length - 1
          : (index + delta + TABS.length) % TABS.length;
    setTab(TABS[next]!.key);
    tabRefs.current[next]?.focus();
  }

  const primaryName = overview ? (lang === "bn" ? overview.nameBn : overview.nameEn) : null;
  const secondaryName = overview ? (lang === "bn" ? overview.nameEn : overview.nameBn) : null;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={primaryName ?? pick("সেবা কোম্পানির নিয়ন্ত্রণ", "Semen company control")}
        description={
          overview ? (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              {secondaryName ? <span>{secondaryName}</span> : null}
              <AdminBadge variant="info">{orgTypeLabel(overview.type, lang)}</AdminBadge>
              <AdminBadge variant={orgStatusVariant(overview.status)}>
                {orgStatusLabel(overview.status, lang)}
              </AdminBadge>
              <span className="font-mono text-xs text-[var(--pd-admin-muted)]" dir="ltr">
                {overview.organizationId}
              </span>
            </span>
          ) : (
            pick(
              "সীমা, মডিউল, স্টক লেজার, লিংক, ব্যবহার, সদস্য ও অডিট।",
              "Limits, modules, stock ledger, links, usage, members and audit.",
            )
          )
        }
        actions={
          <>
            <AdminActionButton variant="secondary" onClick={() => void refresh()} disabled={refreshing}>
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} aria-hidden />
              {pick("রিফ্রেশ", "Refresh")}
            </AdminActionButton>
            <AdminActionButton href={`/admin/organizations/${organizationId}`} variant="secondary">
              {pick("প্রতিষ্ঠানের পাতা", "Organisation page")}
            </AdminActionButton>
          </>
        }
      />

      <AdminToastNotice message={error} kind="error" />

      <div className="pd-card overflow-hidden">
        <div
          role="tablist"
          aria-label={pick("সেবা কোম্পানির নিয়ন্ত্রণ", "Semen company control")}
          className="flex gap-1 overflow-x-auto border-b border-[var(--pd-admin-border)] px-2"
        >
          {TABS.map((entry, index) => {
            const Icon = entry.icon;
            const active = tab === entry.key;
            const count = overview ? entry.count?.(overview) : undefined;
            return (
              <button
                key={entry.key}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                id={`semen-tab-${entry.key}`}
                aria-selected={active}
                aria-controls={`semen-panel-${entry.key}`}
                tabIndex={active ? 0 : -1}
                onClick={() => setTab(entry.key)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={cn(
                  "-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#ff6c2f]",
                  active
                    ? "border-[#ff6c2f] text-[#ff6c2f]"
                    : "border-transparent text-[var(--pd-admin-muted)] hover:text-[var(--pd-admin-app-fg)]",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {pick(entry.bn, entry.en)}
                {count ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[0.6875rem] font-semibold leading-none",
                      count.warn
                        ? "bg-[#ef5f5f]/15 text-[#dc2626]"
                        : "bg-[var(--pd-admin-app-bg)] text-[var(--pd-admin-muted)]",
                    )}
                  >
                    {n(count.value)}
                    {typeof count.total === "number" ? `/${n(count.total)}` : ""}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`semen-panel-${tab}`}
        aria-labelledby={`semen-tab-${tab}`}
        tabIndex={0}
        className="focus-visible:outline-none"
      >
        {overview === null ? (
          error ? (
            <AdminErrorState message={error} onRetry={() => void refresh()} retryLabel={pick("আবার চেষ্টা করুন", "Try again")} />
          ) : (
            <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} />
          )
        ) : tab === "overview" ? (
          <SemenOrgOverview overview={overview} />
        ) : tab === "config" ? (
          <SemenOrgConfig overview={overview} onSaved={() => void refresh()} />
        ) : tab === "bulls" ? (
          <SemenOrgBulls organizationId={organizationId} />
        ) : tab === "stock" ? (
          <SemenOrgStock organizationId={organizationId} />
        ) : tab === "links" ? (
          <SemenOrgLinks organizationId={organizationId} />
        ) : tab === "usage" ? (
          <SemenOrgUsage organizationId={organizationId} />
        ) : tab === "alerts" ? (
          <SemenOrgAlerts organizationId={organizationId} />
        ) : tab === "members" ? (
          <SemenOrgMembers organizationId={organizationId} />
        ) : (
          <SemenOrgAudit organizationId={organizationId} />
        )}
      </div>
    </div>
  );
}
