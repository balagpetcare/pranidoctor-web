"use client";

import { Package } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { portalFetch, post } from "@/lib/portal/api";

import { Alert, Card, Empty, Loading, PageHeader, StatusPill, fmtDate, fmtNumber } from "./portal-ui";

type Product = {
  id: string;
  code?: string;
  brandCode?: string;
  brandNameEn?: string;
  verification?: string;
  submittedAt?: string | null;
  vetReviewedAt?: string | null;
  rejectionReason?: string | null;
};
type Catalog = { brands?: Product[]; vaccines?: Product[]; deworms?: Product[] };

export function MedicineProductsPanel() {
  const { t } = useAdminI18n();
  const [data, setData] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    const r = await portalFetch<Catalog>("medicine/products");
    setBusy(false);
    if (r.ok) {
      setData(r.data);
      setError(null);
    } else setError(r.message);
  }, []);
  /* The first fetch fills the view; it runs once per endpoint. */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function submit(type: string, id: string) {
    setBusy(true);
    const r = await post("medicine/products/review", { type, id });
    setBusy(false);
    if (r.ok) {
      setSent(true);
      void load();
    } else setError(r.message);
  }

  const groups: [AdminMessageKey, "BRAND" | "VACCINE" | "DEWORM", Product[]][] = [
    ["portal.products.brands", "BRAND", data?.brands ?? []],
    ["portal.products.vaccines", "VACCINE", data?.vaccines ?? []],
    ["portal.products.deworms", "DEWORM", data?.deworms ?? []],
  ];

  return (
    <section>
      <PageHeader
        title={t("portal.products.title")}
        description={t("portal.products.body")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={() => void load()} disabled={busy}>
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />
      {sent ? (
        <p role="status" className="portal-alert portal-alert-ok">
          {t("portal.products.submitted")}
        </p>
      ) : null}

      {data === null ? (
        error ? null : <Loading />
      ) : groups.every(([, , rows]) => rows.length === 0) ? (
        <Card title={t("portal.products.title")}>
          <Empty icon={Package} body={t("portal.products.empty")} />
        </Card>
      ) : (
        <div className="portal-stack">
          {groups.map(([labelKey, type, rows]) => (
            <Card
              key={type}
              title={t(labelKey)}
              actions={<span className="portal-count">{fmtNumber(rows.length)}</span>}
            >
              {rows.length === 0 ? (
                <Empty icon={Package} body={t("portal.products.empty")} />
              ) : (
                <div className="portal-table-scroll">
                  <table className="portal-table">
                    <thead>
                      <tr>
                        <th scope="col">{t("portal.products.colProduct")}</th>
                        <th scope="col">{t("portal.common.status")}</th>
                        <th scope="col">{t("portal.products.colSubmitted")}</th>
                        <th scope="col" className="portal-cell-actions">
                          {t("portal.products.colAction")}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((p) => (
                        <tr key={p.id}>
                          <td className="portal-cell-strong">
                            {p.brandNameEn ?? p.brandCode ?? p.code ?? p.id}
                            {p.rejectionReason ? <span className="portal-cell-sub">{p.rejectionReason}</span> : null}
                          </td>
                          <td>
                            <StatusPill status={p.verification ?? "PENDING"} />
                          </td>
                          <td className="portal-cell-sub">{fmtDate(p.submittedAt)}</td>
                          <td className="portal-cell-actions">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void submit(type, p.id)}
                              className="portal-button portal-button-secondary portal-button-sm"
                            >
                              {t("portal.products.submit")}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
