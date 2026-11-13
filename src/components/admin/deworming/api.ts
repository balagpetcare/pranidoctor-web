"use client";

import { useCallback, useEffect, useState } from "react";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

// Generic UI helpers are shared with the vaccination engine; only the API base and types are deworming-specific.
export { StatusBadge, dangerBtn, dateOnly, inputCls, smallBtn, speciesName, useFlash, type CatalogStatus, type RuleStatus } from "../vaccination/shared";

export const BASE = "/api/admin/deworming";

export async function apiGet<T>(path: string): Promise<T> {
  return readAdminJson<T>(await adminFetch(`${BASE}${path}`));
}
export async function apiSend<T>(path: string, method: "POST" | "PUT" | "PATCH" | "DELETE", body?: unknown): Promise<T> {
  return readAdminJson<T>(
    await adminFetch(`${BASE}${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}

export function useApi<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await apiGet<T>(path));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [path]);
  useEffect(() => {
    void load();
  }, [load]);
  return { data, error, reload: load };
}

// ── types mirrored from the backend ──────────────────────────────────────────

export type Target = {
  id: string;
  code: string;
  nameBn: string;
  nameEn: string;
  notesBn: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  sortOrder: number;
  _count: { rules: number };
};
export type CatalogGroup = { code: string; speciesCode: string; unit: "ANIMAL" | "FLOCK"; nameBn: string; nameEn: string; status: string };
export type DewormCatalog = { targets: Target[]; groups: CatalogGroup[]; versionCountsByStatus: Record<string, number> };

export type Band = { fromAgeDays: number; toAgeDays: number | null; intervalDays: number | null; graceDays: number };
export type ReproPolicy = "NO_RESTRICTION" | "PRODUCT_CHECK" | "VET_REVIEW" | "DEFER" | "CONTRAINDICATED";
export type DewormVersion = {
  id: string;
  versionNo: number;
  status: "DRAFT" | "IN_REVIEW" | "APPROVED" | "ACTIVE" | "SUPERSEDED" | "WITHDRAWN";
  groupCodes: string[];
  scheduleMode: "ROUTINE" | "ON_INDICATION";
  sex: "ALL" | "MALE" | "FEMALE";
  minAgeDays: number | null;
  maxAgeDays: number | null;
  bands: unknown;
  weightRequired: boolean;
  weightMaxAgeDays: number | null;
  pregnancyPolicy: ReproPolicy | null;
  lactationPolicy: ReproPolicy | null;
  unknownHistoryPolicy: "DUE_NOW" | "VET_REVIEW" | null;
  instructionsBn: string | null;
  sourceNote: string | null;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
};
export type DewormRule = { id: string; code: string; target: { code: string; nameBn: string }; versions: DewormVersion[] };

export function bandsOf(v: DewormVersion): Band[] {
  return Array.isArray(v.bands)
    ? (v.bands as Partial<Band>[]).map((b) => ({ fromAgeDays: b.fromAgeDays ?? 0, toAgeDays: b.toAgeDays ?? null, intervalDays: b.intervalDays ?? null, graceDays: b.graceDays ?? 0 }))
    : [];
}

export const SEX_BN = { ALL: "সব", MALE: "পুরুষ", FEMALE: "স্ত্রী" } as const;
export const MODE_BN = { ROUTINE: "নিয়মিত সময়সূচি", ON_INDICATION: "শুধু উপসর্গ/পরীক্ষা দেখে" } as const;
export const REPRO_BN: Record<string, string> = {
  NO_RESTRICTION: "বাধা নেই",
  PRODUCT_CHECK: "পণ্যের লেবেল দেখে নিন",
  VET_REVIEW: "ডাক্তারের মূল্যায়ন",
  DEFER: "স্থগিত",
  CONTRAINDICATED: "নিষিদ্ধ",
};
export const UH_BN: Record<string, string> = { DUE_NOW: "এখনই দেওয়ার তালিকায় আসবে", VET_REVIEW: "ডাক্তার দেখে সিদ্ধান্ত নেবেন" };
