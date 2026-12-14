import { jwtVerify } from "jose";

/** Same rule as the backend: PORTAL_JWT_SECRET only (at least 32 characters). There is no fallback secret. */
export function getPortalJwtSecret(): string | null {
  const raw = process.env.PORTAL_JWT_SECRET?.trim() ?? "";
  return raw.length < 32 ? null : raw;
}

export type PortalSession = { sub: string; stage: "otp_pending" | "active" };

/** Edge-safe signature check used by the proxy. Revocation is NOT checked here: the backend validates the server-side session on every API call. */
export async function verifyPortalToken(token: string): Promise<PortalSession | null> {
  try {
    const secret = getPortalJwtSecret();
    if (!secret) return null;
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
      audience: "portal",
    });
    if (typeof payload.sub !== "string") return null;
    const stage = payload.stage;
    if (stage !== "otp_pending" && stage !== "active") return null;
    return { sub: payload.sub, stage };
  } catch {
    return null;
  }
}
