"use client";

import { Download, Inbox, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { semenApi, type AggregateUsageRow, type LiveUsageRow } from "@/lib/portal/semen-api";

import { Alert, Empty, Field, PageHeader, Segmented, Table, Toolbar, fmtDate, fmtNumber, inputClass } from "@/components/portal/portal-ui";

const monthValue = (offset = 0): string => {
  const d = new Date();
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

const isoDay = (offset = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const PREGNANCY: Record<LiveUsageRow["pregnancy"], AdminMessageKey> = {
  CONFIRMED: "portal.usage.confirmed",
  NOT_PREGNANT: "portal.usage.notPregnant",
  UNKNOWN: "portal.usage.unknown",
};

/**
 * Two views of the same field: rows from this company's own linked technicians, and suppressed monthly cells
 * that cover every technician. The aggregate view is the one that can be exported.
 */
export function SemenUsagePanel() {
  const { t } = useAdminI18n();
  const [tab, setTab] = useState<"LIVE" | "AGGREGATE">("LIVE");
  const [from, setFrom] = useState(isoDay(-30));
  const [to, setTo] = useState(isoDay(0));
  const [month, setMonth] = useState(monthValue(0));
  const [live, setLive] = useState<LiveUsageRow[] | null>(null);
  const [liveTotal, setLiveTotal] = useState(0);
  const [truncated, setTruncated] = useState(false);
  const [aggregate, setAggregate] = useState<AggregateUsageRow[] | null>(null);
  const [aggregateTotal, setAggregateTotal] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    void semenApi.usageLive({ from, to }).then((r) => {
      if (!alive) return;
      if (r.ok) {
        setLive(r.data.rows);
        setLiveTotal(r.data.total);
        setTruncated(r.data.truncated);
        setError(null);
      } else {
        setLive([]);
        setError(r.message);
      }
    });
    return () => {
      alive = false;
    };
  }, [from, to, attempt]);

  useEffect(() => {
    let alive = true;
    void semenApi.usageAggregate(month).then((r) => {
      if (!alive) return;
      if (r.ok) {
        setAggregate(r.data.rows);
        setAggregateTotal(r.data.total);
      } else {
        setAggregate([]);
        setAggregateTotal(null);
      }
    });
    return () => {
      alive = false;
    };
  }, [month, attempt]);

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupField")}
        title={t("portal.page.usageTitle")}
        description={t("portal.page.usageBody")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={reload}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />

      <div className="mb-4">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "LIVE", label: t("portal.semen.usage.liveTab") },
            { value: "AGGREGATE", label: t("portal.semen.usage.aggregateTab") },
          ]}
        />
      </div>

      {tab === "LIVE" ? (
        <>
          <Toolbar>
            <Field label={t("portal.usage.from")}>
              <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label={t("portal.usage.to")}>
              <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
            <span className="portal-toolbar-note">
              {t("portal.semen.usage.window", { count: fmtNumber(liveTotal) })}
              {truncated ? ` Â· ${t("portal.semen.usage.truncated")}` : ""}
            </span>
          </Toolbar>
          {live === null ? (
            <p className="portal-note">{t("portal.common.loading")}</p>
          ) : live.length === 0 ? (
            <Empty icon={Inbox}>{t("portal.semen.usage.noLive")}</Empty>
          ) : (
            <Table
              head={[
                t("portal.semen.usage.colDate"),
                t("portal.semen.usage.colArea"),
                t("portal.semen.usage.colBreed"),
                t("portal.semen.usage.colBull"),
                t("portal.semen.stock.colBatch"),
                t("portal.semen.batches.colStraws"),
                t("portal.semen.usage.colPregnancy"),
                t("portal.semen.tech.colTechnician"),
              ]}
            >
              {live.map((row) => (
                <tr key={`${row.serviceDate}-${row.batchNo ?? ""}-${row.technicianName ?? ""}-${row.straws}`}>
                  <td>{fmtDate(row.serviceDate)}</td>
                  <td>{row.upazila ?? "â€”"}</td>
                  <td>{row.breed ?? "â€”"}</td>
                  <td>{row.bullCode ?? "â€”"}</td>
                  <td>{row.batchNo ?? "â€”"}</td>
                  <td className="portal-cell-num">{fmtNumber(row.straws)}</td>
                  <td>{t(PREGNANCY[row.pregnancy])}</td>
                  <td>{row.technicianName ?? "â€”"}</td>
                </tr>
              ))}
            </Table>
          )}
          <p className="portal-note mt-3">{t("portal.semen.usage.liveNote")}</p>
        </>
      ) : (
        <>
          <Toolbar>
            <Field label={t("portal.semen.reports.month")}>
              <input type="month" className={inputClass} value={month} onChange={(e) => setMonth(e.target.value)} />
            </Field>
            <span className="portal-toolbar-note">
              {aggregateTotal === null
                ? t("portal.semen.usage.hiddenCells")
                : t("portal.semen.usage.services", { count: fmtNumber(aggregateTotal) })}
            </span>
            <a
              className="portal-button portal-button-secondary portal-toolbar-spacer"
              href={`/api/portal/semen/export?month=${encodeURIComponent(month)}`}
            >
              <Download size={15} aria-hidden="true" />
              {t("portal.semen.reports.download")}
            </a>
          </Toolbar>
          {aggregate === null ? (
            <p className="portal-note">{t("portal.common.loading")}</p>
          ) : aggregate.length === 0 ? (
            <Empty icon={Inbox}>{t("portal.semen.usage.noAggregate")}</Empty>
          ) : (
            <Table
              head={[
                t("portal.semen.reports.month"),
                t("portal.usage.dim.upazila"),
                t("portal.semen.usage.colBreed"),
                t("portal.semen.usage.colBull"),
                t("portal.semen.usage.colServices"),
              ]}
            >
              {aggregate.map((row) => (
                <tr key={`${row.periodMonth}-${row.upazilaKey}-${row.breedKey}-${row.bullId}`}>
                  <td className="portal-cell-strong">{row.periodMonth}</td>
                  <td>{row.upazilaKey}</td>
                  <td>{row.breedKey}</td>
                  <td>{row.bullId}</td>
                  <td className="portal-cell-num">
                    {row.suppressed ? t("portal.semen.usage.hidden") : fmtNumber(row.serviceCount)}
                  </td>
                </tr>
              ))}
            </Table>
          )}
          <p className="portal-note mt-3">{t("portal.semen.usage.aggregateNote")}</p>
        </>
      )}
    </section>
  );
}
