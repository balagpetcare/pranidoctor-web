import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import type { AdminAreaRow } from "@/types/admin-areas";
import type { AdminServiceCategoryOption } from "@/types/admin-doctors";

export async function loadDoctorFormReferences(
  labels: { areas: string; categories: string; invalid: string },
  fetcher: typeof adminFetch = adminFetch,
) {
  async function load<T>(url: string, label: string): Promise<T> {
    try {
      return await readAdminJson<T>(await fetcher(url, { cache: "no-store" }));
    } catch (error) {
      throw new Error(`${label}: ${error instanceof Error ? error.message : "Request failed"}`);
    }
  }
  const [areas, categories] = await Promise.all([
    load<{ areas: AdminAreaRow[] }>("/api/admin/areas?type=DISTRICT&limit=500", labels.areas),
    load<{ categories: AdminServiceCategoryOption[] }>("/api/admin/service-categories", labels.categories),
  ]);
  if (!Array.isArray(areas.areas) || !Array.isArray(categories.categories)) {
    throw new Error(labels.invalid);
  }
  return { areas: areas.areas, categories: categories.categories };
}
