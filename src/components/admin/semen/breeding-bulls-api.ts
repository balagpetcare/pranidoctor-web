"use client";

/**
 * Typed client for the cross-provider breeding-bull register (`/api/admin/semen-portal/bulls`).
 *
 * The listing is the only admin read that is not scoped to one organisation — see `bullRegister` on the backend
 * for why — and it returns the filter options (providers, breeds) in the same payload, so the page never has to
 * fan out to three endpoints to draw one toolbar.
 *
 * Approve/reject is deliberately *not* here: a bull change request is reviewed through the same
 * `semenAdminApi.reviewChange` call the portal admin queue uses, because a second approval path is a second place
 * for the two to disagree about what an approval writes.
 */
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { adminGet } from "@/components/admin/portal/api";

const base = "semen-portal/bulls";

export type BullStockState = "OK" | "EXPIRING" | "EMPTY_IN_FIELD" | "OUT_OF_STOCK";

export const BULL_REGISTER_FILTERS = ["all", "active", "pending", "no_template", "retired"] as const;
export type BullRegisterFilter = (typeof BULL_REGISTER_FILTERS)[number];

export type BullTemplateRef = {
  templateId: string;
  internalName: string;
  productKind: string;
  approvalStatus: string;
  isActive: boolean;
  bookable: boolean;
  pendingReview: boolean;
  effectivePrice: number;
};

export type BreedingBullRow = {
  bullId: string;
  bullCode: string;
  bullName: string | null;
  bullNameBn: string | null;
  bullStatus: string;
  breedName: string | null;
  breedId: string | null;
  semenType: string | null;
  semenProviderId: string;
  providerName: string;
  providerNameBn: string | null;
  templates: BullTemplateRef[];
  central: number;
  inField: number;
  expiringIn30: number;
  used30d: number;
  state: BullStockState;
  listed: boolean;
  bookable: boolean;
  pendingChangeId: string | null;
};

export type BullChangeRow = {
  changeId: string;
  targetType: string;
  targetId: string;
  reviewKind: string;
  reason: string;
  status: string;
  proposed: unknown;
  before: unknown;
  createdAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
  organizationId: string;
  organizationNameEn: string;
};

export type BreedingBullsView = {
  rows: BreedingBullRow[];
  total: number;
  truncated: boolean;
  counts: Record<BullRegisterFilter | "total" | "no_stock", number>;
  providers: Array<{ id: string; name: string; nameBn: string | null; isActive: boolean }>;
  breeds: Array<{ id: string; nameBn: string; nameEn: string }>;
  pending: BullChangeRow[];
};

export type BullReferences = {
  batches: number;
  templates: number;
  serviceRecords: number;
  pendingChanges: number;
};

export type BullRemoval = { mode: "DELETED" | "RETIRED"; references: BullReferences };

export type BullFormOptions = {
  providers: Array<{ id: string; name: string; nameBn: string | null; isActive: boolean }>;
  breeds: Array<{ id: string; nameBn: string; nameEn: string }>;
};

const qs = (params: Record<string, string | undefined>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, value);
  }
  const suffix = search.toString();
  return suffix ? `?${suffix}` : "";
};

export const breedingBullsApi = {
  list: (params: { q?: string; semenProviderId?: string; filter?: BullRegisterFilter }) =>
    adminGet<BreedingBullsView>(`${base}${qs(params)}`),

  options: () => adminGet<BullFormOptions>(`${base}/options`),

  remove: async (bullId: string, reason: string): Promise<BullRemoval> =>
    readAdminJson<BullRemoval>(
      await adminFetch(`/api/admin/${base}/${encodeURIComponent(bullId)}`, {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reason }),
      }),
    ),

  reassignProvider: async (
    bullId: string,
    semenProviderId: string,
    reason: string,
  ): Promise<BullReassignment> =>
    readAdminJson<BullReassignment>(
      await adminFetch(`/api/admin/${base}/${encodeURIComponent(bullId)}/provider`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ semenProviderId, reason }),
      }),
    ),
};

export type BullReassignment = {
  bullId: string;
  semenProviderId: string;
  references: { batches: number; templates: number; serviceRecords: number; pendingChanges: number };
};
