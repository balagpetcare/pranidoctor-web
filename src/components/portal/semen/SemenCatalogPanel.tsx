"use client";

import { LibraryBig } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { portalFetch } from "@/lib/portal/api";

import { Alert, Card, Empty, Loading, PageHeader, StatusPill, fmtDate, fmtNumber } from "@/components/portal/portal-ui";

type CatalogBull = {
  id: string;
  code: string;
  name: string | null;
  breedId: string | null;
  birthDate: string | null;
  status: string;
  verifiedAt: string | null;
};

type CatalogBatch = {
  id: string;
  batchNo: string;
  bullId: string | null;
  producedOn: string | null;
  expiresOn: string | null;
  strawsTotal: number;
  motilityPostThaw: number | null;
  status: string;
  origin: string;
};

type Catalog = { bulls: CatalogBull[]; batches: CatalogBatch[] };

/** The company's own reference list: every bull and batch it holds, read-only, in one place. */
export function SemenCatalogPanel() {
  const { t } = useAdminI18n();
  const [data, setData] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    portalFetch<Catalog>("semen/catalog").then((r) => {
      if (!alive) return;
      if (r.ok) {
        setData(r.data);
        setError(null);
      } else {
        setError(r.message);
      }
    });
    return () => {
      alive = false;
    };
  }, [attempt]);

  const bullCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const bull of data?.bulls ?? []) map.set(bull.id, bull.code);
    return map;
  }, [data]);

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupProduction")}
        title={t("portal.page.semenCatalog")}
        description={t("portal.semen.catalog.body")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={reload}>
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />

      {data === null ? (
        error ? null : <Loading />
      ) : (
        <div className="portal-stack">
          <Card
            title={t("portal.semen.bulls.title")}
            actions={<span className="portal-count">{fmtNumber(data.bulls.length)}</span>}
          >
            {data.bulls.length === 0 ? (
              <Empty icon={LibraryBig} body={t("portal.semen.catalog.emptyBulls")} />
            ) : (
              <div className="portal-table-scroll">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th scope="col">{t("portal.semen.bulls.colCode")}</th>
                      <th scope="col">{t("portal.semen.bulls.colName")}</th>
                      <th scope="col">{t("portal.bulls.prog.colBirth")}</th>
                      <th scope="col">{t("portal.common.status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bulls.map((bull) => (
                      <tr key={bull.id}>
                        <td className="portal-cell-strong">{bull.code}</td>
                        <td>{bull.name ?? "â€”"}</td>
                        <td className="portal-cell-sub">{fmtDate(bull.birthDate)}</td>
                        <td>
                          <StatusPill status={bull.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card
            title={t("portal.semen.batches.title")}
            actions={<span className="portal-count">{fmtNumber(data.batches.length)}</span>}
          >
            {data.batches.length === 0 ? (
              <Empty icon={LibraryBig} body={t("portal.semen.catalog.emptyBatches")} />
            ) : (
              <div className="portal-table-scroll">
                <table className="portal-table">
                  <thead>
                    <tr>
                      <th scope="col">{t("portal.semen.batches.colBatch")}</th>
                      <th scope="col">{t("portal.semen.batches.colBull")}</th>
                      <th scope="col">{t("portal.semen.batches.colProduced")}</th>
                      <th scope="col">{t("portal.semen.batches.colExpires")}</th>
                      <th scope="col">{t("portal.semen.batches.colStraws")}</th>
                      <th scope="col">{t("portal.common.status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.batches.map((batch) => (
                      <tr key={batch.id}>
                        <td className="portal-cell-strong">{batch.batchNo}</td>
                        <td>{batch.bullId ? bullCode.get(batch.bullId) ?? t("portal.semen.batches.notLinked") : t("portal.semen.batches.noBull")}</td>
                        <td className="portal-cell-sub">{fmtDate(batch.producedOn)}</td>
                        <td className="portal-cell-sub">{fmtDate(batch.expiresOn)}</td>
                        <td className="portal-cell-num">{fmtNumber(batch.strawsTotal)}</td>
                        <td>
                          <StatusPill status={batch.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </section>
  );
}
