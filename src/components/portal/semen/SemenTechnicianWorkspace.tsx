"use client";

import { ArrowLeft, Inbox, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { semenApi, type TechnicianDetail, type TechnicianRisk } from "@/lib/portal/semen-api";

import { usePortalPermission } from "./SemenPageFrame";
import { RiskChips, Since, areaLine, daysSince } from "./technician-ui";
import {
  Alert,
  Card,
  Empty,
  Field,
  Stat,
  StatusPill,
  Table,
  fmtDate,
  fmtDateTime,
  fmtNumber,
  inputClass,
  selectClass,
  useStepUpAction,
} from "@/components/portal/portal-ui";

/** The rail is an ordered list, not a router: each entry scrolls to its section, so the page keeps one URL. */
const SECTIONS: { id: string; key: AdminMessageKey }[] = [
  { id: "tech-overview", key: "portal.semen.tech.section.overview" },
  { id: "tech-stock", key: "portal.semen.tech.section.stock" },
  { id: "tech-consignments", key: "portal.semen.tech.section.consignments" },
  { id: "tech-activity", key: "portal.semen.tech.section.activity" },
  { id: "tech-ledger", key: "portal.semen.tech.section.ledger" },
  { id: "tech-requests", key: "portal.semen.tech.section.requests" },
];

/**
 * One technician, in full.
 *
 * The four questions a rep opens this page for: where are they, what do they still hold, what have they been doing,
 * and is anything open against them. Everything below reads from a single detail payload, so the header count and
 * the stock table can never report different numbers.
 *
 * Nothing on this page suspends or removes anybody. Suspension and removal are requests the platform reviews; the
 * page says so next to the buttons, and the request history underneath shows the outcome of each one.
 */
export function SemenTechnicianWorkspace({ linkId }: Readonly<{ linkId: string }>) {
  const { t } = useAdminI18n();
  const [detail, setDetail] = useState<TechnicianDetail | null>(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [edit, setEdit] = useState({ internalCode: "", note: "" });
  const [ret, setRet] = useState({ batchId: "", straws: "", reason: "" });
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const stepUp = useStepUpAction();
  const canManage = usePortalPermission("semen.technicians.manage");
  const canDispatch = usePortalPermission("semen.dispatch");

  useEffect(() => {
    let alive = true;
    void semenApi.technician(linkId).then((result) => {
      if (!alive) return;
      if (result.ok) {
        setDetail(result.data);
        setMissing(false);
        setEdit({
          internalCode: result.data.link.internalCode ?? "",
          note: result.data.link.note ?? "",
        });
        setRet((current) => ({
          ...current,
          batchId:
            current.batchId && result.data.holdings.some((lot) => lot.batchId === current.batchId && lot.onHand > 0)
              ? current.batchId
              : "",
        }));
      } else if (result.code === "NOT_FOUND") {
        setMissing(true);
      } else {
        setError(result.message);
      }
    });
    return () => {
      alive = false;
    };
  }, [linkId, attempt]);

  const returnable = useMemo(
    () => (detail?.holdings ?? []).filter((lot) => lot.batchId !== null && lot.onHand > 0),
    [detail],
  );

  const onHand = detail?.holdings.reduce((sum, lot) => sum + lot.onHand, 0) ?? 0;
  const reserved = detail?.holdings.reduce((sum, lot) => sum + lot.reserved, 0) ?? 0;
  const expiring = detail?.holdings.filter((lot) => lot.state === "EXPIRING").length ?? 0;

  async function saveReference() {
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.updateTechnician(linkId, {
      internalCode: edit.internalCode.trim() ? edit.internalCode.trim() : null,
      note: edit.note.trim() ? edit.note.trim() : null,
    });
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.common.stepUpRetry") : r.message);
      return;
    }
    setMessage(t("portal.semen.tech.referenceSaved"));
    reload();
  }

  async function endLink() {
    const label = detail?.link.displayName ?? detail?.link.internalCode ?? t("portal.semen.tech.unnamed");
    const reason = window.prompt(t("portal.semen.tech.endPrompt", { name: label }));
    if (reason === null) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.endLink(linkId, reason.trim());
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.common.stepUpRetry") : r.message);
      return;
    }
    setMessage(t("portal.semen.tech.linkEnded"));
    reload();
  }

  async function requestDecision(kind: "SUSPEND" | "DELETE") {
    const label = detail?.link.displayName ?? detail?.link.internalCode ?? t("portal.semen.tech.unnamed");
    const reason = window.prompt(
      t(kind === "SUSPEND" ? "portal.semen.tech.suspendPrompt" : "portal.semen.tech.removePrompt", { name: label }),
    );
    if (reason === null) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    const r =
      kind === "SUSPEND"
        ? await semenApi.requestSuspension(linkId, reason.trim())
        : await semenApi.requestRemoval(linkId, reason.trim());
    setBusy(false);
    if (!r.ok) {
      setError(r.code === "STEP_UP_REQUIRED" ? t("portal.common.stepUpRetry") : r.message);
      return;
    }
    setMessage(t("portal.semen.tech.requestSent"));
    reload();
  }

  async function returnStock() {
    const straws = Number(ret.straws);
    if (!ret.batchId || !Number.isFinite(straws) || straws < 1) {
      setError(t("portal.semen.tech.invalidReturn"));
      return;
    }
    if (ret.reason.trim().length < 10) {
      setError(t("portal.semen.tech.reasonTooShort"));
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);
    const r = await semenApi.returnStock(linkId, { batchId: ret.batchId, straws, reason: ret.reason.trim() });
    setBusy(false);
    if (!r.ok) {
      setError(
        r.code === "STEP_UP_REQUIRED"
          ? t("portal.common.stepUpRetry")
          : r.code === "INSUFFICIENT_TECHNICIAN_STOCK"
            ? t("portal.semen.tech.returnInsufficient")
            : r.message,
      );
      return;
    }
    setMessage(t("portal.semen.tech.returned", { straws, onHand: r.data.onHand }));
    setRet({ batchId: "", straws: "", reason: "" });
    reload();
  }

  if (missing) {
    return (
      <section className="portal-card portal-card-body" role="alert">
        <h1 className="portal-page-title">{t("portal.semen.tech.notFoundTitle")}</h1>
        <p className="portal-page-description">{t("portal.semen.tech.notFoundBody")}</p>
        <Link className="portal-button portal-button-secondary mt-4" href="/portal/semen/technicians">
          <ArrowLeft size={15} aria-hidden="true" />
          {t("portal.semen.tech.back")}
        </Link>
      </section>
    );
  }

  if (detail === null) {
    return (
      <div className="portal-card portal-card-body" role="status">
        <p className="portal-note">{error ?? t("portal.common.loading")}</p>
      </div>
    );
  }

  const link = detail.link;
  const name = link.displayName ?? link.internalCode ?? t("portal.semen.tech.unnamed");
  const idleDays = daysSince(link.lastActiveAt);
  const risks: TechnicianRisk[] = link.risks;

  return (
    <section className="portal-dossier">
      {stepUp.dialog}

      <header className="portal-dossier-head">
        <div className="portal-dossier-head-main">
          <Link className="portal-link portal-dossier-back" href="/portal/semen/technicians">
            <ArrowLeft size={14} aria-hidden="true" />
            {t("portal.semen.tech.back")}
          </Link>
          <h1 className="portal-page-title">{name}</h1>
          <p className="portal-page-description">
            {areaLine(link) || t("portal.semen.tech.areaUnknown")}
            {link.internalCode ? ` · ${t("portal.semen.tech.code", { code: link.internalCode })}` : ""}
          </p>
          <div className="portal-dossier-badges">
            <StatusPill status={link.status} />
            <StatusPill status={link.technicianStatus} />
            <RiskChips risks={risks} />
            {idleDays !== null && idleDays >= 14 ? (
              <span className="portal-pill portal-pill-warn">{t("portal.semen.tech.idleDays", { days: idleDays })}</span>
            ) : null}
          </div>
        </div>
        <div className="portal-dossier-head-side">
          <div className="portal-dossier-actions">
            <button type="button" className="portal-button portal-button-secondary portal-button-sm" onClick={reload}>
              <RefreshCw size={14} aria-hidden="true" />
              {t("portal.common.refresh")}
            </button>
            {canManage && (link.status === "ACTIVE" || link.status === "INVITED") ? (
              <button
                type="button"
                className="portal-button portal-button-secondary portal-button-sm"
                disabled={busy}
                onClick={() => stepUp.run(() => void endLink())}
              >
                {t("portal.semen.tech.endLink")}
              </button>
            ) : null}
            {canManage && link.status === "ACTIVE" ? (
              <button
                type="button"
                className="portal-button portal-button-secondary portal-button-sm"
                disabled={busy}
                onClick={() => stepUp.run(() => void requestDecision("SUSPEND"))}
              >
                {t("portal.semen.tech.requestSuspend")}
              </button>
            ) : null}
            {canManage && link.status === "ACTIVE" ? (
              <button
                type="button"
                className="portal-button portal-button-danger portal-button-sm"
                disabled={busy}
                onClick={() => stepUp.run(() => void requestDecision("DELETE"))}
              >
                {t("portal.semen.tech.requestRemove")}
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <Alert message={error} />
      <Alert message={message} tone="ok" />

      {canManage && link.status !== "ENDED" ? (
        <p className="portal-alert portal-alert-info">
          {t("portal.semen.tech.decisionNotice")}
        </p>
      ) : null}

      <div className="portal-module-grid mt-6">
        <Stat label={t("portal.semen.tech.kpiOnHand")} value={fmtNumber(onHand)} hint={t("portal.semen.tech.kpiOnHandHint", { reserved })} />
        <Stat label={t("portal.semen.tech.kpiBulls")} value={fmtNumber(link.bullsHeld)} hint={t("portal.semen.tech.kpiBullsHint", { low: link.lowBulls })} />
        <Stat label={t("portal.semen.tech.kpiExpiring")} value={fmtNumber(expiring)} hint={t("portal.semen.tech.kpiExpiringHint")} />
        <Stat label={t("portal.semen.tech.kpiServices")} value={fmtNumber(link.services30d)} hint={t("portal.semen.tech.kpiServicesHint")} />
        <Stat label={t("portal.semen.tech.kpiOpenIssues")} value={fmtNumber(link.openIssues)} hint={t("portal.semen.tech.kpiOpenIssuesHint", { straws: link.openIssueStraws })} />
        <Stat label={t("portal.semen.tech.kpiLastActive")} value={<Since iso={link.lastActiveAt} />} hint={t("portal.semen.tech.kpiLastIssueHint", { when: fmtDate(link.lastIssueAt) })} />
      </div>

      <div className="portal-dossier-layout mt-6">
        <nav className="portal-dossier-rail" aria-label={t("portal.semen.tech.sections")}>
          {SECTIONS.map((section) => (
            <a key={section.id} className="portal-link" href={`#${section.id}`}>
              {t(section.key)}
            </a>
          ))}
        </nav>

        <div className="portal-dossier-body">
          <div id="tech-overview" className="portal-dossier-section">
            <Card title={t("portal.semen.tech.overviewTitle")} subtitle={t("portal.semen.tech.overviewBody")}>
              <div className="portal-dl">
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.fieldEmail")}</span>
                  <span>{detail.identity.email ?? "—"}</span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.fieldPhone")}</span>
                  <span>{detail.identity.phone ?? "—"}</span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.colArea")}</span>
                  <span>{areaLine(detail.identity) || "—"}</span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.fieldAddress")}</span>
                  <span>{detail.identity.presentAddress ?? "—"}</span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.fieldCertification")}</span>
                  <span>
                    {detail.identity.certification ?? "—"}
                    {detail.identity.certificateNumber ? ` · ${detail.identity.certificateNumber}` : ""}
                  </span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.fieldExperience")}</span>
                  <span>
                    {detail.identity.experienceYears === null
                      ? "—"
                      : t("portal.semen.tech.years", { years: detail.identity.experienceYears })}
                  </span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.fieldFee")}</span>
                  <span>{detail.identity.serviceFeeBdt === null ? "—" : t("portal.semen.tech.feeValue", { amount: fmtNumber(detail.identity.serviceFeeBdt) })}</span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.fieldEmergency")}</span>
                  <span>{detail.identity.acceptsEmergency ? t("portal.common.yes") : t("portal.common.no")}</span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.colInvited")}</span>
                  <span>{fmtDateTime(link.appliedAt ?? link.invitedAt)}</span>
                </div>
                <div className="portal-dl-row">
                  <span>{t("portal.semen.tech.acceptedOn")}</span>
                  <span>{fmtDateTime(link.acceptedAt)}</span>
                </div>
                {link.endedAt ? (
                  <div className="portal-dl-row">
                    <span>{t("portal.semen.tech.endedOn")}</span>
                    <span>{fmtDateTime(link.endedAt)}</span>
                  </div>
                ) : null}
                {link.applicationNote ? (
                  <div className="portal-dl-row">
                    <span>{t("portal.semen.tech.colApplicationNote")}</span>
                    <span className="portal-cell-quote">{link.applicationNote}</span>
                  </div>
                ) : null}
              </div>

              {canManage ? (
                <div className="portal-form-grid mt-4">
                  <Field label={t("portal.semen.tech.fieldInternalCode")}>
                    <input
                      className={inputClass}
                      value={edit.internalCode}
                      placeholder={t("portal.semen.tech.phInternalCode")}
                      onChange={(e) => setEdit({ ...edit, internalCode: e.target.value })}
                    />
                  </Field>
                  <Field label={t("portal.semen.tech.fieldNote")}>
                    <input
                      className={inputClass}
                      value={edit.note}
                      onChange={(e) => setEdit({ ...edit, note: e.target.value })}
                    />
                  </Field>
                  <div className="portal-form-actions">
                    <button type="button" className="portal-button portal-button-sm" disabled={busy} onClick={() => void saveReference()}>
                      {busy ? t("portal.common.saving") : t("portal.common.save")}
                    </button>
                  </div>
                </div>
              ) : null}
            </Card>
          </div>

          <div id="tech-stock" className="portal-dossier-section">
            <Card
              title={t("portal.semen.tech.stockTitle")}
              subtitle={t("portal.semen.tech.stockBody", { straws: onHand, bulls: detail.holdings.length })}
            >
              {detail.holdings.length === 0 ? (
                <Empty icon={Inbox}>{t("portal.semen.tech.stockEmptyState")}</Empty>
              ) : (
                <Table
                  bare
                  head={[
                    t("portal.semen.tech.colBull"),
                    t("portal.semen.stock.colBatch"),
                    t("portal.semen.tech.colExpiry"),
                    t("portal.semen.tech.colOnHand"),
                    t("portal.semen.tech.colReserved"),
                    t("portal.semen.tech.colState"),
                  ]}
                >
                  {detail.holdings.map((lot) => (
                    <tr key={lot.lotId}>
                      <td>
                        <span className="portal-cell-strong">{lot.bullCode ?? t("portal.semen.tech.noBull")}</span>
                        <span className="portal-cell-sub">{lot.bullName ?? "—"}</span>
                      </td>
                      <td>{lot.batchNo ?? "—"}</td>
                      <td>
                        {fmtDate(lot.expiresOn)}
                        {lot.daysToExpiry !== null ? (
                          <span className="portal-cell-sub">
                            {t("portal.semen.tech.daysLeft", { days: lot.daysToExpiry })}
                          </span>
                        ) : null}
                      </td>
                      <td className="portal-cell-num">{fmtNumber(lot.onHand)}</td>
                      <td className="portal-cell-num">{fmtNumber(lot.reserved)}</td>
                      <td>
                        <StatusPill status={lot.state} />
                      </td>
                    </tr>
                  ))}
                </Table>
              )}

              {canDispatch && returnable.length > 0 ? (
                <div className="mt-6">
                  <h3 className="portal-card-title">{t("portal.semen.tech.returnTitle")}</h3>
                  <p className="portal-card-sub">{t("portal.semen.tech.returnBody")}</p>
                  <div className="portal-form-grid mt-3">
                    <Field label={t("portal.semen.stock.fieldBatch")}>
                      <select
                        className={selectClass}
                        value={ret.batchId}
                        onChange={(e) => setRet({ ...ret, batchId: e.target.value })}
                      >
                        <option value="">{t("portal.semen.tech.chooseBatch")}</option>
                        {returnable.map((lot) => (
                          <option key={lot.lotId} value={lot.batchId ?? ""}>
                            {t("portal.semen.tech.holdingLot", {
                              batch: lot.batchNo ?? lot.batchId ?? "",
                              bull: lot.bullCode ?? t("portal.semen.tech.noBull"),
                              straws: lot.onHand,
                            })}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label={t("portal.semen.stock.fieldStraws")}>
                      <input
                        type="number"
                        min={1}
                        className={inputClass}
                        value={ret.straws}
                        onChange={(e) => setRet({ ...ret, straws: e.target.value })}
                      />
                    </Field>
                    <Field label={t("portal.semen.tech.colReason")} hint={t("portal.semen.tech.reasonHint")}>
                      <input
                        className={inputClass}
                        value={ret.reason}
                        onChange={(e) => setRet({ ...ret, reason: e.target.value })}
                      />
                    </Field>
                    <div className="portal-form-actions">
                      <button
                        type="button"
                        className="portal-button portal-button-sm"
                        disabled={busy}
                        onClick={() => stepUp.run(() => void returnStock())}
                      >
                        {t("portal.semen.tech.returnAction")}
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}
            </Card>
          </div>

          <div id="tech-consignments" className="portal-dossier-section">
            <Card title={t("portal.semen.tech.consignmentsTitle")} subtitle={t("portal.semen.tech.consignmentsBody")}>
              {detail.consignments.length === 0 ? (
                <Empty icon={Inbox}>{t("portal.semen.tech.noConsignments")}</Empty>
              ) : (
                <Table
                  bare
                  head={[
                    t("portal.semen.tech.colWhen"),
                    t("portal.semen.stock.colBatch"),
                    t("portal.semen.batches.colStraws"),
                    t("portal.semen.tech.colConfirmed"),
                    t("portal.common.status"),
                  ]}
                >
                  {detail.consignments.map((row) => (
                    <tr key={row.issueId}>
                      <td>{fmtDateTime(row.issuedAt)}</td>
                      <td>
                        <span className="portal-cell-strong">{row.batchNo}</span>
                        <span className="portal-cell-sub">{row.bullCode ?? t("portal.semen.tech.noBull")}</span>
                      </td>
                      <td className="portal-cell-num">{fmtNumber(row.quantityIssued)}</td>
                      <td className="portal-cell-num">
                        {row.quantityConfirmed === null ? "—" : fmtNumber(row.quantityConfirmed)}
                        {row.shortfall ? (
                          <span className="portal-cell-sub">{t("portal.semen.tech.shortfall", { straws: row.shortfall })}</span>
                        ) : null}
                      </td>
                      <td>
                        <StatusPill status={row.status} />
                        {row.disputeReason ? (
                          <span className="portal-cell-sub portal-danger">{row.disputeReason}</span>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </Table>
              )}
            </Card>
          </div>

          <div id="tech-activity" className="portal-dossier-section">
            <Card
              title={t("portal.semen.tech.activityTitle")}
              subtitle={
                detail.activityTruncated
                  ? t("portal.semen.tech.activityBodyTruncated")
                  : t("portal.semen.tech.activityBody")
              }
            >
              {detail.activity.length === 0 ? (
                <Empty icon={Inbox}>{t("portal.semen.tech.noActivity")}</Empty>
              ) : (
                <Table
                  bare
                  head={[
                    t("portal.semen.tech.colDate"),
                    t("portal.semen.tech.colUpazila"),
                    t("portal.semen.tech.colBreed"),
                    t("portal.semen.tech.colBull"),
                    t("portal.semen.batches.colStraws"),
                    t("portal.semen.tech.colOutcome"),
                  ]}
                >
                  {detail.activity.map((row, index) => (
                    <tr key={`${row.serviceDate}-${index}`}>
                      <td>{fmtDate(row.serviceDate)}</td>
                      <td>{row.upazila ?? "—"}</td>
                      <td>{row.breed ?? "—"}</td>
                      <td>
                        {row.bullCode ?? "—"}
                        <span className="portal-cell-sub">{row.batchNo ?? "—"}</span>
                      </td>
                      <td className="portal-cell-num">{fmtNumber(row.straws)}</td>
                      <td>
                        <StatusPill status={row.pregnancy} />
                      </td>
                    </tr>
                  ))}
                </Table>
              )}
            </Card>
          </div>

          <div id="tech-ledger" className="portal-dossier-section">
            <Card title={t("portal.semen.tech.ledgerTitle")} subtitle={t("portal.semen.tech.ledgerBody")}>
              {detail.ledger.length === 0 ? (
                <Empty icon={Inbox}>{t("portal.semen.tech.noLedger")}</Empty>
              ) : (
                <Table
                  bare
                  head={[
                    t("portal.semen.tech.colWhen"),
                    t("portal.semen.tech.colType"),
                    t("portal.semen.tech.colChange"),
                    t("portal.semen.stock.colBalanceAfter"),
                    t("portal.semen.tech.colReason"),
                    t("portal.semen.tech.colBy"),
                  ]}
                >
                  {detail.ledger.map((row) => (
                    <tr key={row.movementId}>
                      <td>{fmtDateTime(row.createdAt)}</td>
                      <td>
                        <StatusPill status={row.type} />
                      </td>
                      <td className="portal-cell-num">
                        {row.quantityDelta > 0 ? `+${fmtNumber(row.quantityDelta)}` : fmtNumber(row.quantityDelta)}
                      </td>
                      <td className="portal-cell-num">{fmtNumber(row.balanceAfter)}</td>
                      <td className="portal-cell-quote">{row.reason}</td>
                      <td>{row.actorRole.replaceAll("_", " ").toLowerCase()}</td>
                    </tr>
                  ))}
                </Table>
              )}
            </Card>
          </div>

          <div id="tech-requests" className="portal-dossier-section">
            <Card title={t("portal.semen.tech.requestsTitle")} subtitle={t("portal.semen.tech.requestsBody")}>
              {detail.requests.length === 0 ? (
                <Empty icon={Inbox} title={t("portal.semen.tech.noRequests")} body={t("portal.semen.tech.noRequestsBody")} />
              ) : (
                <Table
                  bare
                  head={[
                    t("portal.semen.tech.colWhen"),
                    t("portal.semen.tech.colKind"),
                    t("portal.semen.tech.colReason"),
                    t("portal.common.status"),
                    t("portal.semen.tech.colReviewed"),
                  ]}
                >
                  {detail.requests.map((row) => (
                    <tr key={row.requestId}>
                      <td>{fmtDateTime(row.createdAt)}</td>
                      <td>{t(row.kind === "DELETE" ? "portal.semen.tech.kindDelete" : "portal.semen.tech.kindSuspend")}</td>
                      <td className="portal-cell-quote">{row.reason}</td>
                      <td>
                        <StatusPill status={row.status} />
                        {row.reviewNote ? <span className="portal-cell-sub">{row.reviewNote}</span> : null}
                      </td>
                      <td>{fmtDateTime(row.reviewedAt)}</td>
                    </tr>
                  ))}
                </Table>
              )}
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
