"use client";

import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";

import { useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminBadge } from "@/components/admin-ui/AdminBadge";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { useCattleBreeds } from "./CattleBreeds";
import {
  bandLabel,
  buildBands,
  EVIDENCE_GROWTH_BN,
  FALLBACK_BREED,
  newBreedConfig,
  type GrowthBand,
  type GrowthBreed,
  type GrowthBreedConfig,
  type GrowthConfig,
  type GrowthEvidence,
  type PackageKey,
} from "./growth-curve";

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btn =
  "inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-sm font-medium text-blue-800 shadow-sm transition hover:bg-blue-100 disabled:opacity-50 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-200";
const btnSolid =
  "inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50";
const TINT: Record<PackageKey, { head: string; cell: string; dot: string; card: string; text: string }> = {
  HIGH: { head: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200", cell: "border-emerald-300 bg-emerald-50/70 focus:border-emerald-500 dark:border-emerald-800 dark:bg-emerald-950/30", dot: "bg-emerald-600", card: "border-t-emerald-600", text: "text-emerald-700" },
  MEDIUM: { head: "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200", cell: "border-amber-300 bg-amber-50/70 focus:border-amber-500 dark:border-amber-800 dark:bg-amber-950/30", dot: "bg-amber-500", card: "border-t-amber-500", text: "text-amber-700" },
  LOW: { head: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200", cell: "border-slate-300 bg-slate-50 focus:border-slate-500 dark:border-slate-700 dark:bg-slate-900/40", dot: "bg-slate-500", card: "border-t-slate-500", text: "text-slate-600" },
};
const cellCls = (k: PackageKey) => `w-[4.5rem] rounded-md border px-1.5 py-1 text-right text-xs outline-none focus:ring-1 focus:ring-blue-300 ${TINT[k].cell}`;
const label = "grid gap-1 text-sm";

const KEYS: PackageKey[] = ["HIGH", "MEDIUM", "LOW"];
const KEY_BN: Record<PackageKey, string> = { HIGH: "উচ্চ", MEDIUM: "মধ্যম", LOW: "নিম্ন" };
const EVIDENCE_VARIANT: Record<GrowthEvidence, "warning" | "info" | "success"> = { ESTIMATE: "warning", LITERATURE: "info", FIELD_VERIFIED: "success" };

type PreviewPkg = {
  key: PackageKey;
  nameBn: string;
  adgNowKgPerDay: { min: number; max: number };
  adgKgPerDay: { min: number; max: number };
  gainKg: { min: number; max: number };
  liveWeightKg: { min: number; max: number };
  meatKg: { min: number; max: number };
  monthly: { day: number; weightKg: { min: number; max: number } }[];
  nearMatureWeight: boolean;
};
type Preview = { weightKg: number; days: number; matureWeightKg: number; packages: PreviewPkg[] };

const PKG_COLOR: Record<PackageKey, string> = { HIGH: "#15803d", MEDIUM: "#d97706", LOW: "#475569" };

function WeightChart({ start, data }: Readonly<{ start: number; data: PreviewPkg[] }>) {
  const W = 560;
  const H = 200;
  const pad = { l: 44, r: 12, t: 12, b: 24 };
  const maxDay = Math.max(1, ...data.flatMap((p) => p.monthly.map((m) => m.day)));
  const all = data.flatMap((p) => p.monthly.map((m) => m.weightKg.max)).concat(start);
  const lo = Math.floor((Math.min(start, ...data.flatMap((p) => p.monthly.map((m) => m.weightKg.min))) - 10) / 10) * 10;
  const hi = Math.ceil((Math.max(...all) + 10) / 10) * 10;
  const x = (d: number) => pad.l + (d / maxDay) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - lo) / Math.max(1, hi - lo)) * (H - pad.t - pad.b);
  const line = (p: PreviewPkg, side: "min" | "max") => [`${x(0)},${y(start)}`, ...p.monthly.map((m) => `${x(m.day)},${y(m.weightKg[side])}`)].join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xl" role="img" aria-label="দিনের সঙ্গে গরুর আনুমানিক ওজন">
      {[0, 0.5, 1].map((t) => {
        const v = Math.round(lo + (hi - lo) * t);
        return (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="#d4d4d8" strokeDasharray="3 3" />
            <text x={pad.l - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="#71717a">
              {v}
            </text>
          </g>
        );
      })}
      <text x={W - pad.r} y={H - 6} textAnchor="end" fontSize="10" fill="#71717a">
        দিন → {maxDay}
      </text>
      {data.map((p) => (
        <g key={p.key}>
          <polygon points={`${line(p, "max")} ${line(p, "min").split(" ").reverse().join(" ")}`} fill={PKG_COLOR[p.key]} fillOpacity="0.14" />
          <polyline points={line(p, "max")} fill="none" stroke={PKG_COLOR[p.key]} strokeWidth="1.6" />
          <polyline points={line(p, "min")} fill="none" stroke={PKG_COLOR[p.key]} strokeWidth="1.6" strokeDasharray="4 3" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Weight- and breed-dependent daily gain. One table per breed group (weight band × package, min..max kg/day);
 * a live preview shows what a given animal would get over the feeding period using the edited (unsaved) table.
 */
export function QurbaniGrowthEditor({ growth, onChange }: Readonly<{ growth: GrowthConfig; onChange: (g: GrowthConfig) => void }>) {
  const [picked, setPicked] = useState<GrowthBreed>("");
  const [pvWeight, setPvWeight] = useState("295");
  const [pvDays, setPvDays] = useState("");
  const [pv, setPv] = useState<Preview | null>(null);
  const [pvBusy, setPvBusy] = useState(false);
  const { breeds: catalog, error: catalogError } = useCattleBreeds();
  // Tabs are exactly the breeds the farmer sees in the app (catalogue order); before it loads, the saved tables.
  const tabs = (catalog ?? []).filter((b) => b.isActive).map((b) => ({ code: b.code, label: b.labelBn, img: b.imageUrl }));
  const tabList = catalog ? tabs : Object.entries(growth.breeds).map(([code, v]) => ({ code, label: v.nameBn, img: null as string | null }));
  const breed = tabList.some((t) => t.code === picked) ? picked : (tabList[0]?.code ?? FALLBACK_BREED);
  const breedLabel = tabList.find((t) => t.code === breed)?.label ?? breed;
  const c: GrowthBreedConfig | undefined = growth.breeds[breed];

  const setBreedCfg = (patch: Partial<GrowthBreedConfig>) => c && onChange({ ...growth, breeds: { ...growth.breeds, [breed]: { ...c, ...patch } } });
  const setBand = (i: number, k: PackageKey, side: "min" | "max", v: number) =>
    c && setBreedCfg({ bands: c.bands.map((b, j): GrowthBand => (j === i ? { ...b, adg: { ...b.adg, [k]: { ...b.adg[k], [side]: v } } } : b)) });

  async function runPreview() {
    setPvBusy(true);
    try {
      const body = { weightKg: Number(pvWeight), growthBreed: breed, growth, ...(pvDays.trim() ? { days: Number(pvDays) } : {}) };
      const r = await readAdminJson<Preview>(
        await adminFetch("/api/admin/feed-engine/qurbani/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      );
      setPv(r);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "প্রিভিউ ব্যর্থ");
    } finally {
      setPvBusy(false);
    }
  }

  const rowProblem = (b: GrowthBand): string | null => {
    if (b.adg.HIGH.max < b.adg.MEDIUM.max || b.adg.MEDIUM.max < b.adg.LOW.max) return "উচ্চ ≥ মধ্যম ≥ নিম্ন হতে হবে";
    for (const k of KEYS) if (b.adg[k].min > b.adg[k].max) return `${KEY_BN[k]}: কম > বেশি`;
    return null;
  };

  return (
    <AdminFormSection
      title="ওজন ও জাত অনুযায়ী দৈনিক ওজন বৃদ্ধি"
      description="সব গরু একই হারে বাড়ে না। জাত ও এখনকার ওজন ধরে প্রতিটি প্যাকেজে সর্বনিম্ন–সর্বোচ্চ কত কেজি/দিন বাড়তে পারে, এখানে ঠিক হয়। পরিণত ওজনের কাছাকাছি গেলে বৃদ্ধি আপনিই কমে। এই টেবিল থেকেই কৃষকের ওজন-হিসাব ও রেশনের লক্ষ্য আসে।"
    >
      <AdminToastNotice message={catalogError} kind="error" />
      <p className="mb-2 text-sm text-zinc-600 dark:text-zinc-300">নিচের জাতগুলো ঠিক তা-ই, যা কৃষক অ্যাপে দেখেন। প্রতিটির নিজের টেবিল — অন্য জাতের সঙ্গে মেশে না।</p>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="জাত">
        {tabList.map((t) => {
          const on = t.code === breed;
          const has = Boolean(growth.breeds[t.code]);
          return (
            <button
              key={t.code}
              role="tab"
              aria-selected={on}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition ${on ? "border-blue-600 bg-blue-600 font-semibold text-white shadow" : "border-zinc-300 bg-white hover:border-blue-300 hover:bg-blue-50 dark:border-zinc-600 dark:bg-zinc-900"}`}
              onClick={() => {
                setPicked(t.code);
                setPv(null);
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {t.img ? <img src={t.img} alt="" className="h-7 w-10 rounded object-cover" /> : null}
              {t.label}
              {!has ? <span className={`rounded-full px-1.5 text-[10px] ${on ? "bg-white/25" : "bg-amber-100 text-amber-800"}`}>টেবিল নেই</span> : null}
            </button>
          );
        })}
      </div>

      {!c ? (
        <div className="mt-4 rounded-xl border border-dashed border-amber-400 bg-amber-50 p-5 text-sm">
          <p className="font-medium text-amber-900">{breedLabel} জাতের নিজস্ব টেবিল এখনো নেই।</p>
          <p className="mt-1 text-amber-900/80">এখন কৃষক এই জাত বাছলে &quot;{growth.breeds[FALLBACK_BREED]?.nameBn ?? FALLBACK_BREED}&quot; জাতের টেবিল ব্যবহার হচ্ছে। এই জাতের আলাদা টেবিল বানিয়ে সংখ্যা ঠিক করুন।</p>
          <button className={btnSolid + " mt-3"} onClick={() => onChange({ ...growth, breeds: { ...growth.breeds, [breed]: newBreedConfig(breedLabel) } })}>
            ＋ {breedLabel} জাতের টেবিল বানান
          </button>
        </div>
      ) : (
        <>
      {breed === FALLBACK_BREED ? <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">যে জাতের নিজস্ব টেবিল নেই, তার জন্য এই টেবিল ব্যবহার হয়।</p> : null}

      <div className="mt-4 grid gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4 md:grid-cols-4 dark:border-blue-900 dark:bg-blue-950/20">
        <label className={label}>
          <span>পরিণত ওজন (কেজি, ষাঁড়/খাসি)</span>
          <input className={input} type="number" min={100} max={1200} value={c.matureWeightKg} onChange={(e) => setBreedCfg({ matureWeightKg: Number(e.target.value) })} />
        </label>
        <label className={label}>
          <span>সর্বোচ্চ বৃদ্ধি (কেজি/দিন, উচ্চ প্যাকেজ)</span>
          <input className={input} type="number" step={0.05} min={0.1} max={2.5} value={c.peakAdgKgPerDay} onChange={(e) => setBreedCfg({ peakAdgKgPerDay: Number(e.target.value) })} />
        </label>
        <label className={label}>
          <span>তথ্যের অবস্থা</span>
          <select className={input} value={c.evidence} onChange={(e) => setBreedCfg({ evidence: e.target.value as GrowthEvidence })}>
            {(Object.keys(EVIDENCE_GROWTH_BN) as GrowthEvidence[]).map((k) => (
              <option key={k} value={k}>
                {EVIDENCE_GROWTH_BN[k]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button
            className={btnSolid}
            onClick={() => {
              setBreedCfg({ bands: buildBands(c.matureWeightKg, c.peakAdgKgPerDay) });
              toast.success("পরিণত ওজন ও সর্বোচ্চ বৃদ্ধি থেকে টেবিল নতুন করে বানানো হয়েছে (সংরক্ষণ বাকি)");
            }}
          >
            টেবিল নতুন করে বানান
          </button>
        </div>
        <label className={`${label} md:col-span-4`}>
          <span>নোট / উৎস (কোন গবেষণা বা বই থেকে মেলালেন)</span>
          <input className={input} value={c.note ?? ""} maxLength={400} onChange={(e) => setBreedCfg({ note: e.target.value })} />
        </label>
      </div>
      <div className="mt-2">
        <AdminBadge variant={EVIDENCE_VARIANT[c.evidence]}>{EVIDENCE_GROWTH_BN[c.evidence]}</AdminBadge>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-200 shadow-sm dark:border-zinc-700">
        <table className="min-w-full text-sm">
          <thead>
            <tr>
              <th className="bg-zinc-100 px-3 py-2.5 text-left font-semibold dark:bg-zinc-800">ওজনের ধাপ</th>
              {KEYS.map((k) => (
                <th key={k} className={`px-3 py-2.5 text-center font-semibold ${TINT[k].head}`}>
                  <span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${TINT[k].dot}`} />
                  {KEY_BN[k]} <span className="text-xs font-normal opacity-80">(কম – বেশি, কেজি/দিন)</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 [&>tr:nth-child(even)]:bg-zinc-50/70 dark:[&>tr:nth-child(even)]:bg-zinc-900/40">
            {c.bands.map((b, i) => {
              const problem = rowProblem(b);
              return (
                <tr key={`${b.fromKg}-${b.toKg}`} className={problem ? "bg-red-50 dark:bg-red-950/30" : undefined}>
                  <td className="whitespace-nowrap px-3 py-1.5 font-medium">
                    {bandLabel(b)}
                    {problem ? <span className="ml-2 text-xs text-rose-700">{problem}</span> : null}
                  </td>
                  {KEYS.map((k) => (
                    <td key={k} className="px-3 py-1.5">
                      <div className="flex items-center justify-center gap-1">
                        <input className={cellCls(k)} type="number" step={0.05} min={0} max={2.5} value={b.adg[k].min} onChange={(e) => setBand(i, k, "min", Number(e.target.value))} aria-label={`${bandLabel(b)} ${KEY_BN[k]} কম`} />
                        <span>–</span>
                        <input className={cellCls(k)} type="number" step={0.05} min={0} max={2.5} value={b.adg[k].max} onChange={(e) => setBand(i, k, "max", Number(e.target.value))} aria-label={`${bandLabel(b)} ${KEY_BN[k]} বেশি`} />
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-zinc-500">
        দুই ধাপের মাঝামাঝি ওজনে বৃদ্ধি সমানভাবে ধাপে ধাপে বদলায় (লাফ নেই)। &quot;উচ্চ ≥ মধ্যম ≥ নিম্ন&quot; না হলে সংরক্ষণ হবে না। নিম্ন প্যাকেজের &quot;কম&quot; ০ হলে গরু শুধু বেঁচে থাকার মতো খাচ্ছে ধরা হয়।
      </p>

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <label className={label}>
          <span>শুরুতে মানিয়ে নেওয়ার দিন (দানাদার ধীরে ধীরে)</span>
          <input className={input} type="number" min={0} max={45} value={growth.adaptationDays} onChange={(e) => onChange({ ...growth, adaptationDays: Number(e.target.value) })} />
        </label>
        <label className={label}>
          <span>ওই সময়ের বৃদ্ধির গুণক (০.৩–১)</span>
          <input className={input} type="number" step={0.05} min={0.3} max={1} value={growth.adaptationFactor} onChange={(e) => onChange({ ...growth, adaptationFactor: Number(e.target.value) })} />
        </label>
      </div>

      <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-zinc-700 dark:bg-zinc-900/40">
        <p className="text-sm font-semibold">🧪 পরীক্ষা: এই টেবিলে একটা গরু কেমন বাড়বে? (সংরক্ষণ ছাড়াই)</p>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          <label className={label}>
            <span>এখনকার ওজন (কেজি)</span>
            <input className={`${input} w-32`} type="number" min={40} max={900} value={pvWeight} onChange={(e) => setPvWeight(e.target.value)} />
          </label>
          <label className={label}>
            <span>কত দিন (ফাঁকা = প্রকল্পের বাকি দিন)</span>
            <input className={`${input} w-40`} type="number" min={1} max={400} value={pvDays} onChange={(e) => setPvDays(e.target.value)} />
          </label>
          <button className={btnSolid} disabled={pvBusy} onClick={() => void runPreview()}>
            {pvBusy ? "হিসাব হচ্ছে…" : `${breedLabel} গরুর হিসাব দেখুন`}
          </button>
        </div>
        {pv ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {pv.packages.map((p) => (
                  <div key={p.key} className={`rounded-xl border border-zinc-200 border-t-4 bg-white p-3 shadow-sm dark:border-zinc-700 dark:bg-zinc-950 ${TINT[p.key].card}`}>
                    <p className={`text-sm font-semibold ${TINT[p.key].text}`}>{p.nameBn}</p>
                    <p className="mt-1 text-xl font-bold">
                      {p.liveWeightKg.min}–{p.liveWeightKg.max}
                      <span className="ml-1 text-xs font-normal text-zinc-500">কেজি শেষে</span>
                    </p>
                    <dl className="mt-2 space-y-0.5 text-xs text-zinc-600 dark:text-zinc-300">
                      <div className="flex justify-between"><dt>এখন দৈনিক</dt><dd>{p.adgNowKgPerDay.min}–{p.adgNowKgPerDay.max}</dd></div>
                      <div className="flex justify-between"><dt>গড় দৈনিক</dt><dd>{p.adgKgPerDay.min}–{p.adgKgPerDay.max}</dd></div>
                      <div className="flex justify-between"><dt>বাড়বে ({pv.days} দিনে)</dt><dd>{p.gainKg.min}–{p.gainKg.max}</dd></div>
                      <div className="flex justify-between"><dt>মাংস</dt><dd>{p.meatKg.min}–{p.meatKg.max} কেজি</dd></div>
                    </dl>
                  </div>
                ))}
              </div>
              {pv.packages.some((p) => p.nearMatureWeight) ? (
                <p className="mt-2 text-xs text-amber-700">এই ওজন {breedLabel} জাতের পরিণত ওজনের ({pv.matureWeightKg} কেজি) কাছাকাছি, তাই বৃদ্ধি কম।</p>
              ) : null}
            </div>
            <WeightChart start={pv.weightKg} data={pv.packages} />
          </div>
        ) : null}
      </div>
        </>
      )}
    </AdminFormSection>
  );
}
