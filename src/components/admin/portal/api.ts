import { adminFetch } from "@/lib/admin/admin-fetch";
import { stepUpHeaders } from "@/lib/admin/admin-stepup";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import type { AdminLang } from "@/lib/admin-i18n/messages";

/**
 * Step-up headers ride along on every admin portal call. They are empty until the operator has confirmed their
 * password for the current ten-minute window, so this costs nothing on the endpoints that do not need it.
 */
const withStepUp = (base: Record<string, string> = {}): Record<string, string> => ({
  ...stepUpHeaders(),
  ...base,
});

/** GET `/api/admin/...` and return the unwrapped `data`. */
export async function adminGet<T>(path: string): Promise<T> {
  return readAdminJson<T>(await adminFetch(`/api/admin/${path}`, { headers: withStepUp() }));
}

/** POST JSON to `/api/admin/...` and return the unwrapped `data`. */
export async function adminPost<T>(path: string, body: unknown): Promise<T> {
  return readAdminJson<T>(
    await adminFetch(`/api/admin/${path}`, {
      method: "POST",
      headers: withStepUp({ "content-type": "application/json" }),
      body: JSON.stringify(body),
    }),
  );
}

/** PATCH JSON to `/api/admin/...` and return the unwrapped `data`. */
export async function adminPatch<T>(path: string, body: unknown): Promise<T> {
  return readAdminJson<T>(
    await adminFetch(`/api/admin/${path}`, {
      method: "PATCH",
      headers: withStepUp({ "content-type": "application/json" }),
      body: JSON.stringify(body),
    }),
  );
}

export { stepUpHeaders, isStepUpRequired, getStepUpToken, setStepUpToken, clearStepUpToken } from "@/lib/admin/admin-stepup";

/**
 * Date + time in the active admin language. Bengali digits in Bengali, Latin digits in English — the same split
 * `useAdminI18n().n` makes for numbers, so a timestamp never reads as half-translated on a converted screen.
 */
export const fmt = (iso: string | null | undefined, lang: AdminLang = "bn"): string =>
  iso
    ? new Date(iso).toLocaleString(lang === "en" ? "en-GB" : "bn-BD", { dateStyle: "medium", timeStyle: "short" })
    : "—";
