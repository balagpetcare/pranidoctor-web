"use client";

import { ClipboardCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Alert, Card, Empty, Field, PageHeader, StatusPill, fmtDateTime, inputClass } from "@/components/portal/portal-ui";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { portalFetch, post } from "@/lib/portal/api";

type Report = {
  id: string;
  category: string;
  severity: string;
  status: string;
  description: string;
  companyResponse?: string | null;
  createdAt?: string | null;
};

export default function Page() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<Report[] | null>(null);
  const [response, setResponse] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await portalFetch<Report[]>("medicine/reports");
    if (r.ok) {
      setRows(r.data);
      setError(null);
    } else setError(r.message);
  }, []);
  /* The first fetch fills the view; it runs once per endpoint. */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function respond(id: string) {
    setBusy(id);
    const r = await post(`medicine/reports/${id}/respond`, { response: response[id] ?? "" });
    setBusy(null);
    if (r.ok) void load();
    else setError(r.message);
  }

  return (
    <section>
      <PageHeader
        title={t("portal.reports.title")}
        description={t("portal.reports.body")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={() => void load()}>
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />

      {rows === null ? (
        error ? null : (
          <Card>
            <p className="portal-note">{t("portal.common.loading")}</p>
          </Card>
        )
      ) : rows.length === 0 ? (
        <Card>
          <Empty icon={ClipboardCheck} body={t("portal.reports.empty")} />
        </Card>
      ) : (
        <div className="portal-stack">
          {rows.map((report) => (
            <Card
              key={report.id}
              title={report.category}
              subtitle={fmtDateTime(report.createdAt)}
              actions={
                <div className="portal-row">
                  <StatusPill status={report.severity} />
                  <StatusPill status={report.status} />
                </div>
              }
            >
              <p className="portal-body-text">{report.description}</p>
              {report.companyResponse ? (
                <p className="portal-quote">{t("portal.reports.response", { text: report.companyResponse })}</p>
              ) : (
                <div className="portal-stack-tight">
                  <Field label={t("portal.reports.responseLabel")}>
                    <textarea
                      value={response[report.id] ?? ""}
                      onChange={(e) => setResponse((v) => ({ ...v, [report.id]: e.target.value }))}
                      className={`${inputClass} portal-textarea`}
                    />
                  </Field>
                  <button
                    type="button"
                    disabled={busy === report.id}
                    onClick={() => void respond(report.id)}
                    className="portal-button portal-button-sm portal-self-start"
                  >
                    {busy === report.id ? t("portal.reports.submitting") : t("portal.reports.submit")}
                  </button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
