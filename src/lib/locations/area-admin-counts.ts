import { serverInternalJson } from "@/lib/server-internal";

export type AreaCounts = {
  total: number;
  active: number;
  inactive: number;
  byType: Record<"DIVISION" | "DISTRICT" | "UPAZILA" | "UNION" | "VILLAGE" | "SERVICE_AREA", number>;
};

type AreaListResponse = { areas: unknown[]; meta: { total: number } };

async function countAreas(query: Record<string, string>): Promise<number> {
  const q = new URLSearchParams({ limit: "1", offset: "0", ...query });
  const res = await serverInternalJson<AreaListResponse>(`/api/admin/areas?${q}`);
  if (!res.ok) throw new Error(`Area count failed (${res.status})`);
  return res.data.meta.total;
}

/** Area-table totals for the locations dashboard (null when the backend is unreachable). */
export async function getAreaCounts(): Promise<AreaCounts | null> {
  try {
    const types = ["DIVISION", "DISTRICT", "UPAZILA", "UNION", "VILLAGE", "SERVICE_AREA"] as const;
    const [total, active, inactive, ...perType] = await Promise.all([
      countAreas({}),
      countAreas({ isActive: "true" }),
      countAreas({ isActive: "false" }),
      ...types.map((t) => countAreas({ type: t })),
    ]);
    const byType = Object.fromEntries(types.map((t, i) => [t, perType[i] ?? 0])) as AreaCounts["byType"];
    return { total, active, inactive, byType };
  } catch {
    return null;
  }
}
