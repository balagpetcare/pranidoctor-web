"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btnPrimary = "rounded-lg bg-emerald-700 px-3 py-1.5 text-sm text-white hover:bg-emerald-800 disabled:opacity-50";
const label = "grid gap-1 text-sm";

type Pair = [number, number];
type Config = {
  tapeDivisor: number;
  errorPercent: number;
  adjustLimitPercent: number;
  jumpWarnPercent: number;
  jumpWindowDays: number;
  validityDays: { fattening: number; other: number };
  girthRangeCm: Pair;
  lengthRangeCm: Pair;
  knownWeightRangeKg: Pair;
  gainWindowDays: number;
};

const JSON_HEADERS = { "Content-Type": "application/json" };

function NumberField({ title, hint, value, onChange, step = 1 }: { title: string; hint?: string; value: number; onChange: (n: number) => void; step?: number }) {
  return (
    <label className={label}>
      <span>{title}</span>
      <input className={input} type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      {hint ? <span className="text-xs text-zinc-500">{hint}</span> : null}
    </label>
  );
}

function PairField({ title, value, onChange, unit }: { title: string; value: Pair; onChange: (p: Pair) => void; unit: string }) {
  return (
    <div className={label}>
      <span>{title}</span>
      <div className="flex items-center gap-2">
        <input className={input} type="number" value={value[0]} onChange={(e) => onChange([Number(e.target.value), value[1]])} />
        <span>থেকে</span>
        <input className={input} type="number" value={value[1]} onChange={(e) => onChange([value[0], Number(e.target.value)])} />
        <span>{unit}</span>
      </div>
    </div>
  );
}

export function AnimalWeightAdmin() {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await readAdminJson<{ config: Config }>(await adminFetch("/api/admin/animal-weight/config"));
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
    setSaveFailed(false);
    try {
      const r = await readAdminJson<{ config: Config }>(
        await adminFetch("/api/admin/animal-weight/config", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(cfg) }),
      );
      setCfg(r.config);
      setMsg("সংরক্ষিত হয়েছে — কৃষকের অ্যাপে সঙ্গে সঙ্গে কার্যকর");
    } catch (e) {
      setSaveFailed(true);
      setMsg(e instanceof Error ? e.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!cfg) return <AdminLoadingState message="লোড হচ্ছে…" />;

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="প্রাণীর ওজন সেটিং"
        description="খাবার, টিকা, কৃমিনাশক ও কোরবানি প্রকল্প — সব একই নিশ্চিত ওজন থেকে হিসাব করে। ওজন কত দিন বৈধ থাকবে, ফিতার সূত্র এবং কৃষক কতটা কম-বেশি করতে পারবেন, সব এখান থেকে ঠিক হয়।"
      />
      <AdminToastNotice message={msg} kind={saveFailed ? "error" : "success"} onDismiss={() => setMsg(null)} />

      <AdminFormSection title="ওজনের মেয়াদ" description="মেয়াদ পেরোলে পুরনো ওজন মুছে যায় না, কিন্তু নতুন করে মাপা ছাড়া হিসাব হয় না।">
        <div className="grid gap-3 md:grid-cols-2">
          <NumberField title="মোটাতাজাকরণ ও কোরবানি (দিন)" value={cfg.validityDays.fattening} onChange={(n) => setCfg({ ...cfg, validityDays: { ...cfg.validityDays, fattening: n } })} />
          <NumberField title="বাকি সব (খাবার, টিকা, কৃমিনাশক, ওষুধ) (দিন)" value={cfg.validityDays.other} onChange={(n) => setCfg({ ...cfg, validityDays: { ...cfg.validityDays, other: n } })} />
        </div>
      </AdminFormSection>

      <AdminFormSection title="ফিতার মাপ" description="ওজন = বুকের ঘের² × দৈর্ঘ্য ÷ ভাজক (সবই সেন্টিমিটারে)। কৃষক ইঞ্চিতে দিলে অ্যাপ নিজে সেমিতে বদলে নেয়।">
        <div className="grid gap-3 md:grid-cols-2">
          <NumberField title="সূত্রের ভাজক" value={cfg.tapeDivisor} onChange={(n) => setCfg({ ...cfg, tapeDivisor: n })} />
          <NumberField title="ফিতার ওজনে ভুলের সীমা (± %)" value={cfg.errorPercent} onChange={(n) => setCfg({ ...cfg, errorPercent: n })} />
          <NumberField title="কৃষক ওজন কত % কম-বেশি করতে পারবেন" hint="ফিতার হিসাব থেকে এর বেশি বদলানো যাবে না" value={cfg.adjustLimitPercent} onChange={(n) => setCfg({ ...cfg, adjustLimitPercent: n })} />
          <div />
          <PairField title="বুকের ঘেরের গ্রহণযোগ্য সীমা" unit="সেমি" value={cfg.girthRangeCm} onChange={(p) => setCfg({ ...cfg, girthRangeCm: p })} />
          <PairField title="দেহের দৈর্ঘ্যের গ্রহণযোগ্য সীমা" unit="সেমি" value={cfg.lengthRangeCm} onChange={(p) => setCfg({ ...cfg, lengthRangeCm: p })} />
        </div>
      </AdminFormSection>

      <AdminFormSection title="জানা ওজন (কাঁটায় মাপা)">
        <div className="grid gap-3 md:grid-cols-2">
          <PairField title="গ্রহণযোগ্য ওজন" unit="কেজি" value={cfg.knownWeightRangeKg} onChange={(p) => setCfg({ ...cfg, knownWeightRangeKg: p })} />
        </div>
      </AdminFormSection>

      <AdminFormSection title="হঠাৎ লাফ ও বৃদ্ধির হিসাব" description="অস্বাভাবিক বেশি পরিবর্তন হলে অ্যাপ নিশ্চিত করতে বলে (ভুল মাপ ধরার জন্য)।">
        <div className="grid gap-3 md:grid-cols-2">
          <NumberField title="লাফের সীমা (% পরিবর্তন)" value={cfg.jumpWarnPercent} onChange={(n) => setCfg({ ...cfg, jumpWarnPercent: n })} />
          <NumberField title="কত দিনের মধ্যে ধরা হবে (দিন)" value={cfg.jumpWindowDays} onChange={(n) => setCfg({ ...cfg, jumpWindowDays: n })} />
          <NumberField title="দৈনিক বৃদ্ধি হিসাবের সময় (শেষ কত দিন)" value={cfg.gainWindowDays} onChange={(n) => setCfg({ ...cfg, gainWindowDays: n })} />
        </div>
      </AdminFormSection>

      <div>
        <button type="button" className={btnPrimary} disabled={busy} onClick={() => void save()}>
          {busy ? "সংরক্ষণ হচ্ছে…" : "সংরক্ষণ করুন"}
        </button>
      </div>
    </div>
  );
}
