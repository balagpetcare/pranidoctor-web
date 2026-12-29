"use client";

import { Inbox, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { semenApi, type TechnicianRequestRow } from "@/lib/portal/semen-api";

import { usePortalPermission } from "./SemenPageFrame";
import {
  ActionLink,
  Alert,
  Card,
  Empty,
  PageHeader,
  Segmented,
  Stat,
  StatusPill,
  Table,
  fmtDateTime,
  fmtNumber,
  useStepUpAction,
} from "@/components/portal/portal-ui";

type Lane = "ALL" | "PENDING" | "APPROVED" | "REJECTED";

/** The four lanes of the request history, in the order a rep reads them. */
const LANES: { value: Lane; key: AdminMessageKey }[] = [
  { value: "ALL", key: "portal.semen.tech.lane.ALL" },
  { value: "PENDING", key: "portal.semen.tech.lane.PENDING" },
  { value: "APPROVED", key: "portal.semen.tech.lane.APPROVED" },
  { value: "REJECTED", key: "portal.semen.tech.lane.REJECTED" },
];

/**
 * Every suspension or removal this company has asked the platform to carry out on a technician.
 *
 * The portal cannot suspend or delete anybody on its own: it raises a request, the main admin panel reviews it,
 * and the outcome comes back here. This lane exists so a rep can see what is still waiting, who decided what and
 * when, and can withdraw a request that no longer stands — without leaving the panel to ask around.
 */
export function SemenTechnicianRequests() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<TechnicianRequestRow[] | null>(null);
  const [pending, setPending] = useState(0);
  const [lane, setLane] = useState<Lane>("ALL");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const stepUp = useStepUpAction();
  const canManage = usePortalPermission("semen.technicians.manage");

  useEffect(() => {
    let alive = true;
    void semenApi.technicianRequests().then((result) => {
      if (!alive) return;
      if (result.ok) {
        setRows(result.data.items);
        setPending(result.data.pending);
      } else {
        setError(result.message);
        setRows([]);
      }
    });
    return () => {
      alive = false;
    };
  }, [attempt]);

  const visible = (rows ?? []).filter((row) => lane === "ALL" || row.status === lane);

  async function withdraw(row: TechnicianRequestRow) {
    const name = row.technicianName ?? t("portal.semen.tech.unnamed");
    const reason = window.prompt(t("portal.semen.tech.withdrawPrompt", { name }));
    if (reason === null) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.withdrawRequest(row.requestId, reason.trim());
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.common.stepUpRetry") : r.message);
      return;
    }
    setMessage(t("portal.semen.tech.withdrawn"));
    reload();
  }

  return (
    <section>
      {stepUp.dialog}
      <PageHeader
        eyebrow={t("portal.nav.groupField")}
        title={t("portal.semen.tech.requestsTitle")}
        description={t("portal.semen.tech.requestsPageBody")}
        actions={
          <button type="button" className="portal-button portal-button-secondary portal-button-sm" onClick={reload}>
            <RefreshCw size={14} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />
      <Alert message={message} tone="ok" />

      <div className="portal-module-grid">
        <Stat label={t("portal.semen.tech.kpiRequests")} value={fmtNumber(pending)} hint={t("portal.semen.tech.requestsPendingHint")} />
        <Stat label={t("portal.semen.tech.requestsTotal")} value={fmtNumber(rows?.length ?? 0)} hint={t("portal.semen.tech.requestsTotalHint")} />
      </div>

      <div className="mt-6">
        <Card>
          <div className="portal-toolbar">
            <Segmented
              options={LANES.map((option) => ({ value: option.value, label: t(option.key) }))}
              value={lane}
              onChange={setLane}
            />
            <div className="portal-toolbar-spacer" />
            <span className="portal-toolbar-note">{t("portal.semen.tech.filterCount", { count: visible.length })}</span>
          </div>

          {rows === null ? (
            <p className="portal-note">{t("portal.common.loading")}</p>
          ) : visible.length === 0 ? (
            <Empty icon={Inbox} title={t("portal.semen.tech.noRequestsCompany")} body={t("portal.semen.tech.noRequestsCompanyBody")} />
          ) : (
            <Table
              bare
              head={[
                t("portal.semen.tech.colTechnician"),
                t("portal.semen.tech.colKind"),
                t("portal.semen.tech.colReason"),
                t("portal.common.status"),
                t("portal.semen.tech.colReviewed"),
                "",
              ]}
            >
              {visible.map((row) => (
                <tr key={row.requestId}>
                  <td>
                    <Link className="portal-link portal-cell-strong" href={`/portal/semen/technicians/${encodeURIComponent(row.linkId)}`}>
                      {row.technicianName ?? t("portal.semen.tech.unnamed")}
                    </Link>
                    <span className="portal-cell-sub">{fmtDateTime(row.createdAt)}</span>
                  </td>
                  <td>{t(row.kind === "DELETE" ? "portal.semen.tech.kindDelete" : "portal.semen.tech.kindSuspend")}</td>
                  <td className="portal-cell-quote">{row.reason}</td>
                  <td>
                    <StatusPill status={row.status} />
                    {row.reviewNote ? <span className="portal-cell-sub">{row.reviewNote}</span> : null}
                  </td>
                  <td>{fmtDateTime(row.reviewedAt)}</td>
                  <td className="portal-cell-actions">
                    {row.status === "PENDING" && canManage ? (
                      <ActionLink tone="danger" disabled={busy} onClick={() => stepUp.run(() => void withdraw(row))}>
                        {t("portal.semen.tech.withdraw")}
                      </ActionLink>
                    ) : null}
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </section>
  );
}
