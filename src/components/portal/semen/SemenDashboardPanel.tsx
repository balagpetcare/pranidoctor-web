"use client";

import { Activity, AlertTriangle, Beaker, ClipboardList, FileCheck, FlaskConical, Package, RefreshCw, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import { semenApi, type DashboardView } from "@/lib/portal/semen-api";

import { Alert, Loading, Notice, PageHeader, Stat, fmtNumber } from "@/components/portal/portal-ui";

/** Everything the company needs at a glance: stock, field team, usage, and what is waiting on someone else. */
export function SemenDashboardPanel() {
  const { t, lang } = useAdminI18n();
  const [data, setData] = useState<DashboardView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    semenApi.dashboard().then((r) => {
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

  if (!data) return error ? <Alert message={error} /> : <Loading />;

  return (
    <section>
      <PageHeader
        eyebrow={t("portal.nav.groupProduction")}
        title={lang === "bn" ? data.organization.nameBn : data.organization.nameEn}
        description={t("portal.semen.dash.subtitle")}
        actions={
          <button type="button" onClick={reload} className="portal-button portal-button-secondary">
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      <Alert message={error} />

      {data.moduleBlocked.length > 0 ? (
        <Notice message={t("portal.semen.dash.blocked", { list: data.moduleBlocked.join(", ").toLowerCase() })} />
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={Package}
          label={t("portal.semen.dash.stock")}
          value={fmtNumber(data.stock.totalStraws)}
          hint={t("portal.semen.dash.stockHint", { count: data.stock.batchesWithStock })}
        />
        <Stat
          icon={Activity}
          label={t("portal.semen.dash.usage")}
          value={fmtNumber(data.usage.last30Days)}
          hint={t("portal.semen.dash.usageHint")}
        />
        <Stat
          icon={Users}
          label={t("portal.semen.dash.technicians")}
          value={data.technicians.active}
          hint={t("portal.semen.dash.techniciansHint", { count: data.technicians.invited })}
        />
        <Stat
          icon={AlertTriangle}
          label={t("portal.semen.dash.alerts")}
          value={data.alerts.open}
          hint={t("portal.semen.dash.alertsHint")}
        />
        <Stat
          icon={Beaker}
          label={t("portal.semen.dash.bulls")}
          value={data.bulls.total}
          hint={t("portal.semen.dash.bullsHint", { approved: data.bulls.approved, pending: data.bulls.pending })}
        />
        <Stat
          icon={FlaskConical}
          label={t("portal.semen.dash.batches")}
          value={data.batches.total}
          hint={t("portal.semen.dash.batchesHint", { approved: data.batches.approved, soon: data.batches.expiringSoon })}
        />
        <Stat
          icon={ClipboardList}
          label={t("portal.semen.dash.changes")}
          value={data.pendingChanges}
          hint={t("portal.semen.dash.changesHint")}
        />
        <Stat
          icon={FileCheck}
          label={t("portal.semen.dash.issues")}
          value={data.pendingIssues}
          hint={t("portal.semen.dash.issuesHint")}
        />
      </div>
    </section>
  );
}
