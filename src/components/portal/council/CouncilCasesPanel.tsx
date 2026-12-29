"use client";

import { Database, Lock } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { portalFetch } from "@/lib/portal/api";

import { PortalStepUpDialog } from "@/components/portal/PortalStepUpDialog";
import { Alert, Card, Empty, Loading, PageHeader, StatusPill, Table, fmtDate, fmtNumber } from "@/components/portal/portal-ui";

/** A council case: what the office issued, and what the doctor answered. */
type CaseRow = {
  id: string;
  licenseNumber: string;
  status: string;
  recommendation: string | null;
  noticeText: string | null;
  responseText: string | null;
  decisionNote: string | null;
  createdAt: string;
  updatedAt: string;
};

/**
 * Case records are a STEP_UP permission, so this page asks for a one-time code before it reads anything. The code
 * dialog opens only when the reader asks for it: an automatic fetch must not throw a modal over a page nobody clicked.
 */
export function CouncilCasesPanel() {
  const { t } = useAdminI18n();
  const [rows, setRows] = useState<CaseRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(true);
  const [verifying, setVerifying] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    const r = await portalFetch<{ rows: CaseRow[] }>("council/cases");
    setBusy(false);
    if (r.ok) {
      setRows(r.data.rows);
      setLocked(false);
      return;
    }
    if (r.code === "STEP_UP_REQUIRED") return setLocked(true);
    setError(r.message);
  }, []);
  /* The first fetch fills the view; it runs once per endpoint. */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  return (
    <section>
      <PageHeader title={t("portal.page.councilCases")} description={t("portal.cases.body")} />

      <Alert message={error} />

      {busy ? (
        <Loading />
      ) : error ? null : locked ? (
        <Card>
          <div className="portal-gate">
            <span className="portal-gate-icon" aria-hidden="true">
              <Lock size={18} />
            </span>
            <p className="portal-gate-title">{t("portal.data.locked")}</p>
            <p className="portal-gate-body">{t("portal.data.lockedBody")}</p>
            <button type="button" className="portal-button" onClick={() => setVerifying(true)}>
              {t("portal.data.verify")}
            </button>
          </div>
        </Card>
      ) : (
        <Card actions={<span className="portal-count">{fmtNumber(rows?.length ?? 0)}</span>}>
          {(rows?.length ?? 0) === 0 ? (
            <Empty icon={Database} body={t("portal.cases.empty")} />
          ) : (
            <Table
              bare
              head={[
                t("portal.registry.license"),
                t("portal.common.status"),
                t("portal.cases.colRecommendation"),
                t("portal.cases.colNotice"),
                t("portal.cases.colResponse"),
                t("portal.cases.colDecision"),
                t("portal.cases.colUpdated"),
              ]}
            >
              {rows?.map((row) => (
                <tr key={row.id}>
                  <td className="portal-cell-strong portal-mono">{row.licenseNumber}</td>
                  <td>
                    <StatusPill status={row.status} />
                  </td>
                  <td>{row.recommendation ?? <span className="portal-cell-sub">—</span>}</td>
                  <td className="portal-cell-quote">{row.noticeText ?? <span className="portal-cell-sub">—</span>}</td>
                  <td className="portal-cell-quote">{row.responseText ?? <span className="portal-cell-sub">—</span>}</td>
                  <td className="portal-cell-quote">{row.decisionNote ?? <span className="portal-cell-sub">—</span>}</td>
                  <td className="portal-cell-sub">{fmtDate(row.updatedAt)}</td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      )}

      <PortalStepUpDialog
        open={verifying}
        onClose={() => setVerifying(false)}
        onVerified={() => {
          setVerifying(false);
          void load();
        }}
      />
    </section>
  );
}
