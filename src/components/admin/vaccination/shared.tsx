"use client";

import { useCallback, useEffect, useState } from "react";
import { cleanApiMessage, showToast } from "@/lib/admin/toast";

import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export const BASE = "/api/admin/vaccination";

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

/** Loads a GET endpoint and exposes reload. */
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

export const inputCls =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
export const smallBtn =
  "rounded-md border border-zinc-300 px-2 py-1 text-xs font-medium hover:border-[#ff6c2f] hover:text-[#ff6c2f] disabled:opacity-50 dark:border-zinc-600";
export const dangerBtn =
  "rounded-md border border-red-300 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-800 dark:text-red-300";

// ── types mirrored from the backend ──────────────────────────────────────────

export type CatalogStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";
export type RuleStatus = "DRAFT" | "IN_REVIEW" | "APPROVED" | "ACTIVE" | "SUPERSEDED" | "WITHDRAWN";

export type Disease = {
  id: string;
  code: string;
  nameBn: string;
  nameEn: string;
  aliases: string[];
  notesBn: string | null;
  status: CatalogStatus;
  sortOrder: number;
};
export type Group = {
  id: string;
  code: string;
  speciesCode: string;
  unit: "ANIMAL" | "FLOCK";
  nameBn: string;
  nameEn: string;
  descriptionBn: string | null;
  status: CatalogStatus;
  sortOrder: number;
  diseases: { status: CatalogStatus; disease: Disease }[];
  _count: { flocks: number };
};
export type Catalog = { groups: Group[]; diseases: Disease[] };

export type Dose = { doseNo: number; offsetDays: number | null; graceDays: number };
export type CatchUp = {
  minAgeDays: number;
  maxAgeDays: number | null;
  action: "START_PRIMARY" | "BOOSTER_ONLY" | "SKIP" | "VET_REVIEW";
  doseNo: number | null;
  noteBn: string | null;
};
export type RuleVersion = {
  id: string;
  versionNo: number;
  status: RuleStatus;
  groupCodes: string[];
  sex: "ALL" | "MALE" | "FEMALE";
  minAgeDays: number | null;
  maxAgeDays: number | null;
  doses: unknown;
  recurringIntervalDays: number | null;
  recurringGraceDays: number | null;
  pregnancyPolicy: "NO_RESTRICTION" | "DEFER" | "CONTRAINDICATED" | null;
  lactationPolicy: "NO_RESTRICTION" | "DEFER" | "CONTRAINDICATED" | null;
  unknownHistoryPolicy: "ALLOW_CATCH_UP" | "VET_REVIEW" | "DO_NOT_GIVE" | null;
  instructionsBn: string | null;
  sourceNote: string | null;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
  catchUps: CatchUp[];
};
export type Rule = { id: string; code: string; disease: { code: string; nameBn: string }; versions: RuleVersion[] };

export type ReproPolicy = "ALLOWED" | "DEFER" | "CONTRAINDICATED" | "UNKNOWN";
export type Product = {
  id: string;
  code: string;
  brandNameBn: string;
  brandNameEn: string;
  genericNameBn: string;
  genericNameEn: string;
  companyId: string | null;
  company: { id: string; nameBn: string; nameEn: string } | null;
  diseaseCodes: string[];
  groupCodes: string[];
  routeBn: string | null;
  doseText: string | null;
  ageRestrictionText: string | null;
  storageText: string | null;
  registrationNumber: string | null;
  registrationExpiry: string | null;
  labelVersion: string | null;
  labelUrl: string | null;
  pregnancyPolicy?: ReproPolicy;
  lactationPolicy?: ReproPolicy;
  reproNoteBn?: string | null;
  milkWithdrawalDays?: number | null;
  meatWithdrawalDays?: number | null;
  labelImageFileIds?: string[];
  availabilityChannels?: string[];
  availabilityNoteBn?: string | null;
  verification: "UNVERIFIED" | "VERIFIED" | "WITHDRAWN";
  isActive: boolean;
  sponsorships: Sponsorship[];
};
export type Sponsorship = {
  id: string;
  productId: string;
  sponsorCompanyId: string;
  boostScore: string | number;
  regionScope: string[];
  effectiveFrom: string;
  effectiveUntil: string | null;
  isActive: boolean;
  noteInternal: string | null;
  product?: { code: string; brandNameEn: string };
  sponsorCompany?: { nameBn: string; nameEn: string };
};
export type CoAdmin = {
  id: string;
  groupCode: string | null;
  state: string;
  conditionsBn: string | null;
  sourceNote: string | null;
  status: CatalogStatus;
  diseaseA: { code: string; nameBn: string };
  diseaseB: { code: string; nameBn: string };
};

export const dateOnly = (iso: string | null | undefined): string => (iso ? iso.slice(0, 10) : "");

export function dosesOf(v: RuleVersion): Dose[] {
  return Array.isArray(v.doses)
    ? (v.doses as Dose[]).map((d) => ({ doseNo: d.doseNo, offsetDays: d.offsetDays ?? null, graceDays: d.graceDays ?? 0 }))
    : [];
}

const STATUS_VARIANT: Record<string, AdminBadgeVariant> = {
  DRAFT: "neutral",
  IN_REVIEW: "info",
  APPROVED: "warning",
  ACTIVE: "success",
  PUBLISHED: "success",
  SUPERSEDED: "default",
  WITHDRAWN: "danger",
  ARCHIVED: "default",
  VERIFIED: "success",
  UNVERIFIED: "warning",
};
const STATUS_BN: Record<string, string> = {
  DRAFT: "ড্রাফট",
  IN_REVIEW: "রিভিউতে",
  APPROVED: "অনুমোদিত",
  ACTIVE: "সক্রিয়",
  PUBLISHED: "প্রকাশিত",
  SUPERSEDED: "প্রতিস্থাপিত",
  WITHDRAWN: "বাতিল",
  ARCHIVED: "আর্কাইভ",
  VERIFIED: "যাচাইকৃত",
  UNVERIFIED: "অযাচাইকৃত",
};
export function StatusBadge({ status }: Readonly<{ status: string }>) {
  return <AdminBadge variant={STATUS_VARIANT[status] ?? "default"}>{STATUS_BN[status] ?? status}</AdminBadge>;
}

export function useFlash() {
  const [msg, setMessage] = useState<string | null>(null);
  const msgKind = "info" as const;
  const [busy, setBusy] = useState(false);
  function setMsg(value: string | null) {
    setMessage(value);
  }
  /** Runs an action, shows the result, and reloads on success. */
  async function run(fn: () => Promise<unknown>, okMsg: string, reload?: () => void | Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
      if (okMsg) showToast(okMsg, "success");
      await reload?.();
    } catch (e) {
      const text = cleanApiMessage(e instanceof Error ? e.message : "ব্যর্থ হয়েছে");
      showToast(text, "error");
    } finally {
      setBusy(false);
    }
  }
  return { msg, msgKind, setMsg, busy, run };
}

export const SPECIES_BN: Record<string, string> = { CATTLE: "গরু", DUCK: "হাঁস", CHICKEN: "মুরগি", DOG: "কুকুর", CAT: "বিড়াল", GOAT: "ছাগল", SHEEP: "ভেড়া", BUFFALO: "মহিষ" };
export const speciesName = (code: string) => SPECIES_BN[code] ?? code;
