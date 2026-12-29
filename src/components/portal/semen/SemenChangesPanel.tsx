"use client";

import { Inbox, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { semenApi, type ChangeRow } from "@/lib/portal/semen-api";

import { Alert, Empty, Field, PageHeader, StatusPill, Table, Toolbar, fmtDateTime, selectClass } from "@/components/portal/portal-ui";

const STATUSES = ["", "PENDING", "APPROVED", "REJECTED", "WITHDRAWN"];

/** Everything this company has sent to the council to be approved, and where each request stands. */
export function SemenChangesPanel() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<ChangeRow[] | null>(null);
  const [pending, setPending] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    void semenApi.changes(status || undefined).then((r) => {
      if (!alive) return;
      if (r.ok) {
        setRows(r.data.items);
        setPending(r.data.pending);
        setError(null);
      } else {
        setRows([]);
        setError(r.message);
      }
    });
    return () => {
      alive = false;
    };
  }, [status, attempt]);

  function summarise(value: unknown): string {
    if (!value || typeof value !== "object") return "â€”";
    const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== null && v !== undefined);
    if (entries.length === 0) return "â€”";
    return entries
      .slice(0, 4)
      .map(([k, v]) =>
        Array.isArray(v) ? `${k}: ${t("portal.semen.changes.files", { count: v.length })}` : `${k}: ${String(v)}`,
      )
      .join(" Â· ");
  }

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupOversight")}
        title={t("portal.semen.changes.title")}
        description={t("portal.semen.changes.body", { count: pending })}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={reload}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />

      <Toolbar>
        <Field label={t("portal.common.status")}>
          <select className={selectClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            {STATUSES.map((s) => (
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
        <Empty icon={Inbox}>{t("portal.semen.changes.empty")}</Empty>
      ) : (
        <Table
          head={[
            t("portal.semen.changes.sent"),
            t("portal.semen.alerts.kind"),
            t("portal.semen.changes.record"),
            t("portal.semen.changes.proposed"),
            t("portal.common.status"),
            t("portal.semen.changes.reviewed"),
          ]}
        >
          {rows.map((row) => (
            <tr key={row.changeId}>
              <td>{fmtDateTime(row.createdAt)}</td>
              <td>
                <span className="portal-cell-strong">
                  {row.reviewKind === "CERTIFICATE" ? t("portal.semen.changes.certificate") : t("portal.common.edit")}
                </span>
                <span className="portal-cell-sub">{row.targetType.toLowerCase()}</span>
              </td>
              <td>
                <span className="portal-mono">{row.targetId}</span>
                <span className="portal-cell-sub">{row.reason}</span>
              </td>
              <td className="portal-cell-sub">{summarise(row.proposed)}</td>
              <td>
                <StatusPill status={row.status} />
                {row.reviewNote ? <span className="portal-cell-sub">{row.reviewNote}</span> : null}
              </td>
              <td>{fmtDateTime(row.reviewedAt)}</td>
            </tr>
          ))}
        </Table>
      )}
    </section>
  );
}
