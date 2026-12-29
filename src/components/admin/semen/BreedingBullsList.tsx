"use client";

import { CheckCircle2, Dna, FileText, Pencil, Plus, RefreshCw, Search, Trash2, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { AdminIconButton, AdminRowActions } from "@/components/admin-ui/AdminRowActions";
import { AdminStatCard } from "@/components/admin-ui/AdminStatCard";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { adminPrompt } from "@/components/admin-ui/admin-dialogs";
import { semenAdminApi } from "@/components/admin/portal/semen/api";
import {
  proposedSummary,
  semenBullStatusLabel,
  semenBullStatusVariant,
  semenBullStockStateLabel,
  semenBullStockStateVariant,
  semenReviewKindLabel,
} from "@/components/admin/portal/portal-labels";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import {
  BULL_REGISTER_FILTERS,
  breedingBullsApi,
  type BreedingBullRow,
  type BreedingBullsView,
  type BullChangeRow,
  type BullRegisterFilter,
} from "./breeding-bulls-api";

/**
 * Every breeding bull on the platform, one row each.
 *
 * The per-company control screen answers "what does this company hold". This one answers the question only a
 * platform admin asks — "where is this bull, who sells it, and is anything waiting on me" — and it is the only
 * page that can create a bull, correct one, or take one out of service without first opening a company.
 *
 * Stock columns are provider-wide, not one company's ledger: a provider can be linked to more than one
 * organisation, and a per-company number on a cross-company table would be a number with no defined scope. The
 * column header says so.
 */
const fieldClass = adminInputClass();

export function BreedingBullsList() {
  const { lang, pick, n } = useAdminI18n();
  const [view, setView] = useState<BreedingBullsView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [appliedQ, setAppliedQ] = useState("");
  const [providerId, setProviderId] = useState("");
  const [filter, setFilter] = useState<BullRegisterFilter>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    void breedingBullsApi
      .list({
        ...(appliedQ.trim() ? { q: appliedQ.trim() } : {}),
        ...(providerId ? { semenProviderId: providerId } : {}),
        ...(filter !== "all" ? { filter } : {}),
      })
      .then((result) => {
        if (!alive) return;
        setView(result);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(adminErrorText(e, lang, pick("ষাঁড়ের তালিকা লোড করা যায়নি", "Could not load the bull register.")));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [appliedQ, providerId, filter, nonce, pick, lang]);

  /** Approve/reject goes through the same change-review endpoint the portal admin queue uses. */
  async function review(change: BullChangeRow, decision: "APPROVE" | "REJECT") {
    let note: string | undefined;
    if (decision === "REJECT") {
      const typed = await adminPrompt({
        title: pick("বাতিলের কারণ", "Reason for rejecting"),
        message: pick(
          "কোম্পানি এই কারণটি তার পরিবর্তনের ইতিহাসে দেখতে পাবে।",
          "The company reads this reason in its change history.",
        ),
        label: pick("কারণ (অন্তত ১০ অক্ষর)", "Reason (at least 10 characters)"),
      });
      if (typed === null) return;
      note = typed.trim();
      if (note.length < 10) {
        setError(pick("বাতিল করতে অন্তত ১০ অক্ষরের কারণ দিন।", "A rejection needs a reason of at least 10 characters."));
        return;
      }
    }
    setBusy(change.changeId);
    try {
      await semenAdminApi.reviewChange(change.changeId, { decision, ...(note ? { note } : {}) });
      setNotice(
        decision === "APPROVE"
          ? pick("পরিবর্তনটি অনুমোদিত হয়েছে।", "The change was approved.")
          : pick("পরিবর্তনটি বাতিল হয়েছে।", "The change was rejected."),
      );
      setError(null);
      reload();
    } catch (e) {
      setError(adminErrorText(e, lang, pick("সিদ্ধান্ত সংরক্ষণ করা যায়নি", "Could not save the decision.")));
    } finally {
      setBusy(null);
    }
  }

  /**
   * Removal asks for a reason and says what it will actually do: a bull with batches, listings, service records or
   * an open request is retired, not deleted, because those references are the straw ledger and the breeding
   * history. The answer comes back as `mode`, so the message is about what happened, never what was intended.
   */
  async function remove(bull: BreedingBullRow) {
    const reason = await adminPrompt({
      title: pick("ষাঁড় সরান", "Remove bull"),
      message: pick(
        `“${bull.bullCode}” সরানো হবে। ব্যাচ, লিস্টিং বা সেবা-রেকর্ড থাকলে ডিলিট না হয়ে অবসরপ্রাপ্ত হিসেবে আর্কাইভ হবে।`,
        `“${bull.bullCode}” will be removed. If it has batches, listings or service records it is archived as retired instead of deleted.`,
      ),
      label: pick("কারণ (অন্তত ১০ অক্ষর)", "Reason (at least 10 characters)"),
    });
    if (reason === null) return;
    const trimmed = reason.trim();
    if (trimmed.length < 10) {
      setError(pick("কারণ অন্তত ১০ অক্ষরে লিখুন।", "The reason must be at least 10 characters."));
      return;
    }
    setBusy(bull.bullId);
    try {
      const result = await breedingBullsApi.remove(bull.bullId, trimmed);
      const held = result.references.batches + result.references.templates +
        result.references.serviceRecords + result.references.pendingChanges;
      setNotice(
        result.mode === "DELETED"
          ? pick(`“${bull.bullCode}” মুছে ফেলা হয়েছে।`, `“${bull.bullCode}” was deleted.`)
          : pick(
              `“${bull.bullCode}” অবসরপ্রাপ্ত হিসেবে আর্কাইভ হয়েছে — ${n(held)}টি রেকর্ড এখনো এটির সাথে যুক্ত।`,
              `“${bull.bullCode}” was retired and archived — ${n(held)} records still point at it.`,
            ),
      );
      setError(null);
      reload();
    } catch (e) {
      setError(adminErrorText(e, lang, pick("ষাঁড় সরানো যায়নি", "Could not remove the bull.")));
    } finally {
      setBusy(null);
    }
  }

  const rows = view?.rows ?? [];
  const pending = view?.pending ?? [];
  const showInitialLoading = loading && view === null;
  const filtersActive = Boolean(appliedQ || providerId || filter !== "all");

  function clearFilters() {
    setQ("");
    setAppliedQ("");
    setProviderId("");
    setFilter("all");
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={pick("ব্রিডিং বুল", "Breeding bulls")}
        description={pick(
          "সব কোম্পানির সব ষাঁড় এক জায়গায় — যোগ, সংশোধন, অবসর এবং অপেক্ষমাণ পরিবর্তনের অনুমোদন।",
          "Every bull from every company in one place — create, correct, retire, and clear pending changes.",
        )}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AdminActionButton variant="secondary" onClick={reload}>
              <RefreshCw className="size-4" aria-hidden />
              {pick("রিফ্রেশ", "Refresh")}
            </AdminActionButton>
            <AdminActionButton href="/admin/semen-bulls/new" variant="primary">
              <Plus className="size-4" aria-hidden />
              {pick("নতুন ষাঁড়", "New bull")}
            </AdminActionButton>
          </div>
        }
      />

      <AdminToastNotice message={notice} kind="success" onDismiss={() => setNotice(null)} />
      <AdminErrorState
        message={error ?? ""}
        onRetry={error ? reload : undefined}
        retryLabel={pick("আবার চেষ্টা", "Try again")}
      />

      {view ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            title={pick("মোট ষাঁড়", "Bulls")}
            value={n(view.counts.total)}
            description={pick("সব কোম্পানি", "Every company")}
            icon={Dna}
            tone="blue"
          />
          <AdminStatCard
            title={pick("অনুমোদিত", "Approved")}
            value={n(view.counts.active)}
            description={pick("কোম্পানি ব্যবহার করতে পারে", "Usable by the company")}
            icon={CheckCircle2}
            tone="green"
          />
          <AdminStatCard
            title={pick("অপেক্ষমাণ পরিবর্তন", "Pending changes")}
            value={n(view.counts.pending)}
            description={pick("অনুমোদনের অপেক্ষায়", "Waiting on a decision")}
            icon={FileText}
            tone="yellow"
          />
          <AdminStatCard
            title={pick("লিস্টিং ছাড়া", "No listing")}
            value={n(view.counts.no_template)}
            description={pick("এখনো বিক্রয়যোগ্য নয়", "Not sellable yet")}
            icon={XCircle}
            tone="red"
          />
        </div>
      ) : null}

      <AdminFormSection title={pick("ফিল্টার", "Filters")}>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            setAppliedQ(q);
          }}
        >
          <label className="min-w-0 flex-1 sm:max-w-md">
            <span className={adminLabelClass("mb-1.5")}>
              {pick("কোড, নাম বা কোম্পানি", "Code, name or company")}
            </span>
            <input
              type="search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              className={fieldClass}
              placeholder={pick("যেমন: GYR-42", "e.g. GYR-42")}
            />
          </label>
          <label className="sm:w-56">
            <span className={adminLabelClass("mb-1.5")}>
              {pick("প্রদানকারী", "Provider")}
            </span>
            <select value={providerId} onChange={(event) => setProviderId(event.target.value)} className={fieldClass}>
              <option value="">{pick("সব", "All")}</option>
              {(view?.providers ?? []).map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {pick(provider.nameBn?.trim() || provider.name, provider.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="sm:w-52">
            <span className={adminLabelClass("mb-1.5")}>
              {pick("অবস্থা", "Status")}
            </span>
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value as BullRegisterFilter)}
              className={fieldClass}
            >
              {BULL_REGISTER_FILTERS.map((value) => (
                <option key={value} value={value}>
                  {FILTER_LABELS[value][lang === "bn" ? 0 : 1]}
                </option>
              ))}
            </select>
          </label>
          <AdminActionButton type="submit" variant="primary">
            <Search className="size-4" aria-hidden />
            {pick("প্রয়োগ", "Apply")}
          </AdminActionButton>
          {filtersActive ? (
            <AdminActionButton type="button" variant="secondary" onClick={clearFilters}>
              {pick("ফিল্টার মুছুন", "Clear filters")}
            </AdminActionButton>
          ) : null}
        </form>
      </AdminFormSection>

      {showInitialLoading ? (
        <AdminLoadingState message={pick("ষাঁড় লোড হচ্ছে…", "Loading bulls…")} />
      ) : null}

      {view && rows.length === 0 ? (
        <AdminEmptyState
          icon={Dna}
          title={pick("কোনো ষাঁড় মেলেনি", "No bull matches")}
          description={pick(
            "ফিল্টার বদলে দেখুন, অথবা নতুন ষাঁড় যোগ করুন।",
            "Try a different filter, or create a bull.",
          )}
          action={
            <AdminActionButton href="/admin/semen-bulls/new" variant="primary">
              {pick("নতুন ষাঁড়", "New bull")}
            </AdminActionButton>
          }
        />
      ) : null}

      {view && rows.length > 0 ? (
        <AdminCard
          title={pick("ষাঁড়ের তালিকা", "Bull register")}
          subtitle={pick(
            `${n(rows.length)}টি ষাঁড় · স্টকের সংখ্যা প্রদানকারী-ভিত্তিক`,
            `${n(rows.length)} bulls · stock counts are provider-wide`,
          )}
          flush
        >
          <AdminTable
            caption={pick("ব্রিডিং বুল তালিকা", "Breeding bull register")}
            headers={[
              pick("ষাঁড়", "Bull"),
              pick("প্রদানকারী", "Provider"),
              pick("জাত", "Breed"),
              pick("লিস্টিং", "Listing"),
              pick("স্টক (কেন্দ্রীয় / মাঠে)", "Stock (central / field)"),
              pick("অবস্থা", "Status"),
              pick("কাজ", "Actions"),
            ]}
            rows={rows.map((bull) => [
              <span key="bull" className="block">
                <span className="block font-medium">{bull.bullCode}</span>
                <span className="block text-xs text-[var(--pd-admin-muted)]">
                  {lang === "bn" ? (bull.bullNameBn ?? bull.bullName ?? "—") : (bull.bullName ?? bull.bullNameBn ?? "—")}
                </span>
              </span>,
              <span key="provider" className="block">
                {pick(bull.providerNameBn?.trim() || bull.providerName, bull.providerName)}
              </span>,
              bull.breedName ?? "—",
              <span key="listing" className="flex flex-wrap items-center gap-1">
                {bull.templates.length === 0 ? (
                  <AdminBadge variant="danger">{pick("লিস্টিং নেই", "No listing")}</AdminBadge>
                ) : (
                  <AdminBadge variant={bull.bookable ? "success" : "warning"}>
                    {bull.bookable ? pick("বিক্রয়যোগ্য", "Sellable") : pick("নিষ্ক্রিয়", "Inactive")}
                  </AdminBadge>
                )}
                {bull.templates.length > 1 ? (
                  <span className="text-xs text-[var(--pd-admin-muted)]">
                    {pick(`${n(bull.templates.length)}টি`, `${n(bull.templates.length)} listings`)}
                  </span>
                ) : null}
              </span>,
              <span key="stock" className="block whitespace-nowrap text-sm">
                <span className="font-semibold">{n(bull.central)}</span>
                <span className="text-[var(--pd-admin-muted)]"> / </span>
                {n(bull.inField)}
              </span>,
              <span key="status" className="flex flex-wrap items-center gap-1">
                <AdminBadge variant={semenBullStatusVariant(bull.bullStatus)}>
                  {semenBullStatusLabel(bull.bullStatus, lang)}
                </AdminBadge>
                <AdminBadge variant={semenBullStockStateVariant(bull.state)}>
                  {semenBullStockStateLabel(bull.state, lang)}
                </AdminBadge>
                {bull.pendingChangeId ? (
                  <AdminBadge variant="info">{pick("পরিবর্তন অপেক্ষমাণ", "Change pending")}</AdminBadge>
                ) : null}
              </span>,
              <AdminRowActions key="actions">
                <AdminIconButton
                  icon={Pencil}
                  label={pick("সম্পাদনা", "Edit")}
                  tone="primary"
                  href={`/admin/semen-bulls/${bull.bullId}/edit`}
                />
                <AdminIconButton
                  icon={Trash2}
                  label={pick("সরান", "Remove")}
                  tone="danger"
                  disabled={busy === bull.bullId}
                  onClick={() => void remove(bull)}
                />
              </AdminRowActions>,
            ])}
          />
          {view.truncated ? (
            <p className="border-t border-[var(--pd-admin-border)] px-4 py-3 text-xs text-[var(--pd-admin-muted)]">
              {pick(
                "তালিকা কেটে দেওয়া হয়েছে; প্রথম ৫০০ ষাঁড় দেখানো হচ্ছে।",
                "The list is capped: the first 500 bulls are shown.",
              )}
            </p>
          ) : null}
        </AdminCard>
      ) : null}

      <AdminCard
        title={pick("অপেক্ষমাণ পরিবর্তন", "Pending changes")}
        subtitle={pick(
          "কোম্পানির প্রস্তাবিত সংশোধন — অনুমোদন করলে সরাসরি ষাঁড়ের রেকর্ডে লেখা হবে।",
          "Corrections companies proposed — approving one writes straight to the bull's record.",
        )}
        action={
          pending.length === 0 ? (
            <AdminBadge variant="success">{pick("পরিষ্কার", "All clear")}</AdminBadge>
          ) : (
            <AdminBadge variant="warning">{pick(`${n(pending.length)}টি অপেক্ষমাণ`, `${n(pending.length)} pending`)}</AdminBadge>
          )
        }
        flush
      >
        {pending.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              icon={CheckCircle2}
              title={pick("কোনো পরিবর্তন অপেক্ষমাণ নেই", "Nothing waiting")}
              description={pick(
                "কোম্পানি কোনো সংশোধন জমা দিলে এখান থেকে অনুমোদন বা প্রত্যাখ্যান করা যাবে।",
                "A correction a company submits appears here to approve or reject.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("অপেক্ষমাণ ষাঁড়ের পরিবর্তন", "Pending bull changes")}
            headers={[
              pick("ষাঁড়", "Bull"),
              pick("কোম্পানি", "Company"),
              pick("ধরন", "Kind"),
              pick("প্রস্তাব", "Proposed"),
              pick("কারণ", "Reason"),
              pick("পাঠানো", "Submitted"),
              pick("কাজ", "Actions"),
            ]}
            rows={pending.map((change) => [
              <span key="bull" className="block font-mono text-xs">
                {bullCodeOf(change.targetId, rows)}
              </span>,
              <span key="org" className="block text-sm">
                {change.organizationNameEn}
              </span>,
              <AdminBadge key="kind" variant="neutral">
                {semenReviewKindLabel(change.reviewKind, lang)}
              </AdminBadge>,
              <span key="proposed" className="block max-w-[22rem] text-xs leading-relaxed">
                {proposedSummary(change.proposed, lang)}
              </span>,
              <span key="reason" className="block max-w-[18rem] text-xs leading-relaxed">
                {change.reason}
              </span>,
              <span key="when" className="whitespace-nowrap text-xs">
                {new Date(change.createdAt).toLocaleString(lang === "en" ? "en-GB" : "bn-BD", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>,
              <span key="actions" className="flex flex-wrap items-center gap-2">
                <AdminActionButton
                  variant="success"
                  className="px-3 py-1.5 text-xs"
                  disabled={busy === change.changeId}
                  onClick={() => void review(change, "APPROVE")}
                >
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  {pick("অনুমোদন", "Approve")}
                </AdminActionButton>
                <AdminActionButton
                  variant="danger"
                  className="px-3 py-1.5 text-xs"
                  disabled={busy === change.changeId}
                  onClick={() => void review(change, "REJECT")}
                >
                  <XCircle className="size-3.5" aria-hidden />
                  {pick("বাতিল", "Reject")}
                </AdminActionButton>
              </span>,
            ])}
          />
        )}
      </AdminCard>
    </div>
  );
}

/** The register's own rows carry the code; a pending change only carries the id. */
const bullCodeOf = (bullId: string, rows: BreedingBullRow[]): string =>
  rows.find((row) => row.bullId === bullId)?.bullCode ?? bullId;

const FILTER_LABELS: Record<BullRegisterFilter, readonly [string, string]> = {
  all: ["সব", "All"],
  active: ["অনুমোদিত", "Approved"],
  pending: ["পরিবর্তন অপেক্ষমাণ", "Has a pending change"],
  no_template: ["লিস্টিং নেই", "No listing yet"],
  retired: ["অবসরপ্রাপ্ত", "Retired"],
};
