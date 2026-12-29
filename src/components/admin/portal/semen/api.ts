/**
 * Typed client for the super-admin semen control plane (`/api/admin/semen-portal/**`).
 *
 * Query strings are built with `URLSearchParams` and empty values are dropped, so a filter that is not set never
 * reaches the backend as the string "undefined".
 */
import type {
  AggregateUsageRow,
  AlertRow,
  BullControlState,
  BullControlView,
  ChangeRow,
  LedgerRow,
  LiveUsageRow,
  MemberRow,
  StockRow,
} from "@/lib/portal/semen-api";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { stepUpHeaders } from "@/lib/admin/admin-stepup";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import type { AdminLang } from "@/lib/admin-i18n/messages";

import { adminGet, adminPost } from "../api";

const base = "semen-portal";

async function patch<T>(path: string, body: unknown): Promise<T> {
  return readAdminJson<T>(
    await adminFetch(`/api/admin/${path}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", ...stepUpHeaders() },
      body: JSON.stringify(body),
    }),
  );
}

const qs = (params: Record<string, string | number | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const suffix = search.toString();
  return suffix ? `?${suffix}` : "";
};

export type CompanyRow = {
  organizationId: string;
  nameBn: string;
  nameEn: string;
  status: string;
  providerId: string | null;
  providerName: string | null;
  providerLinked: boolean;
  maxMembers: number;
  activeMembers: number;
  permissionCeiling: string[];
  disabledModules: string[];
};

export type QueueChange = ChangeRow & { organizationId: string; organizationNameEn: string };

export type QueueCreated = {
  bulls: { bullId: string; code: string; name: string | null; providerId: string; providerName: string; createdAt: string }[];
  batches: { batchId: string; batchNo: string; providerId: string; providerName: string; createdAt: string }[];
};

export type Queue = { changes: { items: QueueChange[]; total: number }; created: QueueCreated };

export type Overview = {
  organizationId: string;
  nameBn: string;
  nameEn: string;
  status: string;
  type: string;
  providerId: string | null;
  providerName: string | null;
  maxMembers: number;
  activeMembers: number;
  permissionCeiling: string[];
  moduleFlags: { module: string; enabled: boolean }[];
  counts: {
    bulls: number;
    bullsPending: number;
    batches: number;
    batchesPending: number;
    centralStraws: number;
    linksActive: number;
    linksInvited: number;
    issuesInTransit: number;
    openAlerts: number;
    pendingChanges: number;
  };
  allPermissions: readonly string[];
};

export type StockView = {
  stock: { items: StockRow[]; totalStraws: number };
  ledger: { items: LedgerRow[]; total: number; page: number; pageSize: number };
};

export type LinkRow = {
  linkId: string;
  status: string;
  internalCode: string | null;
  technicianName: string | null;
  upazila: string | null;
  district: string | null;
  technicianStatus: string;
  invitedAt: string;
  acceptedAt: string | null;
  endedAt: string | null;
  endReason: string | null;
  issueCount: number;
};

export type MembersView = {
  members: MemberRow[];
  invites: { inviteId: string; email: string; orgRole: string; preset: string | null; expiresAt: string }[];
  maxMembers: number;
  activeCount: number;
  permissionCeiling: string[];
  presets: { key: string; labelBn: string; labelEn: string; permissions: readonly string[] }[];
  permissions: readonly string[];
};

export type AuditPage = {
  items: {
    id: string;
    actorUserId: string;
    actorRole: string;
    action: string;
    targetType: string;
    targetId: string | null;
    reason: string | null;
    createdAt: string;
  }[];
  total: number;
  page: number;
  pageSize: number;
};

export type AlertPage = {
  items: AlertRow[];
  openCount: number;
  total: number;
  sweep: unknown;
  isolation: { crossTenantProbes7d: number; lastProbeAt: string | null };
};
export type LiveUsagePage = { rows: LiveUsageRow[]; total: number; truncated: boolean; from: string; to: string };
export type AggregateUsagePage = { rows: AggregateUsageRow[]; total: number | null; month: string | null };
export type StockResult = {
  movementId: string;
  organizationId: string;
  batchId: string;
  type: string;
  quantityDelta: number;
  balanceAfter: number;
  replayed: boolean;
};

export const semenAdminApi = {
  companies: () => adminGet<{ items: CompanyRow[] }>(`${base}/organizations`),
  queue: (organizationId?: string) => adminGet<Queue>(`${base}/queue${qs({ organizationId })}`),

  reviewChange: (changeId: string, body: { decision: "APPROVE" | "REJECT"; note?: string }) =>
    adminPost<{ status: string }>(`${base}/changes/${encodeURIComponent(changeId)}/review`, body),
  decideBull: (bullId: string, body: { decision: "APPROVE" | "REJECT" | "RETIRE"; reason?: string }) =>
    adminPost<{ status: string }>(`${base}/bulls/${encodeURIComponent(bullId)}/decision`, body),
  decideBatch: (batchId: string, body: { decision: "APPROVE" | "REJECT" | "WITHDRAW"; reason?: string }) =>
    adminPost<{ status: string }>(`semen/batches/${encodeURIComponent(batchId)}/decision`, body),

  overview: (organizationId: string) => adminGet<Overview>(`${base}/organizations/${encodeURIComponent(organizationId)}`),
  updateConfig: (
    organizationId: string,
    body: { maxMembers?: number; permissionCeiling?: string[]; moduleFlags?: Record<string, boolean>; reason?: string },
  ) => patch<{ organizationId: string }>(`${base}/organizations/${encodeURIComponent(organizationId)}/config`, body),

  stock: (organizationId: string) => adminGet<StockView>(`${base}/organizations/${encodeURIComponent(organizationId)}/stock`),

  /** The per-bull control register: the same row the company portal renders, read through the admin plane. */
  bullsControl: (organizationId: string, params: { q?: string; state?: BullControlState } = {}) =>
    adminGet<BullControlView>(`${base}/organizations/${encodeURIComponent(organizationId)}/bulls/control${qs(params)}`),
  bullControl: (organizationId: string, bullId: string) =>
    adminGet<BullControlView>(
      `${base}/organizations/${encodeURIComponent(organizationId)}/bulls/${encodeURIComponent(bullId)}/control`,
    ),
  ledger: (organizationId: string, params: { batchId?: string; page?: number } = {}) =>
    adminGet<StockView["ledger"]>(`${base}/organizations/${encodeURIComponent(organizationId)}/ledger${qs(params)}`),
  correctStock: (
    organizationId: string,
    body: { batchId: string; straws: number; direction: "IN" | "OUT"; reason: string; idempotencyKey: string },
  ) => adminPost<StockResult>(`${base}/organizations/${encodeURIComponent(organizationId)}/stock/correction`, body),

  links: (organizationId: string, status?: string) =>
    adminGet<{ items: LinkRow[] }>(`${base}/organizations/${encodeURIComponent(organizationId)}/links${qs({ status })}`),
  endLink: (linkId: string, reason: string) =>
    adminPost<{ linkId: string }>(`${base}/links/${encodeURIComponent(linkId)}/end`, { reason }),

  usage: (organizationId: string, params: { from?: string; to?: string } = {}) =>
    adminGet<LiveUsagePage>(`${base}/organizations/${encodeURIComponent(organizationId)}/usage${qs(params)}`),
  aggregates: (organizationId: string, month?: string) =>
    adminGet<AggregateUsagePage>(`${base}/organizations/${encodeURIComponent(organizationId)}/aggregates${qs({ month })}`),

  alerts: (organizationId: string, state?: string) =>
    adminGet<AlertPage>(`${base}/organizations/${encodeURIComponent(organizationId)}/alerts${qs({ state })}`),
  members: (organizationId: string) =>
    adminGet<MembersView>(`${base}/organizations/${encodeURIComponent(organizationId)}/members`),
  audit: (organizationId: string, page?: number) =>
    adminGet<AuditPage>(`${base}/organizations/${encodeURIComponent(organizationId)}/audit${qs({ page })}`),
};

/** Idempotency keys are generated per click so a double submit replays instead of double-posting. */
export const adminIdempotencyKey = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

/** Date + time in the active admin language; both digit systems match `useAdminI18n().n`. */
export const fmt = (iso: string | null | undefined, lang: AdminLang = "bn"): string =>
  iso
    ? new Date(iso).toLocaleString(lang === "en" ? "en-GB" : "bn-BD", { dateStyle: "medium", timeStyle: "short" })
    : "—";

export const num = (value: number | null | undefined, lang: AdminLang = "bn"): string =>
  typeof value === "number" ? value.toLocaleString(lang === "en" ? "en-US" : "bn-BD") : "—";
