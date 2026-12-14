/** Structured dose (mirror of the backend DoseSpec). The web never calculates a dose: previews come from the server. */
export type DoseBasis = "PER_KG" | "FIXED" | "WEIGHT_BANDS";
export type DoseUnitKind = "WHOLE_HALF" | "WHOLE" | "VOLUME";

export type DoseSpec = {
  basis: DoseBasis;
  unitKind: DoseUnitKind;
  unitLabelBn: string;
  ingredients?: { name: string; mgPerKg: number; mgPerUnit: number }[];
  unitsPerKg?: number;
  fixedUnits?: number;
  bands?: { fromKg: number; toKg: number | null; units: number }[];
  extendUnitsPerKg?: number;
  maxUnits?: number;
  minWeightKg?: number;
  maxWeightKg?: number;
  tolerance?: number;
  toleranceOver?: number;
};
export type DoseEntry = { speciesFamilies: string[]; targetCodes?: string[]; spec: DoseSpec };

export const FAMILIES: { value: string; label: string }[] = [
  { value: "CATTLE", label: "গরু/মহিষ" },
  { value: "SMALL_RUMINANT", label: "ছাগল/ভেড়া" },
  { value: "POULTRY", label: "পোল্ট্রি" },
  { value: "PET", label: "কুকুর/বিড়াল" },
  { value: "HORSE", label: "ঘোড়া" },
];

/** Text-field draft of one entry (all numbers as strings so typing never produces NaN). */
export type EntryDraft = {
  families: string[];
  targets: string;
  basis: DoseBasis;
  unitKind: DoseUnitKind;
  unitLabelBn: string;
  direct: boolean;
  unitsPerKg: string;
  ingredients: { name: string; mgPerKg: string; mgPerUnit: string }[];
  fixedUnits: string;
  bands: { fromKg: string; toKg: string; units: string }[];
  extendUnitsPerKg: string;
  maxUnits: string;
  minWeightKg: string;
  maxWeightKg: string;
  tolerancePct: string;
  toleranceOverPct: string;
};

export const newDraft = (): EntryDraft => ({
  families: ["CATTLE"], targets: "", basis: "PER_KG", unitKind: "WHOLE_HALF", unitLabelBn: "বোলাস", direct: false, unitsPerKg: "",
  ingredients: [{ name: "", mgPerKg: "", mgPerUnit: "" }], fixedUnits: "", bands: [{ fromKg: "", toKg: "", units: "" }], extendUnitsPerKg: "",
  maxUnits: "", minWeightKg: "", maxWeightKg: "", tolerancePct: "", toleranceOverPct: "",
});

const n = (s: string): number | undefined => (s.trim() === "" || Number.isNaN(Number(s)) ? undefined : Number(s));
const s2 = (v: number | undefined | null): string => (v === undefined || v === null ? "" : String(v));

export function draftToEntry(d: EntryDraft): DoseEntry {
  const spec: DoseSpec = { basis: d.basis, unitKind: d.unitKind, unitLabelBn: d.unitLabelBn.trim() };
  if (d.basis === "PER_KG") {
    if (d.direct) { const v = n(d.unitsPerKg); if (v !== undefined) spec.unitsPerKg = v; }
    else spec.ingredients = d.ingredients.map((i) => ({ name: i.name.trim(), mgPerKg: n(i.mgPerKg) ?? 0, mgPerUnit: n(i.mgPerUnit) ?? 0 }));
  } else if (d.basis === "FIXED") { const v = n(d.fixedUnits); if (v !== undefined) spec.fixedUnits = v; }
  else {
    spec.bands = d.bands.map((b) => ({ fromKg: n(b.fromKg) ?? -1, toKg: b.toKg.trim() === "" ? null : (n(b.toKg) ?? -1), units: n(b.units) ?? 0 }));
    const e = n(d.extendUnitsPerKg); if (e !== undefined) spec.extendUnitsPerKg = e;
  }
  for (const [k, v] of [["maxUnits", d.maxUnits], ["minWeightKg", d.minWeightKg], ["maxWeightKg", d.maxWeightKg]] as const) { const x = n(v); if (x !== undefined) spec[k] = x; }
  const t = n(d.tolerancePct); if (t !== undefined) spec.tolerance = t / 100;
  const o = n(d.toleranceOverPct); if (o !== undefined) spec.toleranceOver = o / 100;
  const targets = d.targets.split(",").map((x) => x.trim()).filter(Boolean);
  return { speciesFamilies: d.families, ...(targets.length ? { targetCodes: targets } : {}), spec };
}

export function entryToDraft(e: DoseEntry): EntryDraft {
  const sp = e.spec;
  return {
    families: e.speciesFamilies, targets: (e.targetCodes ?? []).join(", "), basis: sp.basis, unitKind: sp.unitKind, unitLabelBn: sp.unitLabelBn,
    direct: sp.unitsPerKg !== undefined, unitsPerKg: s2(sp.unitsPerKg),
    ingredients: (sp.ingredients ?? []).length ? sp.ingredients!.map((i) => ({ name: i.name, mgPerKg: s2(i.mgPerKg), mgPerUnit: s2(i.mgPerUnit) })) : [{ name: "", mgPerKg: "", mgPerUnit: "" }],
    fixedUnits: s2(sp.fixedUnits),
    bands: (sp.bands ?? []).length ? sp.bands!.map((b) => ({ fromKg: s2(b.fromKg), toKg: s2(b.toKg), units: s2(b.units) })) : [{ fromKg: "", toKg: "", units: "" }],
    extendUnitsPerKg: s2(sp.extendUnitsPerKg), maxUnits: s2(sp.maxUnits), minWeightKg: s2(sp.minWeightKg), maxWeightKg: s2(sp.maxWeightKg),
    tolerancePct: sp.tolerance === undefined ? "" : String(Math.round(sp.tolerance * 100)), toleranceOverPct: sp.toleranceOver === undefined ? "" : String(Math.round(sp.toleranceOver * 100)),
  };
}

export const PREVIEW_WEIGHTS = [50, 140, 150, 280, 350, 390, 450, 640, 660, 680];

/** One-line summary of an entry for read-only views (the review page). */
export function summarizeEntry(e: DoseEntry): string {
  const fam = e.speciesFamilies.map((f) => FAMILIES.find((x) => x.value === f)?.label ?? f).join("/");
  const sp = e.spec;
  const tgt = e.targetCodes?.length ? ` [${e.targetCodes.join(", ")}]` : "";
  let body = "";
  if (sp.basis === "PER_KG") body = sp.unitsPerKg !== undefined ? `${sp.unitsPerKg} ${sp.unitLabelBn}/কেজি` : (sp.ingredients ?? []).map((i) => `${i.name} ${i.mgPerKg} মি.গ্রা./কেজি (${i.mgPerUnit} মি.গ্রা./${sp.unitLabelBn})`).join(" + ");
  else if (sp.basis === "FIXED") body = `${sp.fixedUnits} ${sp.unitLabelBn} প্রাণীপ্রতি`;
  else body = (sp.bands ?? []).map((b) => `${b.fromKg}–${b.toKg ?? "∞"} কেজি: ${b.units}`).join("; ") + (sp.extendUnitsPerKg ? `; ওপরে ${sp.extendUnitsPerKg}/কেজি` : "");
  return `${fam}${tgt}: ${body}`;
}
