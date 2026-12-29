"use client";

import { Database } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { post, portalFetch } from "@/lib/portal/api";

import {
  Alert,
  Card,
  Empty,
  Field,
  Loading,
  PageHeader,
  StatusPill,
  Table,
  fmtDate,
  fmtNumber,
  inputClass,
  selectClass,
} from "@/components/portal/portal-ui";

/** A registry row as the council endpoint returns it: identifiers and the reviewer's recommendation, nothing clinical. */
type RegistryRow = {
  id: string;
  licenseNumber: string;
  submittedName: string | null;
  matchStatus: string;
  recommendedStatus: string;
  note: string | null;
  reviewedAt: string | null;
};

const RECOMMENDATIONS = [
  { value: "ACTIVE", labelKey: "portal.registry.active" },
  { value: "SUSPENDED", labelKey: "portal.registry.suspended" },
  { value: "REVOKED", labelKey: "portal.registry.revoked" },
] as const;

export function CouncilRegistryPanel() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<RegistryRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [licenseNumber, setLicenseNumber] = useState("");
  const [submittedName, setSubmittedName] = useState("");
  const [recommendedStatus, setRecommendedStatus] = useState<string>("ACTIVE");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await portalFetch<{ rows: RegistryRow[]; level: string }>("council/registry");
    if (r.ok) {
      setRows(r.data.rows);
      setError(null);
    } else setError(r.message);
  }, []);
  /* The first fetch fills the view; it runs once per endpoint. */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const submit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      setBusy(true);
      setMessage("");
      const r = await post("council/registry", { licenseNumber, submittedName, recommendedStatus, note });
      setBusy(false);
      setFailed(!r.ok);
      setMessage(r.ok ? t("portal.registry.done") : r.message);
      if (r.ok) {
        setLicenseNumber("");
        setSubmittedName("");
        setNote("");
        void load();
      }
    },
    [licenseNumber, load, note, recommendedStatus, submittedName, t],
  );

  const submitted = useMemo(() => rows ?? [], [rows]);

  return (
    <section>
      <PageHeader title={t("portal.registry.title")} description={t("portal.registry.body")} />

      <Card title={t("portal.registry.submit")}>
        <form onSubmit={submit} className="portal-form-grid">
          <Field label={t("portal.registry.license")}>
            <input
              required
              maxLength={64}
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t("portal.registry.name")}>
            <input
              maxLength={160}
              value={submittedName}
              onChange={(e) => setSubmittedName(e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label={t("portal.registry.recommended")}>
            <select
              value={recommendedStatus}
              onChange={(e) => setRecommendedStatus(e.target.value)}
              className={selectClass}
            >
              {RECOMMENDATIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
          </Field>
          <div className="portal-form-wide">
            <Field label={t("portal.registry.note")}>
              <textarea
                maxLength={2000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={`${inputClass} portal-textarea`}
              />
            </Field>
          </div>
          <div className="portal-form-wide portal-form-actions">
            <button type="submit" disabled={busy} className="portal-button">
              {busy ? t("portal.registry.submitting") : t("portal.registry.submit")}
            </button>
          </div>
        </form>
        {message ? (
          <div className="mt-3">
            <Alert message={message} tone={failed ? "error" : "ok"} />
          </div>
        ) : null}
      </Card>

      <div className="mt-6">
        <Alert message={error} />
        <Card
          title={t("portal.registry.submitted")}
          subtitle={t("portal.registry.levelNote")}
          actions={<span className="portal-count">{fmtNumber(submitted.length)}</span>}
        >
          {rows === null ? (
            error ? null : <Loading />
          ) : submitted.length === 0 ? (
            <Empty icon={Database} body={t("portal.registry.empty")} />
          ) : (
            <Table
              bare
              head={[
                t("portal.registry.license"),
                t("portal.registry.name"),
                t("portal.registry.colMatch"),
                t("portal.registry.recommended"),
                t("portal.registry.colReviewed"),
              ]}
            >
              {submitted.map((row) => (
                <tr key={row.id}>
                  <td className="portal-cell-strong portal-mono">{row.licenseNumber}</td>
                  <td>
                    {row.submittedName ?? <span className="portal-cell-sub">—</span>}
                    {row.note ? <span className="portal-cell-sub">{row.note}</span> : null}
                  </td>
                  <td>
                    <StatusPill status={row.matchStatus} />
                  </td>
                  <td>
                    <StatusPill status={row.recommendedStatus} />
                  </td>
                  <td className="portal-cell-sub">{fmtDate(row.reviewedAt)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </section>
  );
}
