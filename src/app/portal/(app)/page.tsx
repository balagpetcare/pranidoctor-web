"use client";

import { AlertTriangle, ArrowUpRight, FileCheck, LayoutDashboard, Package, RefreshCw, ShieldCheck, Ticket, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { getPortalNavGroups } from "@/components/admin-ui/portal-nav";
import { usePortalMe } from "@/components/portal/PortalShell";
import { Alert, Card, PageHeader, Stat, fmtNumber } from "@/components/portal/portal-ui";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import { portalFetch } from "@/lib/portal/api";

type Figure = Omit<StatSpec, "value"> & { value: string };

type StatSpec = {
  key: string;
  labelKey: AdminMessageKey;
  noteKey: AdminMessageKey;
  icon: LucideIcon;
  endpoint: string;
  read: (data: unknown) => number | null;
};

const ORG_TYPE_KEY = {
  MEDICINE_COMPANY: "portal.org.medicine",
  SEMEN_COMPANY: "portal.org.semen",
  REGULATOR: "portal.org.regulator",
  GOVT_AUTHORITY: "portal.org.authority",
} as const satisfies Record<string, AdminMessageKey>;

const SURVEILLANCE_YEAR = `${new Date().getFullYear()}-01-01`;

/** A list length, whether the endpoint answers with rows, a paginated `{ rows }`, or one array per group. */
function countRows(value: unknown): number | null {
  if (Array.isArray(value)) return value.length;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.rows)) return record.rows.length;
    // A grouped payload (`{ brands, vaccines, deworms }`) counts as one figure: the rows the page would list.
    const lists = Object.values(record).filter(Array.isArray);
    if (lists.length > 0) return lists.reduce((sum, list) => sum + list.length, 0);
  }
  return null;
}

/** One field of a record the endpoint returned, as a count. */
const field = (path: readonly string[]) => (data: unknown): number | null => {
  let node: unknown = data;
  for (const step of path) {
    if (!node || typeof node !== "object") return null;
    node = (node as Record<string, unknown>)[step];
  }
  return typeof node === "number" ? node : null;
};

/**
 * The numbers this workspace can actually prove. Every figure is a field or row count of an endpoint the portal
 * already reads, so nothing here is illustrative: a source that fails shows the no-data marker, never a placeholder.
 */
const FIGURES: Record<string, StatSpec[]> = {
  MEDICINE_COMPANY: [
    {
      key: "catalogue",
      labelKey: "portal.dash.catalogue",
      noteKey: "portal.dash.catalogueNote",
      icon: Package,
      endpoint: "medicine/products",
      read: countRows,
    },
    {
      key: "reports",
      labelKey: "portal.dash.reports",
      noteKey: "portal.dash.reportsNote",
      icon: FileCheck,
      endpoint: "medicine/reports",
      read: countRows,
    },
  ],
  SEMEN_COMPANY: [
    {
      key: "bulls",
      labelKey: "portal.dash.bulls",
      noteKey: "portal.dash.bullsNote",
      icon: Users,
      endpoint: "semen/dashboard",
      read: field(["bulls", "pending"]),
    },
    {
      key: "alerts",
      labelKey: "portal.dash.alerts",
      noteKey: "portal.dash.alertsNote",
      icon: AlertTriangle,
      endpoint: "semen/dashboard",
      read: field(["alerts", "open"]),
    },
    {
      key: "requests",
      labelKey: "portal.dash.requests",
      noteKey: "portal.dash.requestsNote",
      icon: Ticket,
      endpoint: "semen/dashboard",
      read: field(["pendingIssues"]),
    },
  ],
  // Cases are behind a step-up check, so the home page counts only the register it can read without one.
  REGULATOR: [
    {
      key: "registry",
      labelKey: "portal.dash.registry",
      noteKey: "portal.dash.registryNote",
      icon: Users,
      endpoint: "council/registry",
      read: countRows,
    },
  ],
  GOVT_AUTHORITY: [
    {
      key: "surveillance",
      labelKey: "portal.dash.surveillance",
      noteKey: "portal.dash.surveillanceNote",
      icon: ShieldCheck,
      endpoint: `authority/disease-surveillance?from=${SURVEILLANCE_YEAR}&to=${new Date().toISOString().slice(0, 10)}&certainty=CONFIRMED`,
      read: countRows,
    },
  ],
};

export default function PortalHomePage() {
  const me = usePortalMe();
  const { t } = useAdminI18n();
  // One entry per endpoint, so three figures that read the same dashboard cost one request.
  const [sources, setSources] = useState<Record<string, unknown>>({});
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const specs = useMemo(() => (me ? (FIGURES[me.organization.type] ?? []) : []), [me]);
  const modules = useMemo(
    () => (me ? getPortalNavGroups(me.organization.type, t, me.permissions) : []),
    [me, t],
  );

  const load = useCallback(async () => {
    const endpoints = [...new Set(specs.map((spec) => spec.endpoint))];
    if (endpoints.length === 0) return;
    setFailed(false);
    const results = await Promise.all(
      endpoints.map(async (endpoint) => [endpoint, await portalFetch<unknown>(endpoint)] as const),
    );
    const next: Record<string, unknown> = {};
    let hadFailure = false;
    for (const [endpoint, result] of results) {
      if (result.ok) next[endpoint] = result.data;
      else hadFailure = true;
    }
    setSources(next);
    setFailed(hadFailure);
    setLoaded(true);
  }, [specs]);
  /* The first fetch fills the view; it runs once per endpoint. */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (!me) return null;

  const figures: Figure[] = specs
    .filter((spec) => sources[spec.endpoint] !== undefined)
    .map((spec) => {
      const rows = spec.read(sources[spec.endpoint]);
      return { ...spec, value: typeof rows === "number" ? fmtNumber(rows) : t("portal.dash.noData") };
    });
  const tileValue = (spec: StatSpec) =>
    figures.find((figure) => figure.key === spec.key)?.value ?? (loaded ? t("portal.dash.noData") : t("portal.common.loading"));

  return (
    <section>
      <PageHeader
        eyebrow={`${t(ORG_TYPE_KEY[me.organization.type])} · ${me.orgRole}`}
        title={me.organization.nameEn}
        description={t("portal.dash.subtitle")}
        actions={
          <button type="button" className="portal-button portal-button-secondary" onClick={() => void load()}>
            <RefreshCw size={15} aria-hidden="true" />
            {t("portal.common.refresh")}
          </button>
        }
      />

      {failed ? <Alert message={t("portal.dash.sourcesUnavailable")} tone="warn" /> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {specs.map((spec) => (
          <Stat
            key={spec.key}
            icon={spec.icon}
            label={t(spec.labelKey)}
            value={tileValue(spec)}
            hint={t(spec.noteKey)}
          />
        ))}
      </div>

      <div className="mt-6">
        <Card title={t("portal.dash.modules")} subtitle={t("portal.dash.modulesNote")}>
          <div className="portal-module-grid">
            {modules.flatMap((group) =>
              group.children.map((item) => {
                const Icon = item.icon ?? LayoutDashboard;
                return (
                  <Link key={item.href} href={item.href} className="portal-module">
                    <span className="portal-module-icon" aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    <span className="portal-module-body">
                      <span className="portal-module-title">{item.titleEn}</span>
                      <span className="portal-module-sub">{group.labelEn}</span>
                    </span>
                    <ArrowUpRight size={14} aria-hidden="true" className="portal-module-arrow" />
                  </Link>
                );
              }),
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}
