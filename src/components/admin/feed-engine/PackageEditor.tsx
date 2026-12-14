"use client";

import type { ReactNode } from "react";

import { MandatoryFeeds } from "./MandatoryFeeds";
import type { IngredientRow } from "./ingredient-shared";

export type PackageKey = "HIGH" | "MEDIUM" | "LOW";
type Range = { min: number; max: number };
export type PackageCfg = {
  nameBn: string;
  descriptionBn: string;
  adgKgPerDay: Range;
  medicineMonthlyTk: Range;
  tier: "ECONOMY" | "BALANCED" | "HIGH";
  mandatory: { code: string; minPercentDm: number }[];
};

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:border-zinc-600 dark:bg-zinc-950";

const THEME: Record<PackageKey, { bar: string; chip: string; ring: string; title: string; hint: string }> = {
  HIGH: { bar: "from-emerald-600 to-emerald-400", chip: "bg-emerald-100 text-emerald-800", ring: "border-emerald-500 bg-emerald-50", title: "উচ্চ প্যাকেজ", hint: "সবচেয়ে বেশি ওজন বাড়ে, খরচও বেশি। যিনি ভালো দামে বড় লাভ চান।" },
  MEDIUM: { bar: "from-amber-500 to-amber-400", chip: "bg-amber-100 text-amber-800", ring: "border-amber-500 bg-amber-50", title: "মধ্যম প্যাকেজ", hint: "খরচ ও ওজন বৃদ্ধির ভারসাম্য। বেশিরভাগ কৃষকের জন্য।" },
  LOW: { bar: "from-slate-500 to-slate-400", chip: "bg-slate-200 text-slate-800", ring: "border-slate-500 bg-slate-50", title: "নিম্ন প্যাকেজ", hint: "সবচেয়ে কম খরচ। গরু সুস্থ থাকে, ওজন সামান্য বাড়ে।" },
};

const TIERS: { v: PackageCfg["tier"]; t: string; d: string }[] = [
  { v: "ECONOMY", t: "সাশ্রয়ী রেশন", d: "কম দামের খাবার বেশি, প্রোটিন কম" },
  { v: "BALANCED", t: "সুষম রেশন", d: "দানাদার ও আঁশের ভালো মিল" },
  { v: "HIGH", t: "উচ্চ-উৎপাদন রেশন", d: "বেশি শক্তি ও প্রোটিন, দ্রুত ওজন" },
];

