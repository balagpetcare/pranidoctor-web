"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminEmptyState } from "@/components/admin-ui/AdminEmptyState";
import { AdminTable } from "@/components/admin-ui/AdminTable";
import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

import { fmt, num, semenAdminApi, type AggregateUsagePage, type LiveUsagePage } from "./api";
import { semenPregnancyLabel } from "../portal-labels";

const today = (offset = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const thisMonth = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** What the company's straws did: linked-technician rows, and the suppressed monthly cells behind the export. */
export function SemenOrgUsage({ organizationId }: Readonly<{ organizationId: string }>) {
  const { lang, pick } = useAdminI18n();
  const [from, setFrom] = useState(today(-30));
  const [to, setTo] = useState(today(0));
  const [month, setMonth] = useState(thisMonth());
  const [live, setLive] = useState<LiveUsagePage | null>(null);
  const [aggregate, setAggregate] = useState<AggregateUsagePage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadLive = useCallback(async () => {
    try {
      setLive(await semenAdminApi.usage(organizationId, { from, to }));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("ব্যবহার লোড করা যায়নি", "Could not load usage."));
    }
  }, [organizationId, from, to, pick]);

  const loadAggregate = useCallback(async () => {
    try {
      setAggregate(await semenAdminApi.aggregates(organizationId, month));
    } catch (e) {
      setError(e instanceof Error ? e.message : pick("সারসংক্ষেপ লোড করা যায়নি", "Could not load the aggregate."));
    }
  }, [organizationId, month, pick]);

  useEffect(() => {
    void loadLive();
  }, [loadLive]);

  useEffect(() => {
    void loadAggregate();
  }, [loadAggregate]);

  return (
    <div className="space-y-4">
      <AdminToastNotice message={error} kind="error" />

      <AdminCard
        title={pick("লিংক করা টেকনিশিয়ানের ব্যবহার", "Linked technician usage")}
        subtitle={pick(
          "সক্রিয় লিংক থাকলেই সারি দেখা যায়। কৃষক বা পশুর পরিচয় কখনো আসে না।",
          "A row appears only while the link is active. No farmer or animal identity is ever included.",
        )}
        flush
      >
        <div className="flex flex-wrap items-end gap-3 border-b border-[var(--pd-admin-border)] px-4 py-3 text-sm">
          <label>
            {pick("শুরু", "From")}
            <input
              type="date"
              className="mt-1 block rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            {pick("শেষ", "To")}
            <input
              type="date"
              className="mt-1 block rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <span className="pb-2 text-[var(--pd-admin-muted)]">
            {live
              ? pick(
                  `${num(live.total, lang)} টি সেবা${live.truncated ? " · প্রথম ২০০ দেখানো হচ্ছে" : ""}`,
                  `${num(live.total, lang)} services${live.truncated ? " · showing the first 200" : ""}`,
                )
              : pick("লোড হচ্ছে…", "Loading…")}
          </span>
        </div>
        {live === null ? (
          <p className="p-4 text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        ) : live.rows.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("কোনো সারি নেই", "No rows")}
              description={pick(
                "এই সময়ে লিংক করা টেকনিশিয়ান কোনো সেবা রেকর্ড করেনি।",
                "No linked technician recorded a service in this period.",
              )}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("লিংক করা টেকনিশিয়ানের সেবা", "Linked technician services")}
            headers={[
              pick("তারিখ", "Date"),
              pick("উপজেলা", "Upazila"),
              pick("জাত", "Breed"),
              pick("ষাঁড়", "Bull"),
              pick("ব্যাচ", "Batch"),
              pick("স্ট্র", "Straws"),
              pick("গর্ভধারণ", "Pregnancy"),
              pick("টেকনিশিয়ান", "Technician"),
            ]}
            rows={live.rows.map((row) => [
              <span key="date" className="whitespace-nowrap text-xs">
                {fmt(row.serviceDate, lang)}
              </span>,
              row.upazila ?? "—",
              row.breed ?? "—",
              row.bullCode ?? "—",
              row.batchNo ?? "—",
              num(row.straws, lang),
              semenPregnancyLabel(row.pregnancy, lang),
              row.technicianName ?? "—",
            ])}
          />
        )}
      </AdminCard>

      <AdminCard
        title={pick("মাসিক সমষ্টি", "Monthly aggregate")}
        subtitle={pick(
          "সব টেকনিশিয়ান মিলিয়ে, ছোট ঘর লুকানো। কোম্পানি যে ফাইল নামায় সেটি এই ডেটা।",
          "Across every technician, with small cells suppressed. This is the data the company's export contains.",
        )}
        flush
      >
        <div className="flex flex-wrap items-end gap-3 border-b border-[var(--pd-admin-border)] px-4 py-3 text-sm">
          <label>
            {pick("মাস", "Month")}
            <input
              type="month"
              className="mt-1 block rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] p-2"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </label>
          <span className="pb-2 text-[var(--pd-admin-muted)]">
            {aggregate
              ? aggregate.total === null
                ? pick("কিছু ঘর গোপন", "Some cells suppressed")
                : pick(`${num(aggregate.total, lang)} সেবা`, `${num(aggregate.total, lang)} services`)
              : pick("লোড হচ্ছে…", "Loading…")}
          </span>
        </div>
        {aggregate === null ? (
          <p className="p-4 text-sm text-[var(--pd-admin-muted)]">{pick("লোড হচ্ছে…", "Loading…")}</p>
        ) : aggregate.rows.length === 0 ? (
          <div className="p-4">
            <AdminEmptyState
              title={pick("এই মাসে কোনো সমষ্টি নেই", "No aggregate this month")}
              description={pick("সমষ্টি তৈরি হলে এখানে দেখা যাবে।", "It appears here once the aggregate is built.")}
            />
          </div>
        ) : (
          <AdminTable
            caption={pick("মাসিক সমষ্টি", "Monthly aggregate")}
            headers={[
              pick("মাস", "Month"),
              pick("উপজেলা", "Upazila"),
              pick("জাত", "Breed"),
              pick("ষাঁড়", "Bull"),
              pick("সেবা", "Services"),
            ]}
            rows={aggregate.rows.map((row) => [
              row.periodMonth,
              row.upazilaKey,
              row.breedKey,
              row.bullId,
              row.suppressed ? pick("গোপন", "Suppressed") : num(row.serviceCount, lang),
            ])}
          />
        )}
      </AdminCard>
    </div>
  );
}
