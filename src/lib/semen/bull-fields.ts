import type { AdminMessageKey } from "@/lib/admin-i18n/messages";

/**
 * The breeding-bull field set, in one place.
 *
 * A bull is written from two surfaces now — the company portal's dossier editor and the central admin register —
 * and they must not drift: a column that is editable on one and invisible on the other is how a studbook ends up
 * with two answers for the same fact. So the sections, the label keys, the numeric keys and the "only what changed"
 * patch builder live here, and both surfaces render from them.
 *
 * Only scalar columns are described here. Media, progeny and the record book are child tables with their own
 * editors, and they stay where they are.
 */

export type BullFieldKind = "text" | "number" | "date" | "textarea" | "select";

export type BullFieldSpec = {
  key: string;
  labelKey: AdminMessageKey;
  kind?: BullFieldKind;
  hintKey?: AdminMessageKey;
  max?: number;
  step?: string;
  options?: readonly { value: string; labelKey: AdminMessageKey }[];
  placeholderKey?: AdminMessageKey;
};

export type BullFieldSection = {
  id: string;
  titleKey: AdminMessageKey;
  blurbKey: AdminMessageKey;
  fields: readonly BullFieldSpec[];
  wide?: readonly string[];
};

const BULL_HORN_OPTIONS = [
  { value: "", labelKey: "portal.bulls.optUnset" },
  { value: "HORNED", labelKey: "portal.bulls.optHorned" },
  { value: "POLLED", labelKey: "portal.bulls.optPolled" },
  { value: "DEHORNED", labelKey: "portal.bulls.optDehorned" },
] as const;

const BULL_SEMEN_TYPE_OPTIONS = [
  { value: "", labelKey: "portal.bulls.optUnset" },
  { value: "CONVENTIONAL", labelKey: "portal.bulls.optConventional" },
  { value: "SEXED_FEMALE", labelKey: "portal.bulls.optSexedFemale" },
  { value: "SEXED_MALE", labelKey: "portal.bulls.optSexedMale" },
] as const;

