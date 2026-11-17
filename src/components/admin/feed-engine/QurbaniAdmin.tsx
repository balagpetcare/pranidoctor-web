"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btn =
  "rounded-lg border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:hover:bg-zinc-900";
const btnPrimary = "rounded-lg bg-emerald-700 px-3 py-1.5 text-sm text-white hover:bg-emerald-800 disabled:opacity-50";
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
  packages: Record<PackageKey, Pkg>;
};

const KEYS: PackageKey[] = ["HIGH", "MEDIUM", "LOW"];
const KEY_BN: Record<PackageKey, string> = { HIGH: "উচ্চ", MEDIUM: "মধ্যম", LOW: "নিম্ন" };
const TIER_BN = { ECONOMY: "সাশ্রয়ী রেশন", BALANCED: "সুষম রেশন", HIGH: "উচ্চ-উৎপাদন রেশন" } as const;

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

export function QurbaniAdmin() {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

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
    setMsg(null);
    try {
      const { version: _v, ...body } = cfg;
      void _v;
      const r = await readAdminJson<{ config: Config }>(
        await adminFetch("/api/admin/feed-engine/qurbani", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(body) }),
      );
      setCfg(r.config);
      setMsg("সংরক্ষিত হয়েছে — কৃষকের অ্যাপে সঙ্গে সঙ্গে কার্যকর");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!cfg) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const setPkg = (k: PackageKey, p: Partial<Pkg>) => setCfg({ ...cfg, packages: { ...cfg.packages, [k]: { ...cfg.packages[k], ...p } } });

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="কোরবানি প্রকল্প (মোটাতাজাকরণ)"
        description="প্রকল্পের নাম, কোরবানির তারিখ, তিনটি প্যাকেজের ওজন বৃদ্ধি, মাংসের হার ও দাম, ওষুধের মাসিক বাজেট এবং বাধ্যতামূলক খাবার এখান থেকে ঠিক হয়। পরিবর্তন সঙ্গে সঙ্গে কৃষকের অ্যাপে কার্যকর হয়।"
      />
      {msg ? <p className="text-sm text-emerald-800">{msg}</p> : null}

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
          <label className={label}>
            <span>ফিতার ওজনে ভুলের সীমা (± %)</span>
            <input className={input} type="number" min={0} max={30} value={cfg.weightErrorPercent} onChange={(e) => setCfg({ ...cfg, weightErrorPercent: Number(e.target.value) })} />
          </label>
          <label className={label}>
            <span>ফিতার সূত্রের ভাজক (সেমি; ওজন = ঘের² × দৈর্ঘ্য ÷ ভাজক)</span>
            <input className={input} type="number" value={cfg.tapeDivisor} onChange={(e) => setCfg({ ...cfg, tapeDivisor: Number(e.target.value) })} />
          </label>
        </div>
      </AdminFormSection>

      {KEYS.map((k) => {
        const p = cfg.packages[k];
        return (
          <AdminFormSection key={k} title={`${KEY_BN[k]} প্যাকেজ`} description="খাবারের রেশন কোন ধরনের হবে, দৈনিক ওজন বৃদ্ধি, ওষুধের বাজেট এবং কোন কোন খাবার অবশ্যই থাকবে।">
            <div className="grid gap-3 md:grid-cols-2">
              <label className={label}>
                <span>নাম</span>
                <input className={input} value={p.nameBn} onChange={(e) => setPkg(k, { nameBn: e.target.value })} />
              </label>
              <label className={label}>
                <span>রেশনের ধরন</span>
                <select className={input} value={p.tier} onChange={(e) => setPkg(k, { tier: e.target.value as Pkg["tier"] })}>
                  {(Object.keys(TIER_BN) as (keyof typeof TIER_BN)[]).map((t) => (
                    <option key={t} value={t}>
                      {TIER_BN[t]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={`${label} md:col-span-2`}>
                <span>বিবরণ (কৃষক দেখবেন)</span>
                <input className={input} value={p.descriptionBn} onChange={(e) => setPkg(k, { descriptionBn: e.target.value })} />
              </label>
              <RangeInput title="দৈনিক ওজন বৃদ্ধি (কেজি)" step={0.05} value={p.adgKgPerDay} onChange={(r) => setPkg(k, { adgKgPerDay: r })} />
              <RangeInput title="ওষুধ, ভ্যাকসিন, কৃমিনাশক, ভিটামিন-মিনারেল (টাকা/মাস)" value={p.medicineMonthlyTk} onChange={(r) => setPkg(k, { medicineMonthlyTk: r })} />
            </div>
            <div className="mt-3 space-y-2">
              <p className="text-sm font-medium">বাধ্যতামূলক খাবার (খাবারের কোড ও শুষ্ক পদার্থের কমপক্ষে %)</p>
              {p.mandatory.map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    className={input}
                    placeholder="যেমন BD_MUSTARD_CAKE"
                    value={m.code}
                    onChange={(e) => setPkg(k, { mandatory: p.mandatory.map((x, j) => (j === i ? { ...x, code: e.target.value.trim() } : x)) })}
                  />
                  <input
                    className={`${input} max-w-28`}
                    type="number"
                    min={1}
                    max={40}
                    value={m.minPercentDm}
                    onChange={(e) => setPkg(k, { mandatory: p.mandatory.map((x, j) => (j === i ? { ...x, minPercentDm: Number(e.target.value) } : x)) })}
                  />
                  <button className={btn} onClick={() => setPkg(k, { mandatory: p.mandatory.filter((_, j) => j !== i) })}>
                    বাদ
                  </button>
                </div>
              ))}
              <button className={btn} onClick={() => setPkg(k, { mandatory: [...p.mandatory, { code: "", minPercentDm: 5 }] })}>
                ＋ খাবার যোগ করুন
              </button>
            </div>
          </AdminFormSection>
        );
      })}

      <div className="flex gap-2">
        <button className={btnPrimary} disabled={busy} onClick={() => void save()}>
          {busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
        </button>
        <button className={btn} disabled={busy} onClick={() => void load()}>
          বাতিল / আবার লোড
        </button>
      </div>
    </div>
  );
}
