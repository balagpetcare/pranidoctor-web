/** Auto-proxy to pranidoctor-backend — do not add Prisma here. Admin access is enforced by the proxy. */
import { proxyRouteToBackend } from "@/lib/proxy-to-backend";

export const GET = (request: Request) => proxyRouteToBackend(request);
export const POST = (request: Request) => proxyRouteToBackend(request);
export const PUT = (request: Request) => proxyRouteToBackend(request);
export const PATCH = (request: Request) => proxyRouteToBackend(request);
export const DELETE = (request: Request) => proxyRouteToBackend(request);
