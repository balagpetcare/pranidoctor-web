"use client";

import { Database, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { portalFetch } from "@/lib/portal/api";

import { Alert, Card, Empty, Field, Loading, Notice, PageHeader, StatusPill, Table, Toolbar, fmtDate, fmtNumber, inputClass, selectClass } from "@/components/portal/portal-ui";

type Observation = {
  weekStart: string;
  upazilaKey: string;
  speciesGroup: string;
  diseaseCode: string;
  certainty: string;
  caseCount: number | null;
  suppressed: boolean;
};

type Payload = { minCell: number; certainty: string; rows: Observation[] };

const CERTAINTY = [
  { value: "CONFIRMED", labelKey: "portal.surveillance.confirmed" },
  { value: "TENTATIVE", labelKey: "portal.surveillance.tentative" },
  { value: "ALL", labelKey: "portal.surveillance.all" },
] as const satisfies readonly { value: string; labelKey: AdminMessageKey }[];

const today = () => new Date().toISOString().slice(0, 10);
const startOfYear = () => `${new Date().getFullYear()}-01-01`;

/** The query the page sends, so the fetch and the "apply" button agree on one string. */
const query = (from: string, to: string, certainty: string) =>
  `authority/disease-surveillance?from=${from}&to=${to}&certainty=${certainty}`;

export function DiseaseSurveillancePanel() {
  const { t } = useAdminI18n();
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [from, setFrom] = useState(startOfYear);
  const [to, setTo] = useState(today);
  const [certainty, setCertainty] = useState<string>("CONFIRMED");

  const load = useCallback(async () => {
    setBusy(true);
    const r = await portalFetch<Payload>(query(from, to, certainty));
    setBusy(false);
    if (r.ok) {
      setData(r.data);
      setError(null);
    } else setError(r.message);
  }, [certainty, from, to]);
  /* The first fetch fills the view; it re-runs when the reader changes the range. */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const rows = data?.rows ?? [];

  return (
    <section>
      <PageHeader
        title={t("portal.page.diseaseSurveillance")}
        description={t("portal.surveillance.body")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={() => void load()} disabled={busy}>
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Toolbar>
        <Field label={t("portal.surveillance.from")}>
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
        </Field>
        <Field label={t("portal.surveillance.to")}>
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </Field>
        <Field label={t("portal.surveillance.certainty")}>
          <select value={certainty} onChange={(e) => setCertainty(e.target.value)} className={selectClass}>
            {CERTAINTY.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.labelKey)}
              </option>
            ))}
          </select>
        </Field>
      </Toolbar>

      <Alert message={error} />

      {data ? (
        <Notice message={t("portal.surveillance.minCellNote", { count: fmtNumber(data.minCell) })} tone="info" />
      ) : null}

      <Card
        title={t("portal.surveillance.observations")}
        actions={<span className="portal-count">{fmtNumber(rows.length)}</span>}
      >
        {busy && rows.length === 0 ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty icon={Database} body={t("portal.surveillance.empty")} />
        ) : (
          <Table
            bare
            head={[
              t("portal.surveillance.colWeek"),
              t("portal.surveillance.colUpazila"),
              t("portal.surveillance.colSpecies"),
              t("portal.surveillance.colDisease"),
              t("portal.surveillance.certainty"),
              t("portal.surveillance.colCases"),
            ]}
          >
            {rows.map((row) => (
              <tr key={`${row.weekStart}|${row.upazilaKey}|${row.speciesGroup}|${row.diseaseCode}|${row.certainty}`}>
                <td className="portal-cell-strong">{fmtDate(row.weekStart)}</td>
                <td>{row.upazilaKey}</td>
                <td>{row.speciesGroup}</td>
                <td className="portal-mono">{row.diseaseCode}</td>
                <td>
                  <StatusPill status={row.certainty} />
                </td>
                <td>
                  {row.suppressed ? (
                    <span className="portal-suppressed" title={t("portal.surveillance.suppressedHint")}>
                      <ShieldCheck size={13} aria-hidden="true" />
                      {t("portal.surveillance.suppressed")}
                    </span>
                  ) : (
                    fmtNumber(row.caseCount)
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </section>
  );
}
