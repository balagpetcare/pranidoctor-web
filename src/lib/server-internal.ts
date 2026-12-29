import "server-only";

import { cookies, headers } from "next/headers";

/**
 * Server-side fetch to canonical backend for RSC / guards (no direct Prisma).
 */

function getBackendOrigin(): string {
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") ?? "";
  return process.env.BACKEND_URL ?? (api || "http://localhost:3000");
}

/** Backend is not running / not reachable (ECONNREFUSED, DNS, reset). */
export class BackendUnavailableError extends Error {
  constructor(readonly origin = "backend", readonly cause?: unknown) {
    super(`Backend API unreachable${origin === "backend" ? "" : ` at ${origin}`}`);
    this.name = "BackendUnavailableError";
  }
}

function requestHasAuthHeaders(headers: Headers): boolean {
  return headers.has("cookie") || headers.has("authorization");
}

export async function serverInternalFetch(
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const origin = getBackendOrigin();
  const url = path.startsWith("http") ? path : `${origin}${path.startsWith("/") ? path : `/${path}`}`;

  const hdrs = new Headers(init.headers);

  if (!requestHasAuthHeaders(hdrs)) {
    const incoming = await headers();
    const cookieStore = await cookies();

    const auth = incoming.get("authorization");
    if (auth && !hdrs.has("authorization")) hdrs.set("authorization", auth);

    const cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ");
    if (cookieHeader && !hdrs.has("cookie")) hdrs.set("cookie", cookieHeader);
  }

  if (!hdrs.has("accept")) hdrs.set("accept", "application/json");

  try {
    return await fetch(url, {
      ...init,
      headers: hdrs,
      cache: "no-store",
    });
  } catch (error) {
    throw new BackendUnavailableError(origin, error);
  }
}

export async function serverInternalJson<T>(
  path: string,
  init: RequestInit = {},
): Promise<{ ok: true; data: T } | { ok: false; status: number; body: unknown }> {
  let res: Response;
  try {
    res = await serverInternalFetch(path, init);
  } catch (error) {
    if (error instanceof BackendUnavailableError) {
      return { ok: false, status: 503, body: { error: { code: "BACKEND_UNAVAILABLE", message: error.message } } };
    }
    throw error;
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    return { ok: false, status: res.status, body };
  }
  if (body && typeof body === "object" && "ok" in body && (body as { ok: boolean }).ok === true) {
    return { ok: true, data: (body as { data: T }).data };
  }
  return { ok: true, data: body as T };
}
