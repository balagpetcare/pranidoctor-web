import { proxyRouteToBackend } from "@/lib/proxy-to-backend";

export const PATCH = (request: Request) => proxyRouteToBackend(request);
