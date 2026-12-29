import type { AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import type { AdminLang } from "@/lib/admin-i18n/messages";
import { ORGANIZATION_TYPE_LABEL_BN, type AdminOrganizationType } from "@/lib/portal/organization-types";

/**
 * Bengali/English label tables for the Portals section.
 *
 * Enum values arrive from the API (`ORG_ADMIN`, `PENDING_VERIFICATION`, …) and cannot go through `t()`, which is keyed
 * on static UI strings. Same shape as `admin/doctors/doctor-labels.ts`: a `[bn, en]` pair per value plus a function that
 * takes the active language, so no screen keeps its own second copy of a translation.
 */
type Pair = readonly [bn: string, en: string];

const pair = (value: Pair | undefined, lang: AdminLang): string | undefined =>
  value ? value[lang === "bn" ? 0 : 1] : undefined;

/** The English half of `ORGANIZATION_TYPE_LABEL_BN`, kept beside it so the two can never drift apart. */
const ORGANIZATION_TYPE_LABEL_EN: Readonly<Record<AdminOrganizationType, string>> = {
  MEDICINE_COMPANY: "Medicine company",
  SEMEN_COMPANY: "Semen / breeding company",
  REGULATOR: "Veterinary Council (regulator)",
  GOVT_AUTHORITY: "Government authority",
};

/** Falls back to the raw enum when a new type reaches the admin before this table does. */
export function orgTypeLabel(type: string, lang: AdminLang): string {
  const bn = ORGANIZATION_TYPE_LABEL_BN[type as AdminOrganizationType];
  if (!bn) return type;
  return lang === "bn" ? bn : ORGANIZATION_TYPE_LABEL_EN[type as AdminOrganizationType];
}

const ORG_STATUS: Record<string, Pair> = {
  PENDING: ["অপেক্ষমাণ", "Pending"],
  ACTIVE: ["সক্রিয়", "Active"],
  SUSPENDED: ["স্থগিত", "Suspended"],
};

export function orgStatusLabel(status: string, lang: AdminLang): string {
  return pair(ORG_STATUS[status], lang) ?? status;
}

export function orgStatusVariant(status: string): AdminBadgeVariant {
  if (status === "ACTIVE") return "success";
  if (status === "SUSPENDED") return "danger";
  return "warning";
}

const ORG_ROLE: Record<string, Pair> = {
  ORG_ADMIN: ["প্রতিষ্ঠান অ্যাডমিন", "Organisation admin"],
  ORG_ANALYST: ["বিশ্লেষক", "Analyst"],
  ORG_VIEWER: ["দর্শক", "Viewer"],
};

export function orgRoleLabel(role: string, lang: AdminLang): string {
  return pair(ORG_ROLE[role], lang) ?? role;
}

export function memberStateLabel(isActive: boolean, lang: AdminLang): string {
  return isActive ? (lang === "bn" ? "সক্রিয়" : "Active") : lang === "bn" ? "নিষ্ক্রিয়" : "Inactive";
}

export function memberStateVariant(isActive: boolean): AdminBadgeVariant {
  return isActive ? "success" : "neutral";
}

/** A preset carries its own two labels from the API; the key is only the fallback. */
export function presetLabel(
  key: string | null,
  labelBn: string | null | undefined,
  labelEn: string | null | undefined,
  lang: AdminLang,
): string | null {
  if (!key) return null;
  return (lang === "bn" ? labelBn : labelEn) ?? labelBn ?? key;
}

const DATASET: Record<string, Pair> = {
  MEDICINE_USAGE: ["ওষুধের ব্যবহার", "Medicine usage"],
  SEMEN_USAGE: ["সিমেনের ব্যবহার", "Semen usage"],
  DOCTOR_REGISTRY: ["ডাক্তার রেজিস্ট্রি", "Doctor registry"],
  COMPLIANCE: ["কমপ্লায়েন্স", "Compliance"],
  CASE_REVIEW: ["কেস পর্যালোচনা", "Case review"],
  DISEASE_SURVEILLANCE: ["রোগ নজরদারি", "Disease surveillance"],
};

export function datasetLabel(key: string, lang: AdminLang): string {
  return pair(DATASET[key], lang) ?? key;
}

const GRANT_LEVEL: Record<string, Pair> = {
  AGGREGATE: ["সংখ্যাভিত্তিক (aggregate)", "Aggregate"],
  DEIDENTIFIED: ["পরিচয়বিহীন", "De-identified"],
  IDENTIFIED: ["পরিচয়সহ (সময়সীমা ও কেস সহ)", "Identified (with case and expiry)"],
};

export function grantLevelLabel(key: string, lang: AdminLang): string {
  return pair(GRANT_LEVEL[key], lang) ?? key;
}

const BATCH_STATUS: Record<string, Pair> = {
  PENDING_VERIFICATION: ["যাচাই বাকি", "Pending verification"],
  APPROVED: ["অনুমোদিত", "Approved"],
  EXPIRED: ["মেয়াদোত্তীর্ণ", "Expired"],
  REJECTED: ["বাতিল", "Rejected"],
  WITHDRAWN: ["প্রত্যাহার", "Withdrawn"],
};

export function batchStatusLabel(status: string, lang: AdminLang): string {
  return pair(BATCH_STATUS[status], lang) ?? status;
}

export function batchStatusVariant(status: string): AdminBadgeVariant {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED") return "danger";
  if (status === "EXPIRED") return "danger";
  if (status === "PENDING_VERIFICATION") return "warning";
  return "neutral";
}

const BATCH_ORIGIN: Record<string, Pair> = {
  TECHNICIAN_REPORTED: ["টেকনিশিয়ান", "Technician"],
  COMPANY: ["কোম্পানি", "Company"],
  ADMIN: ["অ্যাডমিন", "Admin"],
};

export function batchOriginLabel(origin: string, lang: AdminLang): string {
  return pair(BATCH_ORIGIN[origin], lang) ?? origin;
}

const TERM_KIND: Record<string, Pair> = {
  MEDICINE: ["ওষুধ", "Medicine"],
  DISEASE: ["রোগ", "Disease"],
};

export function termKindLabel(kind: string, lang: AdminLang): string {
  return pair(TERM_KIND[kind], lang) ?? kind;
}

const SEMEN_REVIEW_KIND: Record<string, Pair> = {
  UPDATE: ["তথ্য সংশোধন", "Record correction"],
  CERTIFICATE: ["স্বাস্থ্য সনদ", "Health certificate"],
  SUSPEND: ["টেকনিশিয়ান স্থগিত", "Technician suspension"],
  DELETE: ["টেকনিশিয়ান অপসারণ", "Technician removal"],
};

export function semenReviewKindLabel(kind: string, lang: AdminLang): string {
  return pair(SEMEN_REVIEW_KIND[kind], lang) ?? kind;
}

const SEMEN_ALERT_STATE: Record<string, Pair> = {
  OPEN: ["খোলা", "Open"],
  ACKNOWLEDGED: ["স্বীকৃত", "Acknowledged"],
  RESOLVED: ["সমাধান", "Resolved"],
};

export function semenAlertStateLabel(state: string, lang: AdminLang): string {
  return pair(SEMEN_ALERT_STATE[state], lang) ?? state;
}

export function semenAlertStateVariant(state: string): AdminBadgeVariant {
  if (state === "OPEN") return "warning";
  if (state === "RESOLVED") return "neutral";
  return "info";
}

const SEMEN_BULL_STATUS: Record<string, Pair> = {
  DRAFT: ["খসড়া", "Draft"],
  PENDING_VERIFICATION: ["যাচাইয়ের অপেক্ষায়", "Pending verification"],
  APPROVED: ["অনুমোদিত", "Approved"],
  REJECTED: ["বাতিল", "Rejected"],
  RETIRED: ["অবসরপ্রাপ্ত", "Retired"],
  NTRC_RECORD: ["এনটিআরসি রেকর্ড", "NTRC record"],
};

export function semenBullStatusLabel(status: string, lang: AdminLang): string {
  return pair(SEMEN_BULL_STATUS[status], lang) ?? status.replaceAll("_", " ").toLowerCase();
}

export function semenBullStatusVariant(status: string): AdminBadgeVariant {
  if (status === "APPROVED") return "success";
  if (status === "REJECTED" || status === "RETIRED") return "danger";
  if (status === "PENDING_VERIFICATION") return "warning";
  return "neutral";
}

/** The stock state of one bull, the same four values `BullControlState` carries. */
const SEMEN_BULL_STOCK_STATE: Record<string, Pair> = {
  OK: ["স্টক ঠিক", "OK"],
  EXPIRING: ["মেয়াদ শেষ হচ্ছে", "Expiring"],
  EMPTY_IN_FIELD: ["মাঠে নেই", "Empty in field"],
  OUT_OF_STOCK: ["স্টক শেষ", "Out of stock"],
};

export function semenBullStockStateLabel(state: string, lang: AdminLang): string {
  return pair(SEMEN_BULL_STOCK_STATE[state], lang) ?? state.replaceAll("_", " ").toLowerCase();
}

export function semenBullStockStateVariant(state: string): AdminBadgeVariant {
  if (state === "OUT_OF_STOCK") return "danger";
  if (state === "EXPIRING") return "warning";
  if (state === "EMPTY_IN_FIELD") return "info";
  return "success";
}

/**
 * The proposed record, flattened for a review queue: `key=value` pairs, with arrays reduced to a count so a
 * document upload does not push the row to a screen of JSON.
 */
export function proposedSummary(value: unknown, lang: AdminLang): string {
  if (!value || typeof value !== "object") return "—";
  const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== null && v !== undefined);
  if (entries.length === 0) return "—";
  const fileCount = (count: number): string => (lang === "bn" ? `${count}টি ফাইল` : `${count} files`);
  return entries
    .map(([key, v]) => `${key}=${Array.isArray(v) ? fileCount(v.length) : String(v)}`)
    .join(", ");
}

