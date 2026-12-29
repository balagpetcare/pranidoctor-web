"use client";

import { ChevronRight, Layers, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { BullControlState, BullControlView } from "@/lib/portal/semen-api";

import { fmt, num, semenAdminApi } from "./api";

const STATES: readonly { value: "" | BullControlState; bn: string; en: string }[] = [
  { value: "", bn: "সব", en: "All" },
  { value: "OK", bn: "ঠিক আছে", en: "OK" },
  { value: "EXPIRING", bn: "মেয়াদ শেষ হচ্ছে", en: "Expiring" },
  { value: "EMPTY_IN_FIELD", bn: "মাঠে স্টক নেই", en: "Empty in field" },
  { value: "OUT_OF_STOCK", bn: "স্টক শেষ", en: "Out of stock" },
];

const stateVariant = (state: BullControlState) =>
  state === "OUT_OF_STOCK"
    ? "danger"
    : state === "EXPIRING"
      ? "warning"
      : state === "EMPTY_IN_FIELD"
        ? "info"
        : "success";

/**
 * The consolidated per-bull view, from the admin plane.
 *
 * One row per bull with the three things that used to live on three screens: what the bull is sold as, how many
 * straws are in the company's own ledger, and how many are out with technicians — plus 30-day draw-down. Opening a
 * row shows the batches behind those totals and the listings with their prices, so an admin can answer "is this bull
 * sellable and do we have it" without leaving the page.
 *
 * Open alerts are shown once for the whole company, not per row: `SemenStockAlert` has no bull column, so a per-bull
 * alert count would be a guess.
 */
export function SemenOrgBulls({ organizationId }: Readonly<{ organizationId: string }>) {
  const { lang, pick } = useAdminI18n();
  const [view, setView] = useState<BullControlView | null>(null);
  const [state, setState] = useState<"" | BullControlState>("");
  const [query, setQuery] = useState("");
  const [openBullId, setOpenBullId] = useState<string | null>(null);
  const [openView, setOpenView] = useState<BullControlView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const reload = useCallback(() => setNonce((v) => v + 1), []);

  useEffect(() => {
    let alive = true;
    void semenAdminApi
      .bullsControl(organizationId, { ...(state ? { state } : {}), ...(query.trim() ? { q: query.trim() } : {}) })
      .then((result) => {
        if (!alive) return;
        setView(result);
        setError(null);
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : pick("ষাঁড় লোড করা যায়নি", "Could not load bulls."));
      });
    return () => {
      alive = false;
    };
  }, [organizationId, state, query, nonce, pick]);

  useEffect(() => {
    if (!openBullId) return;
    let alive = true;
    void semenAdminApi
      .bullControl(organizationId, openBullId)
      .then((result) => {
        if (alive) setOpenView(result);
      })
      .catch((e: unknown) => {
        if (alive) setError(e instanceof Error ? e.message : pick("ষাঁড় লোড করা যায়নি", "Could not load the bull."));
      });
    return () => {
      alive = false;
    };
  }, [organizationId, openBullId, nonce, pick]);

  const rows = view?.rows ?? [];
  // A late response for a previously opened row is not this row's detail.
  const open = openView?.rows[0]?.bullId === openBullId ? (openView?.rows[0] ?? null) : null;

  return (
    <div className="space-y-4">
      <AdminToastNotice message={error} kind="error" />

      <AdminCard
        title={pick("প্রতি-ষাঁড় নিয়ন্ত্রণ", "Per-bull control")}
        subtitle={
          view
            ? pick(
                `${num(rows.length, lang)} ষাঁড় · ${num(view.openAlerts, lang)} খোলা সতর্কতা (কোম্পানি-ভিত্তিক)`,
                `${num(rows.length, lang)} bulls · ${num(view.openAlerts, lang)} open alerts (company-wide)`,
              )
            : pick("লোড হচ্ছে…", "Loading…")
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <input
              className="rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2 text-sm"
              placeholder={pick("কোড বা নাম", "Code or name")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={pick("ষাঁড় খুঁজুন", "Search bulls")}
            />
            <select
              className="rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2 text-sm"
              value={state}
              onChange={(e) => setState(e.target.value as "" | BullControlState)}
              aria-label={pick("অবস্থা ফিল্টার", "State filter")}
            >
              {STATES.map((option) => (
                <option key={option.value} value={option.value}>
                  {pick(option.bn, option.en)}
                </option>
              ))}
            </select>
            <AdminActionButton variant="secondary" onClick={reload}>
              <RefreshCw className="size-4" aria-hidden />
              {pick("রিফ্রেশ", "Refresh")}
            </AdminActionButton>
          </div>
        }
        flush
      >
        {view === null ? (
          <p className="p-4 text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        ) : rows.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("কোনো ষাঁড় নেই", "No bulls")}
              description={pick(
                "এই ফিল্টারে কোনো ষাঁড় মেলেনি। ফিল্টার বদলে দেখুন।",
                "No bull matches this filter. Try a different one.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("প্রতি-ষাঁড় নিয়ন্ত্রণ তালিকা", "Per-bull control list")}
            headers={[
              pick("ষাঁড়", "Bull"),
              pick("প্রজাতি", "Breed"),
              pick("লিস্টিং", "Listings"),
              pick("কেন্দ্রীয় স্টক", "Central stock"),
              pick("মাঠে", "In field"),
              pick("৩০ দিনে ব্যবহার", "Used 30d"),
              pick("অবস্থা", "State"),
              "",
            ]}
            rows={rows.map((row) => [
              <span key="bull" className="font-medium">
                {row.bullCode ?? pick("সংযুক্ত নয়", "Unlinked")}
                <span className="block text-xs font-normal text-[var(--pd-admin-muted)]">
                  {lang === "bn" ? (row.bullNameBn ?? row.bullName ?? "—") : (row.bullName ?? row.bullNameBn ?? "—")}
                </span>
              </span>,
              row.breedName ?? "—",
              <span key="listings" className="flex flex-wrap items-center gap-1">
                <AdminBadge variant={row.templates.length === 0 ? "danger" : "neutral"}>
                  {num(row.templates.length, lang)}
                </AdminBadge>
                {row.bookable ? (
                  <AdminBadge variant="success">{pick("বুকেবল", "Bookable")}</AdminBadge>
                ) : (
                  <AdminBadge variant="warning">{pick("বুকেবল নয়", "Not bookable")}</AdminBadge>
                )}
              </span>,
              <span key="central" className="font-semibold">
                {num(row.central, lang)}
              </span>,
              num(row.inField, lang),
              num(row.used30d, lang),
              <AdminBadge key="state" variant={stateVariant(row.state)}>
                {row.state.replaceAll("_", " ").toLowerCase()}
              </AdminBadge>,
              row.bullId ? (
                <AdminActionButton
                  key="open"
                  variant="secondary"
                  onClick={() => setOpenBullId(row.bullId === openBullId ? null : row.bullId)}
                >
                  <ChevronRight className="size-4" aria-hidden />
                  {row.bullId === openBullId ? pick("বন্ধ", "Close") : pick("খুলুন", "Open")}
                </AdminActionButton>
              ) : (
                <span key="open" />
              ),
            ])}
          />
        )}
        {view?.truncated ? (
          <p className="border-t border-[var(--pd-admin-border)] px-4 py-3 text-xs text-[var(--pd-admin-muted)]">
            {pick(
              "তালিকা কেটে দেওয়া হয়েছে; প্রথম ৫০০ ষাঁড় দেখানো হচ্ছে।",
              "The list is capped: the first 500 bulls are shown.",
            )}
          </p>
        ) : null}
      </AdminCard>

      {view && view.unassigned ? (
        <AdminCard
          title={pick("কোনো ষাঁড়ে নয়", "Not under a bull")}
          subtitle={pick(
            "ব্যাচ আছে কিন্তু ষাঁড় নেই — এই স্ট্র উপরের কোনো সারিতে গোনা হয় না।",
            "Batches with no bull — these straws are counted in no row above.",
          )}
        >
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span>
              {pick("কেন্দ্রীয়", "Central")}: <strong>{num(view.unassigned.central, lang)}</strong>
            </span>
            <span>
              {pick("মাঠে", "In field")}: <strong>{num(view.unassigned.inField, lang)}</strong>
            </span>
            <span>
              {pick("৩০ দিনে", "Used 30d")}: <strong>{num(view.unassigned.used30d, lang)}</strong>
            </span>
            <span className="text-xs text-[var(--pd-admin-muted)]">
              {num(view.unassigned.batches.length, lang)} {pick("ব্যাচ", "batches")}
            </span>
          </div>
        </AdminCard>
      ) : null}

      {openBullId ? (
        <AdminCard
          title={pick("এক ষাঁড়ের বিস্তারিত", "One bull in detail")}
          subtitle={
            open
              ? pick(
                  `${open.templates.length} লিস্টিং · ${open.batches.length} ব্যাচ`,
                  `${open.templates.length} listings · ${open.batches.length} batches`,
                )
              : pick("লোড হচ্ছে…", "Loading…")
          }
          action={
            <AdminActionButton variant="secondary" onClick={() => setOpenBullId(null)}>
              {pick("বন্ধ করুন", "Close")}
            </AdminActionButton>
          }
        >
          {open === null ? (
            <p className="text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
          ) : (
            <div className="space-y-4">
              <div>
                <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Layers className="size-4" aria-hidden />
                  {pick("লিস্টিং", "Listings")}
                </h4>
                {open.templates.length === 0 ? (
                  <p className="text-sm text-[var(--pd-admin-muted)]">
                    {pick(
                      "এই ষাঁড়ের কোনো লিস্টিং নেই, তাই এটি এখন বিক্রয়যোগ্য নয়।",
                      "This bull has no listing, so it cannot be sold yet.",
                    )}
                  </p>
                ) : (
                  <AdminTable
                    caption={pick("লিস্টিং", "Listings")}
                    headers={[
                      pick("নাম", "Name"),
                      pick("ধরন", "Kind"),
                      pick("অনুমোদন", "Approval"),
                      pick("মূল্য", "Price"),
                      pick("কার্যকর মূল্য", "Effective"),
                      pick("টেকনিশিয়ান", "Technicians"),
                    ]}
                    rows={open.templates.map((listing) => [
                      <span key="name" className="font-medium">
                        {listing.internalName}
                        {listing.pendingReview ? (
                          <AdminBadge variant="warning" className="ms-2">
                            {pick("পর্যালোচনায়", "In review")}
                          </AdminBadge>
                        ) : null}
                      </span>,
                      listing.productKind,
                      <span key="approval" className="flex items-center gap-1">
                        <AdminBadge variant={listing.approvalStatus === "APPROVED" ? "success" : "warning"}>
                          {listing.approvalStatus.replaceAll("_", " ").toLowerCase()}
                        </AdminBadge>
                        {listing.bookable ? null : (
                          <AdminBadge variant="danger">{pick("নিষ্ক্রিয়", "Inactive")}</AdminBadge>
                        )}
                      </span>,
                      num(listing.basePrice, lang),
                      <span key="eff" className="font-semibold">
                        {num(listing.effectivePrice, lang)}
                      </span>,
                      num(listing.technicianCount, lang),
                    ])}
                  />
                )}
              </div>

              <div>
                <h4 className="mb-2 text-sm font-semibold">{pick("ব্যাচ ও হোল্ডিং", "Batches and holdings")}</h4>
                {open.batches.length === 0 ? (
                  <p className="text-sm text-[var(--pd-admin-muted)]">
                    {pick("এই ষাঁড়ের কোনো ব্যাচ নেই।", "This bull has no batches.")}
                  </p>
                ) : (
                  <AdminTable
                    caption={pick("ব্যাচ", "Batches")}
                    headers={[
                      pick("ব্যাচ", "Batch"),
                      pick("মেয়াদ", "Expires"),
                      pick("কেন্দ্রীয়", "Central"),
                      pick("মাঠে", "In field"),
                      pick("৩০ দিনে মেয়াদ", "Expiring 30d"),
                      pick("৩০ দিনে ব্যবহার", "Used 30d"),
                      pick("রাখছেন", "Held by"),
                    ]}
                    rows={open.batches.map((batch) => [
                      <span key="batch" className="font-medium">
                        {batch.batchNo}
                        <span className="block text-xs font-normal text-[var(--pd-admin-muted)]">{batch.status}</span>
                      </span>,
                      <span key="exp" className="whitespace-nowrap text-xs">
                        {batch.expiresOn ? fmt(batch.expiresOn, lang) : "—"}
                      </span>,
                      num(batch.central, lang),
                      num(batch.inField, lang),
                      batch.expiringIn30 > 0 ? (
                        <span key="exp30" className="text-[#dc2626]">
                          {num(batch.expiringIn30, lang)}
                        </span>
                      ) : (
                        num(batch.expiringIn30, lang)
                      ),
                      num(batch.used30d, lang),
                      batch.holders.length === 0
                        ? pick("কেউ নয়", "Nobody")
                        : batch.holders
                            .map((holder) => `${holder.technicianName ?? holder.internalCode ?? "—"} (${holder.onHand})`)
                            .join(", "),
                    ])}
                  />
                )}
              </div>

              <p className="text-xs text-[var(--pd-admin-muted)]">
                {pick(
                  "সতর্কতা প্রতি-ষাঁড়ে দেখানো হয় না: সতর্কতার সারিতে ষাঁড়ের কলাম নেই, তাই উপরের সংখ্যা কোম্পানি-ভিত্তিক।",
                  "Alerts are not shown per bull: the alert row has no bull column, so the number above is company-wide.",
                )}
              </p>
            </div>
          )}
        </AdminCard>
      ) : null}
    </div>
  );
}
