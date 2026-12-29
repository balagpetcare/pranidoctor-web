/**
 * Auto-proxy to pranidoctor-backend — do not add Prisma here.
 *
 * POST { password } exchanges the admin's own password for the short-lived `x-admin-step-up` token;
 * GET reports the state of the token the caller sent. Both live in the backend adapter, so this file only forwards.
 */
import { proxyRouteToBackend } from "@/lib/proxy-to-backend";

export const POST = (request: Request) => proxyRouteToBackend(request);
export const GET = (request: Request) => proxyRouteToBackend(request);
