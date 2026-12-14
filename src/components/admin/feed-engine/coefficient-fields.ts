/** Metadata for the requirement-coefficient editor: labels, units and the reference each number comes from. */

export type SetStatus = "DRAFT" | "IN_REVIEW" | "ACTIVE" | "SUPERSEDED" | "WITHDRAWN";
export type SetRow = {
  id: string;
  versionNo: number;
  status: SetStatus;
  coefficients: Obj;
  sourceNote: string | null;
  reviewedAt: string | null;
  activatedAt: string | null;
  createdAt: string;
};
export type SetsResp = { items: SetRow[]; template: Obj };
export type Obj = Record<string, unknown>;

export const SETS_HREF = "/admin/feed-engine/requirement-sets";

export const STATUS_BN: Record<SetStatus, string> = {
  DRAFT: "খসড়া",
  IN_REVIEW: "পর্যালোচনায়",
  ACTIVE: "চালু",
  SUPERSEDED: "প্রতিস্থাপিত",
  WITHDRAWN: "প্রত্যাহৃত",
};
export const STATUS_VARIANT: Record<SetStatus, "neutral" | "warning" | "success" | "info" | "danger"> = {
  DRAFT: "neutral",
  IN_REVIEW: "warning",
  ACTIVE: "success",
  SUPERSEDED: "info",
  WITHDRAWN: "danger",
};
export const NEXT_MOVES: Record<SetStatus, { to: SetStatus; label: string; primary?: boolean }[]> = {
  DRAFT: [
    { to: "IN_REVIEW", label: "পর্যালোচনায় পাঠান" },
    { to: "WITHDRAWN", label: "প্রত্যাহার" },
  ],
  IN_REVIEW: [
    { to: "ACTIVE", label: "চালু করুন", primary: true },
    { to: "DRAFT", label: "খসড়ায় ফেরত" },
    { to: "WITHDRAWN", label: "প্রত্যাহার" },
  ],
  ACTIVE: [{ to: "SUPERSEDED", label: "বন্ধ করুন" }],
  SUPERSEDED: [],
  WITHDRAWN: [],
};
export const ACTIVATE_CONFIRM = "এটি চালু করলে বর্তমান চালু সেট বন্ধ হবে এবং সব কৃষকের হিসাব এই সহগে চলবে। নিশ্চিত?";

export const PURPOSES: [string, string][] = [
  ["DAIRY", "দুগ্ধবতী গাভী"],
  ["FATTENING", "মোটাতাজা"],
  ["GROWING", "বাড়ন্ত ষাঁড়"],
  ["CALF", "বাছুর (৩ মাসের বেশি)"],
  ["HEIFER", "বকনা"],
  ["DRY_PREGNANT", "গর্ভবতী (দুধ নেই)"],
  ["DRY_OPEN", "শুষ্ক (গর্ভবতী নয়)"],
];

export type Field = { path: string; label: string; unit?: string; ref?: string; step?: string };
export type Group = { id: string; title: string; description: string; fields: Field[] };

