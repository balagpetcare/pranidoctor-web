"use client";

import { ChevronRight, Inbox, Link2, RefreshCw, Unlink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { semenApi, type BullControlState, type BullControlView } from "@/lib/portal/semen-api";

import { usePortalPermission } from "./SemenPageFrame";
import {
  Alert,
  Card,
  Empty,
  Field,
  PageHeader,
  StatusPill,
  Table,
  fmtDate,
  fmtNumber,
  inputClass,
  selectClass,
} from "@/components/portal/portal-ui";

const STATES: readonly { value: "" | BullControlState; key: AdminMessageKey }[] = [
  { value: "", key: "portal.semen.control.stateAll" },
  { value: "OK", key: "portal.semen.control.stateOk" },
  { value: "EXPIRING", key: "portal.semen.control.stateExpiring" },
  { value: "EMPTY_IN_FIELD", key: "portal.semen.control.stateEmptyInField" },
  { value: "OUT_OF_STOCK", key: "portal.semen.control.stateOut" },
];

type Row = BullControlView["rows"][number];

/**
 * One row per bull: what it is sold as, how much of it the company holds, how much is out with technicians, and what
 * it drew in the last thirty days.
 *
 * The catalogue, the stock ledger and the field-holdings matrix each answered a third of this, and a rep chasing one
 * bull had to open all three and hold the numbers in their head. The register is the whole answer in one row, and
 * opening a row shows the batches behind the totals plus the listings with their prices — including, for a listing
 * that names no bull yet, the control that points it at one.
 */
export function SemenBullControl() {
  const { t } = useAdminI18n();
  const [view, setView] = useState<BullControlView | null>(null);
  const [query, setQuery] = useState("");
  const [state, setState] = useState<"" | BullControlState>("");
  const [openBullId, setOpenBullId] = useState<string | null>(null);
  const [detail, setDetail] = useState<BullControlView | null>(null);
  const [linking, setLinking] = useState(false);
  const [linkChoice, setLinkChoice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const canEdit = usePortalPermission("semen.bulls.edit");

  useEffect(() => {
    let alive = true;
    void semenApi
      .bullsControl({ ...(query.trim() ? { q: query.trim() } : {}), ...(state ? { state } : {}) })
      .then((result) => {
        if (!alive) return;
        if (result.ok) {
          setView(result.data);
          setError(null);
        } else {
          setError(result.message);
        }
      });
    return () => {
      alive = false;
    };
  }, [query, state, attempt]);

  useEffect(() => {
    if (!openBullId) return;
    let alive = true;
    void semenApi.bullControl(openBullId).then((result) => {
      if (!alive) return;
      if (result.ok) setDetail(result.data);
      else setError(result.message);
    });
    return () => {
      alive = false;
    };
  }, [openBullId, attempt]);

  const rows = view?.rows ?? [];
  // Only the read that answers for the bull now open is shown: a late response for a previous row would otherwise
  // paint one bull's batches under another bull's name.
  const openDetail = detail !== null && detail.rows[0]?.bullId === openBullId ? detail : null;

  async function link(templateId: string, bullId: string | null) {
    setLinking(true);
    setError(null);
    setNotice(null);
    const result = await semenApi.setTemplateBull(templateId, bullId);
    setLinking(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setNotice(t("portal.semen.control.linked"));
    setLinkChoice("");
    reload();
  }

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupProduction")}
        title={t("portal.semen.control.title")}
        description={t("portal.semen.control.body")}
        actions={
          <button type="button" className="portal-button portal-button-secondary portal-button-sm" onClick={reload}>
            <RefreshCw size={14} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />
      <Alert message={notice} tone="ok" />

      <div className="mt-6">
        <Card>
          <div className="portal-toolbar">
            <Field label={t("portal.semen.control.colBull")}>
              <input
                className={inputClass}
                placeholder={t("portal.semen.control.searchPh")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </Field>
            <Field label={t("portal.semen.control.colState")}>
              <select
                className={selectClass}
                value={state}
                onChange={(e) => setState(e.target.value as "" | BullControlState)}
              >
                {STATES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.key)}
                  </option>
                ))}
              </select>
            </Field>
            <div className="portal-toolbar-spacer" />
            <span className="portal-toolbar-note">{t("portal.semen.control.filterCount", { count: rows.length })}</span>
          </div>

          {view === null ? (
            <p className="portal-note">{t("portal.common.loading")}</p>
          ) : rows.length === 0 ? (
            <Empty
              icon={Inbox}
              title={t("portal.semen.control.emptyTitle")}
              body={t("portal.semen.control.emptyBody")}
            />
          ) : (
            <Table
              bare
              head={[
                t("portal.semen.control.colBull"),
                t("portal.semen.control.colBreed"),
                t("portal.semen.control.colListings"),
                t("portal.semen.control.colCentral"),
                t("portal.semen.control.colInField"),
                t("portal.semen.control.colUsed30"),
                t("portal.semen.control.colState"),
                "",
              ]}
            >
              {rows.map((row) => (
                <RowPair
                  key={row.bullId ?? "unassigned"}
                  row={row}
                  open={openBullId === row.bullId}
                  detail={openBullId === row.bullId ? openDetail : null}
                  canEdit={canEdit}
                  linking={linking}
                  linkChoice={linkChoice}
                  onLinkChoice={setLinkChoice}
                  onToggle={() => setOpenBullId(openBullId === row.bullId ? null : row.bullId)}
                  onLink={link}
                />
              ))}
            </Table>
          )}

          {view?.truncated ? <p className="portal-hint">{t("portal.semen.control.truncated")}</p> : null}
          {view ? (
            <p className="portal-hint">{t("portal.semen.control.alertsNote", { count: view.openAlerts })}</p>
          ) : null}
        </Card>
      </div>

      {view?.unassigned ? (
        <div className="mt-4">
          <Card>
            <h3 className="portal-card-title">{t("portal.semen.control.unassignedTitle")}</h3>
            <p className="portal-hint">{t("portal.semen.control.unassignedBody")}</p>
            <div className="portal-row">
              <span>
                {t("portal.semen.control.colCentral")}: <strong>{fmtNumber(view.unassigned.central)}</strong>
              </span>
              <span>
                {t("portal.semen.control.colInField")}: <strong>{fmtNumber(view.unassigned.inField)}</strong>
              </span>
              <span>
                {t("portal.semen.control.colUsed30")}: <strong>{fmtNumber(view.unassigned.used30d)}</strong>
              </span>
            </div>
          </Card>
        </div>
      ) : null}
    </section>
  );
}