/** The dossier sections that carry columns, in the order a studbook page is read. */
export const BULL_DETAIL_SECTIONS: readonly BullFieldSection[] = [
  {
    id: "identity",
    titleKey: "portal.bulls.secIdentity",
    blurbKey: "portal.bulls.secIdentityBlurb",
    fields: [
      { key: "name", labelKey: "portal.bulls.f.name", max: 120, placeholderKey: "portal.bulls.phName" },
      { key: "nameBn", labelKey: "portal.bulls.f.nameBn", max: 160 },
      { key: "tagNo", labelKey: "portal.bulls.f.tagNo", max: 64 },
      { key: "nationalRegistrationNo", labelKey: "portal.bulls.f.national", max: 96 },
      { key: "registrationBody", labelKey: "portal.bulls.f.registrationBody", max: 120 },
      { key: "registrationDate", labelKey: "portal.bulls.f.registrationDate", kind: "date" },
      { key: "birthDate", labelKey: "portal.bulls.f.birthDate", kind: "date" },
      { key: "colorMarkings", labelKey: "portal.bulls.f.colorMarkings", max: 160 },
      { key: "hornStatus", labelKey: "portal.bulls.f.hornStatus", kind: "select", options: BULL_HORN_OPTIONS },
      { key: "countryOfOrigin", labelKey: "portal.bulls.f.countryOfOrigin", max: 96 },
      { key: "studName", labelKey: "portal.bulls.f.studName", max: 160 },
      { key: "importerName", labelKey: "portal.bulls.f.importerName", max: 160 },
      { key: "bloodline", labelKey: "portal.bulls.f.bloodline", max: 160 },
      { key: "semenType", labelKey: "portal.bulls.f.semenType", kind: "select", options: BULL_SEMEN_TYPE_OPTIONS },
      { key: "certifyingBody", labelKey: "portal.bulls.f.certifyingBody", max: 16 },
      { key: "certificationDate", labelKey: "portal.bulls.f.certificationDate", kind: "date" },
    ],
  },
  {
    id: "pedigree",
    titleKey: "portal.bulls.secPedigree",
    blurbKey: "portal.bulls.secPedigreeBlurb",
    fields: [
      { key: "sireName", labelKey: "portal.bulls.f.sireName", max: 160 },
      { key: "sireId", labelKey: "portal.bulls.f.sireId", max: 96 },
      { key: "sireBreed", labelKey: "portal.bulls.f.sireBreed", max: 96 },
      { key: "sireRegistrationNo", labelKey: "portal.bulls.f.sireReg", max: 96 },
      { key: "paternalGrandsireName", labelKey: "portal.bulls.f.paternalGrandsire", max: 160 },
      { key: "paternalGranddamName", labelKey: "portal.bulls.f.paternalGranddam", max: 160 },
      { key: "damName", labelKey: "portal.bulls.f.damName", max: 160 },
      { key: "damId", labelKey: "portal.bulls.f.damId", max: 96 },
      { key: "damBreed", labelKey: "portal.bulls.f.damBreed", max: 96 },
      { key: "damRegistrationNo", labelKey: "portal.bulls.f.damReg", max: 96 },
      { key: "damSireName", labelKey: "portal.bulls.f.damSire", max: 160 },
      { key: "maternalGranddamName", labelKey: "portal.bulls.f.maternalGranddam", max: 160 },
      { key: "damLactationCount", labelKey: "portal.bulls.f.damLactations", kind: "number", step: "1" },
      { key: "damDailyMilkLitres", labelKey: "portal.bulls.f.damDailyMilk", kind: "number", step: "0.1" },
      { key: "damTotalMilkLitres", labelKey: "portal.bulls.f.damTotalMilk", kind: "number", step: "1" },
      { key: "damFatPercent", labelKey: "portal.bulls.f.damFat", kind: "number", step: "0.01" },
      { key: "damProteinPercent", labelKey: "portal.bulls.f.damProtein", kind: "number", step: "0.01" },
    ],
  },
  {
    id: "body",
    titleKey: "portal.bulls.secBody",
    blurbKey: "portal.bulls.secBodyBlurb",
    fields: [
      { key: "birthWeightKg", labelKey: "portal.bulls.f.birthWeight", kind: "number", step: "0.1" },
      { key: "currentWeightKg", labelKey: "portal.bulls.f.currentWeight", kind: "number", step: "0.1" },
      { key: "heightAtWithersCm", labelKey: "portal.bulls.f.height", kind: "number", step: "0.1" },
      { key: "bodyLengthCm", labelKey: "portal.bulls.f.bodyLength", kind: "number", step: "0.1" },
      { key: "heartGirthCm", labelKey: "portal.bulls.f.heartGirth", kind: "number", step: "0.1" },
      {
        key: "bodyConditionScore",
        labelKey: "portal.bulls.f.bcs",
        kind: "number",
        step: "0.25",
        hintKey: "portal.bulls.hintBcs",
      },
    ],
  },
  {
    id: "proof",
    titleKey: "portal.bulls.secProof",
    blurbKey: "portal.bulls.secProofBlurb",
    fields: [
      { key: "conceptionRatePercent", labelKey: "portal.bulls.f.conception", kind: "number", step: "0.1" },
      { key: "easeOfCalvingScore", labelKey: "portal.bulls.f.easeCalving", kind: "number", step: "0.1" },
      { key: "stillbirthRatePercent", labelKey: "portal.bulls.f.stillbirth", kind: "number", step: "0.1" },
      { key: "repeatBreedingPercent", labelKey: "portal.bulls.f.repeatBreeding", kind: "number", step: "0.1" },
      { key: "inbreedingCoeffPercent", labelKey: "portal.bulls.f.inbreeding", kind: "number", step: "0.01" },
    ],
  },
];

/** The consumer copy block. Kept separate so the dossier can put progeny, history and media in front of it. */
export const BULL_COPY_SECTION: BullFieldSection = {
  id: "copy",
  titleKey: "portal.bulls.secCopy",
  blurbKey: "portal.bulls.secCopyBlurb",
  wide: ["taglineBn", "taglineEn", "summaryBn", "summaryEn", "descriptionBn", "descriptionEn"],
  fields: [
    { key: "taglineBn", labelKey: "portal.bulls.f.taglineBn", max: 200 },
    { key: "taglineEn", labelKey: "portal.bulls.f.taglineEn", max: 200 },
    { key: "summaryBn", labelKey: "portal.bulls.f.summaryBn", kind: "textarea", max: 600 },
    { key: "summaryEn", labelKey: "portal.bulls.f.summaryEn", kind: "textarea", max: 600 },
    { key: "descriptionBn", labelKey: "portal.bulls.f.descriptionBn", kind: "textarea", max: 20000 },
    { key: "descriptionEn", labelKey: "portal.bulls.f.descriptionEn", kind: "textarea", max: 20000 },
  ],
};

