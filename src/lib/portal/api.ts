export type PortalApiResult<T> = { ok: true; data: T } | { ok: false; code: string; message: string; status: number };

/** Calls the portal API through the BFF proxy (cookies are sent automatically). */
export async function portalFetch<T>(path: string, init?: RequestInit): Promise<PortalApiResult<T>> {
  try {
    const res = await fetch(`/api/portal/${path}`, {
      ...init,
      credentials: "same-origin",
      headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
    });
    const body = (await res.json().catch(() => null)) as
      | { ok?: boolean; data?: T; error?: { code?: string; message?: string } }
      | null;
    if (res.ok && body?.ok) return { ok: true, data: body.data as T };
    const code = body?.error?.code ?? "ERROR";
    // The server ended the session (logout elsewhere, suspension, expiry): go back to sign-in instead of showing broken pages.
    if (res.status === 401 && code === "STEP_UP_REQUIRED" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("portal-step-up-required"));
    }
    if (res.status === 401 && (code === "SESSION_ENDED" || (code === "UNAUTHORIZED" && !path.startsWith("auth/"))) && typeof window !== "undefined") {
      window.location.assign("/portal/login");
    }
    const message = res.status === 403
      ? "Your organization has no access to this data yet. Contact Prani Doctor support."
      : res.status === 404
        ? "This record is no longer available."
        : res.status >= 500
          ? "This service is temporarily unavailable. Please try again."
          : body?.error?.message ?? "কিছু একটা ভুল হয়েছে।";
    return {
      ok: false,
      status: res.status,
      code,
      message,
    };
  } catch {
    return { ok: false, status: 0, code: "NETWORK", message: "সংযোগ করা যায়নি। আবার চেষ্টা করুন।" };
  }
}

export const post = <T,>(path: string, body?: unknown) =>
  portalFetch<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

/**
 * Multipart upload through the same BFF proxy.
 *
 * `portalFetch` cannot be used for a file: it sets `content-type: application/json`, which would strip the
 * multipart boundary and the backend would read an empty form. The browser owns the content type here.
 */
export async function portalUpload<T>(path: string, form: FormData): Promise<PortalApiResult<T>> {
  try {
    const res = await fetch(`/api/portal/${path}`, {
      method: "POST",
      credentials: "same-origin",
      body: form,
    });
    const body = (await res.json().catch(() => null)) as
      | { ok?: boolean; data?: T; error?: { code?: string; message?: string } }
      | null;
    if (res.ok && body?.ok) return { ok: true, data: body.data as T };
    return {
      ok: false,
      status: res.status,
      code: body?.error?.code ?? "ERROR",
      message: body?.error?.message ?? "আপলোড করা যায়নি।",
    };
  } catch {
    return { ok: false, status: 0, code: "NETWORK", message: "সংযোগ করা যায়নি। আবার চেষ্টা করুন।" };
  }
}
