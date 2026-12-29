import "server-only";
import type { Metadata } from "next";
import { getPublicItem } from "./data";
import { getPublicPreferences } from "./locale";

function siteOrigin() {
  try {
    const url = new URL(process.env.PUBLIC_SITE_URL || "");
    return url.protocol === "https:" && !url.username && !url.password && url.pathname === "/" ? url.origin : undefined;
  } catch { return undefined; }
}
export function publicMetadata(title: string, path: string, description?: string): Metadata {
  const origin = siteOrigin();
  return {
    title: `${title} | PraniDoctor`,
    ...(description ? { description } : {}),
    ...(origin ? { alternates: { canonical: new URL(path, origin).href } } : {}),
  };
}
export async function publicItemMetadata(type: string, id: string, path: string): Promise<Metadata> {
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(id)) return { robots: { index: false } };
  const { locale } = await getPublicPreferences();
  const result = await getPublicItem(`${type}/${encodeURIComponent(id)}`, locale);
  if (result.state !== "ok") return { robots: { index: false } };
  return publicMetadata(result.data.data.title, path, result.data.data.summary || undefined);
}
