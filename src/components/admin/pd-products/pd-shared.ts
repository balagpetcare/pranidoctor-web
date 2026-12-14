"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export const LIST_HREF = "/admin/pd-products";
export const AUDIT_HREF = "/admin/pd-products/audit";
export const PRICES_HREF = "/admin/feed-engine/prices";
export const JSON_HEADERS = { "Content-Type": "application/json" };

export type RecipeLine = { id: string; nameBn: string; gramsPerKg: number; priceTkPerKg: number; purposeBn: string; carrier?: boolean };
export type FarmerGuide = {
  canMakeAtHome: boolean;
  homeMakingNoteBn: string;
  homeMixStepsBn: string[];
  howToFeedBn: string[];
  storageBn: string;
  cautionsBn: string[];
};
export type FatteningBand = { minKg: number; gramsPerDay: number };
export type DairyBand = { maxLitres: number | null; gramsPerDay: number };

export type PdItem = {
  code: string;
  kind: "FIXED_DOSE" | "GAP_FILL" | "CATALOG";
  category: string;
  engineLinked: boolean;
  archived: boolean;
  overridden: boolean;
  status: "ACTIVE" | "DISABLED";
  nameBn: string;
  nameEn: string;
  taglineBn: string;
  aimBn: string;
  dmPercent: number;
  caPercentAsFed: number;
  pPercentAsFed: number;
  evidence: string | null;
  sourceNote: string | null;
  defaultPriceTkPerKg: number;
  packSizesKg: number[];
  packPricesTk: Record<string, number>;
  overheadTkPerKg: number;
  fatteningBands: FatteningBand[] | null;
  dairyBands: DairyBand[] | null;
  nonLactatingGrams: number | null;
  recipe: RecipeLine[];
  makingStepsBn: string[];
  farmer: FarmerGuide;
  vetStatus: "DRAFT" | "VET_APPROVED";
  vetApprovedBy: string | null;
  vetApprovedAt: string | null;
  vetNoteBn: string | null;
  revision: number;
  updatedAt: string | null;
  updatedBy: string | null;
  recipeComputed: { lines: (RecipeLine & { grams: number; costTk: number })[]; totalGrams: number; materialCostTkPerKg: number; landedCostTkPerKg: number };
  price: { adminPriceTkPerKg: number | null; confirmedAt: string | null; sellTkPerKg: number; estimated: boolean };
  economics: { landedCostTkPerKg: number; sellTkPerKg: number; marginTkPerKg: number; marginPercent: number };
};

export type PdAuditEntry = { at: string; actorId: string; code: string; action: "CREATE" | "UPDATE" | "VET_APPROVE" | "REVERT" | "ARCHIVE" | "RESTORE" | "DUPLICATE"; reason: string; change: string };

export const ACTION_BN: Record<PdAuditEntry["action"], string> = { CREATE: "নতুন পণ্য", UPDATE: "পরিবর্তন", VET_APPROVE: "ভেট অনুমোদন", REVERT: "ডিফল্টে ফেরা", ARCHIVE: "আর্কাইভ", RESTORE: "পুনরুদ্ধার", DUPLICATE: "কপি তৈরি" };
export const KIND_BN: Record<PdItem["kind"], string> = { FIXED_DOSE: "নির্দিষ্ট ডোজ", GAP_FILL: "ঘাটতি অনুযায়ী (ইঞ্জিন ঠিক করে)", CATALOG: "সাধারণ পণ্য (ক্যাটালগ)" };
export const CATEGORY_BN: Record<string, string> = { FEED_ADDITIVE: "ফিড অ্যাডিটিভ / প্রিমিক্স", MINERAL: "খনিজ মিশ্রণ", VITAMIN: "ভিটামিন / টনিক", FEED: "তৈরি খাদ্য", MEDICINE: "ওষুধ", EQUIPMENT: "সরঞ্জাম", OTHER: "অন্যান্য" };
export const NEW_HREF = "/admin/pd-products/new";
export const EVIDENCE_BN: Record<string, string> = { VERIFIED: "যাচাইকৃত (COA/ল্যাব)", PROXY: "প্রক্সি (সমতুল্য)", ESTIMATE: "আনুমানিক" };
export const USE_BN: Record<string, string> = {
  PD_FATTENING_GURU: "মোটাতাজা গরু — ওজন অনুযায়ী নির্দিষ্ট ডোজ",
  PD_DUDH_MASTER: "দুধেল গাভী — দুধ অনুযায়ী ডোজ; শুষ্ক, গর্ভবতী গাভী ও বকনাকে ছোট ডোজ",
  PD_CALCIUM_MASTER: "দুধেল গাভী ও মোটাতাজা গরু — রেশনের Ca/P ঘাটতি অনুযায়ী (সাধারণ ডিসিপি-র বদলে)",
};

export const bnDigits = (n: number | string): string => String(n).replace(/\d/g, (c) => "০১২৩৪৫৬৭৮৯".charAt(Number(c)));
export const fmt = (n: number, dp = 0): string => bnDigits(n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }));
export const fmtDate = (iso: string | null): string => (iso ? new Date(iso).toLocaleString("bn-BD") : "—");

