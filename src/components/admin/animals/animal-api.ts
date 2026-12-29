import type { RecordRow } from "@/components/admin/customers/customer-api";

type Pick = (bn: string, en: string) => string;
export type Named = { code: string; labelBn: string; labelEn: string };
export type AnimalStatus = "ACTIVE" | "SOLD" | "DECEASED" | "ARCHIVED";

export type AnimalRow = {
  id: string;
  name: string | null;
  tag: string | null;
  photoUrl: string | null;
  kind: string;
  species: Named;
  breed: Named | null;
  breedNote: string | null;
  sex: string;
  bornAt: string | null;
  bornApprox: boolean;
  stage: string | null;
  status: AnimalStatus;
  weightKg: string | null;
  weighedAt: string | null;
  owner: { userId: string; name: string | null; phone: string | null };
  farm: string | null;
  createdAt: string;
};
export type AnimalPage = { rows: AnimalRow[]; next: string | null; prev: string | null; total: { count: number; more: boolean }; capped: boolean };
export type AnimalStats = {
  total: number;
  active: number;
  sick: number;
  left: number;
  addedToday: number;
  added7Days: number;
  bySpecies: (Named & { kind: string; count: number })[];
  asOf: string;
};
export type AnimalCatalog = (Named & { kind: string; breeds: Named[] })[];

type Planned = { bn: string; en: string; on: string } | null;
export type AnimalDetail = {
  id: string;
  name: string | null;
  tag: string | null;
  kind: string;
  species: Named;
  breed: Named | null;
  breedNote: string | null;
  sex: "MALE" | "FEMALE" | "UNKNOWN";
  bornAt: string | null;
  bornApprox: boolean;
  ageMonths: number | null;
  color: string | null;
  notes: string | null;
  status: AnimalStatus;
  deleted: boolean;
  stage: string | null;
  stageSince: string | null;
  createdAt: string;
  updatedAt: string;
  /** The newest photo of each side. */
  photos: { id: string; angle: string; url: string; at: string }[];
  /** Support staff: the owner's name and phone arrive partly hidden. */
  masked: boolean;
  owner: { userId: string; customerId: string; name: string | null; phone: string | null };
  farm: { id: string; name: string; type: string; active: boolean; place: string | null; shed: string | null } | null;
  weight: { kg: string; at: string; source: string; girthCm: string | null; lengthCm: string | null } | null;
  photoAnalysis: { status: string; weightKg: string | null; bodyCondition: string | null; at: string } | null;
  reproduction: { pregnant: boolean | null; conceivedOn: string | null; lactating: boolean | null } | null;
  family: { id: string; relation: "MOTHER" | "CALF"; name: string | null; sex: string; bornAt: string | null; status: string }[];
  care: {
    ration: { tier: string; costPerDay: string; until: string | null } | null;
    vaccinePlanId: string | null;
    nextVaccine: Planned;
    dewormPlanId: string | null;
    nextDeworm: Planned;
    checkin: { status: string; day: string; signs: string[] } | null;
    milk30Days: string | null;
    lastMilkOn: string | null;
  };
  left: { date: string | null; buyer: string | null; priceTk: string | null; note: string | null } | null;
  counts: { photos: number; services: number; treatments: number; vaccinations: number; dewormings: number };
  can: Record<"edit" | "leave" | "restore" | "seePrivate", boolean>;
};

export type PhotoRow = RecordRow & { angle: string; url: string | null };

export const STAGES = ["DAIRY_MILKING", "DRY", "CLOSE_UP", "HEIFER", "CALF", "GROWING", "FATTENING", "BREEDING_BULL", "SICK_ISOLATED"] as const;
export const STATUSES: AnimalStatus[] = ["ACTIVE", "SOLD", "DECEASED", "ARCHIVED"];
export const SEXES = ["FEMALE", "MALE", "UNKNOWN"] as const;

export const labelOf = (x: { labelBn: string; labelEn: string }, pick: Pick): string => pick(x.labelBn, x.labelEn);

/** What to call an animal: many are registered with only a tag, or with neither name nor tag. */
export const animalName = (a: { name: string | null; tag: string | null; species: Named }, pick: Pick): string =>
  a.name || (a.tag ? `${labelOf(a.species, pick)} ${a.tag}` : pick(`নামহীন ${a.species.labelBn}`, `Unnamed ${a.species.labelEn.toLowerCase()}`));

/** Whole months between a birth date and now, on the calendar. */
export function monthsSince(iso: string, now = new Date()): number {
  const b = new Date(iso);
  const months = (now.getUTCFullYear() - b.getUTCFullYear()) * 12 + now.getUTCMonth() - b.getUTCMonth() - (now.getUTCDate() < b.getUTCDate() ? 1 : 0);
  return Math.max(0, months);
}

export function ageText(bornAt: string | null, approx: boolean, pick: Pick, n: (v: number) => string): string {
  if (!bornAt) return "—";
  const m = monthsSince(bornAt);
  const years = Math.floor(m / 12);
  const months = m % 12;
  const plural = (v: number, word: string) => `${v} ${word}${v === 1 ? "" : "s"}`;
  const text = [
    ...(years ? [pick(`${n(years)} বছর`, plural(years, "year"))] : []),
    ...(months || !years ? [pick(`${n(months)} মাস`, plural(months, "month"))] : []),
  ].join(" ");
  return approx ? pick(`প্রায় ${text}`, `about ${text}`) : text;
}