export const SCALAR_GROUPS: Group[] = [
  {
    id: "maintenance",
    title: "রক্ষণাবেক্ষণ",
    description: "প্রাণী শুধু বেঁচে থাকতে যা লাগে।",
    fields: [
      { path: "meMaintenancePerMetabolicKg", label: "রক্ষণাবেক্ষণে শক্তি (ME)", unit: "MJ / কেজি^০.৭৫", step: "0.0001", ref: "ICAR-NIANP 2013: ০.১৩২৫ Mcal ≈ ০.৫৫৪ MJ" },
      { path: "cpMaintenancePerMetabolicKg", label: "রক্ষণাবেক্ষণে প্রোটিন (CP)", unit: "গ্রাম / কেজি^০.৭৫", step: "0.01", ref: "ICAR-NIANP 2013 সারণি" },
      { path: "dmMaintenancePercentBw", label: "রক্ষণাবেক্ষণে শুষ্ক পদার্থ (DM)", unit: "দেহওজনের %", step: "0.01", ref: "ICAR: ২.১৬%" },
    ],
  },
  {
    id: "milk",
    title: "দুধ উৎপাদন",
    description: "প্রতি কেজি দুধের জন্য অতিরিক্ত চাহিদা (ফ্যাট % অনুযায়ী)।",
    fields: [
      { path: "milkMeMcalBase", label: "প্রতি কেজি দুধে ME — মূল", unit: "Mcal / কেজি", step: "0.01", ref: "ICAR ৩–৬% ফ্যাট সারি" },
      { path: "milkMeMcalPerFatPercent", label: "প্রতি ১% ফ্যাটে ME বাড়ে", unit: "Mcal / কেজি", step: "0.01", ref: "ICAR ৩–৬% ফ্যাট সারি" },
      { path: "milkCpGPerKg", label: "প্রতি কেজি দুধে প্রোটিন", unit: "গ্রাম / কেজি", step: "1", ref: "ICAR: ৯৬ গ্রাম" },
      { path: "milkDmBase", label: "প্রতি কেজি দুধে DM — মূল", unit: "কেজি / কেজি", step: "0.001", ref: "ICAR" },
      { path: "milkDmPerFatPercent", label: "প্রতি ১% ফ্যাটে DM বাড়ে", unit: "কেজি / কেজি", step: "0.001", ref: "ICAR" },
    ],
  },
  {
    id: "gain",
    title: "ওজন বৃদ্ধি",
    description: "বাড়ন্ত ও মোটাতাজা প্রাণীর জন্য।",
    fields: [
      { path: "kgain", label: "বৃদ্ধিতে শক্তি ব্যবহারের দক্ষতা (kg)", unit: "০–১", step: "0.01", ref: "NRC বিফ সমীকরণ (মিশ্র খাদ্য)" },
      { path: "cpPerKgGain.intercept", label: "প্রতি কেজি বৃদ্ধিতে প্রোটিন — ধ্রুবক", unit: "গ্রাম", step: "1", ref: "ICAR অল্পবয়সী বৃদ্ধির সারি থেকে ফিট" },
      { path: "cpPerKgGain.perKgBw", label: "দেহওজন বাড়লে প্রোটিন কমার হার", unit: "গ্রাম / কেজি ওজন", step: "0.01", ref: "ঐ" },
      { path: "cpPerKgGain.min", label: "প্রতি কেজি বৃদ্ধিতে প্রোটিনের সর্বনিম্ন", unit: "গ্রাম", step: "1", ref: "ঐ" },
      { path: "mjMePerKgTdn", label: "১ কেজি TDN = কত MJ ME", unit: "MJ", step: "0.01", ref: "প্রচলিত রূপান্তর ≈ ১৫.১" },
    ],
  },
  {
    id: "limits",
    title: "সাধারণ সীমা ও সতর্কসংকেত",
    description: "সব প্রাণীর জন্য প্রযোজ্য।",
    fields: [
      { path: "ndfIntakeCapPercentBw", label: "NDF খাওয়ার ঊর্ধ্বসীমা (পেট ভরার সীমা)", unit: "দেহওজনের %", step: "0.01", ref: "NRC/NASEM ≈ ১.২–১.৩%" },
      { path: "meDensityPractical", label: "ব্যবহারিক শক্তি-ঘনত্বের ঊর্ধ্বসীমা", unit: "MJ ME / কেজি DM", step: "0.1", ref: "রুমিন্যান্টে এর বেশি অবাস্তব" },
      { path: "caMin", label: "ক্যালসিয়াম ন্যূনতম (শুধু সংকেত)", unit: "% DM", step: "0.01", ref: "NRC" },
      { path: "pMin", label: "ফসফরাস ন্যূনতম (শুধু সংকেত)", unit: "% DM", step: "0.01", ref: "NRC" },
    ],
  },
  {
    id: "rationPolicy",
    title: "রেশন ভাগ (সাশ্রয়ী / সুষম / উচ্চমান)",
    description: "তিনটি রেশন কীভাবে আলাদা হবে: নিরাপত্তা-মার্জিন, কত কেজি দানা, কতটা আঁশ, আর “বেশি ব্যবহার” পছন্দের জোর। সব সংখ্যা DRAFT — ডাক্তার যাচাই করবেন।",
    fields: [
      { path: "rationPolicy.tierMargin.ECONOMY", label: "নিরাপত্তা-মার্জিন — সাশ্রয়ী", unit: "× চাহিদা", step: "0.01", ref: "১.০০ = ঠিক চাহিদা। DRAFT: ১.০০ / ১.০৮ / ১.১৬" },
      { path: "rationPolicy.tierMargin.BALANCED", label: "নিরাপত্তা-মার্জিন — সুষম", unit: "× চাহিদা", step: "0.01", ref: "১.০০ = ঠিক চাহিদা। DRAFT: ১.০০ / ১.০৮ / ১.১৬" },
      { path: "rationPolicy.tierMargin.HIGH", label: "নিরাপত্তা-মার্জিন — উচ্চমান", unit: "× চাহিদা", step: "0.01", ref: "১.০০ = ঠিক চাহিদা। DRAFT: ১.০০ / ১.০৮ / ১.১৬" },
      { path: "rationPolicy.dairyConcentrate.perKgMilk.ECONOMY", label: "গাভী: প্রতি কেজি দুধে দানা — সাশ্রয়ী", unit: "কেজি (কাঁচা)", step: "0.01", ref: "DRAFT: ০.৪৫ / ০.৫৫ / ০.৬৫" },
      { path: "rationPolicy.dairyConcentrate.perKgMilk.BALANCED", label: "গাভী: প্রতি কেজি দুধে দানা — সুষম", unit: "কেজি (কাঁচা)", step: "0.01", ref: "DRAFT: ০.৪৫ / ০.৫৫ / ০.৬৫" },
      { path: "rationPolicy.dairyConcentrate.perKgMilk.HIGH", label: "গাভী: প্রতি কেজি দুধে দানা — উচ্চমান", unit: "কেজি (কাঁচা)", step: "0.01", ref: "DRAFT: ০.৪৫ / ০.৫৫ / ০.৬৫" },
      { path: "rationPolicy.dairyConcentrate.base", label: "গাভী: দানার মূল (দুধ ছাড়াই)", unit: "কেজি/দিন", step: "0.1", ref: "DRAFT: ১.০ — দানা = মূল + (প্রতি কেজি দুধে × দুধ)" },
      { path: "rationPolicy.fatteningConcentratePercentBw.ECONOMY", label: "মোটাতাজা: দানা — সাশ্রয়ী", unit: "ওজনের % (কাঁচা)", step: "0.1", ref: "DRAFT: ০.৮ / ১.১ / ১.৪" },
      { path: "rationPolicy.fatteningConcentratePercentBw.BALANCED", label: "মোটাতাজা: দানা — সুষম", unit: "ওজনের % (কাঁচা)", step: "0.1", ref: "DRAFT: ০.৮ / ১.১ / ১.৪" },
      { path: "rationPolicy.fatteningConcentratePercentBw.HIGH", label: "মোটাতাজা: দানা — উচ্চমান", unit: "ওজনের % (কাঁচা)", step: "0.1", ref: "DRAFT: ০.৮ / ১.১ / ১.৪" },
      { path: "rationPolicy.roughageBonus.ECONOMY", label: "আঁশ বাড়তি ন্যূনতম — সাশ্রয়ী", unit: "শতাংশ-পয়েন্ট", step: "1", ref: "কেজি-নির্দেশ না থাকলে। DRAFT: ২০ / ১০ / ০" },
      { path: "rationPolicy.roughageBonus.BALANCED", label: "আঁশ বাড়তি ন্যূনতম — সুষম", unit: "শতাংশ-পয়েন্ট", step: "1", ref: "কেজি-নির্দেশ না থাকলে। DRAFT: ২০ / ১০ / ০" },
      { path: "rationPolicy.roughageBonus.HIGH", label: "আঁশ বাড়তি ন্যূনতম — উচ্চমান", unit: "শতাংশ-পয়েন্ট", step: "1", ref: "কেজি-নির্দেশ না থাকলে। DRAFT: ২০ / ১০ / ০" },
      { path: "rationPolicy.roughageFloorMax", label: "আঁশ ন্যূনতমের ঊর্ধ্বসীমা", unit: "% DM", step: "1", ref: "কোনো রেশনে আঁশ-ন্যূনতম এর বেশি হবে না। DRAFT: ৮০" },
      { path: "rationPolicy.guideRelaxMax", label: "দানা-নির্দেশ সর্বোচ্চ কতটা শিথিল", unit: "গুণ", step: "0.05", ref: "রেশন না মিললে ৪ ধাপে এই গুণ পর্যন্ত। DRAFT: ১.৫" },
      { path: "rationPolicy.lowYieldMilkKg", label: "কম-দুধ গাভীর সীমা", unit: "কেজি/দিন", step: "1", ref: "এর নিচে নিচের NDF সীমা। DRAFT: ১২" },
      { path: "rationPolicy.lowYieldNdfCapPercentBw", label: "কম-দুধ গাভীর NDF সীমা", unit: "ওজনের %", step: "0.05", ref: "DRAFT: ১.৫" },
      { path: "rationPolicy.preferredDiscount", label: "“বেশি ব্যবহার করতে চাই” খাদ্যের দাম-গুণক", unit: "০–১", step: "0.05", ref: "০.২৫ = অপটিমাইজার দাম এক-চতুর্থাংশ দেখে" },
      { path: "rationPolicy.limitedPenalty", label: "“কম ব্যবহার” খাদ্যের দাম-গুণক", unit: "গুণ", step: "0.1", ref: "DRAFT: ১.৬" },
    ],
  },
  {
    id: "pregnancy",
    title: "গর্ভাবস্থার শুরু",
    description: "এই দিন থেকে গর্ভের জন্য বাড়তি চাহিদা ধরা হয় (টেবিল নিচে)।",
    fields: [{ path: "pregnancyStartDay", label: "গর্ভাবস্থার বাড়তি চাহিদা শুরু", unit: "গর্ভধারণের পর দিন", step: "1", ref: "ICAR: ১৯০ দিন" }],
  },
];

