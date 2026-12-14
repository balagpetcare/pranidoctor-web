"use client";

import { useCallback, useEffect, useState } from "react";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export const LIST_HREF = "/admin/feed-engine/ingredients";
export const JSON_HEADERS = { "Content-Type": "application/json" };

export const KLASS_BN: Record<string, string> = {
  DRY_ROUGHAGE: "শুকনো আঁশ (খড়)",
  GREEN_FODDER: "কাঁচা ঘাস",
  SILAGE: "সাইলেজ",
  ENERGY_CONCENTRATE: "শক্তি-দানা",
  PROTEIN_CONCENTRATE: "প্রোটিন-দানা/খৈল",
  BYPRODUCT: "উপজাত (ভুসি/কুঁড়া)",
  COMPOUND_FEED: "কোম্পানির খাবার",
  MINERAL: "খনিজ",
  ADDITIVE: "সংযোজন",
};
export const KLASS_ORDER = Object.keys(KLASS_BN);

export const EVIDENCE_BN: Record<string, string> = {
  VERIFIED: "যাচাইকৃত",
  PROXY: "প্রক্সি (সমতুল্য)",
  ESTIMATE: "আনুমানিক",
  UNVERIFIED: "অযাচাইকৃত",
};

export const PURPOSES: [string, string][] = [
  ["FATTENING", "মোটাতাজা"],
  ["DAIRY", "দুগ্ধ"],
  ["GROWING", "বাড়ন্ত"],
  ["CALF", "বাছুর"],
  ["HEIFER", "বকনা"],
  ["DRY_PREGNANT", "গর্ভবতী শুষ্ক"],
  ["DRY_OPEN", "শুষ্ক"],
];

export type Comp = {
  dmPercent?: number | null;
  cpPercent?: number | null;
  tdnPercent?: number | null;
  ndfPercent?: number | null;
  adfPercent?: number | null;
  meValueMjPerKg?: number | null;
  caPercent?: number | null;
  pPercent?: number | null;
};
export const NUTRIENTS: [keyof Comp, string][] = [
  ["dmPercent", "শুষ্ক পদার্থ DM %"],
  ["cpPercent", "প্রোটিন CP %"],
  ["tdnPercent", "TDN %"],
  ["meValueMjPerKg", "ME (MJ/কেজি DM)"],
  ["ndfPercent", "NDF %"],
  ["adfPercent", "ADF %"],
  ["caPercent", "ক্যালসিয়াম %"],
  ["pPercent", "ফসফরাস %"],
];

export type LimitSet = { maxPercentDm?: number; minPercentDm?: number; maxKgPerDay?: number; minKgPerDay?: number; maxKgPer100kgBw?: number };
export type Limits = LimitSet & { byPurpose?: Record<string, LimitSet> };

export type IngredientRow = {
  code: string;
  custom: boolean;
  nameBn: string;
  nameEn: string | null;
  klass: string | null;
  effectiveKlass: string;
  status: "ACTIVE" | "DISABLED";
  engineUsable: boolean;
  baseEvidence: string | null;
  baseComposition: Comp | null;
  composition: Comp;
  overridden: boolean;
  evidence: string | null;
  sourceNote: string | null;
  limits: Limits | null;
  noteBn: string | null;
  price: { priceBdtPerKg: number; confirmedAt: string; stale: boolean } | null;
  updatedAt: string | null;
};
export type AuditEntry = { at: string; actorId: string; code: string; action: string; reason: string; change: string };

export const show = (v: number | null | undefined) => (v === null || v === undefined ? "—" : String(v));
export const numOrUndef = (s: string): number | undefined => (s.trim() === "" ? undefined : Number(s));

export function limitSummary(l: Limits | null): string[] {
  if (!l) return [];
  const p: string[] = [];
  if (l.maxKgPerDay !== undefined) p.push(`সর্বোচ্চ ${l.maxKgPerDay} কেজি/দিন`);
  if (l.maxKgPer100kgBw !== undefined) p.push(`সর্বোচ্চ ${l.maxKgPer100kgBw} কেজি/১০০ কেজি ওজন`);
  if (l.maxPercentDm !== undefined) p.push(`সর্বোচ্চ ${l.maxPercentDm}% DM`);
  if (l.minKgPerDay !== undefined) p.push(`ন্যূনতম ${l.minKgPerDay} কেজি/দিন`);
  if (l.minPercentDm !== undefined) p.push(`ন্যূনতম ${l.minPercentDm}% DM`);
  const n = Object.keys(l.byPurpose ?? {}).length;
  if (n > 0) p.push(`+${n}টি উদ্দেশ্য-ভিত্তিক`);
  return p;
}

export function useIngredients() {
  const [rows, setRows] = useState<IngredientRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await readAdminJson<{ items: IngredientRow[] }>(await adminFetch("/api/admin/feed-engine/ingredients"));
      setRows(r.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  return { rows, error, reload: load };
}
