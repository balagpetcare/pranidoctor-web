"use client";

import { BarChart3 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { portalFetch } from "@/lib/portal/api";

import {
  Alert,
  Card,
  Empty,
  Field,
  Loading,
  PageHeader,
  Table,
  fmtNumber,
  inputClass,
  selectClass,
  useStepUpAction,
} from "./portal-ui";

type Row = { key: Record<string, string>; count: number | null; suppressed: boolean; extra?: Record<string, number | null> };
type Result = { dimensions: string[]; rows: Row[]; total: number | null };

function thisMonth(offset = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function UsageView({
  endpoint,
  titleKey,
  dimensions,
  withPregnancy,
}: Readonly<{
  endpoint: string;
  titleKey: AdminMessageKey;
  dimensions: { value: string; labelKey: AdminMessageKey }[];
  withPregnancy?: boolean;
}>) {
  const { t } = useAdminI18n();
  const [from, setFrom] = useState(thisMonth(-5));
  const [to, setTo] = useState(thisMonth());
  const [first, setFirst] = useState("month");
  const [second, setSecond] = useState("");
  const [data, setData] = useState<Result | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { run, dialog } = useStepUpAction();

  const load = useCallback(async () => {
    setBusy(true);
    setMsg(null);
    const groupBy = [first, second].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(",");
    const r = await portalFetch<Result>(`${endpoint}?from=${from}&to=${to}&groupBy=${groupBy}`);
    setBusy(false);
    if (r.ok) setData(r.data);
    else {
      setData(null);
      // The backend reports the refusal in its own words; these are the two codes whose wording the portal owns.
      setMsg(
        r.code === "NO_GRANT"
          ? t("portal.usage.noGrant")
          : r.code === "RATE_LIMITED"
            ? t("portal.usage.rateLimited")
            : r.message,
      );
    }
  }, [endpoint, first, second, from, to, t]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    void load();
  }, [load]);

  const dimLabel = (v: string) => {
    const match = dimensions.find((d) => d.value === v);
    return match ? t(match.labelKey) : v;
  };

  const exportCsv = () =>
    run(() => {
      window.location.href = `/api/portal/${endpoint.replace("/usage", "/export")}?from=${from}&to=${to}&groupBy=${[first, second].filter(Boolean).join(",")}`;
    });

  const head = [
    ...(data?.dimensions ?? []).map(dimLabel),
    t("portal.usage.count"),
    ...(withPregnancy ? [t("portal.usage.confirmed"), t("portal.usage.notPregnant"), t("portal.usage.unknown")] : []),
  ];

  return (
    <section>
      {dialog}
      <PageHeader
        title={t(titleKey)}
        description={t("portal.usage.body")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={exportCsv}>
            {t("portal.usage.export")}
          </button>
        }
      />

      <Card>
        <div className="portal-toolbar">
          <Field label={t("portal.usage.from")}>
            <input type="month" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
          </Field>
          <Field label={t("portal.usage.to")}>
            <input type="month" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
          </Field>
          <Field label={t("portal.usage.groupBy")}>
            <select value={first} onChange={(e) => setFirst(e.target.value)} className={selectClass}>
              {dimensions.map((d) => (
                <option key={d.value} value={d.value}>
                  {t(d.labelKey)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("portal.usage.then")}>
            <select value={second} onChange={(e) => setSecond(e.target.value)} className={selectClass}>
              <option value="">{t("portal.usage.none")}</option>
              {dimensions
                .filter((d) => d.value !== first)
                .map((d) => (
                  <option key={d.value} value={d.value}>
                    {t(d.labelKey)}
                  </option>
                ))}
            </select>
          </Field>
          <button type="button" onClick={() => void load()} disabled={busy} className="portal-button">
            {busy ? t("portal.common.loading") : t("portal.usage.load")}
          </button>
        </div>
        <p className="portal-note mt-3">{t("portal.usage.note")}</p>
      </Card>

      <Alert message={msg} />

      {data === null ? (
        busy ? <Loading /> : null
      ) : data.rows.length === 0 ? (
        <Card>
          <Empty icon={BarChart3} body={t("portal.usage.empty")} />
        </Card>
      ) : (
        <Table
          head={head}
          footer={
            <tr>
              <td colSpan={data.dimensions.length}>{t("portal.usage.total")}</td>
              <td className="portal-cell-num">{fmtNumber(data.total)}</td>
              {withPregnancy ? <td colSpan={3} /> : null}
            </tr>
          }
        >
          {data.rows.map((row, index) => (
            <tr key={index}>
              {data.dimensions.map((d) => (
                <td key={d} className="portal-cell-strong">
                  {row.key[d]}
                </td>
              ))}
              <td className="portal-cell-num">
                {row.suppressed || row.count === null ? (
                  <span className="portal-pill portal-pill-neutral">{t("portal.usage.insufficient")}</span>
                ) : (
                  fmtNumber(row.count)
                )}
              </td>
              {withPregnancy ? (
                <>
                  <td className="portal-cell-num">{fmtNumber(row.extra?.confirmed)}</td>
                  <td className="portal-cell-num">{fmtNumber(row.extra?.notPregnant)}</td>
                  <td className="portal-cell-num">{fmtNumber(row.extra?.unknown)}</td>
                </>
              ) : null}
            </tr>
          ))}
        </Table>
      )}
    </section>
  );
}