/** Per-purpose columns (one number for each of the 7 groups). */
export const MATRIX: { path: string; breed?: string; label: string; unit: string; ref: string; step: string }[] = [
  { path: "dmiCapPercentBw", label: "খাওয়ার ঊর্ধ্বসীমা (DMI)", unit: "ওজনের % DM", ref: "ব্যবহারিক সর্বোচ্চ শুষ্ক খাদ্য", step: "0.1" },
  { path: "roughageMin", label: "আঁশ ন্যূনতম", unit: "% DM", ref: "রুমেন স্বাস্থ্য", step: "1" },
  { path: "roughageMax", label: "আঁশ সর্বোচ্চ", unit: "% DM", ref: "শক্তি ঘাটতি এড়াতে", step: "1" },
  { path: "concentrateMax", label: "দানা সর্বোচ্চ (অ্যাসিডোসিস সুরক্ষা)", unit: "% DM", ref: "DRAFT — ডাক্তারের যাচাই দরকার", step: "1" },
  { path: "ndfMin", label: "NDF ন্যূনতম", unit: "% DM", ref: "NRC / NASEM", step: "1" },
  { path: "cpFloor", label: "প্রোটিন ন্যূনতম", unit: "% DM", ref: "ব্যবহারিক সীমা", step: "0.5" },
  { path: "adgDefault", label: "দৈনিক বৃদ্ধি — ডিফল্ট", unit: "কেজি/দিন", ref: "ব্যবহারকারী না দিলে", step: "0.05" },
  { path: "adgCap", breed: "CROSSBRED", label: "দৈনিক বৃদ্ধির সীমা — ক্রসব্রিড", unit: "কেজি/দিন", ref: "০–৩", step: "0.05" },
  { path: "adgCap", breed: "EXOTIC", label: "দৈনিক বৃদ্ধির সীমা — এক্সোটিক", unit: "কেজি/দিন", ref: "০–৩", step: "0.05" },
];

