import "server-only";
import { z } from "zod";
import { getBackendApiBase } from "@/lib/api-client";
import type { PublicLocale } from "./locale";

export const kinds = ["DOCTOR", "AI_TECHNICIAN", "HEALTH_WORKER"] as const;
export const categories = ["emergency_doctor", "cattle_goat", "poultry_duck", "pet", "ai_technician", "health_worker", "home_visit"] as const;
export const kindSchema = z.enum(kinds);
export const categorySchema = z.enum(categories);
export const idSchema = z.string().regex(/^[A-Za-z0-9_-]{6,160}$/);
const nullable = z.string().nullable();
const fees = z.object({ visit: z.number().nullable(), emergency: z.number().nullable(), online: z.number().nullable(), service: z.number().nullable() });
const provider = z.object({
  kind: kindSchema, id: z.string(), name: z.string(), subtitle: nullable, photoUrl: nullable,
  verified: z.boolean(), registrationNo: nullable, experienceYears: z.number().nullable(),
  rating: z.object({ avg: z.number(), count: z.number() }), fees,
  isOnline: z.boolean(), acceptsEmergency: z.boolean(), acceptsOnline: z.boolean(),
  acceptsHomeVisit: z.boolean(), tags: z.array(z.string()),
});
export const serviceSchema = z.object({
  id: z.string(), title: z.string(), description: nullable, mode: z.string(),
  priceBdt: z.number(), durationMinutes: z.number().nullable(), species: z.array(z.string()),
});
const providerDetail = provider.extend({
  bio: nullable, services: z.array(serviceSchema),
  coverageAreas: z.array(z.object({ id: z.string(), name: z.string(), nameBn: nullable, type: z.string() })),
});
const hub = z.object({ categories: z.array(z.object({
  key: categorySchema, kind: kindSchema, labelBn: z.string(), labelEn: z.string(),
  hintBn: z.string(), total: z.number(), online: z.number(),
})) });
const item = z.object({
  type: z.enum(["guide", "station", "bull", "product", "provider"]), id: z.string(), title: z.string(),
  summary: nullable, category: nullable, imageUrl: nullable, body: nullable, author: nullable,
  reviewer: nullable, reviewedAt: nullable, publishedAt: nullable, stationId: nullable,
  stationName: nullable, areaId: nullable, area: nullable, packageLabel: nullable, providerKind: kindSchema.nullable(),
});
const meta = z.object({ page: z.number(), limit: z.number(), total: z.number(), hasMore: z.boolean() });
const envelope = <T extends z.ZodType>(schema: T) => z.object({ success: z.literal(true), data: schema });
const paged = <T extends z.ZodType>(schema: T) => envelope(z.array(schema)).extend({ meta });

export type Provider = z.infer<typeof provider>;
export type ProviderDetail = z.infer<typeof providerDetail>;
export type PublicItem = z.infer<typeof item>;
export type PageMeta = z.infer<typeof meta>;
export type Category = (typeof categories)[number];
export type Kind = (typeof kinds)[number];
export type Result<T> = { state: "ok"; data: T } | { state: "missing" } | { state: "unavailable" };

async function read<T>(path: string, schema: z.ZodType<T>, params: Record<string, string | number | undefined> = {}): Promise<Result<T>> {
  try {
    const base = new URL(getBackendApiBase() + "/");
    if (!["http:", "https:"].includes(base.protocol)) return { state: "unavailable" };
    const url = new URL(path.replace(/^\//, ""), base);
    for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    const response = await fetch(url, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (response.status === 404) return { state: "missing" };
    if (!response.ok) return { state: "unavailable" };
    const parsed = schema.safeParse(await response.json());
    return parsed.success ? { state: "ok", data: parsed.data } : { state: "unavailable" };
  } catch {
    return { state: "unavailable" };
  }
}
export const getHub = () => read("/discovery/hub", envelope(hub));
export function getProviders(params: Record<string, string | number | undefined>) {
  return read("/discovery/providers", paged(provider), params);
}
export function getProvider(kind: Kind, id: string) {
  return read(`/discovery/providers/${kind}/${encodeURIComponent(id)}`, envelope(providerDetail));
}
const offeringSchema = z.object({
  id: z.string(), title: z.string(), description: nullable, includes: z.array(z.string()),
  mode: z.string(), priceBdt: z.number(), durationMinutes: z.number().nullable(), species: z.array(z.string()),
  provider: z.object({ kind: kindSchema, id: z.string(), name: z.string() }),
});
export function getOffering(id: string) {
  return read(`/mobile/providers/offerings/${encodeURIComponent(id)}`,
    z.object({ ok: z.literal(true), data: z.object({ offering: offeringSchema }) }));
}
export function getPublicList(path: string, locale: PublicLocale, params: Record<string, string | number | undefined> = {}) {
  return read(`/public/${path}`, paged(item), { ...params, locale });
}
export function getPublicItem(path: string, locale: PublicLocale) {
  return read(`/public/${path}`, envelope(item), { locale });
}
const bullMedia = z.object({
  fileId: z.string(), kind: z.string(), role: z.string(), caption: nullable,
  widthPx: z.number().nullable(), heightPx: z.number().nullable(), mimeType: nullable, path: z.string(),
});
const bullProgeny = z.object({
  sex: z.string(), code: nullable, name: nullable, birthDate: nullable, damTag: nullable,
  upazila: nullable, district: nullable, dailyMilkLitres: z.number().nullable(),
  lactationLitres: z.number().nullable(), classification: nullable,
});
const bullEvent = z.object({
  kind: z.string(), occurredOn: z.string(), title: z.string(), detail: nullable, fileId: nullable,
});
const bullDossier = z.object({
  coverPath: nullable, media: z.array(bullMedia), progeny: z.array(bullProgeny), events: z.array(bullEvent),
});
export type BullDossier = z.infer<typeof bullDossier>;
export type BullDossierMedia = z.infer<typeof bullMedia>;
export type BullDossierProgeny = z.infer<typeof bullProgeny>;
export type BullDossierEvent = z.infer<typeof bullEvent>;
export function getBullDossier(id: string, locale: PublicLocale) {
  return read(`/public/bulls/${encodeURIComponent(id)}/dossier`, envelope(bullDossier), { locale });
}
/** The dossier hands back API-relative paths; the browser has to be given an absolute one. */
export function backendAssetUrl(path: string): string | undefined {
  if (!path.startsWith("/public/") || path.includes("..")) return undefined;
  try {
    const base = new URL(getBackendApiBase() + "/");
    if (!["http:", "https:"].includes(base.protocol)) return undefined;
    return new URL(path.replace(/^\//, ""), base).href;
  } catch {
    return undefined;
  }
}
export function getGuideCategories(locale: PublicLocale) {
  return read("/public/guides/categories", envelope(z.array(z.object({ slug: z.string(), name: z.string() }))), { locale });
}
const area = z.object({ id: z.string(), name: z.string(), nameBn: nullable.optional(), nameEn: nullable.optional(), type: z.string() });
export function searchAreas(q: string, locale: PublicLocale) {
  return read("/area/search", envelope(z.array(area)), { q, locale, page: 1, pageSize: 8 });
}
export function safeImage(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  if (value.startsWith("/customer-web/") && !value.includes("..")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : undefined;
  } catch { return undefined; }
}
