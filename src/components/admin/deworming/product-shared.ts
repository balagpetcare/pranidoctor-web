import type { PackRow } from "./DewormingPacksPrices";
import type { DoseEntry } from "./dose-shared";

export type Repro = "ALLOWED" | "DEFER" | "CONTRAINDICATED" | "UNKNOWN";

export type Product = {
  id: string;
  code: string;
  brandNameBn: string;
  brandNameEn: string;
  genericNameBn: string;
  genericNameEn: string;
  companyId: string | null;
  company: { id: string; nameBn: string; nameEn: string } | null;
  targetCodes: string[];
  groupCodes: string[];
  drugClass: string | null;
  routeBn: string | null;
  labelDoseText: string | null;
  ageRestrictionText: string | null;
  meatDays: number | null;
  meatProhibited: boolean;
  milkHours: number | null;
  milkProhibited: boolean;
  eggDays: number | null;
  eggProhibited: boolean;
  registrationNumber: string | null;
  registrationExpiry: string | null;
  labelVersion: string | null;
  labelUrl: string | null;
  verification: "UNVERIFIED" | "VERIFIED" | "WITHDRAWN";
  isActive: boolean;
  pregnancyPolicy: Repro;
  pregnancyEarlyPolicy: Repro;
  pregnancyMidPolicy: Repro;
  pregnancyLatePolicy: Repro;
  /** Hint from the formulary sentence; never applied automatically. */
  reproSuggestion?: { pregnancy: { early: Repro; mid: Repro; late: Repro }; lactation: Repro; hintsBn: string[] };
  lactationPolicy: Repro;
  reproNoteBn: string | null;
  useCategories: string[];
  parasiteClasses: string[];
  dosageForm: string | null;
  strengthText: string | null;
  sourceNote: string | null;
  sourceConfidence: string | null;
  labelImageFileIds: string[];
  /** Structured doses per species/target; null/[] = not set. */
  doseSpec?: DoseEntry[] | null;
  packs: PackRow[];
};

export const USE_CATS: { value: string; label: string }[] = [
  { value: "CATTLE_BUFFALO", label: "গরু/মহিষ" },
  { value: "GOAT_SHEEP", label: "ছাগল/ভেড়া" },
  { value: "POULTRY", label: "পোল্ট্রি" },
  { value: "DOG_CAT", label: "কুকুর/বিড়াল" },
  { value: "HORSE", label: "ঘোড়া" },
  { value: "OTHER", label: "অন্যান্য" },
];
export const useCatName = (v: string) => USE_CATS.find((x) => x.value === v)?.label ?? v;
export const FORMS = ["BOLUS", "TABLET", "POWDER", "SUSPENSION", "SOLUTION", "SYRUP", "INJECTION", "POUR_ON", "PASTE", "GEL", "OTHER"];
export const PARASITE_BN: Record<string, string> = { NEMATODE: "গোল কৃমি", CESTODE: "ফিতা কৃমি", TREMATODE: "লিভার ফ্লুক", ECTO: "বাহ্যিক পরজীবী" };

export type Check = { key: string; label: string; ok: boolean; required: boolean };
/** Mirrors the server gate for VERIFIED (required) plus useful extras (recommended). */
export function checks(p: Product, animalGroups: ReadonlySet<string> = new Set()): Check[] {
  const needsRepro = p.groupCodes.some((g) => animalGroups.has(g));
  return [
    { key: "company", label: "কোম্পানি", ok: !!p.companyId, required: true },
    { key: "target", label: "কৃমির ধরন ও গ্রুপ", ok: p.targetCodes.length > 0 && p.groupCodes.length > 0, required: true },
    { key: "reg", label: "রেজিস্ট্রেশন নম্বর", ok: !!p.registrationNumber, required: true },
    { key: "exp", label: "রেজিস্ট্রেশনের মেয়াদ", ok: !!p.registrationExpiry, required: true },
    { key: "label", label: "লেবেল সংস্করণ", ok: !!p.labelVersion, required: true },
    { key: "dose", label: "লেবেলের মাত্রা", ok: !!p.labelDoseText, required: true },
    { key: "photo", label: "লেবেলের ছবি", ok: (p.labelImageFileIds ?? []).length > 0, required: true },
    { key: "repro", label: "গর্ভাবস্থা ও দুগ্ধকালের নীতি", ok: !needsRepro || ((p.pregnancyPolicy ?? "UNKNOWN") !== "UNKNOWN" && (p.lactationPolicy ?? "UNKNOWN") !== "UNKNOWN"), required: true },
    { key: "packs", label: "প্যাক", ok: (p.packs ?? []).length > 0, required: false },
    { key: "price", label: "দাম", ok: (p.packs ?? []).some((k) => k.prices.length > 0), required: false },
    { key: "route", label: "প্রয়োগ পদ্ধতি", ok: !!p.routeBn, required: false },
  ];
}
export const missingRequired = (p: Product, g?: ReadonlySet<string>) => checks(p, g).filter((c) => c.required && !c.ok).map((c) => c.label);
export const completeness = (p: Product, g?: ReadonlySet<string>) => {
  const c = checks(p, g);
  return Math.round((c.filter((x) => x.ok).length / c.length) * 100);
};

export type Expiry = "none" | "expired" | "soon" | "ok";
export function expiryState(p: Product): Expiry {
  if (!p.registrationExpiry) return "none";
  const d = new Date(p.registrationExpiry).getTime();
  const now = Date.now();
  if (d < now) return "expired";
  return d - now < 90 * 86400000 ? "soon" : "ok";
}

/** Withdrawal as shown: blank = unknown (never "0"). */
export function wd(days: number | null, prohibited: boolean, unit: string): string {
  return prohibited ? "নিষিদ্ধ" : days === null ? "অজানা" : `${days} ${unit}`;
}
