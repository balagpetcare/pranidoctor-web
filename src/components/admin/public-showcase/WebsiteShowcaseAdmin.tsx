"use client";

import { format, parseISO } from "date-fns";
import { AlertTriangle, CheckCircle2, RefreshCw, Send, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPagination } from "@/components/admin-ui/AdminPagination";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";
import { useAdminAuth } from "@/lib/admin-auth/AdminAuthProvider";
import { cn } from "@/lib/cn";
import { adminToast as toast } from "@/lib/admin/toast";

import {
  fetchShowcaseCandidates,
  fetchShowcaseSummary,
  postShowcasePublish,
  type ShowcaseCandidate,
  type ShowcaseLocale,
  type ShowcaseState,
  type ShowcaseSummary,
  type ShowcaseType,
} from "./public-showcase-api";

const bnNumber = new Intl.NumberFormat("bn-BD");

type TabSpec = {
  type: ShowcaseType;
  labelBn: string;
  hintBn: string;
  emptyTitleBn: string;
  emptyBodyBn: string;
  emptyBodyEn: string;
};

const TABS: readonly TabSpec[] = [
  {
    type: "guide",
    labelBn: "গাইড",
    hintBn: "কনটেন্ট পোস্ট → ওয়েবসাইট গাইড",
    emptyTitleBn: "এখনো কোনো গাইড পোস্ট তৈরি হয়নি",
    emptyBodyBn: "প্রথমে নলেজ হাবে একটি পোস্ট তৈরি করুন, তারপর এখানে সেটি প্রকাশ করুন।",
    emptyBodyEn: "No guide posts exist yet — create one first.",
  },
  {
    type: "station",
    labelBn: "স্টেশন",
    hintBn: "সিমেন প্রোভাইডার → বুল স্টেশন",
    emptyTitleBn: "কোনো সিমেন স্টেশন রেকর্ড নেই",
    emptyBodyBn: "সিমেন ও ব্রিডিং ব্যবস্থাপনায় একটি প্রোভাইডার যোগ করুন।",
    emptyBodyEn: "No station records exist yet — create one first.",
  },
  {
    type: "bull",
    labelBn: "বুল",
    hintBn: "সিমেন বুল → বুল প্রোফাইল",
    emptyTitleBn: "এখনো কোনো বুল রেকর্ড তৈরি হয়নি — আগে একটি বুল রেকর্ড তৈরি করুন",
    emptyBodyBn:
      "বুল প্রকাশ করা যায় কেবল তখনই, যখন তার স্টেশন অনুমোদিত ও প্রকাশিত এবং বুল রেকর্ড APPROVED ও পর্যালোচনামুক্ত হয়।",
    emptyBodyEn: "No bull records exist yet — create one first.",
  },
  {
    type: "product",
    labelBn: "পণ্য",
    hintBn: "ক্যাটালগ পণ্য → শপ লিস্টিং",
    emptyTitleBn: "ক্যাটালগে কোনো পণ্য নেই",
    emptyBodyBn: "ক্যাটালগ পণ্য আমদানি বা তৈরি করুন।",
    emptyBodyEn: "No catalog products exist yet — create one first.",
  },
];

const STATE_OPTIONS: readonly { value: ShowcaseState; labelBn: string }[] = [
  { value: "all", labelBn: "সব" },
  { value: "live", labelBn: "ওয়েবসাইটে লাইভ" },
  { value: "publishable", labelBn: "প্রকাশযোগ্য" },
  { value: "blocked", labelBn: "ব্লকড" },
  { value: "listed", labelBn: "প্রকাশ রেকর্ড আছে" },
  { value: "unlisted", labelBn: "প্রকাশ রেকর্ড নেই" },
];

const STATUS_TONE: Record<string, AdminBadgeVariant> = {
  ACTIVE: "success",
  APPROVED: "success",
  PARTNER: "success",
  OFFICIAL: "success",
  PUBLISHED: "success",
  UNVERIFIED: "danger",
  REJECTED: "danger",
  ARCHIVED: "danger",
  INACTIVE: "warning",
  NEEDS_REVIEW: "warning",
  PENDING_REVIEW: "warning",
  PENDING_VERIFICATION: "warning",
  DRAFT: "neutral",
  RETIRED: "neutral",
  NTRC_RECORD: "info",
};

