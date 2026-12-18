"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Settings = {
  monthlyFeeBdt: number;
  perServiceFeeBdt: number;
  perServiceFeePercent: number | null;
  monthlyFeeWaiverServices: number;
};

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";

export function PartnerFeeSettings() {
  const [s, setS] = useState<Settings | null>(null);
  const [percentMode, setPercentMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const d = await readAdminJson<Settings>(await adminFetch("/api/admin/partner-fee-settings"));
      setS(d);
      setPercentMode(d.perServiceFeePercent !== null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!s) return;
    setBusy(true);
    setMsg(null);
    try {
      const body: Settings = { ...s, perServiceFeePercent: percentMode ? (s.perServiceFeePercent ?? 5) : null };
      setS(
        await readAdminJson<Settings>(
          await adminFetch("/api/admin/partner-fee-settings", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
        ),
      );
      setMsg("সংরক্ষিত হয়েছে");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "সংরক্ষণ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!s) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const num = (v: string) => (v === "" ? 0 : Number(v));

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="এআই ফি নীতি"
        description="এআই সেবার মাসিক ফি ও প্রতি সফল সেবার ফি। ডাক্তার মাসিক ফি দেন না, কিন্তু প্রতি সফল এআই সেবার ফি দেন।"
      />
      <AdminFormSection title="ফি সেটিংস" description="পরিবর্তন সঙ্গে সঙ্গে নতুন সম্পন্ন কাজে প্রযোজ্য হবে।">
        <form onSubmit={save} className="grid max-w-xl gap-4">
          <label className="grid gap-1 text-sm">
            এআই টেকনিশিয়ানের মাসিক ফি (টাকা)
            <input className={input} type="number" min={0} value={s.monthlyFeeBdt} onChange={(e) => setS({ ...s, monthlyFeeBdt: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            মাসিক ফি মওকুফ হবে যত সফল সেবায়
            <input className={input} type="number" min={0} value={s.monthlyFeeWaiverServices} onChange={(e) => setS({ ...s, monthlyFeeWaiverServices: num(e.target.value) })} />
          </label>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-1">
              <input type="radio" checked={!percentMode} onChange={() => setPercentMode(false)} /> প্রতি সেবায় নির্দিষ্ট টাকা
            </label>
            <label className="flex items-center gap-1">
              <input type="radio" checked={percentMode} onChange={() => setPercentMode(true)} /> সেবার ফি-র শতাংশ
            </label>
          </div>
          {percentMode ? (
            <label className="grid gap-1 text-sm">
              শতাংশ (০–১০০)
              <input className={input} type="number" min={0} max={100} step="0.5" value={s.perServiceFeePercent ?? 5} onChange={(e) => setS({ ...s, perServiceFeePercent: num(e.target.value) })} />
            </label>
          ) : (
            <label className="grid gap-1 text-sm">
              প্রতি সফল সেবায় ফি (টাকা)
              <input className={input} type="number" min={0} value={s.perServiceFeeBdt} onChange={(e) => setS({ ...s, perServiceFeeBdt: num(e.target.value) })} />
            </label>
          )}
          <AdminToastNotice message={msg} kind="info" />
          <button type="submit" disabled={busy} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            সংরক্ষণ করুন
          </button>
        </form>
      </AdminFormSection>
    </div>
  );
}
