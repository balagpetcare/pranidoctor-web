"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

/** Typed calls to the staff Haat API (`/api/admin/haat`), which the backend answers. */
const BASE = "/api/admin/haat";

async function read<T>(params: Record<string, string | number | undefined>): Promise<T> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") query.set(key, String(value));
  return readAdminJson<T>(await adminFetch(`${BASE}?${query.toString()}`));
}

async function write<T>(body: Record<string, unknown>): Promise<T> {
  return readAdminJson<T>(await adminFetch(BASE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
}

export const HAAT_STATUSES = ["PENDING", "ACTIVE", "REJECTED", "SUSPENDED", "SOLD", "CLOSED", "EXPIRED"] as const;
export type HaatStatus = (typeof HAAT_STATUSES)[number] | "DRAFT";
export type HaatAction = "APPROVE" | "REJECT" | "SUSPEND" | "CLOSE";
type Label = { labelBn: string; labelEn: string };

export type HaatListing = {
  id: string;
  sellerId: string;
  sellerName: string | null;
  status: HaatStatus;
  title: string;
  description: string | null;
  priceBdt: number | null;
  negotiable: boolean;
  category: Label & { id: string; code: string; type: "ANIMAL" | "POULTRY_LOT" | "PRODUCE" | "EQUIPMENT" };
  area: { name: string; nameBn: string } | null;
  photos: Array<{ assetId: string }>;
  species: Label | null;
  breed: Label | null;
  sex: "MALE" | "FEMALE" | "UNKNOWN" | null;
  ageDays: number | null;
  weightKg: number | null;
  weightMeasuredAt: string | null;
  shareHealth: boolean;
  medicineGivenRecently: boolean;
  withdrawalMeatUntil: string | null;
  withdrawalMilkUntil: string | null;
  count: number | null;
  avgWeightKg: number | null;
  produceKind: string | null;
  produceForm: "HARVESTED" | "STANDING" | null;
  quantity: number | null;
  unit: string | null;
  landDecimal: number | null;
  harvestDate: string | null;
  harvestBy: string | null;
  transport: string | null;
  animalName: string | null;
  rejectReason: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
};
export type HaatListingDetail = HaatListing & {
  sellerBanned: boolean;
  requestCount: number;
  reportCount: number;
  actions: HaatAction[];
  history: Array<{ id: string; action: string; reason: string | null; actorRole: string; createdAt: string }>;
};
export type HaatCounts = { pending: number; active: number; sold: number; suspended: number; reports: number };
export type HaatListingPage = { counts: HaatCounts; total: number; page: number; pageSize: number; listings: HaatListing[] };
export type HaatCategory = Label & { id: string; code: string; type: string; enabled: boolean; sortOrder: number; _count: { listings: number } };
export type HaatPrice = {
  id: string;
  species: string;
  breed: string | null;
  sex: "MALE" | "FEMALE" | null;
  minAgeDays: number | null;
  maxAgeDays: number | null;
  basis: "PER_KG_LIVE" | "PER_HEAD";
  minBdt: number;
  maxBdt: number;
  source: string | null;
  effectiveDate: string;
};
export type HaatSpecies = Label & { code: string; breeds: Array<Label & { code: string }> };
export type HaatReport = {
  id: string;
  reason: string;
  status: "OPEN" | "REVIEWED" | "DISMISSED" | "ACTIONED";
  createdAt: string;
  reporterId: string;
  reporterName: string | null;
  listing: { id: string; title: string; status: HaatStatus; sellerId: string; sellerName: string | null; sellerBanned: boolean };
  messages: Array<{ id: string; body: string; createdAt: string; senderId: string }>;
};
export type HaatLimitKey = "expiryDays" | "maxPhotos" | "maxActiveListings" | "maxDailyRequests" | "defaultDistanceKm";
export type HaatSettings = Record<HaatLimitKey, number> & { phoneRevealEnabled: boolean };

export const haatApi = {
  listings: (q: { status?: string; search?: string; categoryId?: string; page?: number; pageSize?: number }) => read<HaatListingPage>(q),
  listing: (id: string) => read<HaatListingDetail>({ resource: "listing", id }),
  moderate: (id: string, action: HaatAction, reason?: string) => write<{ status: HaatStatus }>({ id, action, reason }),
  categories: () => read<HaatCategory[]>({ resource: "categories" }),
  saveCategory: (row: Pick<HaatCategory, "id" | "labelBn" | "labelEn" | "enabled" | "sortOrder">) => write<HaatCategory>({ resource: "category", ...row }),
  prices: () => read<{ rows: HaatPrice[]; species: HaatSpecies[] }>({ resource: "prices" }),
  savePrice: (row: Omit<HaatPrice, "id"> & { id?: string }) => write<HaatPrice>({ resource: "price", ...row }),
  deletePrice: (id: string) => write<{ deleted: boolean }>({ resource: "price-delete", id }),
  reports: (status?: string) => read<HaatReport[]>({ resource: "reports", status }),
  settleReport: (id: string, status: "ACTIONED" | "DISMISSED") => write<HaatReport>({ resource: "report", id, status }),
  setSellerBan: (id: string, banned: boolean, reason?: string) => write<{ banned: boolean }>({ resource: "seller", id, banned, reason }),
  settings: () => read<HaatSettings & { limits: Record<HaatLimitKey, [number, number]> }>({ resource: "settings" }),
  saveSettings: (value: HaatSettings) => write<HaatSettings>({ resource: "settings", value }),
};
