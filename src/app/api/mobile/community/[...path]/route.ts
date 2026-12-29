import { proxyRouteToBackend } from "@/lib/proxy-to-backend";

export const dynamic = "force-dynamic";

/** Every community route the apps use, including signed photo and playlist links. */
export const GET = (request: Request) => proxyRouteToBackend(request);
export const POST = (request: Request) => proxyRouteToBackend(request);
export const PUT = (request: Request) => proxyRouteToBackend(request);
export const PATCH = (request: Request) => proxyRouteToBackend(request);
export const DELETE = (request: Request) => proxyRouteToBackend(request);
