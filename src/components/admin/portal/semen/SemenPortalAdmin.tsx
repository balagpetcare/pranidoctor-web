"use client";

import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Inbox,
  RefreshCw,
  Search,
  Settings2,
  ShieldOff,
  Users,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import type { AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { cn } from "@/lib/cn";

import { fmt, num, semenAdminApi, type CompanyRow, type Queue, type QueueChange } from "./api";
import { orgStatusLabel, orgStatusVariant, proposedSummary, semenReviewKindLabel } from "../portal-labels";


type StatusFilter = "all" | "ACTIVE" | "PENDING" | "SUSPENDED";
type SortKey = "name" | "seats" | "attention";
type QueueTab = "changes" | "bulls" | "batches";

/**
 * A suspension locks an account and ends every company link, and a removal goes further and sends the profile back
 * for approval — so those two kinds carry a warning colour in the queue, never the neutral chip an edit gets.
 */
const reviewKindVariant = (kind: string): AdminBadgeVariant => {
  if (kind === "DELETE") return "danger";
  if (kind === "SUSPEND") return "warning";
  if (kind === "CERTIFICATE") return "info";
  return "neutral";
};

const STATUS_FILTERS: readonly StatusFilter[] = ["all", "ACTIVE", "PENDING", "SUSPENDED"];

/** Seat utilisation drives both the bar colour and the "full" badge, so it is computed once per row. */
const seatRatio = (row: CompanyRow): number =>
  row.maxMembers > 0 ? Math.min(row.activeMembers / row.maxMembers, 1) : 0;

const seatBarTone = (ratio: number): string =>
  ratio >= 1 ? "bg-[#dc2626]" : ratio >= 0.8 ? "bg-[#f9b931]" : "bg-[#22c55e]";

/** Company list with each company's seat, ceiling and module state, plus the shared review queue. */
export function SemenPortalAdmin() {
  const { lang, pick, n } = useAdminI18n();

  const [companies, setCompanies] = useState<CompanyRow[] | null>(null);
  const [queue, setQueue] = useState<Queue | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [status, setStatus] = useState<StatusFilter>("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("name");
  const [tab, setTab] = useState<QueueTab>("changes");

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const [list, pending] = await Promise.all([semenAdminApi.companies(), semenAdminApi.queue()]);
      setCompanies(list.items);
      setQueue(pending);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
    } finally {
      setRefreshing(false);
    }
  }, [pick]);

  useEffect(() => {
    void load();
  }, [load]);

  async function review(change: QueueChange, decision: "APPROVE" | "REJECT") {
    // Locking an account is not a data correction: approving a technician suspension or removal asks for the reason
    // that will be written on the profile and on every link the decision ends.
    const destructive = change.targetType === "TECHNICIAN" && decision === "APPROVE";
    const note = await (decision === "REJECT" || destructive
      ? adminPrompt({
          message:
            decision === "REJECT"
              ? pick("বাতিলের কারণ", "Reason for rejecting")
              : change.reviewKind === "DELETE"
                ? pick(
                    "অপসারণের কারণ — অ্যাকাউন্ট বন্ধ হবে এবং সব লিংক শেষ হবে",
                    "Reason for removal — the account is locked and every link ends",
                  )
                : pick(
                    "স্থগিতের কারণ — অ্যাকাউন্ট বন্ধ হবে এবং সব লিংক শেষ হবে",
                    "Reason for suspension — the account is locked and every link ends",
                  ),
          label: pick("কারণ", "Reason"),
          required: true,
          multiline: true,
        })
      : Promise.resolve(undefined));
    if ((decision === "REJECT" || destructive) && !note) return;
    setBusy(change.changeId);
    try {
      await semenAdminApi.reviewChange(change.changeId, { decision, ...(note ? { note } : {}) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("সিদ্ধান্ত সংরক্ষণ হয়নি", "The decision was not saved."));
    } finally {
      setBusy(null);
    }
  }

  async function decideBull(bullId: string, decision: "APPROVE" | "REJECT") {
    const reason =
      decision === "REJECT"
        ? await adminPrompt({
            message: pick("বাতিলের কারণ", "Reason for rejecting"),
            label: pick("কারণ", "Reason"),
            required: true,
            multiline: true,
          })
        : undefined;
    if (decision === "REJECT" && !reason) return;
    setBusy(bullId);
    try {
      await semenAdminApi.decideBull(bullId, { decision, ...(reason ? { reason } : {}) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("সিদ্ধান্ত সংরক্ষণ হয়নি", "The decision was not saved."));
    } finally {
      setBusy(null);
    }
  }

  async function decideBatch(batchId: string, decision: "APPROVE" | "REJECT") {
    const reason =
      decision === "REJECT"
        ? await adminPrompt({
            message: pick("বাতিলের কারণ", "Reason for rejecting"),
            label: pick("কারণ", "Reason"),
            required: true,
            multiline: true,
          })
        : undefined;
    if (decision === "REJECT" && !reason) return;
    setBusy(batchId);
    try {
      await semenAdminApi.decideBatch(batchId, { decision, ...(reason ? { reason } : {}) });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("সিদ্ধান্ত সংরক্ষণ হয়নি", "The decision was not saved."));
    } finally {
      setBusy(null);
    }
  }

  const rows = useMemo(() => companies ?? [], [companies]);

  const stats = useMemo(() => {
    const active = rows.filter((r) => r.status === "ACTIVE").length;
    const seatsUsed = rows.reduce((sum, r) => sum + r.activeMembers, 0);
    const seatsTotal = rows.reduce((sum, r) => sum + r.maxMembers, 0);
    const unlinked = rows.filter((r) => !r.providerLinked).length;
    const ceilinged = rows.filter((r) => r.permissionCeiling.length > 0).length;
    const limited = rows.filter((r) => r.disabledModules.length > 0).length;
    const full = rows.filter((r) => r.maxMembers > 0 && r.activeMembers >= r.maxMembers).length;
    return { active, seatsUsed, seatsTotal, unlinked, ceilinged, limited, full };
  }, [rows]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const matched = rows.filter((row) => {
      if (status !== "all" && row.status !== status) return false;
      if (!needle) return true;
      return (
        row.nameEn.toLowerCase().includes(needle) ||
        row.nameBn.toLowerCase().includes(needle) ||
        (row.providerName?.toLowerCase().includes(needle) ?? false) ||
        row.organizationId.toLowerCase().includes(needle)
      );
    });
    const sorted = [...matched];
    if (sort === "seats") {
      sorted.sort((a, b) => seatRatio(b) - seatRatio(a) || a.nameEn.localeCompare(b.nameEn));
    } else if (sort === "attention") {
      const weight = (row: CompanyRow) =>
        (row.providerLinked ? 0 : 2) + (row.status === "SUSPENDED" ? 2 : row.status === "PENDING" ? 1 : 0);
      sorted.sort((a, b) => weight(b) - weight(a) || a.nameEn.localeCompare(b.nameEn));
    } else {
      sorted.sort((a, b) => (lang === "bn" ? a.nameBn : a.nameEn).localeCompare(lang === "bn" ? b.nameBn : b.nameEn));
    }
    return sorted;
  }, [rows, q, status, sort, lang]);

  const pendingChanges = queue?.changes.items ?? [];
  const pendingBulls = queue?.created.bulls ?? [];
  const pendingBatches = queue?.created.batches ?? [];
  const queueTotal = pendingChanges.length + pendingBulls.length + pendingBatches.length;

  const header = (
    <AdminPageHeader
      title={pick("সেবা কোম্পানি পোর্টাল", "Semen company portal")}
      description={pick(
        "কোম্পানির অনুমতি সীমা, স্টক, টেকনিশিয়ান লিংক ও সংশোধনের সারি — সব এক জায়গায়।",
        "Each company's permission ceiling, stock, technician links and correction queue — in one control plane.",
      )}
      actions={
        <>
          <AdminActionButton
            variant="secondary"
            onClick={() => void load()}
            disabled={refreshing}
            monitorAction="semen-portal.refresh"
          >
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} aria-hidden />
            {pick("রিফ্রেশ", "Refresh")}
          </AdminActionButton>
          <AdminActionButton
            href="/admin/organizations/type/semen-company"
            variant="secondary"
            monitorAction="semen-portal.organisations"
          >
            {pick("প্রতিষ্ঠান", "Organisations")}
          </AdminActionButton>
        </>
      }
    />
  );

  if (companies === null && !error) {
    return (
      <div className="space-y-5">
        {header}
        <AdminLoadingState message={pick("লোড হচ্ছে…", "Loading…")} />
      </div>
    );
  }

  if (companies === null) {
    return (
      <div className="space-y-5">
        {header}
        <AdminErrorState message={error ?? ""} onRetry={() => void load()} />
      </div>
    );
  }

  const queueTabs: { key: QueueTab; label: string; count: number; icon: typeof Inbox }[] = [
    { key: "changes", label: pick("সংশোধনের অনুরোধ", "Corrections"), count: pendingChanges.length, icon: ClipboardCheck },
    { key: "bulls", label: pick("ষাঁড়", "Bulls"), count: pendingBulls.length, icon: ShieldOff },
    { key: "batches", label: pick("ব্যাচ", "Batches"), count: pendingBatches.length, icon: Inbox },
  ];

  return (
    <div className="space-y-5">
      {header}
      <AdminToastNotice message={error} kind="error" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          title={pick("কোম্পানি", "Companies")}
          value={n(rows.length)}
          description={pick(`${n(stats.active)}টি সক্রিয়`, `${n(stats.active)} active`)}
          icon={Building2}
          tone="orange"
          href="/admin/organizations/type/semen-company"
        />
        <AdminStatCard
          title={pick("সদস্য আসন", "Member seats")}
          value={`${num(stats.seatsUsed, lang)} / ${num(stats.seatsTotal, lang)}`}
          description={
            stats.full > 0
              ? pick(`${n(stats.full)}টি কোম্পানি পূর্ণ`, `${n(stats.full)} at capacity`)
              : pick("সব কোম্পানিতে আসন বাকি", "Headroom available")
          }
          icon={Users}
          tone="blue"
        />
        <AdminStatCard
          title={pick("পর্যালোচনার অপেক্ষায়", "Awaiting review")}
          value={n(queueTotal)}
          description={pick(
            `${n(pendingChanges.length)} সংশোধন · ${n(pendingBulls.length)} ষাঁড় · ${n(pendingBatches.length)} ব্যাচ`,
            `${n(pendingChanges.length)} corrections · ${n(pendingBulls.length)} bulls · ${n(pendingBatches.length)} batches`,
          )}
          icon={ClipboardCheck}
          tone={queueTotal > 0 ? "yellow" : "green"}
        />
        <AdminStatCard
          title={pick("মনোযোগ দরকার", "Needs attention")}
          value={n(stats.unlinked)}
          description={
            stats.unlinked > 0
              ? pick("প্রোভাইডার লিংক নেই", "No provider link")
              : pick("সব কোম্পানি লিংকড", "All companies linked")
          }
          icon={AlertTriangle}
          tone={stats.unlinked > 0 ? "red" : "green"}
        />
      </div>

      <AdminCard
        title={pick("সেবা কোম্পানি", "Semen companies")}
        subtitle={pick(
          "প্রতিটি কোম্পানির সদস্য সীমা, অনুমতি সিলিং ও চালু মডিউল।",
          "Each company's seat limit, permission ceiling and enabled modules.",
        )}
        action={
          <span className="text-xs text-[var(--pd-admin-muted)]">
            {pick(`${n(visible.length)} / ${n(rows.length)} দেখানো হচ্ছে`, `${n(visible.length)} of ${n(rows.length)} shown`)}
          </span>
        }
        flush
      >
        <div className="flex flex-col gap-3 border-b border-[var(--pd-admin-border)] p-4 lg:flex-row lg:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{pick("কোম্পানি খুঁজুন", "Search companies")}</span>
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pd-admin-muted)]"
              aria-hidden
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={pick("নাম, প্রোভাইডার বা আইডি দিয়ে খুঁজুন", "Search name, provider or organisation id")}
              className="w-full rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] py-2 pe-3 ps-9 text-sm text-[var(--pd-admin-app-fg)] outline-none focus:ring-2 focus:ring-orange-400"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={pick("অবস্থা ফিল্টার", "Status filter")}>
            {STATUS_FILTERS.map((value) => {
              const active = status === value;
              const count = value === "all" ? rows.length : rows.filter((r) => r.status === value).length;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatus(value)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "border-[#ff6c2f] bg-[#ff6c2f]/10 text-[#c2410c] dark:text-orange-300"
                      : "border-[var(--pd-admin-border)] text-[var(--pd-admin-muted)] hover:border-[#ff6c2f]/60",
                  )}
                >
                  {value === "all" ? pick("সব", "All") : orgStatusLabel(value, lang)}
                  <span className="ms-1.5 opacity-70">{n(count)}</span>
                </button>
              );
            })}
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--pd-admin-muted)]">
            {pick("সাজান", "Sort")}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-2 py-1.5 text-sm text-[var(--pd-admin-app-fg)] outline-none focus:ring-2 focus:ring-orange-400"
            >
              <option value="name">{pick("নাম", "Name")}</option>
              <option value="seats">{pick("আসন ব্যবহার", "Seat usage")}</option>
              <option value="attention">{pick("মনোযোগ আগে", "Needs attention")}</option>
            </select>
          </label>
        </div>

        {rows.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              icon={Building2}
              title={pick("কোনো সেবা কোম্পানি নেই", "No semen companies")}
              description={pick(
                "প্রতিষ্ঠান তৈরি করে ধরন সেবা কোম্পানি দিলে এখানে দেখা যাবে।",
                "Create an organisation with the semen company type and it appears here.",
              )}
              action={
                <AdminActionButton href="/admin/organizations/type/semen-company" variant="primary">
                  {pick("প্রতিষ্ঠান যোগ করুন", "Add organisation")}
                </AdminActionButton>
              }
            />
          </div>
        ) : visible.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              icon={Search}
              title={pick("কোনো মিল নেই", "No matches")}
              description={pick("ফিল্টার বা অনুসন্ধান বদলে আবার চেষ্টা করুন।", "Change the filter or search text and try again.")}
              action={
                <AdminActionButton
                  variant="secondary"
                  onClick={() => {
                    setQ("");
                    setStatus("all");
                  }}
                >
                  {pick("ফিল্টার মুছুন", "Clear filters")}
                </AdminActionButton>
              }
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("সেবা কোম্পানির তালিকা", "Semen company list")}
            headers={[
              pick("প্রতিষ্ঠান", "Organisation"),
              pick("প্রোভাইডার", "Provider"),
              pick("সদস্য", "Members"),
              pick("অনুমতি সিলিং", "Permission ceiling"),
              pick("মডিউল", "Modules"),
              pick("অবস্থা", "Status"),
              pick("কাজ", "Actions"),
            ]}
            rows={visible.map((row) => {
              const ratio = seatRatio(row);
              const full = row.maxMembers > 0 && row.activeMembers >= row.maxMembers;
              return [
                <span key="name" className="block min-w-[12rem]">
                  <Link
                    href={`/admin/semen-portal/${row.organizationId}`}
                    className="font-medium text-zinc-900 hover:underline dark:text-zinc-50"
                  >
                    {lang === "bn" ? row.nameBn : row.nameEn}
                  </Link>
                  <span className="block text-xs text-[var(--pd-admin-muted)]">
                    {lang === "bn" ? row.nameEn : row.nameBn}
                  </span>
                  <span className="block font-mono text-[0.6875rem] text-[var(--pd-admin-muted)]">
                    {row.organizationId}
                  </span>
                </span>,

                <span key="provider" className="block text-sm">
                  {row.providerName ?? "—"}
                  <span className="mt-1 block">
                    <AdminBadge variant={row.providerLinked ? "success" : "warning"}>
                      {row.providerLinked ? pick("লিংকড", "Linked") : pick("লিংক নেই", "Not linked")}
                    </AdminBadge>
                  </span>
                </span>,

                <span key="seats" className="block min-w-[7rem]">
                  <span className="text-sm tabular-nums">
                    {num(row.activeMembers, lang)} / {num(row.maxMembers, lang)}
                  </span>
                  <span
                    className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-[var(--pd-admin-border)]"
                    role="img"
                    aria-label={pick(
                      `${row.activeMembers} / ${row.maxMembers} আসন ব্যবহৃত`,
                      `${row.activeMembers} of ${row.maxMembers} seats used`,
                    )}
                  >
                    <span
                      className={cn("block h-full rounded-full", seatBarTone(ratio))}
                      style={{ width: `${Math.round(ratio * 100)}%` }}
                    />
                  </span>
                  {full ? (
                    <span className="mt-1 block text-[0.6875rem] font-semibold text-[#dc2626]">
                      {pick("পূর্ণ", "At capacity")}
                    </span>
                  ) : null}
                </span>,

                <span key="ceiling" className="block text-xs">
                  {row.permissionCeiling.length === 0 ? (
                    <AdminBadge variant="neutral">{pick("সীমা নেই", "No ceiling")}</AdminBadge>
                  ) : (
                    <span title={row.permissionCeiling.join(", ")}>
                      <AdminBadge variant="info">
                        {pick(`${n(row.permissionCeiling.length)}টি অনুমতি`, `${n(row.permissionCeiling.length)} grants`)}
                      </AdminBadge>
                    </span>
                  )}
                </span>,

                <span key="modules" className="block text-xs">
                  {row.disabledModules.length === 0 ? (
                    <AdminBadge variant="success">{pick("সব চালু", "All enabled")}</AdminBadge>
                  ) : (
                    <span title={row.disabledModules.join(", ")}>
                      <AdminBadge variant="warning">
                        {pick(`${n(row.disabledModules.length)}টি বন্ধ`, `${n(row.disabledModules.length)} disabled`)}
                      </AdminBadge>
                    </span>
                  )}
                </span>,

                <AdminBadge key="status" variant={orgStatusVariant(row.status)}>
                  {orgStatusLabel(row.status, lang)}
                </AdminBadge>,

                <span key="actions" className="flex flex-wrap items-center gap-2">
                  <AdminActionButton
                    variant="secondary"
                    className="px-3 py-1.5 text-xs"
                    href={`/admin/semen-portal/${row.organizationId}`}
                    monitorAction="semen-portal.open-control"
                  >
                    <Settings2 className="h-3.5 w-3.5" aria-hidden />
                    {pick("নিয়ন্ত্রণ", "Control")}
                  </AdminActionButton>
                </span>,
              ];
            })}
          />
        )}
      </AdminCard>

      <AdminCard
        title={pick("পর্যালোচনা সারি", "Review queue")}
        subtitle={pick(
          "কোম্পানির পাঠানো সংশোধন, এবং যাচাইয়ের অপেক্ষায় থাকা নতুন ষাঁড় ও ব্যাচ।",
          "Corrections the companies submitted, plus bulls and batches waiting to be verified.",
        )}
        action={
          queueTotal === 0 ? (
            <AdminBadge variant="success">{pick("পরিষ্কার", "All clear")}</AdminBadge>
          ) : (
            <AdminBadge variant="warning">
              {pick(`${n(queueTotal)}টি অপেক্ষমাণ`, `${n(queueTotal)} pending`)}
            </AdminBadge>
          )
        }
        flush
      >
        <div
          className="flex flex-wrap gap-1 border-b border-[var(--pd-admin-border)] px-4 pt-3"
          role="tablist"
          aria-label={pick("পর্যালোচনা সারির ধরন", "Review queue kinds")}
        >
          {queueTabs.map(({ key, label, count, icon: Icon }) => {
            const selected = tab === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setTab(key)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-t-[var(--pd-admin-radius-sm,0.5rem)] border-b-2 px-3 py-2 text-sm font-medium transition-colors",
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
                    count > 0
                      ? "bg-[#f9b931]/25 text-[#a16207] dark:text-amber-200"
                      : "bg-[var(--pd-admin-border)] text-[var(--pd-admin-muted)]",
                  )}
                >
                  {n(count)}
                </span>
              </button>
            );
          })}
        </div>

        {tab === "changes" ? (
          pendingChanges.length === 0 ? (
            <div className="p-4">
              <AdminEmptyState
                icon={CheckCircle2}
                title={pick("কোনো সংশোধনের অনুরোধ নেই", "No correction requests")}
                description={pick(
                  "কোম্পানি স্টক বা সনদ সংশোধনের অনুরোধ পাঠালে এখানে আসবে।",
                  "Requests submitted by companies for stock or certificate corrections land here.",
                )}
              />
            </div>
          ) : (
            <AdminTable
              caption={pick("সংশোধনের অনুরোধ", "Correction requests")}
              headers={[
                pick("কোম্পানি", "Company"),
                pick("ধরন", "Kind"),
                pick("রেকর্ড", "Record"),
                pick("প্রস্তাব", "Proposed"),
                pick("কারণ", "Reason"),
                pick("পাঠানো", "Submitted"),
                pick("কাজ", "Actions"),
              ]}
              rows={pendingChanges.map((change) => [
                <span key="org" className="block text-sm font-medium">
                  {change.organizationNameEn}
                </span>,
                <AdminBadge key="kind" variant={reviewKindVariant(change.reviewKind)}>
                  {semenReviewKindLabel(change.reviewKind, lang)}
                </AdminBadge>,
                <span key="record" className="block font-mono text-xs">
                  <span className="block font-sans text-[0.7rem] uppercase tracking-wide opacity-70">
                    {change.targetType}
                  </span>
                  {change.targetId}
                </span>,
                <span key="proposed" className="block max-w-[22rem] text-xs leading-relaxed">
                  {proposedSummary(change.proposed, lang)}
                </span>,
                <span key="reason" className="block max-w-[18rem] text-xs leading-relaxed">
                  {change.reason}
                </span>,
                <span key="submitted" className="whitespace-nowrap text-xs">
                  {fmt(change.createdAt, lang)}
                </span>,
                <span key="actions" className="flex flex-wrap items-center gap-2">
                  <AdminActionButton
                    variant="success"
                    className="px-3 py-1.5 text-xs"
                    disabled={busy === change.changeId}
                    onClick={() => void review(change, "APPROVE")}
                    monitorAction="semen-portal.change.approve"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                    {pick("অনুমোদন", "Approve")}
                  </AdminActionButton>
                  <AdminActionButton
                    variant="danger"
                    className="px-3 py-1.5 text-xs"
                    disabled={busy === change.changeId}
                    onClick={() => void review(change, "REJECT")}
                    monitorAction="semen-portal.change.reject"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden />
                    {pick("বাতিল", "Reject")}
                  </AdminActionButton>
                </span>,
              ])}
            />
          )
        ) : null}

        {tab === "bulls" ? (
          pendingBulls.length === 0 ? (
            <div className="p-4">
              <AdminEmptyState
                icon={CheckCircle2}
                title={pick("কোনো ষাঁড় যাচাইয়ের অপেক্ষায় নেই", "No bulls awaiting verification")}
                description={pick(
                  "কোম্পানি নতুন ষাঁড় যোগ করলে তা যাচাইয়ের জন্য এখানে আসবে।",
                  "New bulls added by companies arrive here for verification.",
                )}
              />
            </div>
          ) : (
            <AdminTable
              caption={pick("যাচাইয়ের অপেক্ষায় ষাঁড়", "Bulls awaiting verification")}
              headers={[
                pick("কোড", "Code"),
                pick("নাম", "Name"),
                pick("প্রোভাইডার", "Provider"),
                pick("তৈরি", "Created"),
                pick("কাজ", "Actions"),
              ]}
              rows={pendingBulls.map((bull) => [
                <span key="code" className="font-mono text-xs font-medium">
                  {bull.code}
                </span>,
                bull.name ?? "—",
                bull.providerName,
                <span key="created" className="whitespace-nowrap text-xs">
                  {fmt(bull.createdAt, lang)}
                </span>,
                <span key="actions" className="flex flex-wrap items-center gap-2">
                  <AdminActionButton
                    variant="success"
                    className="px-3 py-1.5 text-xs"
                    disabled={busy === bull.bullId}
                    onClick={() => void decideBull(bull.bullId, "APPROVE")}
                    monitorAction="semen-portal.bull.approve"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                    {pick("অনুমোদন", "Approve")}
                  </AdminActionButton>
                  <AdminActionButton
                    variant="danger"
                    className="px-3 py-1.5 text-xs"
                    disabled={busy === bull.bullId}
                    onClick={() => void decideBull(bull.bullId, "REJECT")}
                    monitorAction="semen-portal.bull.reject"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden />
                    {pick("বাতিল", "Reject")}
                  </AdminActionButton>
                </span>,
              ])}
            />
          )
        ) : null}

        {tab === "batches" ? (
          pendingBatches.length === 0 ? (
            <div className="p-4">
              <AdminEmptyState
                icon={CheckCircle2}
                title={pick("কোনো ব্যাচ যাচাইয়ের অপেক্ষায় নেই", "No batches awaiting verification")}
                description={pick(
                  "টেকনিশিয়ান রিপোর্ট করা ব্যাচ অনুমোদনের আগে কোম্পানির অফিসিয়াল হিসাবে ধরা হয় না।",
                  "Technician-reported batches do not count in official figures until approved.",
                )}
                action={
                  <AdminActionButton href="/admin/semen-batches" variant="secondary">
                    {pick("সব ব্যাচ দেখুন", "Open batch verification")}
                  </AdminActionButton>
                }
              />
            </div>
          ) : (
            <AdminTable
              caption={pick("যাচাইয়ের অপেক্ষায় ব্যাচ", "Batches awaiting verification")}
              headers={[
                pick("ব্যাচ", "Batch"),
                pick("প্রোভাইডার", "Provider"),
                pick("তৈরি", "Created"),
                pick("কাজ", "Actions"),
              ]}
              rows={pendingBatches.map((batch) => [
                <span key="batch" className="font-mono text-xs font-medium">
                  {batch.batchNo}
                </span>,
                batch.providerName,
                <span key="created" className="whitespace-nowrap text-xs">
                  {fmt(batch.createdAt, lang)}
                </span>,
                <span key="actions" className="flex flex-wrap items-center gap-2">
                  <AdminActionButton
                    variant="success"
                    className="px-3 py-1.5 text-xs"
                    disabled={busy === batch.batchId}
                    onClick={() => void decideBatch(batch.batchId, "APPROVE")}
                    monitorAction="semen-portal.batch.approve"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                    {pick("অনুমোদন", "Approve")}
                  </AdminActionButton>
                  <AdminActionButton
                    variant="danger"
                    className="px-3 py-1.5 text-xs"
                    disabled={busy === batch.batchId}
                    onClick={() => void decideBatch(batch.batchId, "REJECT")}
                    monitorAction="semen-portal.batch.reject"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden />
                    {pick("বাতিল", "Reject")}
                  </AdminActionButton>
                </span>,
              ])}
            />
          )
        ) : null}
      </AdminCard>
    </div>
  );
}
