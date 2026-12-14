/**
 * Mirror of the backend's default band generator (pranidoctor-backend core/qurbani-growth.ts), used only by the
 * "rebuild table from mature weight and peak gain" helper. The server stays the authority: it validates every save.
 */
export type GRange = { min: number; max: number };
export type PackageKey = "HIGH" | "MEDIUM" | "LOW";
export type GrowthBand = { fromKg: number; toKg: number; adg: Record<PackageKey, GRange> };
export type GrowthEvidence = "ESTIMATE" | "LITERATURE" | "FIELD_VERIFIED";
/** Catalogue breed code (what the farmer picks in the app). One growth table per code. */
export type GrowthBreed = string;
export type GrowthBreedConfig = { nameBn: string; matureWeightKg: number; peakAdgKgPerDay: number; evidence: GrowthEvidence; note?: string; bands: GrowthBand[] };
export type GrowthConfig = { adaptationDays: number; adaptationFactor: number; breeds: Record<GrowthBreed, GrowthBreedConfig> };
/** Used by the server when a breed has no table of its own. */
export const FALLBACK_BREED = "CROSSBRED";
export const EVIDENCE_GROWTH_BN: Record<GrowthEvidence, string> = {
  ESTIMATE: "খসড়া অনুমান — যাচাই বাকি",
  LITERATURE: "গবেষণা/বই থেকে মেলানো",
  FIELD_VERIFIED: "মাঠের ওজন-ডেটায় যাচাইকৃত",
};

const SHARE: Record<PackageKey, GRange> = { HIGH: { min: 0.85, max: 1.0 }, MEDIUM: { min: 0.55, max: 0.7 }, LOW: { min: 0.15, max: 0.3 } };
const CURVE: [number, number][] = [[0.1, 0.45], [0.2, 0.65], [0.3, 0.9], [0.4, 1.0], [0.6, 1.0], [0.75, 0.75], [0.9, 0.45], [1.0, 0.4], [1.15, 0.25], [1.3, 0.15]];
const EDGES = [0, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 2000];
const r2 = (v: number) => Math.round(v * 100) / 100;

function curveShare(x: number): number {
  const first = CURVE[0];
  const last = CURVE[CURVE.length - 1];
  if (x <= first[0]) return first[1];
  if (x >= last[0]) return last[1];
  for (let i = 1; i < CURVE.length; i++) {
    const a = CURVE[i - 1];
    const b = CURVE[i];
    if (x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  return last[1];
}

export function buildBands(matureWeightKg: number, peakAdgKgPerDay: number): GrowthBand[] {
  const bands: GrowthBand[] = [];
  for (let i = 0; i < EDGES.length - 1; i++) {
    const fromKg = EDGES[i];
    const toKg = EDGES[i + 1];
    const mid = i === 0 ? 75 : i === EDGES.length - 2 ? 650 : (fromKg + toKg) / 2;
    const ceiling = peakAdgKgPerDay * curveShare(mid / matureWeightKg);
    const adg = {} as Record<PackageKey, GRange>;
    (["HIGH", "MEDIUM", "LOW"] as PackageKey[]).forEach((k) => {
      adg[k] = { min: r2(ceiling * SHARE[k].min), max: r2(ceiling * SHARE[k].max) };
    });
    bands.push({ fromKg, toKg, adg });
  }
  return bands;
}

export const bandLabel = (b: GrowthBand) => (b.fromKg === 0 ? `১০০ কেজি পর্যন্ত` : b.toKg >= 1000 ? `${b.fromKg}+ কেজি` : `${b.fromKg}–${b.toKg} কেজি`);

/** A starting table for a breed that has none yet (admin then adjusts the numbers). */
export function newBreedConfig(nameBn: string): GrowthBreedConfig {
  return { nameBn, matureWeightKg: 500, peakAdgKgPerDay: 1.0, evidence: "ESTIMATE", note: "খসড়া অনুমান: গবেষণার সঙ্গে মিলিয়ে নিন।", bands: buildBands(500, 1.0) };
}
