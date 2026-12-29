"use client";

import { Download, Inbox, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import {
  semenApi,
  type HoldingsMatrixFilters,
  type HoldingsMatrixRow,
  type TechnicianListPage,
} from "@/lib/portal/semen-api";

import { usePortalPermission } from "./SemenPageFrame";
import {
  Alert,
  Card,
  Empty,
  Field,
  PageHeader,
  Pagination,
  StatusPill,
  Table,
  fmtDate,
  fmtNumber,
  selectClass,
  useStepUpAction,
} from "@/components/portal/portal-ui";

const STATES: { value: "" | HoldingsMatrixRow["state"]; key: AdminMessageKey }[] = [
  { value: "", key: "portal.common.all" },
  { value: "OK", key: "portal.semen.tech.matrixOk" },
  { value: "EMPTY_IN_FIELD", key: "portal.semen.tech.matrixEmptyInField" },
  { value: "EXPIRING", key: "portal.semen.tech.matrixExpiring" },
  { value: "OUT_OF_STOCK", key: "portal.semen.tech.matrixOut" },
];

const PAGE_SIZE = 25;

/**
 * The straw matrix: every bull and batch the company owns, split into central stock, what is out with technicians,
 * and who is holding it.
 *
 * This is the view that answers "which bull has run out in the field" without opening twenty technician pages, and
 * it is the only place a rep can see a bull's field stock next to the company's own before deciding what to produce
 * or recall. The CSV is the same query with the paging removed, so the file and the screen cannot disagree.
 */
export function SemenTechnicianHoldings() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<{ items: HoldingsMatrixRow[]; total: number; page: number; pageSize: number } | null>(
    null,
  );
  const [districts, setDistricts] = useState<string[]>([]);
  const [bulls, setBulls] = useState<{ bullId: string; label: string }[]>([]);
  const [bullsCapped, setBullsCapped] = useState(false);
  const [filters, setFilters] = useState<HoldingsMatrixFilters>({ page: 1, pageSize: PAGE_SIZE });
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const stepUp = useStepUpAction();
  const canExport = usePortalPermission("usage.export");

  useEffect(() => {
    let alive = true;
    void Promise.all([
      semenApi.holdings(filters),
      semenApi.technicians({ page: 1, pageSize: 100 }),
      semenApi.bulls({ page: 1 }),
    ]).then(([matrixResult, listResult, bullResult]) => {
      if (!alive) return;
      if (matrixResult.ok) setRows(matrixResult.data);
      else setError(matrixResult.message);
      if (listResult.ok) setDistricts((listResult.data as TechnicianListPage).facets.districts);
      if (bullResult.ok) {
        setBulls(
          bullResult.data.items.map((bull) => ({
            bullId: bull.bullId,
            label: bull.code ? `${bull.code} · ${bull.name ?? ""}`.trim() : bull.name ?? bull.bullId,
          })),
        );
        // The bull list endpoint pages at a fixed fifty; say so rather than pretending the list is complete.
        setBullsCapped(bullResult.data.total > bullResult.data.items.length);
      }
    });
    return () => {
      alive = false;
    };
  }, [filters, attempt]);

  const totalPages = rows ? Math.max(1, Math.ceil(rows.total / rows.pageSize)) : 1;

  function update(patch: Partial<HoldingsMatrixFilters>) {
    setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }));
  }

  async function download() {
    setError(null);
    const url = semenApi.holdingsExportUrl(filters);
    const response = await fetch(url, { credentials: "same-origin" });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { code?: string; message?: string } | null;
      if (body?.code === "STEP_UP_REQUIRED") {
        window.dispatchEvent(new CustomEvent("portal-step-up-required"));
        return;
      }
      setError(body?.message ?? t("portal.semen.tech.exportFailed"));
      return;
    }
    const blob = await response.blob();
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = `technician-holdings-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(href);
  }

  return (
    <section>
      {stepUp.dialog}
      <PageHeader
        eyebrow={t("portal.nav.groupField")}
        title={t("portal.semen.tech.matrixTitle")}
        description={t("portal.semen.tech.matrixBody")}
        actions={
          <span className="portal-action-row">
            <button type="button" className="portal-button portal-button-secondary portal-button-sm" onClick={reload}>
              <RefreshCw size={14} aria-hidden="true" />
              {t("portal.common.refresh")}
            </button>
            {canExport ? (
              <button
                type="button"
                className="portal-button portal-button-sm"
                onClick={() => stepUp.run(() => void download())}
              >
                <Download size={14} aria-hidden="true" />
                {t("portal.semen.tech.exportCsv")}
              </button>
            ) : null}
          </span>
        }
      />

      <Alert message={error} />

      <div className="mt-6">
        <Card>
          <div className="portal-toolbar">
            <Field label={t("portal.semen.tech.colBull")}>
              <select className={selectClass} value={filters.bullId ?? ""} onChange={(e) => update({ bullId: e.target.value || undefined })}>
                <option value="">{t("portal.semen.tech.allBulls")}</option>
                {bulls.map((bull) => (
                  <option key={bull.bullId} value={bull.bullId}>
                    {bull.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("portal.semen.tech.colDistrict")}>
              <select className={selectClass} value={filters.district ?? ""} onChange={(e) => update({ district: e.target.value || undefined })}>
                <option value="">{t("portal.semen.tech.allDistricts")}</option>
                {districts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("portal.semen.tech.colState")}>
              <select
                className={selectClass}
                value={filters.state ?? ""}
                onChange={(e) => update({ state: (e.target.value || undefined) as HoldingsMatrixRow["state"] | undefined })}
              >
                {STATES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.key)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="portal-toolbar-spacer" />
            <span className="portal-toolbar-note">{t("portal.semen.tech.filterCount", { count: rows?.total ?? 0 })}</span>
          </div>
          {bullsCapped ? <p className="portal-hint">{t("portal.semen.tech.bullsCapped", { count: bulls.length })}</p> : null}

          {rows === null ? (
            <p className="portal-note">{t("portal.common.loading")}</p>
          ) : rows.items.length === 0 ? (
            <Empty icon={Inbox} title={t("portal.semen.tech.matrixEmptyTitle")} body={t("portal.semen.tech.matrixEmptyBody")} />
          ) : (
            <Table
              bare
              head={[
                t("portal.semen.tech.colBull"),
                t("portal.semen.stock.colBatch"),
                t("portal.semen.tech.colExpiry"),
                t("portal.semen.tech.colCentral"),
                t("portal.semen.tech.colInField"),
                t("portal.semen.tech.colUsed30"),
                t("portal.semen.tech.colHolders"),
                t("portal.semen.tech.colState"),
              ]}
            >
              {rows.items.map((row) => (
                <tr key={row.batchId}>
                  <td>
                    <span className="portal-cell-strong">{row.bullCode ?? t("portal.semen.tech.noBull")}</span>
                    <span className="portal-cell-sub">{row.bullName ?? "—"}</span>
                  </td>
                  <td>{row.batchNo}</td>
                  <td>
                    {fmtDate(row.expiresOn)}
                    {row.expiringIn30 > 0 ? (
                      <span className="portal-cell-sub portal-danger">
                        {t("portal.semen.tech.expiringStraws", { straws: row.expiringIn30 })}
                      </span>
                    ) : null}
                  </td>
                  <td className="portal-cell-num">{fmtNumber(row.central)}</td>
                  <td className="portal-cell-num">{fmtNumber(row.inField)}</td>
                  <td className="portal-cell-num">{fmtNumber(row.used30d)}</td>
                  <td>
                    {row.holders.length === 0 ? (
                      <span className="portal-cell-sub">{t("portal.semen.tech.noHolders")}</span>
                    ) : (
                      <span className="portal-action-row">
                        {row.holders.map((holder) => (
                          <Link
                            key={holder.linkId}
                            className="portal-link"
                            href={`/portal/semen/technicians/${encodeURIComponent(holder.linkId)}`}
                          >
                            {holder.technicianName ?? holder.internalCode ?? t("portal.semen.tech.unnamed")} ·{" "}
                            {fmtNumber(holder.onHand)}
                          </Link>
                        ))}
                      </span>
                    )}
                  </td>
                  <td>
                    <StatusPill status={row.state} />
                  </td>
                </tr>
              ))}
            </Table>
          )}

          {rows ? (
            <Pagination
              page={rows.page}
              pages={totalPages}
              onPrev={() => update({ page: Math.max(1, rows.page - 1) })}
              onNext={() => update({ page: Math.min(totalPages, rows.page + 1) })}
            />
          ) : null}
        </Card>
      </div>
    </section>
  );
}