/** Every column-carrying section, in render order, for surfaces that show the whole record at once. */
export const BULL_FIELD_SECTIONS: readonly BullFieldSection[] = [...BULL_DETAIL_SECTIONS, BULL_COPY_SECTION];

const BULL_NUMERIC_KEYS: ReadonlySet<string> = new Set([
  "damLactationCount",
  "damDailyMilkLitres",
  "damTotalMilkLitres",
  "damFatPercent",
  "damProteinPercent",
  "birthWeightKg",
  "currentWeightKg",
  "heightAtWithersCm",
  "bodyLengthCm",
  "heartGirthCm",
  "bodyConditionScore",
  "conceptionRatePercent",
  "easeOfCalvingScore",
  "stillbirthRatePercent",
  "repeatBreedingPercent",
  "inbreedingCoeffPercent",
]);

const BULL_DATE_KEYS: ReadonlySet<string> = new Set(["birthDate", "registrationDate", "certificationDate"]);

export type BullDraft = Record<string, string>;

/** Dates arrive as ISO instants and go back out as `yyyy-mm-dd`, the only format an `<input type="date">` reads. */
const toDateInput = (iso: string | null): string => (iso ? iso.slice(0, 10) : "");

/** A form draft from a stored bull, one string per field, plus the code and the breed. */
export function bullDraftFrom(record: Record<string, unknown> | null): BullDraft {
  const draft: BullDraft = {};
  if (!record) return draft;
  draft.code = record.code === null || record.code === undefined ? "" : String(record.code);
  draft.breedId = record.breedId === null || record.breedId === undefined ? "" : String(record.breedId);
  for (const section of BULL_FIELD_SECTIONS) {
    for (const spec of section.fields) {
      const raw = record[spec.key];
      draft[spec.key] =
        BULL_DATE_KEYS.has(spec.key) && typeof raw === "string"
          ? toDateInput(raw)
          : raw === null || raw === undefined
            ? ""
            : String(raw);
    }
  }
  return draft;
}

export function bullFieldLabelKey(key: string): AdminMessageKey {
  for (const section of BULL_FIELD_SECTIONS) {
    const spec = section.fields.find((field) => field.key === key);
    if (spec) return spec.labelKey;
  }
  return "portal.bulls.f.generic";
}

export type BullPatchResult = {
  /** Only the fields that actually differ, ready to POST. */
  patch: Record<string, unknown>;
  /** The key of the first field that does not hold a number, or null. */
  invalidField: string | null;
};

/**
 * The diff between a draft and the record it was built from.
 *
 * Only what changed is sent, so a save never invents a difference for someone else to review — and an emptied
 * field goes out as `null`, not as `""`, because these columns are nullable and an empty string would fail the
 * server's date and number checks.
 */
export function buildBullScalarPatch(draft: BullDraft, base: BullDraft | null): BullPatchResult {
  const patch: Record<string, unknown> = {};
  for (const section of BULL_FIELD_SECTIONS) {
    for (const spec of section.fields) {
      const value = (draft[spec.key] ?? "").trim();
      if (base && (base[spec.key] ?? "") === value) continue;
      if (BULL_NUMERIC_KEYS.has(spec.key)) {
        if (value === "") {
          patch[spec.key] = null;
          continue;
        }
        const parsed = Number(value);
        if (!Number.isFinite(parsed)) return { patch, invalidField: spec.key };
        patch[spec.key] = parsed;
      } else if (BULL_DATE_KEYS.has(spec.key)) {
        patch[spec.key] = value === "" ? null : new Date(`${value}T00:00:00.000Z`).toISOString();
      } else {
        patch[spec.key] = value === "" ? null : value;
      }
    }
  }
  if (draft.breedId !== undefined && (base?.breedId ?? "") !== draft.breedId) {
    patch.breedId = draft.breedId === "" ? null : draft.breedId;
  }
  return { patch, invalidField: null };
}
