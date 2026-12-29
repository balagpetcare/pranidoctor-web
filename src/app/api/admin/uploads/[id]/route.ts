/** Proxy to pranidoctor-backend — do not add Prisma here. */
import { proxyRouteToBackend } from "@/lib/proxy-to-backend";

export async function GET(request: Request) {
  const response = await proxyRouteToBackend(request);
  if (!response.headers.get("content-type")?.startsWith("application/pdf")) return response;
  // The review pages show a PDF in a frame. Allow that for this panel's own pages only.
  const headers = new Headers(response.headers);
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Content-Security-Policy", "frame-ancestors 'self'");
  return new Response(response.body, { status: response.status, headers });
}