export const PREWEANING_SCALARS: Field[] = [
  { path: "preWeaning.colostrumPercentBw", label: "প্রথম ২৪ ঘণ্টায় শালদুধ", unit: "ওজনের %", step: "0.5", ref: "৫–২০" },
  { path: "preWeaning.colostrumFirstFeedPercentBw", label: "প্রথম খাওয়ানোয় শালদুধ (জন্মের ১–২ ঘণ্টায়)", unit: "ওজনের %", step: "0.5", ref: "২–১০" },
  { path: "preWeaning.colostrumDays", label: "শালদুধ/ট্রানজিশন দুধের দিন", unit: "দিন", step: "1", ref: "১–৭" },
  { path: "preWeaning.milkPercentBw", label: "দৈনিক পূর্ণ দুধ", unit: "ওজনের %", step: "0.5", ref: "৫–২০" },
  { path: "preWeaning.milkMaxLitersPerDay", label: "দৈনিক দুধের সর্বোচ্চ", unit: "লিটার", step: "0.5", ref: "২–১২" },
  { path: "preWeaning.feedsPerDayEarly", label: "প্রথম ২ সপ্তাহে দিনে কতবার", unit: "বার", step: "1", ref: "১–৬" },
  { path: "preWeaning.feedsPerDayLater", label: "পরে দিনে কতবার", unit: "বার", step: "1", ref: "১–৬" },
  { path: "preWeaning.weaningTaperDays", label: "দুধ ছাড়ার আগে দুধ অর্ধেক করার দিন", unit: "দিন", step: "1", ref: "০–২১" },
  { path: "preWeaning.weaningDayMin", label: "সবচেয়ে আগে দুধ ছাড়ার বয়স", unit: "দিন", step: "1", ref: "২৮–১২০" },
  { path: "preWeaning.weaningDayDefault", label: "সাধারণ দুধ ছাড়ার বয়স", unit: "দিন", step: "1", ref: "≥ সবচেয়ে আগের বয়স" },
  { path: "preWeaning.weaningStarterKgThreshold", label: "দুধ ছাড়তে স্টার্টার খাওয়া (টানা ৩ দিন)", unit: "কেজি/দিন", step: "0.1", ref: "০.২–২" },
  { path: "preWeaning.waterFromDay", label: "পরিষ্কার পানি শুরু", unit: "জন্মের পর দিন", step: "1", ref: "০–১৪" },
  { path: "preWeaning.starter.cpMin", label: "স্টার্টার: প্রোটিন ন্যূনতম", unit: "% DM", step: "0.5", ref: "" },
  { path: "preWeaning.starter.tdnMin", label: "স্টার্টার: TDN ন্যূনতম", unit: "% DM", step: "0.5", ref: "" },
  { path: "preWeaning.starter.ndfMin", label: "স্টার্টার: NDF ন্যূনতম", unit: "% DM", step: "0.5", ref: "" },
  { path: "preWeaning.starter.ndfMax", label: "স্টার্টার: NDF সর্বোচ্চ", unit: "% DM", step: "0.5", ref: "" },
  { path: "preWeaning.starter.roughageMax", label: "স্টার্টার: আঁশ সর্বোচ্চ", unit: "% DM", step: "0.5", ref: "" },
];

