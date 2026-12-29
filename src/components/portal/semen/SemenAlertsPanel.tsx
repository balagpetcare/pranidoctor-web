"use client";

import { Inbox, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { semenApi, type AlertRow } from "@/lib/portal/semen-api";

import { ActionLink, Alert, Empty, Field, PageHeader, Pagination, StatusPill, Table, Toolbar, fmtDateTime, selectClass } from "@/components/portal/portal-ui";

const STATES = ["", "OPEN", "ACKNOWLEDGED", "RESOLVED"];

/** Low stock, expiry and demand alerts raised by the nightly sweep. */
export function SemenAlertsPanel() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<AlertRow[] | null>(null);
  const [openCount, setOpenCount] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [state, setState] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    void semenApi.alerts({ ...(state ? { state } : {}), page }).then((r) => {
      if (!alive) return;
      if (r.ok) {
        setRows(r.data.items);
        setOpenCount(r.data.openCount);
        setTotal(r.data.total);
        setError(null);
      } else {
        setRows([]);
        setError(r.message);
      }
    });
    return () => {
      alive = false;
    };
  }, [state, page, attempt]);

  async function acknowledge(row: AlertRow) {
    setBusy(row.alertId);
    setError(null);
    const r = await semenApi.acknowledgeAlert(row.alertId);
    setBusy(null);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    reload();
  }

  const pages = Math.max(1, Math.ceil(total / 50));

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupOversight")}
        title={t("portal.semen.alerts.title")}
        description={t("portal.semen.alerts.body", { count: openCount })}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={reload}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />

      <Toolbar>
        <Field label={t("portal.semen.alerts.state")}>
          <select
            className={selectClass}
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setPage(1);
            }}
          >
            {STATES.map((s) => (
              <option key={s} value={s}>
                {s === "" ? t("portal.common.all") : s.toLowerCase()}
              </option>
            ))}
          </select>
        </Field>
      </Toolbar>

      {rows === null ? (
        <p className="portal-note">{t("portal.common.loading")}</p>
      ) : rows.length === 0 ? (
        <Empty icon={Inbox}>{t("portal.semen.alerts.empty")}</Empty>
      ) : (
        <Table
          head={[
            t("portal.semen.alerts.raised"),
            t("portal.semen.alerts.kind"),
            t("portal.semen.alerts.state"),
            t("portal.semen.alerts.detail"),
            "",
          ]}
        >
          {rows.map((row) => (
            <tr key={row.alertId}>
              <td>{fmtDateTime(row.createdAt)}</td>
              <td className="portal-cell-strong">{row.kind.replaceAll("_", " ").toLowerCase()}</td>
              <td>
                <StatusPill status={row.state} />
                {row.resolvedAt ? <span className="portal-cell-sub">{fmtDateTime(row.resolvedAt)}</span> : null}
              </td>
              <td>{row.subject}</td>
              <td className="portal-cell-actions">
                {row.state === "OPEN" ? (
                  <span className="portal-action-row">
                    <ActionLink disabled={busy === row.alertId} onClick={() => void acknowledge(row)}>
                      {busy === row.alertId ? t("portal.common.working") : t("portal.semen.alerts.acknowledge")}
                    </ActionLink>
                  </span>
                ) : null}
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Pagination page={page} pages={pages} onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
    </section>
  );
}
