/** Auto-proxy to pranidoctor-backend — prescription detail */
import { proxyRouteToBackend } from '@/lib/proxy-to-backend';

export const GET = (request: Request) => proxyRouteToBackend(request);
