"use client";

/** Typed client for the provider register (`/api/admin/semen-portal/providers`). Mirrors `semen-provider-overview.service.ts`. */
import { adminGet } from "@/components/admin/portal/api";

import type { BullStockState } from "./breeding-bulls-api";

export type ProviderOverviewRow = {
  id: string;
  slug: string;
  name: string;
  nameBn: string | null;
  logoFileId: string | null;
  isActive: boolean;
  verificationStatus: string;
  bulls: { total: number; approved: number };
  batches: { total: number; approved: number; pending: number };
  templates: { total: number; live: number };
  central: number;
  inField: number;
  expiring: number;
  used30d: number;
  services30d: number;
  state: BullStockState;
  activeTechnicians: number;
  openAlerts: number;
  organization: { id: string; nameEn: string; nameBn: string; status: string } | null;
};

export type ProviderDetail = {
  provider: ProviderOverviewRow & { description: string | null; descriptionBn: string | null };
  bulls: {
    bullId: string;
    code: string;
    name: string | null;
    nameBn: string | null;
    status: string;
    breedEn: string | null;
    breedBn: string | null;
    batchCount: number;
    central: number;
    inField: number;
    expiring: number;
    used30d: number;
    state: BullStockState;
  }[];
  batches: {
    batchId: string;
    batchNo: string;
    status: string;
    bullCode: string | null;
    producedOn: string | null;
    expiresOn: string | null;
    central: number;
    inField: number;
    expiring: number;
    used30d: number;
  }[];
  technicians: { linkId: string; name: string | null; internalCode: string | null; status: string; onHand: number }[];
  templates: {
    templateId: string;
    internalName: string;
    approvalStatus: string;
    isActive: boolean;
    basePrice: number;
    bullCode: string | null;
  }[];
  movements: {
    id: string;
    type: string;
    batchNo: string;
    quantityDelta: number;
    balanceAfter: number;
    reason: string;
    createdAt: string;
  }[];
};

export const providersApi = {
  overview: () => adminGet<{ providers: ProviderOverviewRow[] }>("semen-portal/providers"),
  detail: (id: string) => adminGet<ProviderDetail>(`semen-portal/providers/${encodeURIComponent(id)}`),
};
