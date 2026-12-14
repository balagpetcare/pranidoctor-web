import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

/** GET `/api/admin/...` and return the unwrapped `data`. */
export async function adminGet<T>(path: string): Promise<T> {
  return readAdminJson<T>(await adminFetch(`/api/admin/${path}`));
}

/** POST JSON to `/api/admin/...` and return the unwrapped `data`. */
export async function adminPost<T>(path: string, body: unknown): Promise<T> {
  return readAdminJson<T>(
    await adminFetch(`/api/admin/${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

export const fmt = (iso: string | null | undefined): string =>
  iso ? new Date(iso).toLocaleString("bn-BD", { dateStyle: "medium", timeStyle: "short" }) : "—";