export const BAND_TABLES: { path: string; title: string; unit: string }[] = [
  { path: "preWeaning.starterPercentBwByAge", title: "বয়স অনুযায়ী স্টার্টার (কাঁচা ওজন)", unit: "দেহওজনের %" },
  { path: "preWeaning.foragePercentBwDmByAge", title: "বয়স অনুযায়ী আঁশ-খাদ্য (DM)", unit: "দেহওজনের %" },
];

export const REFERENCES: string[] = [
  "ICAR-NIANP (2013) — Nutrient Requirements of Cattle and Buffaloes (প্রধান ভিত্তি; দ্বিতীয়-সূত্র থেকে সংগৃহীত সংখ্যা মূল সারণির সাথে মিলিয়ে নিন)",
  "NRC (2001) Nutrient Requirements of Dairy Cattle; NASEM (2021)",
  "NRC (2016) Nutrient Requirements of Beef Cattle — বৃদ্ধি/মোটাতাজার সমীকরণ",
];

const labelMap = new Map<string, string>();
SCALAR_GROUPS.forEach((g) => g.fields.forEach((f) => labelMap.set(f.path, f.label)));
PREWEANING_SCALARS.forEach((f) => labelMap.set(f.path, f.label));
labelMap.set("version", "সংস্করণের নাম");
const purposeName = new Map(PURPOSES);