/** A bull's register row and, when open, the listings and batches behind it. */
function RowPair({
  row,
  open,
  detail,
  canEdit,
  linking,
  linkChoice,
  onLinkChoice,
  onToggle,
  onLink,
}: Readonly<{
  row: Row;
  open: boolean;
  detail: BullControlView | null;
  canEdit: boolean;
  linking: boolean;
  linkChoice: string;
  onLinkChoice: (value: string) => void;
  onToggle: () => void;
  onLink: (templateId: string, bullId: string | null) => void;
}>) {
  const { t, lang } = useAdminI18n();
  const detailRow = detail?.rows[0] ?? null;
  const linkable = detail?.linkableTemplates ?? [];

  return (
    <>
      <tr>
        <td>
          <span className="portal-cell-strong">{row.bullCode ?? t("portal.semen.control.noBull")}</span>
          <span className="portal-cell-sub">
            {lang === "bn" ? (row.bullNameBn ?? row.bullName ?? "—") : (row.bullName ?? row.bullNameBn ?? "—")}
          </span>
        </td>
        <td>{row.breedName ?? "—"}</td>
        <td>
          {row.templates.length === 0 ? (
            <span className="portal-cell-sub">{t("portal.semen.control.noListing")}</span>
          ) : (
            <>
              <span className="portal-cell-strong">{fmtNumber(row.templates.length)}</span>
              <span className="portal-cell-sub">
                {row.bookable ? t("portal.semen.control.bookable") : t("portal.semen.control.notBookable")}
              </span>
            </>
          )}
        </td>
        <td className="portal-cell-num">{fmtNumber(row.central)}</td>
        <td className="portal-cell-num">{fmtNumber(row.inField)}</td>
        <td className="portal-cell-num">{fmtNumber(row.used30d)}</td>
        <td>
          <StatusPill status={row.state} />
        </td>
        <td>
          {row.bullId ? (
            <button type="button" className="portal-button portal-button-secondary portal-button-sm" onClick={onToggle}>
              <ChevronRight size={14} aria-hidden="true" />
              {open ? t("portal.semen.control.colClose") : t("portal.semen.control.colOpen")}
            </button>
          ) : null}
        </td>      </tr>
      {open && detailRow ? (
        <tr>
          <td colSpan={8}>
            <div className="portal-stack-tight">
              <div>
                <h4 className="portal-card-title">{t("portal.semen.control.listingsTitle")}</h4>
                {detailRow.templates.length === 0 ? (
                  <p className="portal-hint">{t("portal.semen.control.noListing")}</p>
                ) : (
                  <Table
                    bare
                    head={[
                      t("portal.semen.control.colListing"),
                      t("portal.semen.control.colApproval"),
                      t("portal.semen.control.colPrice"),
                      t("portal.semen.control.colEffective"),
                      t("portal.semen.control.colTechnicians"),
                      "",
                    ]}
                  >
                    {detailRow.templates.map((listing) => (
                      <tr key={listing.templateId}>
                        <td>
                          {listing.internalName}
                          {listing.pendingReview ? (
                            <span className="portal-cell-sub">{t("portal.semen.control.pendingReview")}</span>
                          ) : null}
                        </td>
                        <td>
                          <StatusPill status={listing.approvalStatus} />
                        </td>
                        <td className="portal-cell-num">{fmtNumber(listing.basePrice)}</td>
                        <td className="portal-cell-num">{fmtNumber(listing.effectivePrice)}</td>
                        <td className="portal-cell-num">{fmtNumber(listing.technicianCount)}</td>
                        <td>
                          {canEdit ? (
                            <button
                              type="button"
                              className="portal-button portal-button-secondary portal-button-sm"
                              disabled={linking}
                              onClick={() => onLink(listing.templateId, null)}
                            >
                              <Unlink size={14} aria-hidden="true" />
                              {t("portal.semen.control.unlinkAction")}
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </Table>
                )}
              </div>

              {canEdit ? (
                <div>
                  <h4 className="portal-card-title">{t("portal.semen.control.linkTitle")}</h4>
                  <p className="portal-hint">{t("portal.semen.control.linkBody")}</p>
                  {linkable.length === 0 ? (
                    <p className="portal-hint">{t("portal.semen.control.noLinkable")}</p>
                  ) : (
                    <div className="portal-action-row">
                      <select className={selectClass} value={linkChoice} onChange={(e) => onLinkChoice(e.target.value)}>
                        <option value="">{t("portal.semen.control.linkChoose")}</option>
                        {linkable.map((option) => (
                          <option key={option.templateId} value={option.templateId}>
                            {option.internalName}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="portal-button portal-button-sm"
                        disabled={!linkChoice || linking}
                        onClick={() => onLink(linkChoice, row.bullId)}
                      >
                        <Link2 size={14} aria-hidden="true" />
                        {t("portal.semen.control.linkAction")}
                      </button>
                    </div>
                  )}
                </div>
              ) : null}

              <div>
                <h4 className="portal-card-title">{t("portal.semen.control.batchesTitle")}</h4>
                {detailRow.batches.length === 0 ? (
                  <p className="portal-hint">{t("portal.semen.control.noBatches")}</p>
                ) : (
                  <Table
                    bare
                    head={[
                      t("portal.semen.control.colBatch"),
                      t("portal.semen.control.colExpiry"),
                      t("portal.semen.control.colCentral"),
                      t("portal.semen.control.colInField"),
                      t("portal.semen.control.colExpiring30"),
                      t("portal.semen.control.colUsed30"),
                      t("portal.semen.control.colHolders"),
                    ]}
                  >
                    {detailRow.batches.map((batch) => (
                      <tr key={batch.batchId}>
                        <td>
                          <span className="portal-cell-strong">{batch.batchNo}</span>
                          <span className="portal-cell-sub">{batch.status}</span>
                        </td>
                        <td>{fmtDate(batch.expiresOn)}</td>
                        <td className="portal-cell-num">{fmtNumber(batch.central)}</td>
                        <td className="portal-cell-num">{fmtNumber(batch.inField)}</td>
                        <td className="portal-cell-num">{fmtNumber(batch.expiringIn30)}</td>
                        <td className="portal-cell-num">{fmtNumber(batch.used30d)}</td>
                        <td>
                          {batch.holders.length === 0
                            ? t("portal.semen.control.noHolders")
                            : batch.holders
                                .map(
                                  (holder) =>
                                    `${holder.technicianName ?? holder.internalCode ?? t("portal.semen.control.unnamed")} · ${fmtNumber(holder.onHand)}`,
                                )
                                .join(", ")}
                        </td>
                      </tr>
                    ))}
                  </Table>
                )}
              </div>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}
