import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import type { AdminAreaBulkResult, AdminAreaRow } from "@/types/admin-areas";

export type AreaListQuery = {
  q?: string;
  type?: string;
  isActive?: string;
  parentId?: string;
  scopeId?: string;
  limit: number;
  offset: number;
};

export async function fetchAreaPage(query: AreaListQuery): Promise<{ areas: AdminAreaRow[]; total: number }> {
  const params = new URLSearchParams();
  params.set("limit", String(query.limit));
  params.set("offset", String(query.offset));
  if (query.q?.trim()) params.set("q", query.q.trim());
  if (query.type) params.set("type", query.type);
  if (query.isActive === "true" || query.isActive === "false") params.set("isActive", query.isActive);
  if (query.parentId) params.set("parentId", query.parentId);
  if (query.scopeId) params.set("scopeId", query.scopeId);

  const data = await readAdminJson<{ areas: AdminAreaRow[]; meta: { total: number } }>(
    await adminFetch(`/api/admin/areas?${params.toString()}`),
  );
  return { areas: data.areas, total: data.meta.total };
}

/** Direct children of `parentId` (or root areas when null) — for cascading selects. */
export async function fetchChildAreas(parentId: string | null, type?: string): Promise<AdminAreaRow[]> {
  const params = new URLSearchParams({ limit: "500", offset: "0" });
  params.set("parentId", parentId ?? "__root__");
  if (type) params.set("type", type);
  const data = await readAdminJson<{ areas: AdminAreaRow[] }>(
    await adminFetch(`/api/admin/areas?${params.toString()}`),
  );
  return data.areas;
}

export type AreaBulkRequest = {
  ids?: string[];
  scopeId?: string;
  includeSelf?: boolean;
  types?: string[];
  patch: { isActive?: boolean; sortOrder?: number };
  activateAncestors?: boolean;
  dryRun?: boolean;
};

export async function postAreaBulk(body: AreaBulkRequest): Promise<AdminAreaBulkResult> {
  return readAdminJson<AdminAreaBulkResult>(
    await adminFetch("/api/admin/areas/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

export const bnNumber = (n: number): string => new Intl.NumberFormat("bn-BD").format(n);