export function pathLabel(path: string): string {
  const direct = labelMap.get(path);
  if (direct) return direct;
  const parts = path.split(".");
  const m = MATRIX.find((x) => path.startsWith(`${x.path}.`) && !x.path.includes("."));
  if (m && parts.length === 2) return `${m.label} — ${purposeName.get(parts[1]!) ?? parts[1]}`;
  if (parts[0] === "adgCap" && parts.length === 3) return `দৈনিক বৃদ্ধির সীমা (${parts[2] === "EXOTIC" ? "এক্সোটিক" : "ক্রসব্রিড"}) — ${purposeName.get(parts[1]!) ?? parts[1]}`;
  if (parts[0] === "pregnancyTable") return `গর্ভাবস্থা টেবিল, সারি ${Number(parts[1]) + 1}: ${parts[2]}`;
  const band = BAND_TABLES.find((b) => path.startsWith(`${b.path}.`));
  if (band) return `${band.title}, সারি ${Number(parts[2]) + 1}: ${parts[3] === "fromDay" ? "বয়স (দিন)" : "মান"}`;
  return path;
}

export const getPath = (o: Obj, path: string): unknown =>
  path.split(".").reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Obj)[k] : undefined), o);

export function setPath(o: Obj, path: string, v: unknown): Obj {
  const [h, ...rest] = path.split(".");
  if (!h) return o;
  if (rest.length === 0) return { ...o, [h]: v };
  const child = o[h];
  const next: unknown = Array.isArray(child) ? child : child && typeof child === "object" ? child : {};
  if (Array.isArray(next)) {
    const [idx, ...tail] = rest;
    const arr = [...next] as unknown[];
    const i = Number(idx);
    arr[i] = tail.length === 0 ? v : setPath((arr[i] as Obj) ?? {}, tail.join("."), v);
    return { ...o, [h]: arr };
  }
  return { ...o, [h]: setPath(next as Obj, rest.join("."), v) };
}

export function flatten(o: unknown, prefix = "", out: Map<string, unknown> = new Map()): Map<string, unknown> {
  if (Array.isArray(o)) o.forEach((v, i) => flatten(v, prefix ? `${prefix}.${i}` : String(i), out));
  else if (o && typeof o === "object") Object.entries(o as Obj).forEach(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k, out));
  else out.set(prefix, o);
  return out;
}

export function diff(base: Obj, cur: Obj): { path: string; before: unknown; after: unknown }[] {
  const a = flatten(base);
  const b = flatten(cur);
  const keys = new Set([...a.keys(), ...b.keys()]);
  const out: { path: string; before: unknown; after: unknown }[] = [];
  keys.forEach((k) => {
    if (a.get(k) !== b.get(k)) out.push({ path: k, before: a.get(k), after: b.get(k) });
  });
  return out;
}