const SEMEN_ALERT_KIND: Record<string, Pair> = {
  LOW_STOCK: ["কম স্টক", "Low stock"],
  EXPIRING_BATCH: ["মেয়াদ শেষ হচ্ছে", "Expiring batch"],
  DEMAND_SPIKE: ["চাহিদা বেড়েছে", "Demand spike"],
  ISSUE_DISPUTED: ["ইস্যু বিতর্কিত", "Issue disputed"],
};

export function semenAlertKindLabel(kind: string, lang: AdminLang): string {
  return pair(SEMEN_ALERT_KIND[kind], lang) ?? kind;
}

const SEMEN_LINK_STATUS: Record<string, Pair> = {
  INVITED: ["আমন্ত্রিত", "Invited"],
  ACTIVE: ["সক্রিয়", "Active"],
  ENDED: ["শেষ", "Ended"],
};

export function semenLinkStatusLabel(status: string, lang: AdminLang): string {
  return pair(SEMEN_LINK_STATUS[status], lang) ?? status;
}

export function semenLinkStatusVariant(status: string): AdminBadgeVariant {
  if (status === "ACTIVE") return "success";
  if (status === "ENDED") return "neutral";
  return "warning";
}

const SEMEN_PREGNANCY: Record<string, Pair> = {
  CONFIRMED: ["গর্ভবতী", "Pregnant"],
  NOT_PREGNANT: ["গর্ভবতী নয়", "Not pregnant"],
  UNKNOWN: ["যাচাই হয়নি", "Not verified"],
};

export function semenPregnancyLabel(value: string, lang: AdminLang): string {
  return pair(SEMEN_PREGNANCY[value], lang) ?? value;
}
