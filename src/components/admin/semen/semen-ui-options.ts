/**
 * UI-only semen admin enums (mirrors Prisma enums in prisma/schema.prisma).
 * Must not import Prisma — safe for Client Components.
 *
 * Every entry carries both languages: the enum value travels to the API untouched, and only the label follows the
 * admin language toggle. Callers render `optionLabel(option, lang)`, never `option.label`, so no screen keeps a
 * second copy of a translation.
 */

import type { AdminLang } from "@/lib/admin-i18n/messages";

type Option = { readonly value: string; readonly label: string; readonly labelBn: string };

/** Label for the active admin language. `label` is English, `labelBn` is Bengali. */
export function optionLabel(option: Option, lang: AdminLang): string {
  return lang === "en" ? option.label : option.labelBn;
}

export const ANIMAL_TYPE_OPTIONS = [
  { value: "CATTLE", label: "Cattle", labelBn: "গরু" },
  { value: "GOAT", label: "Goat", labelBn: "ছাগল" },
  { value: "POULTRY", label: "Poultry", labelBn: "হাঁস-মুরগি" },
  { value: "DOG", label: "Dog", labelBn: "কুকুর" },
  { value: "CAT", label: "Cat", labelBn: "বিড়াল" },
  { value: "OTHER", label: "Other", labelBn: "অন্যান্য" },
] as const;

export type AnimalTypeValue = (typeof ANIMAL_TYPE_OPTIONS)[number]["value"];

export const SEMEN_PRODUCT_KIND_OPTIONS = [
  { value: "NORMAL", label: "Normal", labelBn: "সাধারণ" },
  { value: "SEXED", label: "Sexed", labelBn: "সেক্সড" },
  { value: "PREMIUM", label: "Premium", labelBn: "প্রিমিয়াম" },
  { value: "IMPORTED", label: "Imported", labelBn: "আমদানি করা" },
  { value: "LOCAL", label: "Local", labelBn: "স্থানীয়" },
  { value: "OTHER", label: "Other", labelBn: "অন্যান্য" },
] as const;

export type SemenProductKindValue = (typeof SEMEN_PRODUCT_KIND_OPTIONS)[number]["value"];

export const SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft", labelBn: "খসড়া" },
  { value: "PENDING_REVIEW", label: "Pending review", labelBn: "পর্যালোচনার অপেক্ষায়" },
  { value: "APPROVED", label: "Approved", labelBn: "অনুমোদিত" },
  { value: "REJECTED", label: "Rejected", labelBn: "প্রত্যাখ্যাত" },
] as const;

export type SemenTemplateApprovalStatusValue =
  (typeof SEMEN_TEMPLATE_APPROVAL_STATUS_OPTIONS)[number]["value"];

export const SEMEN_PROVIDER_VERIFICATION_STATUS_OPTIONS = [
  { value: "UNVERIFIED", label: "Unverified", labelBn: "অযাচাইকৃত" },
  { value: "PARTNER", label: "Partner", labelBn: "পার্টনার" },
  { value: "OFFICIAL", label: "Official", labelBn: "সরকারি" },
] as const;

export type SemenProviderVerificationStatusValue =
  (typeof SEMEN_PROVIDER_VERIFICATION_STATUS_OPTIONS)[number]["value"];

export const SEMEN_TEMPLATE_MEDIA_KIND_OPTIONS = [
  { value: "COVER", label: "Cover", labelBn: "কভার" },
  { value: "GALLERY", label: "Gallery", labelBn: "গ্যালারি" },
  { value: "VIDEO_UPLOAD", label: "Video upload", labelBn: "ভিডিও আপলোড" },
  { value: "VIDEO_URL", label: "Video URL", labelBn: "ভিডিও URL" },
] as const;

export type SemenTemplateMediaKindValue =
  (typeof SEMEN_TEMPLATE_MEDIA_KIND_OPTIONS)[number]["value"];

/** Default when adding a new media row (matches prior Prisma enum default). */
export const DEFAULT_SEMEN_TEMPLATE_MEDIA_KIND: SemenTemplateMediaKindValue = "COVER";
