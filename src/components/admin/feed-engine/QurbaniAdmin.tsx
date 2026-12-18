"use client";

import { useCallback, useEffect, useState } from "react";

import { adminToast as toast } from "@/lib/admin/toast";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

import { PackageEditor } from "./PackageEditor";
import type { GrowthConfig } from "./growth-curve";
import { useIngredients } from "./ingredient-shared";
import { QurbaniGrowthEditor } from "./QurbaniGrowthEditor";

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btn =
  "inline-flex items-center gap-1.5 rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-sm font-medium text-blue-800 shadow-sm transition hover:bg-blue-100 disabled:opacity-50 dark:border-blue-700 dark:bg-blue-950/40 dark:text-blue-200";
const btnPrimary = "inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow transition hover:bg-blue-700 disabled:opacity-50";
const label = "grid gap-1 text-sm";

type Range = { min: number; max: number };
type Mandatory = { code: string; minPercentDm: number };
type PackageKey = "HIGH" | "MEDIUM" | "LOW";
type Pkg = {
  nameBn: string;
  descriptionBn: string;
  adgKgPerDay: Range;
  medicineMonthlyTk: Range;
  tier: "ECONOMY" | "BALANCED" | "HIGH";
  mandatory: Mandatory[];
};
type Config = {
  version: 1;
  enabled: boolean;
  nameBn: string;
  eidDate: string | null;
  closeBeforeDays: number;
  meatYieldPercent: Range;
  meatPriceTkPerKg: Range;
  weightErrorPercent: number;
  tapeDivisor: number;
  growth: GrowthConfig;
  packages: Record<PackageKey, Pkg>;
};

const KEYS: PackageKey[] = ["HIGH", "MEDIUM", "LOW"];
const KEY_BN: Record<PackageKey, string> = { HIGH: "উচ্চ", MEDIUM: "মধ্যম", LOW: "নিম্ন" };

const JSON_HEADERS = { "Content-Type": "application/json" };

function RangeInput({ title, value, onChange, step = 1 }: { title: string; value: Range; onChange: (r: Range) => void; step?: number }) {
  return (
    <div className={label}>
      <span>{title}</span>
      <div className="flex items-center gap-2">
        <input className={input} type="number" step={step} value={value.min} onChange={(e) => onChange({ ...value, min: Number(e.target.value) })} />
        <span>থেকে</span>
        <input className={input} type="number" step={step} value={value.max} onChange={(e) => onChange({ ...value, max: Number(e.target.value) })} />
      </div>
    </div>
  );
}

export type QurbaniSection = "project" | "growth" | PackageKey;

const SECTION_HEAD: Record<QurbaniSection, { title: string; description: string }> = {
  project: {
    title: "কোরবানি প্রকল্প — প্রকল্প ও মাংস",
    description: "প্রকল্পের নাম, কোরবানির তারিখ, মাংসের হার ও দাম। ওজন বৃদ্ধি ও প্যাকেজ বাঁ পাশের মেনুর আলাদা পাতায়। পরিবর্তন সংরক্ষণের সঙ্গে সঙ্গে অ্যাপে কার্যকর।",
  },
  growth: {
    title: "কোরবানি প্রকল্প — ওজন বৃদ্ধি (জাত ও ওজন অনুযায়ী)",
    description: "পাঁচ জাতের টেবিল, প্রিভিউ ও চার্ট। সংখ্যা যাচাই করে তথ্যের অবস্থা বদলান।",
  },
  HIGH: { title: "কোরবানি প্রকল্প — উচ্চ প্যাকেজ", description: "রেশনের ধরন, ওষুধের বাজেট ও বাধ্যতামূলক খাবার।" },
  MEDIUM: { title: "কোরবানি প্রকল্প — মধ্যম প্যাকেজ", description: "রেশনের ধরন, ওষুধের বাজেট ও বাধ্যতামূলক খাবার।" },
  LOW: { title: "কোরবানি প্রকল্প — নিম্ন প্যাকেজ", description: "রেশনের ধরন, ওষুধের বাজেট ও বাধ্যতামূলক খাবার।" },
};

