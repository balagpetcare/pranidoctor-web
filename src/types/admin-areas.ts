import type { AreaType } from "@/lib/domain/area-type-constants";

export type AdminAreaParentSummary = {
  id: string;
  name: string;
  nameBn: string | null;
  slug: string;
  type: AreaType;
  isActive: boolean;
};

/** Shape returned by `/api/admin/areas` list and single-area GET. */
export type AdminAreaRow = {
  id: string;
  name: string;
  nameBn: string | null;
  slug: string;
  code: string | null;
  type: AreaType;
  parentId: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  metadataJson?: unknown;
  parent: AdminAreaParentSummary | null;
  _count: { children: number };
};

export type AdminAreaAncestor = {
  id: string;
  name: string;
  nameBn: string | null;
  type: AreaType;
  isActive: boolean;
};

/** `GET /api/admin/areas/:id` — area plus its chain and subtree summary. */
export type AdminAreaDetail = {
  area: AdminAreaRow;
  ancestors: AdminAreaAncestor[];
  descendants: {
    total: number;
    active: number;
    byType: Partial<Record<AreaType, number>>;
  };
};

export type AdminAreaBulkResult = {
  dryRun: boolean;
  matched: number;
  willChange: number;
  ancestorsToActivate: number;
  byType: Record<string, number>;
  changingByType: Record<string, number>;
  updated?: number;
};
