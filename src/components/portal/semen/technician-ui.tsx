"use client";

/**
 * Pieces shared by the four field-team screens: the register, the workspace, the bull matrix and the request lane.
 *
 * Only presentation lives here. Every number arrives computed from the backend so the register, the workspace and
 * the matrix cannot disagree about how many straws a technician holds or how long they have been quiet.
 */
import Link from "next/link";

import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { AdminMessageKey } from "@/lib/admin-i18n/messages";
import type { TechnicianRisk } from "@/lib/portal/semen-api";
import { cn } from "@/lib/cn";

/** A risk code is data from the server; this is the only place it becomes a colour and a word. */
const RISK: Record<TechnicianRisk, { tone: string; key: AdminMessageKey }> = {
  EMPTY: { tone: "portal-pill-danger", key: "portal.semen.tech.riskEmpty" },
  LOW: { tone: "portal-pill-warn", key: "portal.semen.tech.riskLow" },
  EXPIRING: { tone: "portal-pill-warn", key: "portal.semen.tech.riskExpiring" },
  DISPUTE: { tone: "portal-pill-danger", key: "portal.semen.tech.riskDispute" },
  IN_TRANSIT: { tone: "portal-pill-info", key: "portal.semen.tech.riskTransit" },
  IDLE: { tone: "portal-pill-neutral", key: "portal.semen.tech.riskIdle" },
};

/** Server order is already worst-first, so the chips render in the order they arrive. */
export function RiskChips({ risks }: Readonly<{ risks: TechnicianRisk[] }>) {
  const { t } = useAdminI18n();
  if (risks.length === 0) {
    return <span className="portal-pill portal-pill-ok">{t("portal.semen.tech.riskNone")}</span>;
  }
  return (
    <span className="portal-action-row">
      {risks.map((risk) => (
        <span key={risk} className={cn("portal-pill", RISK[risk].tone)}>
          {t(RISK[risk].key)}
        </span>
      ))}
    </span>
  );
}

const DAY_MS = 86_400_000;

/** Whole days since an instant, or `null` when the instant is unknown. */
export const daysSince = (iso: string | null): number | null =>
  iso === null ? null : Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / DAY_MS));

/** "3 days ago" / "today" — the register reads as elapsed time, not as a wall of timestamps. */
export function Since({ iso }: Readonly<{ iso: string | null }>) {
  const { t } = useAdminI18n();
  const days = daysSince(iso);
  if (days === null) return <span className="portal-cell-sub">{t("portal.semen.tech.never")}</span>;
  if (days === 0) return <>{t("portal.semen.tech.today")}</>;
  return <>{t("portal.semen.tech.daysAgo", { days })}</>;
}

/** Area as one line: union, upazila, district — whichever the profile actually carries. */
export const areaLine = (row: { unionOrArea: string | null; upazila: string | null; district: string | null }): string =>
  [row.unionOrArea, row.upazila, row.district].filter((part): part is string => Boolean(part)).join(", ");

export function TechnicianLink({
  linkId,
  name,
  code,
}: Readonly<{ linkId: string; name: string | null; code: string | null }>) {
  const { t } = useAdminI18n();
  return (
    <Link className="portal-link portal-cell-strong" href={`/portal/semen/technicians/${encodeURIComponent(linkId)}`}>
      {name ?? code ?? t("portal.semen.tech.unnamed")}
    </Link>
  );
}