export function QurbaniAdmin({ section = "project" }: Readonly<{ section?: QurbaniSection }>) {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { rows: feedRows } = useIngredients();

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await readAdminJson<{ config: Config }>(await adminFetch("/api/admin/feed-engine/qurbani"));
      setCfg(r.config);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save() {
    if (!cfg) return;
    setBusy(true);
    try {
      const { version: _v, ...body } = cfg;
      void _v;
      const r = await readAdminJson<{ config: Config }>(
        await adminFetch("/api/admin/feed-engine/qurbani", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(body) }),
      );
      setCfg(r.config);
      toast.success("সংরক্ষিত হয়েছে — কৃষকের অ্যাপে সঙ্গে সঙ্গে কার্যকর");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!cfg) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const setPkg = (k: PackageKey, p: Partial<Pkg>) => setCfg({ ...cfg, packages: { ...cfg.packages, [k]: { ...cfg.packages[k], ...p } } });

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader title={SECTION_HEAD[section].title} description={SECTION_HEAD[section].description} />

      {section === "project" ? (
      <>
      <AdminFormSection title="প্রকল্প" description="প্রকল্প বন্ধ করলে বা তারিখ পেরিয়ে গেলে কৃষক সাধারণ মোটাতাজাকরণ রেশন দেখবেন।">
        <div className="grid gap-3 md:grid-cols-2">
          <label className={label}>
            <span>প্রকল্পের নাম</span>
            <input className={input} value={cfg.nameBn} onChange={(e) => setCfg({ ...cfg, nameBn: e.target.value })} />
          </label>
          <label className={label}>
            <span>কোরবানির ঈদের তারিখ</span>
            <input className={input} type="date" value={cfg.eidDate ?? ""} onChange={(e) => setCfg({ ...cfg, eidDate: e.target.value || null })} />
          </label>
          <label className={label}>
            <span>ঈদের কত দিন আগে প্রকল্প শেষ (৫–১০ দিন)</span>
            <input className={input} type="number" min={0} max={60} value={cfg.closeBeforeDays} onChange={(e) => setCfg({ ...cfg, closeBeforeDays: Number(e.target.value) })} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} />
            <span>প্রকল্প চালু</span>
          </label>
        </div>
      </AdminFormSection>

      <AdminFormSection title="মাংস ও ওজন" description="কৃষক জীবিত ওজন ও মাংসের ওজন আলাদা দেখেন। দাম শুধু মাংসের।">
        <div className="grid gap-3 md:grid-cols-2">
          <RangeInput title="মাংসের হার (জীবিত ওজনের %)" value={cfg.meatYieldPercent} onChange={(r) => setCfg({ ...cfg, meatYieldPercent: r })} />
          <RangeInput title="মাংসের দাম (টাকা/কেজি)" value={cfg.meatPriceTkPerKg} onChange={(r) => setCfg({ ...cfg, meatPriceTkPerKg: r })} />
          <p className="text-xs text-zinc-500 md:col-span-2">
            ওজন এখন আলাদা &quot;প্রাণীর ওজন সেটিং&quot; পাতা থেকে ঠিক হয় (ফিতার সূত্র, মেয়াদ, কম-বেশির সীমা)। কোরবানির জন্য ওজনের মেয়াদ সেখানকার &quot;মোটাতাজাকরণ&quot; ঘরে।
          </p>
        </div>
      </AdminFormSection>

      </>
      ) : null}

      {section === "growth" ? <QurbaniGrowthEditor growth={cfg.growth} onChange={(g) => setCfg({ ...cfg, growth: g })} /> : null}

      {KEYS.filter((k) => k === section).map((k) => (
        <PackageEditor key={k} k={k} pkg={cfg.packages[k]} rows={feedRows} onChange={(p) => setPkg(k, p)} />
      ))}

      <div className="sticky bottom-3 z-10 -mx-1 flex items-center gap-3 rounded-xl border border-zinc-200 bg-white/90 px-4 py-3 shadow-lg backdrop-blur dark:border-zinc-700 dark:bg-zinc-950/90">
        <button className={btnPrimary} disabled={busy} onClick={() => void save()}>
          {busy ? "সংরক্ষণ হচ্ছে…" : "💾 সংরক্ষণ করুন"}
        </button>
        <button className={btn} disabled={busy} onClick={() => void load()}>
          বাতিল / আবার লোড
        </button>
        <span className="text-xs text-zinc-500">সংরক্ষণ করলে কৃষকের অ্যাপে সঙ্গে সঙ্গে কার্যকর</span>
      </div>
    </div>
  );
}