/** One-line dose summary for a product card. */
export function doseSummary(p: PdItem): string {
  if (p.kind === "CATALOG") return "ইঞ্জিনের সাথে যুক্ত নয় — শুধু ক্যাটালগ";
  if (p.kind === "GAP_FILL") return "ডোজ নির্দিষ্ট নয় — রেশনের Ca/P ঘাটতি দেখে ফিড ইঞ্জিন ঠিক করে";
  if (p.fatteningBands && p.fatteningBands.length > 0) {
    const g = p.fatteningBands.map((b) => b.gramsPerDay);
    return `ওজন অনুযায়ী ${fmt(Math.min(...g))}–${fmt(Math.max(...g))} গ্রাম/দিন`;
  }
  if (p.dairyBands && p.dairyBands.length > 0) {
    const g = p.dairyBands.map((b) => b.gramsPerDay);
    return `দুধ অনুযায়ী ${fmt(Math.min(...g))}–${fmt(Math.max(...g))} গ্রাম/দিন${p.nonLactatingGrams ? ` · শুষ্ক/গর্ভবতী/বকনা ${fmt(p.nonLactatingGrams)} গ্রাম` : ""}`;
  }
  return "—";
}

export type PdListItem = {
  code: string;
  nameBn: string;
  nameEn: string;
  taglineBn: string | null;
  category: string;
  kind: "FIXED_DOSE" | "GAP_FILL" | "CATALOG";
  engineLinked: boolean;
  status: "ACTIVE" | "DISABLED";
  vetStatus: "DRAFT" | "VET_APPROVED";
  priceTkPerKg: number;
  costTkPerKg: number | null;
  revision: number;
  archived: boolean;
  updatedAt: string;
  mediaCount: number;
  coverUrl: string | null;
};
export type PdListResponse = {
  items: PdListItem[];
  total: number;
  page: number;
  pageSize: number;
  stats: { total: number; active: number; disabled: number; vetApproved: number; engine: number; archived: number };
  categories: { category: string; count: number }[];
  categoryList: { code: string; labelBn: string }[];
};
export type PdListParams = {
  q: string;
  category: string;
  kind: string;
  status: string;
  vet: string;
  archived: string;
  sort: string;
  dir: "asc" | "desc";
  page: number;
  pageSize: number;
};

export const DEFAULT_LIST_PARAMS: PdListParams = { q: "", category: "", kind: "", status: "", vet: "", archived: "no", sort: "updatedAt", dir: "desc", page: 1, pageSize: 25 };

function listQuery(p: PdListParams): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v !== "" && v !== undefined) u.set(k, String(v));
  return u.toString();
}

/** One page of the catalogue (search / filter / sort / page happen on the server). Stale answers are ignored. */
export function usePdList(params: PdListParams) {
  const [data, setData] = useState<PdListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const key = listQuery(params);
  const load = useCallback(async () => {
    const my = ++seq.current;
    setLoading(true);
    try {
      const r = await readAdminJson<PdListResponse>(await adminFetch(`/api/admin/pd-products?${key}`));
      if (my !== seq.current) return;
      setData(r);
      setError(null);
    } catch (e) {
      if (my !== seq.current) return;
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [key]);
  useEffect(() => {
    void load();
  }, [load]);
  return { data, error, loading, reload: load };
}

/** One product with every detail. */
export function usePdProduct(code: string) {
  const [item, setItem] = useState<PdItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await readAdminJson<{ item: PdItem }>(await adminFetch(`/api/admin/pd-products/${encodeURIComponent(code)}`));
      setItem(r.item);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [code]);
  useEffect(() => {
    void load();
  }, [load]);
  return { item, error, reload: load };
}

export function usePdAudit(code?: string) {
  const [items, setItems] = useState<PdAuditEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const q = code ? `?code=${encodeURIComponent(code)}` : "";
      const r = await readAdminJson<{ items: PdAuditEntry[] }>(await adminFetch(`/api/admin/pd-product-audit${q}`));
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লগ লোড করা যায়নি");
    }
  }, [code]);
  useEffect(() => {
    void load();
  }, [load]);
  return { items, error, reload: load };
}

export type PdMedia = {
  id: string;
  kind: "IMAGE" | "VIDEO" | "DOCUMENT";
  fileId: string;
  url: string;
  titleBn: string | null;
  captionBn: string | null;
  sortOrder: number;
  isCover: boolean;
  mimeType: string | null;
  sizeBytes: number | null;
};

/** Absolute link for a farmer-facing file path (the admin site proxies /api to the backend). */
export const mediaSrc = (url: string): string => url;

export function usePdMedia(code: string) {
  const [items, setItems] = useState<PdMedia[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      const r = await readAdminJson<{ items: PdMedia[] }>(await adminFetch(`/api/admin/pd-products/${encodeURIComponent(code)}/media`));
      setItems(r.items);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড হয়নি");
    }
  }, [code]);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { items, setItems, error, reload };
}