function Step({ n, title, help, children }: Readonly<{ n: number; title: string; help: string; children: ReactNode }>) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-700 dark:bg-zinc-950">
      <div className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">{n}</span>
        <div>
          <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{title}</h3>
          <p className="text-sm text-zinc-500">{help}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Meter({ total }: Readonly<{ total: number }>) {
  const pct = Math.min(100, (total / 60) * 100);
  const tone = total > 60 ? "bg-red-500" : total > 38 ? "bg-amber-500" : "bg-emerald-500";
  const note = total > 60 ? "অনেক বেশি — সংরক্ষণ হবে না" : total > 38 ? "বেশি — রেশন বানানো কঠিন হতে পারে" : total === 0 ? "কোনো বাধ্যতামূলক খাবার নেই" : "ঠিক আছে";
  return (
    <div className="mt-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">বাধ্যতামূলক খাবারের মোট</span>
        <span className="font-semibold">{total}% DM <span className="font-normal text-zinc-500">· {note}</span></span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
        <div className={`h-full rounded-full transition-all ${tone}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-xs text-zinc-500">সীমা ৬০% (বাকি অংশে রেশন নিজে খাবার বেছে নেয়)।</p>
    </div>
  );
}

/** One package, as three plain steps: who it is for, medicine budget, compulsory feeds. */
export function PackageEditor({
  k,
  pkg,
  rows,
  onChange,
}: Readonly<{ k: PackageKey; pkg: PackageCfg; rows: IngredientRow[] | null; onChange: (p: Partial<PackageCfg>) => void }>) {
  const th = THEME[k];
  const total = pkg.mandatory.reduce((a, m) => a + (Number.isFinite(m.minPercentDm) ? m.minPercentDm : 0), 0);

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-zinc-200 shadow-sm dark:border-zinc-700">
        <div className={`h-2 bg-gradient-to-r ${th.bar}`} />
        <div className="flex flex-wrap items-center gap-3 bg-white p-5 dark:bg-zinc-950">
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${th.chip}`}>{th.title}</span>
          <p className="text-sm text-zinc-600 dark:text-zinc-300">{th.hint}</p>
        </div>
      </div>

      <Step n={1} title="কৃষক এই প্যাকেজ কীভাবে দেখবেন" help="নাম ও এক লাইনের বিবরণ অ্যাপের প্যাকেজ কার্ডে দেখায়। রেশনের ধরন ঠিক করে ইঞ্জিন কেমন খাবার সাজাবে।">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm">
            <span className="font-medium">প্যাকেজের নাম</span>
            <input className={input} value={pkg.nameBn} onChange={(e) => onChange({ nameBn: e.target.value })} />
          </label>
          <label className="grid gap-1 text-sm">
            <span className="font-medium">বিবরণ (এক লাইন)</span>
            <input className={input} value={pkg.descriptionBn} onChange={(e) => onChange({ descriptionBn: e.target.value })} />
          </label>
        </div>
        <p className="mb-2 mt-4 text-sm font-medium">রেশনের ধরন — একটি বেছে নিন</p>
        <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="রেশনের ধরন">
          {TIERS.map((t) => {
            const on = pkg.tier === t.v;
            return (
              <button
                key={t.v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ tier: t.v })}
                className={`rounded-xl border-2 p-3 text-left transition ${on ? th.ring : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-950"}`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span className={`flex h-4 w-4 items-center justify-center rounded-full border-2 ${on ? "border-blue-600" : "border-zinc-400"}`}>{on ? <span className="h-2 w-2 rounded-full bg-blue-600" /> : null}</span>
                  {t.t}
                </span>
                <span className="mt-1 block text-xs text-zinc-500">{t.d}</span>
              </button>
            );
          })}
        </div>
      </Step>

      <Step n={2} title="ওষুধ ও স্বাস্থ্য বাজেট" help="টিকা, কৃমিনাশক, ভিটামিন-মিনারেল সব মিলিয়ে মাসে কত টাকা লাগতে পারে। কৃষক মোট খরচের হিসাবে এটি দেখবেন।">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm">
            <span>কম</span>
            <span className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">৳</span>
              <input className={`${input} w-36 pl-7`} type="number" min={0} value={pkg.medicineMonthlyTk.min} onChange={(e) => onChange({ medicineMonthlyTk: { ...pkg.medicineMonthlyTk, min: Number(e.target.value) } })} />
            </span>
          </label>
          <span className="text-zinc-400">—</span>
          <label className="flex items-center gap-2 text-sm">
            <span>বেশি</span>
            <span className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">৳</span>
              <input className={`${input} w-36 pl-7`} type="number" min={0} value={pkg.medicineMonthlyTk.max} onChange={(e) => onChange({ medicineMonthlyTk: { ...pkg.medicineMonthlyTk, max: Number(e.target.value) } })} />
            </span>
          </label>
          <span className="text-sm text-zinc-500">প্রতি মাসে</span>
        </div>
      </Step>

      <Step n={3} title="অবশ্যই থাকবে এমন খাবার" help="এখানে যে খাবার দেবেন, রেশনে সেটি কমপক্ষে ততটা থাকবেই। 'খাবার যোগ করুন' চেপে খাদ্য তালিকা থেকে বাছুন; শতাংশ মানে রেশনের শুকনো অংশের (DM) কমপক্ষে কত ভাগ।">
        <MandatoryFeeds items={pkg.mandatory} rows={rows} onChange={(mandatory) => onChange({ mandatory })} />
        <Meter total={total} />
      </Step>

      <details className="rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-700 dark:bg-zinc-950">
        <summary className="cursor-pointer font-medium">উন্নত: জাত জানা না থাকলে ডিফল্ট দৈনিক ওজন বৃদ্ধি</summary>
        <p className="mt-2 text-zinc-500">জাত জানা থাকলে &quot;ওজন বৃদ্ধি&quot; পাতার টেবিল ব্যবহার হয়। শুধু জাত অজানা হলে এই সংখ্যা কাজে লাগে।</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input className={`${input} w-28`} type="number" step={0.05} value={pkg.adgKgPerDay.min} onChange={(e) => onChange({ adgKgPerDay: { ...pkg.adgKgPerDay, min: Number(e.target.value) } })} />
          <span>থেকে</span>
          <input className={`${input} w-28`} type="number" step={0.05} value={pkg.adgKgPerDay.max} onChange={(e) => onChange({ adgKgPerDay: { ...pkg.adgKgPerDay, max: Number(e.target.value) } })} />
          <span className="text-zinc-500">কেজি/দিন</span>
        </div>
      </details>
    </div>
  );
}
