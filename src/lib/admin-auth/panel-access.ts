import { serverInternalJson, BackendUnavailableError } from "@/lib/server-internal";

import type { AdminJwtPayload } from "./jwt";
import type { AdminPanelActor } from "./panel-classify";

export type { AdminPanelActor } from "./panel-classify";

type MeResponse = {
  user: AdminPanelActor;
};

/**
 * Resolves admin actor via backend `/api/admin/auth/me` (no direct Prisma).
 */
export async function resolveAdminPanelActor(
  session: AdminJwtPayload,
): Promise<AdminPanelActor | null> {
  void session;
  const res = await serverInternalJson<MeResponse>("/api/admin/auth/me");
  if (!res.ok) {
    // Backend down is not "no session" — surface it so the shell shows an outage page
    // and does not redirect (which would clear the admin cookie).
    if (res.status === 503) throw new BackendUnavailableError();
    return null;
  }
  return res.data.user;
}