/** Instant checks (the server repeats and decides). */
export function quickChecks(c: Obj): string[] {
  const p: string[] = [];
  const pm = (k: string) => Number(getPath(c, `rationPolicy.tierMargin.${k}`));
  if (!(pm("ECONOMY") <= pm("BALANCED") && pm("BALANCED") <= pm("HIGH"))) p.push("রেশন ভাগ: নিরাপত্তা-মার্জিন সাশ্রয়ী → উচ্চমানে কমতে পারবে না");
  const dk = (k: string) => Number(getPath(c, `rationPolicy.dairyConcentrate.perKgMilk.${k}`));
  if (!(dk("ECONOMY") <= dk("BALANCED") && dk("BALANCED") <= dk("HIGH"))) p.push("রেশন ভাগ: প্রতি কেজি দুধে দানা সাশ্রয়ী → উচ্চমানে কমতে পারবে না");
  const fk = (k: string) => Number(getPath(c, `rationPolicy.fatteningConcentratePercentBw.${k}`));
  if (!(fk("ECONOMY") <= fk("BALANCED") && fk("BALANCED") <= fk("HIGH"))) p.push("রেশন ভাগ: মোটাতাজার দানা % সাশ্রয়ী → উচ্চমানে কমতে পারবে না");
  for (const [k, name] of PURPOSES) {
    const g = (path: string) => Number(getPath(c, `${path}.${k}`));
    const lo = g("roughageMin");
    const hi = g("roughageMax");
    const cm = g("concentrateMax");
    if (lo > hi) p.push(`${name}: আঁশ ন্যূনতম (${lo}) সর্বোচ্চের (${hi}) বেশি`);
    if (100 - cm > hi) p.push(`${name}: দানা সর্বোচ্চ ${cm}% হলে আঁশ কমপক্ষে ${100 - cm}% লাগে, কিন্তু আঁশ সর্বোচ্চ ${hi}%`);
    const d = g("adgDefault");
    for (const b of ["CROSSBRED", "EXOTIC"]) {
      const cap = Number(getPath(c, `adgCap.${k}.${b}`));
      if (d > cap) p.push(`${name}: ডিফল্ট বৃদ্ধি (${d}) ${b === "EXOTIC" ? "এক্সোটিক" : "ক্রসব্রিড"} সীমার (${cap}) বেশি`);
    }
  }
  return p;
}

const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

/** Fill keys that older stored sets lack (e.g. concentrateMax, adgCap) from the template; existing values are kept. */
export function fillMissing(template: Obj, cur: Obj): Obj {
  const out: Obj = { ...cur };
  for (const [k, tv] of Object.entries(template)) {
    const v = out[k];
    if (v === undefined || v === null) out[k] = JSON.parse(JSON.stringify(tv)) as unknown;
    else if (isObj(tv) && isObj(v)) out[k] = fillMissing(tv, v);
  }
  return out;
}

export function filledPaths(before: Obj, after: Obj): string[] {
  const a = flatten(before);
  return [...flatten(after).keys()].filter((k) => !a.has(k));
}

export const MOVE_CONFIRM: Partial<Record<SetStatus, { title: string; message: string; confirmLabel: string; danger: boolean }>> = {
  ACTIVE: { title: "সেট চালু করবেন?", message: ACTIVATE_CONFIRM, confirmLabel: "হ্যাঁ, চালু করুন", danger: false },
  SUPERSEDED: { title: "চালু সেট বন্ধ করবেন?", message: "এটি বন্ধ করলে কোনো সেট চালু থাকবে না এবং কৃষকের রেশন হিসাব বন্ধ হয়ে যাবে। নতুন সেট চালু না করা পর্যন্ত এটি ফেরানো যাবে না। চালিয়ে যাবেন?", confirmLabel: "হ্যাঁ, বন্ধ করুন", danger: true },
  WITHDRAWN: { title: "সেট প্রত্যাহার করবেন?", message: "প্রত্যাহার করা সেট আর ব্যবহার বা সম্পাদনা করা যাবে না। চালিয়ে যাবেন?", confirmLabel: "হ্যাঁ, প্রত্যাহার করুন", danger: true },
};
