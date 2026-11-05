/** Auto-proxy to pranidoctor-backend — list clinical prescriptions */
import { proxyRouteToBackend } from '@/lib/proxy-to-backend';

export const GET = (request: Request) => proxyRouteToBackend(request);
