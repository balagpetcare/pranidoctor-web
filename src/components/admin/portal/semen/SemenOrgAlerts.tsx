"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { fmt, num, semenAdminApi, type AlertPage } from "./api";
import { semenAlertKindLabel, semenAlertStateLabel, semenAlertStateVariant } from "../portal-labels";

const STATES = ["OPEN", "ACKNOWLEDGED", "RESOLVED"] as const;

/**
 * Stock alerts. Opening this tab runs the sweep first, so what is on screen is the state after re-evaluating the
 * thresholds rather than whatever was last written.
 */
export function SemenOrgAlerts({ organizationId }: Readonly<{ organizationId: string }>) {
  const { lang, pick } = useAdminI18n();
  const [page, setPage] = useState<AlertPage | null>(null);
  const [state, setState] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPage(await semenAdminApi.alerts(organizationId, state || undefined));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("সতর্কতা লোড করা যায়নি", "Could not load alerts."));
    }
  }, [organizationId, state, pick]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <AdminToastNotice message={error} kind="error" />

      <AdminCard
        title={pick("সতর্কতা", "Alerts")}
        subtitle={
          page
            ? pick(`${num(page.openCount, lang)} খোলা · মোট ${num(page.total, lang)}`, `${num(page.openCount, lang)} open · ${num(page.total, lang)} total`)
            : pick("লোড হচ্ছে…", "Loading…")
        }
        action={
          <select
            className="rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2 text-sm"
            value={state}
            onChange={(e) => setState(e.target.value)}
            aria-label={pick("অবস্থা", "Status")}
          >
            <option value="">{pick("সব", "All")}</option>
            {STATES.map((value) => (
              <option key={value} value={value}>
                {semenAlertStateLabel(value, lang)}
              </option>
            ))}
          </select>
        }
        flush
      >
        {page === null ? (
          <p className="p-4 text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        ) : page.items.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("কোনো সতর্কতা নেই", "No alerts")}
              description={pick(
                "স্টক, মেয়াদ ও চাহিদা স্বাভাবিক থাকলে এখানে কিছু থাকে না।",
                "Nothing appears here while stock, expiry and demand are within their thresholds.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("সতর্কতার তালিকা", "Alert list")}
            headers={[
              pick("সময়", "Time"),
              pick("ধরন", "Kind"),
              pick("অবস্থা", "Status"),
              pick("বিবরণ", "Subject"),
              pick("সমাধান", "Resolved"),
            ]}
            rows={page.items.map((alert) => [
              <span key="time" className="whitespace-nowrap text-xs">
                {fmt(alert.createdAt, lang)}
              </span>,
              semenAlertKindLabel(alert.kind, lang),
              <AdminBadge key="state" variant={semenAlertStateVariant(alert.state)}>
                {semenAlertStateLabel(alert.state, lang)}
              </AdminBadge>,
              alert.subject,
              <span key="resolved" className="whitespace-nowrap text-xs">
                {alert.resolvedAt ? fmt(alert.resolvedAt, lang) : "—"}
              </span>,
            ])}
          />
        )}
        <p className="border-t border-[var(--pd-admin-border)] px-4 py-3 text-xs text-[var(--pd-admin-muted)]">
          {pick(
            "এই পর্দা খোলার সময় সার্ভার নিয়মগুলো আবার চালায়, তাই পুরনো সতর্কতা নিজেই সমাধান হয়ে যেতে পারে।",
            "Opening this screen re-runs the rules on the server, so an old alert can already have resolved itself.",
          )}
        </p>
      </AdminCard>

      {page !== null ? (
        <AdminCard
          title={pick("সীমান্ত পেরোনোর চেষ্টা", "Cross-tenant attempts")}
          subtitle={pick(
            "গত ৭ দিনে অন্য কোম্পানির আইডি দিয়ে খোঁজার চেষ্টা",
            "Attempts in the last 7 days to read another company's ids",
          )}
        >
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <span className="text-2xl font-semibold" dir="ltr">
              {num(page.isolation.crossTenantProbes7d, lang)}
            </span>
            <span className="text-sm text-[var(--pd-admin-muted)]">
              {page.isolation.lastProbeAt
                ? pick(
                    `শেষ চেষ্টা: ${fmt(page.isolation.lastProbeAt, lang)}`,
                    `Last attempt: ${fmt(page.isolation.lastProbeAt, lang)}`,
                  )
                : pick("কোনো চেষ্টা নেই", "No attempts")}
            </span>
          </div>
          <p className="mt-2 text-xs text-[var(--pd-admin-muted)]">
            {pick(
              "উত্তর সবসময় ৪০৪ — এই সংখ্যা শুধু সুপার অ্যাডমিনের জন্য, পোর্টালে দেখা যায় না।",
              "The answer is always 404 — this count is for the super admin only and is never shown in the portal.",
            )}
          </p>
        </AdminCard>
      ) : null}
    </div>
  );
}
