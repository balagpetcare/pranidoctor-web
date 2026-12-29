"use client";

import {
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  Search,
  ShieldAlert,
  Undo2,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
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

import { adminGet, adminPost, fmt } from "./api";
import { batchOriginLabel, batchStatusLabel, batchStatusVariant } from "./portal-labels";

type Batch = {
  id: string;
  batchNo: string;
  semenProviderId: string;
  status: string;
  origin: string;
  expiresOn: string | null;
  createdAt: string;
  bull: { code: string; name: string | null } | null;
  _count: { aiServiceRecords: number };
};
type BatchPage = { items: Batch[]; total: number; page: number; pageSize: number };

type BatchStatus = "PENDING_VERIFICATION" | "APPROVED" | "EXPIRED" | "REJECTED" | "WITHDRAWN";
const STATUSES: readonly BatchStatus[] = ["PENDING_VERIFICATION", "APPROVED", "EXPIRED", "REJECTED", "WITHDRAWN"];

type Decision = "APPROVE" | "REJECT" | "WITHDRAW";

const DAY = 86_400_000;
/** A batch inside this window is flagged in the row so the admin sees it before the expiry sweep does. */
const EXPIRY_WARNING_DAYS = 60;

const expiryState = (expiresOn: string | null): "none" | "soon" | "expired" => {
  if (!expiresOn) return "none";
  const days = (new Date(expiresOn).getTime() - Date.now()) / DAY;
  if (!Number.isFinite(days)) return "none";
  if (days < 0) return "expired";
  return days <= EXPIRY_WARNING_DAYS ? "soon" : "none";
};

/**
 * Batch verification queue.
 *
 * Every status is counted on load so the tabs carry real totals; only the open tab's page of rows is rendered.
 * A decision re-fetches both the counts and the open page, so a rejected batch leaves the pending queue instead of
 * sitting in it greyed out.
 */
export function SemenBatchesAdmin() {
  const { lang, pick, n } = useAdminI18n();

  const [status, setStatus] = useState<BatchStatus>("PENDING_VERIFICATION");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<BatchPage | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const load = useCallback(
    async (nextStatus: BatchStatus, nextPage: number) => {
      setLoading(true);
      try {
        const [current, ...totals] = await Promise.all([
          adminGet<BatchPage>(`semen/batches?status=${nextStatus}&page=${nextPage}`),
          ...STATUSES.map((value) => adminGet<BatchPage>(`semen/batches?status=${value}&page=1`)),
        ]);
        setData(current);
        setCounts(
          Object.fromEntries(STATUSES.map((value, index) => [value, totals[index]?.total ?? 0])),
        );
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : pick("লোড করা যায়নি", "Could not load."));
      } finally {
        setLoading(false);
      }
    },
    [pick],
  );

  useEffect(() => {
    void load(status, page);
  }, [load, status, page]);

  async function decide(batch: Batch, decision: Decision) {
    const reason =
      decision === "APPROVE"
        ? undefined
        : await adminPrompt({
            message: pick(
              decision === "REJECT" ? "বাতিলের কারণ" : "প্রত্যাহারের কারণ",
              decision === "REJECT" ? "Reason for rejecting" : "Reason for withdrawing",
            ),
            label: pick("কারণ", "Reason"),
            required: true,
            multiline: true,
          });
    if (decision !== "APPROVE" && !reason) return;

    setBusy(batch.id);
    try {
      await adminPost(`semen/batches/${batch.id}/decision`, { decision, ...(reason ? { reason } : {}) });
      await load(status, page);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("সম্পন্ন হয়নি", "The action did not complete."));
    } finally {
      setBusy(null);
    }
  }

  const items = useMemo(() => data?.items ?? [], [data]);
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 50;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (batch) =>
        batch.batchNo.toLowerCase().includes(needle) ||
        (batch.bull?.code.toLowerCase().includes(needle) ?? false) ||
        (batch.bull?.name?.toLowerCase().includes(needle) ?? false),
    );
  }, [items, q]);

  /** Expiry pressure is only meaningful on the live stock, so it is counted off the approved tab's total. */
  const expiringSoon = items.filter((batch) => batch.status === "APPROVED" && expiryState(batch.expiresOn) === "soon").length;

  const header = (
    <AdminPageHeader
      title={pick("সিমেন ব্যাচ যাচাই", "Semen batch verification")}
      description={pick(
        "টেকনিশিয়ান রিপোর্ট করা ব্যাচ অনুমোদন, বাতিল বা প্রত্যাহার করুন — অনুমোদনের আগে কোম্পানির সরকারি হিসাবে আসে না।",
        "Approve, reject or withdraw the batches technicians reported — nothing reaches the company's official figures before approval.",
      )}
      actions={
        <>
          <AdminActionButton
            variant="secondary"
            onClick={() => void load(status, page)}
            disabled={loading}
            monitorAction="semen-batches.refresh"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} aria-hidden />
            {pick("রিফ্রেশ", "Refresh")}
          </AdminActionButton>
          <AdminActionButton href="/admin/semen-portal" variant="secondary" monitorAction="semen-batches.portal">
            {pick("পোর্টাল নিয়ন্ত্রণ", "Portal control")}
          </AdminActionButton>
        </>
      }
    />
  );

  if (data === null && !error) {
    return (
      <div className="space-y-5">
        {header}
        <AdminLoadingState message={pick("ব্যাচ লোড হচ্ছে…", "Loading batches…")} />
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="space-y-5">
        {header}
        <AdminErrorState message={error ?? ""} onRetry={() => void load(status, page)} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}
      <AdminToastNotice message={error} kind="error" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard
          title={pick("যাচাই বাকি", "Awaiting verification")}
          value={n(counts.PENDING_VERIFICATION ?? 0)}
          description={pick("অনুমোদনের আগে গণনায় আসে না", "Not counted before approval")}
          icon={ClipboardList}
          tone={(counts.PENDING_VERIFICATION ?? 0) > 0 ? "yellow" : "green"}
        />
        <AdminStatCard
          title={pick("অনুমোদিত", "Approved")}
          value={n(counts.APPROVED ?? 0)}
          description={
            expiringSoon > 0
              ? pick(`এই পাতায় ${n(expiringSoon)}টি মেয়াদ শেষের পথে`, `${n(expiringSoon)} expiring on this page`)
              : pick("মেয়াদ ঠিক আছে", "No expiry pressure")
          }
          icon={CheckCircle2}
          tone="green"
        />
        <AdminStatCard
          title={pick("মেয়াদোত্তীর্ণ", "Expired")}
          value={n(counts.EXPIRED ?? 0)}
          description={pick("স্টক থেকে বাদ দিন", "Remove from stock")}
          icon={ShieldAlert}
          tone={(counts.EXPIRED ?? 0) > 0 ? "red" : "cyan"}
        />
        <AdminStatCard
          title={pick("বাতিল / প্রত্যাহৃত", "Rejected / withdrawn")}
          value={n((counts.REJECTED ?? 0) + (counts.WITHDRAWN ?? 0))}
          description={pick(
            `${n(counts.REJECTED ?? 0)} বাতিল · ${n(counts.WITHDRAWN ?? 0)} প্রত্যাহার`,
            `${n(counts.REJECTED ?? 0)} rejected · ${n(counts.WITHDRAWN ?? 0)} withdrawn`,
          )}
          icon={XCircle}
          tone="purple"
        />
      </div>

      <AdminCard
        title={pick("ব্যাচ তালিকা", "Batch list")}
        subtitle={pick(
          "‘যাচাই বাকি’ ব্যাচের সেবা কোম্পানির সরকারি পরিসংখ্যানে গণনা হয় না; অনুমোদনের পর পরের হিসাব পুনর্গণনায় যুক্ত হয়।",
          "Services from a pending batch are not counted in the company's official figures; an approved batch joins the next recalculation.",
        )}
        flush
      >
        <div
          className="flex flex-wrap gap-1 border-b border-[var(--pd-admin-border)] px-4 pt-3"
          role="tablist"
          aria-label={pick("ব্যাচের অবস্থা", "Batch status")}
        >
          {STATUSES.map((value) => {
            const selected = status === value;
            const count = counts[value] ?? 0;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setStatus(value);
                  setPage(1);
                  setQ("");
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded-t-[var(--pd-admin-radius-sm,0.5rem)] border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                  selected
                    ? "border-[#ff6c2f] text-[#c2410c] dark:text-orange-300"
                    : "border-transparent text-[var(--pd-admin-muted)] hover:text-[var(--pd-admin-app-fg)]",
                )}
              >
                {batchStatusLabel(value, lang)}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums",
                    count > 0 && value === "PENDING_VERIFICATION"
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

        <div className="flex flex-col gap-3 border-b border-[var(--pd-admin-border)] p-4 sm:flex-row sm:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{pick("ব্যাচ খুঁজুন", "Search batches")}</span>
            <Search
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--pd-admin-muted)]"
              aria-hidden
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={pick("ব্যাচ নম্বর বা ষাঁড়ের কোড", "Batch number or bull code")}
              className="w-full rounded-[var(--pd-admin-radius-sm,0.5rem)] border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] py-2 pe-3 ps-9 text-sm text-[var(--pd-admin-app-fg)] outline-none focus:ring-2 focus:ring-orange-400"
            />
          </label>
          <p className="text-xs text-[var(--pd-admin-muted)]">
            {pick(`মোট ${n(total)}টি`, `${n(total)} total`)}
            {q.trim() ? pick(` · ${n(visible.length)}টি মিলেছে`, ` · ${n(visible.length)} matched`) : null}
          </p>
        </div>

        {items.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              icon={status === "PENDING_VERIFICATION" ? CheckCircle2 : ClipboardList}
              title={pick(
                `${batchStatusLabel(status, lang)} অবস্থায় কোনো ব্যাচ নেই`,
                `No batch in the ${batchStatusLabel(status, lang).toLowerCase()} state`,
              )}
              description={
                status === "PENDING_VERIFICATION"
                  ? pick(
                      "টেকনিশিয়ান নতুন ব্যাচ রিপোর্ট করলে অথবা কোম্পানি ব্যাচ পাঠালে এখানে আসবে।",
                      "Technician-reported or company-submitted batches arrive here for a decision.",
                    )
                  : pick(
                      "এই অবস্থার ব্যাচ থাকলে তালিকায় দেখা যাবে।",
                      "Batches in this state will be listed here.",
                    )
              }
            />
          </div>
        ) : visible.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              icon={Search}
              title={pick("কোনো মিল নেই", "No matches")}
              description={pick("অন্য ব্যাচ নম্বর বা ষাঁড়ের কোড দিয়ে খুঁজুন।", "Try another batch number or bull code.")}
              action={
                <AdminActionButton variant="secondary" onClick={() => setQ("")}>
                  {pick("অনুসন্ধান মুছুন", "Clear search")}
                </AdminActionButton>
              }
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("সিমেন ব্যাচ তালিকা", "Semen batch list")}
            headers={[
              pick("ব্যাচ", "Batch"),
              pick("ষাঁড়", "Bull"),
              pick("উৎস", "Origin"),
              pick("অবস্থা", "Status"),
              pick("মেয়াদ", "Expires"),
              pick("ব্যবহার", "Used"),
              pick("কাজ", "Actions"),
            ]}
            rows={visible.map((batch) => {
              const expiry = expiryState(batch.expiresOn);
              const disabled = busy === batch.id;
              return [
                <span key="batch" className="block">
                  <span className="font-mono text-sm font-medium">{batch.batchNo}</span>
                  <span className="block text-xs text-[var(--pd-admin-muted)]">{fmt(batch.createdAt, lang)}</span>
                </span>,

                <span key="bull" className="block">
                  <span className="font-mono text-xs font-medium">{batch.bull?.code ?? "—"}</span>
                  {batch.bull?.name ? (
                    <span className="block text-xs text-[var(--pd-admin-muted)]">{batch.bull.name}</span>
                  ) : null}
                </span>,

                <AdminBadge key="origin" variant={batch.origin === "TECHNICIAN_REPORTED" ? "info" : "neutral"}>
                  {batchOriginLabel(batch.origin, lang)}
                </AdminBadge>,

                <AdminBadge key="status" variant={batchStatusVariant(batch.status)}>
                  {batchStatusLabel(batch.status, lang)}
                </AdminBadge>,

                <span key="expires" className="block whitespace-nowrap">
                  <span className="text-xs">{batch.expiresOn ? fmt(batch.expiresOn, lang) : "—"}</span>
                  {expiry !== "none" ? (
                    <span className="mt-1 block">
                      <AdminBadge variant={expiry === "expired" ? "danger" : "warning"}>
                        {expiry === "expired"
                          ? pick("মেয়াদ শেষ", "Expired")
                          : pick(`${n(EXPIRY_WARNING_DAYS)} দিনের ভিতরে`, `Within ${n(EXPIRY_WARNING_DAYS)} days`)}
                      </AdminBadge>
                    </span>
                  ) : null}
                </span>,

                <span key="used" className="tabular-nums">
                  {n(batch._count.aiServiceRecords)}
                </span>,

                <span key="actions" className="flex flex-wrap items-center gap-2">
                  {batch.status === "PENDING_VERIFICATION" ? (
                    <AdminActionButton
                      variant="success"
                      className="px-3 py-1.5 text-xs"
                      disabled={disabled}
                      onClick={() => void decide(batch, "APPROVE")}
                      monitorAction="semen-batches.approve"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
                      {pick("অনুমোদন", "Approve")}
                    </AdminActionButton>
                  ) : null}
                  {batch.status === "PENDING_VERIFICATION" ? (
                    <AdminActionButton
                      variant="danger"
                      className="px-3 py-1.5 text-xs"
                      disabled={disabled}
                      onClick={() => void decide(batch, "REJECT")}
                      monitorAction="semen-batches.reject"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden />
                      {pick("বাতিল", "Reject")}
                    </AdminActionButton>
                  ) : null}
                  {batch.status === "APPROVED" || batch.status === "EXPIRED" ? (
                    <AdminActionButton
                      variant="secondary"
                      className="px-3 py-1.5 text-xs"
                      disabled={disabled}
                      onClick={() => void decide(batch, "WITHDRAW")}
                      monitorAction="semen-batches.withdraw"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden />
                      {pick("প্রত্যাহার", "Withdraw")}
                    </AdminActionButton>
                  ) : null}
                  {batch.status === "REJECTED" || batch.status === "WITHDRAWN" ? (
                    <span className="text-xs text-[var(--pd-admin-muted)]">—</span>
                  ) : null}
                </span>,
              ];
            })}
          />
        )}

        {lastPage > 1 ? (
          <nav
            aria-label={pick("পেজিনেশন", "Pagination")}
            className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pd-admin-border)] px-4 py-3 text-sm"
          >
            <p className="text-[var(--pd-admin-muted)]">
              {pick(
                `পাতা ${n(page)} / ${n(lastPage)} · ${n(total)}টি ব্যাচ`,
                `Page ${n(page)} of ${n(lastPage)} · ${n(total)} batches`,
              )}
            </p>
            <span className="flex items-center gap-2">
              <AdminActionButton
                variant="secondary"
                className="px-3 py-1.5 text-xs"
                disabled={loading || page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {pick("আগের", "Previous")}
              </AdminActionButton>
              <AdminActionButton
                variant="secondary"
                className="px-3 py-1.5 text-xs"
                disabled={loading || page >= lastPage}
                onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
              >
                {pick("পরের", "Next")}
              </AdminActionButton>
            </span>
          </nav>
        ) : null}
      </AdminCard>
    </div>
  );
}