const inputCls = cn(
  "mt-1 block w-full rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm",
  "outline-none focus:border-[#ff6c2f] focus:ring-2 focus:ring-[#ff6c2f]/25 disabled:opacity-50",
);

const PAGE_SIZES = [10, 25, 50, 100];

function publishedOn(value: string | null): string {
  if (!value) return "—";
  try {
    return format(parseISO(value), "yyyy-MM-dd");
  } catch {
    return "—";
  }
}

export function WebsiteShowcaseAdmin() {
  const { can } = useAdminAuth();
  const mayPublish = can("showcase.publish");

  const [type, setType] = useState<ShowcaseType>("guide");
  const [locale, setLocale] = useState<ShowcaseLocale>("bn");

  const [summary, setSummary] = useState<ShowcaseSummary | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [rows, setRows] = useState<ShowcaseCandidate[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [state, setState] = useState<ShowcaseState>("all");

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const tab = useMemo(() => TABS.find((t) => t.type === type) ?? TABS[0]!, [type]);
  const tabSummary = useMemo(
    () => summary?.types.find((t) => t.type === type) ?? null,
    [summary, type],
  );
  const categories = summary?.categories[type] ?? [];

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await fetchShowcaseSummary(locale));
      setSummaryError(null);
    } catch (e) {
      setSummaryError(e instanceof Error ? e.message : "সারসংক্ষেপ লোড করা যায়নি");
      setSummary(null);
    }
  }, [locale]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  // Debounced search, so typing does not fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQ((prev) => (prev === qInput.trim() ? prev : qInput.trim()));
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [qInput]);

  const requestId = useRef(0);
  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    void fetchShowcaseCandidates({ type, locale, q, category, state, page, limit: pageSize })
      .then((result) => {
        if (id !== requestId.current) return;
        setRows(result.items);
        setTotal(result.meta.total);
      })
      .catch((e: unknown) => {
        if (id !== requestId.current) return;
        setError(e instanceof Error ? e.message : "তালিকা লোড করা যায়নি");
        setRows([]);
        setTotal(0);
      })
      .finally(() => {
        if (id === requestId.current) setLoading(false);
      });
  }, [type, locale, q, category, state, page, pageSize, refreshKey]);

  function selectTab(next: ShowcaseType) {
    setType(next);
    setPage(1);
    setCategory("");
    setSelected(new Set());
  }

  function selectState(next: ShowcaseState) {
    setState(next);
    setPage(1);
    setSelected(new Set());
  }

  function resetFilters() {
    setQInput("");
    setQ("");
    setCategory("");
    setState("all");
    setPage(1);
    setSelected(new Set());
  }

  const pageAllSelected = rows.length > 0 && rows.every((row) => selected.has(row.id));
  const pageSomeSelected = rows.some((row) => selected.has(row.id));

  function togglePage(checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const row of rows) {
        if (checked) next.add(row.id);
        else next.delete(row.id);
      }
      return next;
    });
  }

  function toggleRow(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const selectedRows = rows.filter((row) => selected.has(row.id));
  const blockedSelection = selectedRows.filter((row) => !row.publishable);
  const liveSelection = selectedRows.filter((row) => row.live);
  const canPublish = mayPublish && selected.size > 0 && blockedSelection.length === 0 && !busy;
  const canUnpublish = mayPublish && liveSelection.length > 0 && !busy;

  async function runAction(action: "publish" | "unpublish") {
    if (!mayPublish) return;
    const ids = action === "publish"
      ? selectedRows.filter((row) => row.publishable).map((row) => row.id)
      : liveSelection.map((row) => row.id);
    if (ids.length === 0) return;

    const question = action === "publish"
      ? `${bnNumber.format(ids.length)} টি রেকর্ড ওয়েবসাইটে প্রকাশ করবেন? এটি সাথে সাথে সর্বজনীনভাবে দেখা যাবে।`
      : `${bnNumber.format(ids.length)} টি রেকর্ডের প্রকাশ বাতিল করবেন? ওয়েবসাইট থেকে সেগুলো সরে যাবে।`;
    if (!(await adminConfirm(question))) return;

    setBusy(true);
    try {
      const result = await postShowcasePublish({ type, ids, action, locale });
      toast.success(
        action === "publish"
          ? `${bnNumber.format(result.ids.length)} টি রেকর্ড ওয়েবসাইটে প্রকাশিত হয়েছে`
          : `${bnNumber.format(result.ids.length)} টি রেকর্ডের প্রকাশ বাতিল হয়েছে`,
      );
      setSelected(new Set());
      setRefreshKey((value) => value + 1);
      await loadSummary();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "অনুরোধ ব্যর্থ হয়েছে");
      setRefreshKey((value) => value + 1);
    } finally {
      setBusy(false);
    }
  }

  const hasSourceRecords = (tabSummary?.total ?? 0) > 0;
  const showInitialLoading = loading && rows.length === 0;
  const showEmpty = !loading && !error && rows.length === 0;

  return (
    <div className="space-y-5" lang="bn">
      {!mayPublish ? (
        <p className="rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-4 py-3 text-sm text-[var(--pd-admin-muted)]">
          আপনার অ্যাকাউন্ট শোকেস দেখতে পারে, কিন্তু প্রকাশ বা প্রকাশ বাতিল করতে পারে না। এই কাজের জন্য অ্যাডমিন
          ভূমিকা দরকার।
        </p>
      ) : null}

      <AdminFormSection
        title="ওয়েবসাইটে কী দেখানো হবে"
        description="কোনো রেকর্ড তখনই প্রকাশিত হয় যখন ওয়েবসাইট সেটি সত্যিই রেন্ডার করতে পারে — একই যাচাই এখানেও চলে।"
      >
        <div className="-m-1 flex flex-wrap gap-1" role="tablist" aria-label="কনটেন্টের ধরন">
          {TABS.map((item) => {
            const active = item.type === type;
            return (
              <AdminActionButton
                key={item.type}
                type="button"
                variant={active ? "primary" : "secondary"}
                role="tab"
                aria-selected={active}
                className="h-auto min-h-0 px-3 py-1.5 text-xs sm:text-sm"
                onClick={() => selectTab(item.type)}
              >
                {item.labelBn}
              </AdminActionButton>
            );
          })}
        </div>

        {summaryError ? <AdminErrorState message={summaryError} onRetry={() => void loadSummary()} /> : null}

        {tabSummary ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <AdminStatCard
              title="সোর্স রেকর্ড"
              value={bnNumber.format(tabSummary.total)}
              description={tab.hintBn}
              tone="blue"
            />
            <AdminStatCard
              title="ওয়েবসাইটে লাইভ"
              value={bnNumber.format(tabSummary.live)}
              description="সর্বজনীনভাবে দেখা যাচ্ছে"
              tone="green"
            />
            <AdminStatCard
              title="এক ক্লিকে প্রকাশযোগ্য"
              value={bnNumber.format(tabSummary.publishable)}
              description="শুধু প্রকাশ রেকর্ড বাকি"
              tone="yellow"
            />
            <AdminStatCard
              title="ব্লকড"
              value={bnNumber.format(tabSummary.blocked)}
              description="নিচের কারণগুলো আগে ঠিক করুন"
              tone="red"
            />
          </div>
        ) : null}

        {tabSummary && tabSummary.blockers.length > 0 ? (
          <div className="rounded-lg bg-[var(--pd-admin-primary-soft)] px-4 py-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--pd-admin-muted)]">
              ব্লকারের সারসংক্ষেপ
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {tabSummary.blockers.map((blocker) => (
                <li key={blocker.code}>
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <AdminBadge variant={blocker.group === "source" ? "danger" : "warning"}>
                      <span className="font-mono">{blocker.code}</span>
                      <span className="mx-1">·</span>
                      {bnNumber.format(blocker.count)}
                    </AdminBadge>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </AdminFormSection>

      <AdminFormSection title="ফিল্টার" description="শিরোনাম, ক্যাটাগরি ও প্রকাশের অবস্থা দিয়ে খুঁজুন।">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block text-sm font-medium lg:col-span-2">
            খুঁজুন
            <input
              type="search"
              value={qInput}
              onChange={(event) => setQInput(event.target.value)}
              placeholder="শিরোনাম, ক্যাটাগরি বা স্ট্যাটাস…"
              className={inputCls}
            />
          </label>
          <label className="block text-sm font-medium">
            ক্যাটাগরি
            <select
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
                setSelected(new Set());
              }}
              className={inputCls}
              disabled={categories.length === 0}
            >
              <option value="">{categories.length === 0 ? "এই ধরনের ক্যাটাগরি নেই" : "সব"}</option>
              {categories.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            প্রকাশের অবস্থা
            <select
              value={state}
              onChange={(event) => selectState(event.target.value as ShowcaseState)}
              className={inputCls}
            >
              {STATE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.labelBn}
                </option>
              ))}
            </select>
          </label>
          {type === "guide" ? (
            <label className="block text-sm font-medium">
              ভাষা সংস্করণ
              <select
                value={locale}
                onChange={(event) => {
                  setLocale(event.target.value as ShowcaseLocale);
                  setPage(1);
                }}
                className={inputCls}
              >
                <option value="bn">বাংলা (bn)</option>
                <option value="en">English (en)</option>
              </select>
            </label>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <AdminActionButton type="button" variant="secondary" onClick={resetFilters}>
            <RefreshCw className="h-4 w-4" aria-hidden /> ফিল্টার রিসেট
          </AdminActionButton>
          <AdminActionButton
            type="button"
            variant="secondary"
            disabled={loading}
            onClick={() => setRefreshKey((value) => value + 1)}
          >
            রিফ্রেশ
          </AdminActionButton>
        </div>
      </AdminFormSection>

      {selected.size > 0 ? (
        <div
          className="flex flex-wrap items-center gap-3 rounded-lg bg-[#323a46] px-4 py-3 text-sm text-white"
          role="region"
          aria-label="নির্বাচিত রেকর্ডের কাজ"
        >
          <strong>{bnNumber.format(selected.size)} টি নির্বাচিত</strong>
          <div className="ml-auto flex flex-wrap gap-2">
            <AdminActionButton
              type="button"
              variant="success"
              disabled={!canPublish}
              onClick={() => void runAction("publish")}
              title={
                blockedSelection.length > 0
                  ? "নির্বাচনে ব্লকড রেকর্ড আছে — ব্লকার কলাম দেখুন"
                  : undefined
              }
            >
              <Send className="h-4 w-4" aria-hidden /> ওয়েবসাইটে প্রকাশ করুন
            </AdminActionButton>
            <AdminActionButton
              type="button"
              variant="warning"
              disabled={!canUnpublish}
              onClick={() => void runAction("unpublish")}
            >
              <Undo2 className="h-4 w-4" aria-hidden /> প্রকাশ বাতিল
            </AdminActionButton>
            <AdminActionButton
              type="button"
              variant="ghost"
              className="!text-white/80"
              onClick={() => setSelected(new Set())}
            >
              নির্বাচন মুছুন
            </AdminActionButton>
          </div>
        </div>
      ) : null}

      {error ? <AdminErrorState message={error} onRetry={() => setRefreshKey((value) => value + 1)} /> : null}

      {showInitialLoading ? <AdminLoadingState message="শোকেস তালিকা লোড হচ্ছে…" /> : null}

      {showEmpty ? (
        hasSourceRecords ? (
          <AdminEmptyState
            title="এই ফিল্টারে কিছু মেলেনি"
            description="ফিল্টার বদলে আবার দেখুন, অথবা রিসেট করুন।"
          />
        ) : (
          <AdminEmptyState
            title={tab.emptyTitleBn}
            description={
              <>
                {tab.emptyBodyBn}
                <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-500">{tab.emptyBodyEn}</span>
              </>
            }
            icon={AlertTriangle}
          />
        )
      ) : null}

      {!error && !showInitialLoading && !showEmpty ? (
        <AdminTable
          toolbar={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                <CheckCircle2 className="h-4 w-4 text-[#ff6c2f]" aria-hidden />
                {loading
                  ? "লোড হচ্ছে…"
                  : total === 0
                    ? "কোনো রেকর্ড নেই।"
                    : `${bnNumber.format(total)} টির মধ্যে ${bnNumber.format((page - 1) * pageSize + 1)}–${bnNumber.format(Math.min(page * pageSize, total))}`}
              </p>
              <label className="flex items-center gap-2 text-xs text-[var(--pd-admin-muted)]">
                প্রতি পাতা
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-2 py-1 text-xs"
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {bnNumber.format(size)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          }
        >
          <thead className="bg-[var(--pd-admin-app-bg)] text-left text-xs font-semibold text-[var(--pd-admin-muted)]">
            <tr>
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="এই পাতার সব নির্বাচন"
                  checked={pageAllSelected}
                  ref={(element) => {
                    if (element) element.indeterminate = !pageAllSelected && pageSomeSelected;
                  }}
                  onChange={(event) => togglePage(event.target.checked)}
                />
              </th>
              <th className="px-4 py-3">শিরোনাম</th>
              <th className="px-4 py-3">সোর্স স্ট্যাটাস</th>
              <th className="px-4 py-3">ব্লকার</th>
              <th className="px-4 py-3">ওয়েবসাইটে</th>
              <th className="px-4 py-3">প্রকাশের তারিখ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--pd-admin-border)]">
            {rows.map((row) => (
              <tr
                key={row.id}
                className={cn(
                  "align-top transition-colors hover:bg-black/[0.02] dark:hover:bg-zinc-800/40",
                  selected.has(row.id) && "bg-[var(--pd-admin-primary-soft)]",
                )}
              >
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label={`${row.title} নির্বাচন`}
                    checked={selected.has(row.id)}
                    onChange={(event) => toggleRow(row.id, event.target.checked)}
                  />
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{row.title}</p>
                  {row.subtitle ? (
                    <p className="mt-0.5 text-xs text-[var(--pd-admin-muted)]">{row.subtitle}</p>
                  ) : null}
                  <p className="mt-0.5 font-mono text-[11px] text-zinc-400">{row.id}</p>
                </td>
                <td className="px-4 py-3">
                  {row.sourceStatus ? (
                    <AdminBadge variant={STATUS_TONE[row.sourceStatus] ?? "default"}>
                      {row.sourceStatus}
                    </AdminBadge>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3">
                  {row.blockers.length === 0 ? (
                    <span className="text-xs text-[var(--pd-admin-muted)]">—</span>
                  ) : (
                    <div className="space-y-1.5">
                      {/* Source blockers are the ones someone has to fix on the record,
                          so they keep their explanation. Listing blockers are always the
                          same "press publish" codes — chips, with the text on hover. */}
                      {row.blockers.filter((blocker) => blocker.group === "source").map((blocker) => (
                        <div key={blocker.code}>
                          <span className="inline-flex rounded bg-[#ef5f5f]/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#dc2626] dark:bg-red-950/50 dark:text-red-200">
                            {blocker.code}
                          </span>
                          <p className="mt-0.5 text-[11px] leading-snug text-[var(--pd-admin-muted)]">
                            {blocker.message}
                          </p>
                        </div>
                      ))}
                      {row.blockers.some((blocker) => blocker.group === "listing") ? (
                        <div className="flex flex-wrap gap-1">
                          {row.blockers
                            .filter((blocker) => blocker.group === "listing")
                            .map((blocker) => (
                              <span
                                key={blocker.code}
                                title={blocker.message}
                                className="inline-flex rounded bg-[#f9b931]/20 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#a16207] dark:bg-amber-950/40 dark:text-amber-200"
                              >
                                {blocker.code}
                              </span>
                            ))}
                        </div>
                      ) : null}
                    </div>
                  )}
                </td>
                <td className="px-4 py-3">
                  {row.live ? (
                    <AdminBadge variant="success">লাইভ</AdminBadge>
                  ) : row.publishable ? (
                    <AdminBadge variant="info">প্রকাশযোগ্য</AdminBadge>
                  ) : (
                    <AdminBadge variant="danger">ব্লকড</AdminBadge>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-[var(--pd-admin-muted)]">
                  {publishedOn(row.publishedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      ) : null}

      {!error && !showInitialLoading && !showEmpty ? (
        <AdminPagination
          page={page}
          pageSize={pageSize}
          total={total}
          loading={loading}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size);
            setPage(1);
          }}
        />
      ) : null}
    </div>
  );
}
