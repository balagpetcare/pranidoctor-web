"use client";

/**
 * The bull register: every bull the company owns, at a glance, with the two numbers that decide what to do next â€”
 * how complete its dossier is and whether anything is attached to it.
 *
 * The register does not edit. Editing a bull means opening its dossier, which is a full page with eight sections,
 * and trying to carry that in a row expansion is how a studbook ends up with half-filled records.
 */
import { Inbox, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { semenApi, type BullRow } from "@/lib/portal/semen-api";

import { usePortalPermission } from "./SemenPageFrame";
import {
  Alert,
  Empty,
  Field,
  PageHeader,
  Pagination,
  StatusPill,
  Table,
  Toolbar,
  fmtDate,
  fmtNumber,
  inputClass,
  selectClass,
} from "@/components/portal/portal-ui";

const STATUSES = ["", "DRAFT", "PENDING_VERIFICATION", "APPROVED", "REJECTED", "RETIRED", "NTRC_RECORD"];

/** Mirrors the backend's `EDITABLE_BULL_STATUSES`: these two are corrected in place, everything else is proposed. */
const editableStatus = (status: string): boolean => status === "DRAFT" || status === "PENDING_VERIFICATION";

export function SemenBullsPanel() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<BullRow[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => setRows(null), []);
  const canEdit = usePortalPermission("semen.bulls.edit");

  useEffect(() => {
    let alive = true;
    void semenApi
      .bulls({ ...(status ? { status } : {}), ...(search ? { q: search } : {}), page })
      .then((r) => {
        if (!alive) return;
        if (r.ok) {
          setRows(r.data.items);
          setTotal(r.data.total);
          setError(null);
        } else {
          setError(r.message);
        }
      });
    return () => {
      alive = false;
    };
  }, [status, search, page, reload]);

  const pages = Math.max(1, Math.ceil(total / 50));

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupProduction")}
        title={t("portal.semen.bulls.title")}
        description={t("portal.semen.bulls.body")}
        actions={
          canEdit ? (
            <Link className="portal-button" href="/portal/semen/bulls/new">
              <Plus size={16} aria-hidden="true" />
              {t("portal.semen.bulls.add")}
            </Link>
          ) : null
        }
      />

      <Alert message={error} />

      <Toolbar>
        <Field label={t("portal.common.status")}>
          <select
            className={selectClass}
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s === "" ? t("portal.common.all") : s.replaceAll("_", " ").toLowerCase()}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t("portal.common.search")}>
          <input
            className={inputClass}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("portal.semen.bulls.searchPh")}
          />
        </Field>
        <button
          type="button"
          className="portal-button portal-button-secondary"
          onClick={() => {
            setSearch(q.trim());
            setPage(1);
          }}
        >
          <Search size={15} aria-hidden="true" />
          {t("portal.common.search")}
        </button>
      </Toolbar>

      {rows === null ? (
        <p className="portal-note">{t("portal.common.loading")}</p>
      ) : rows.length === 0 ? (
        <Empty icon={Inbox}>{t("portal.semen.bulls.empty")}</Empty>
      ) : (
        <Table
          head={[
            t("portal.semen.bulls.colCode"),
            t("portal.semen.bulls.colName"),
            t("portal.common.status"),
            t("portal.semen.bulls.colDossier"),
            t("portal.semen.bulls.colMedia"),
            t("portal.semen.bulls.colBatches"),
            t("portal.semen.bulls.colStock"),
            t("portal.semen.bulls.colUpdated"),
            "",
          ]}
        >
          {rows.map((bull) => (
            <tr key={bull.bullId}>
              <td className="portal-cell-strong">
                <Link className="portal-link" href={`/portal/semen/bulls/${bull.bullId}`}>
                  {bull.code}
                </Link>
              </td>
              <td>
                {bull.name ?? bull.nameBn ?? "â€”"}
                <span className="portal-cell-sub">{bull.breedId ?? t("portal.semen.bulls.breedUnset")}</span>
              </td>
              <td>
                <StatusPill status={bull.status} />
                {bull.needsHumanReview ? (
                  <span className="portal-cell-sub portal-text-warn">{t("portal.semen.bulls.needsReview")}</span>
                ) : null}
              </td>
              <td>
                <div className="portal-meter portal-meter-inline">
                  <div className="portal-meter-bar">
                    <span style={{ width: `${bull.completionPercent}%` }} />
                  </div>
                  <span className="portal-meter-label">{`${bull.completionPercent}%`}</span>
                </div>
              </td>
              <td className="portal-cell-sub">
                {t("portal.semen.bulls.mediaSummary", {
                  photos: bull.photoCount,
                  progeny: bull.progenyCount,
                  events: bull.eventCount,
                })}
              </td>
              <td className="portal-cell-num">{bull.batchCount}</td>
              <td className="portal-cell-num">{fmtNumber(bull.centralBalance)}</td>
              <td>{fmtDate(bull.dossierUpdatedAt ?? bull.updatedAt)}</td>
              <td className="portal-cell-actions">
                <Link className="portal-link" href={`/portal/semen/bulls/${bull.bullId}`}>
                  {canEdit && editableStatus(bull.status) ? t("portal.common.edit") : t("portal.semen.bulls.open")}
                </Link>
              </td>
            </tr>
          ))}
        </Table>
      )}

      <Pagination page={page} pages={pages} onPrev={() => setPage((p) => p - 1)} onNext={() => setPage((p) => p + 1)} />
    </section>
  );
}
