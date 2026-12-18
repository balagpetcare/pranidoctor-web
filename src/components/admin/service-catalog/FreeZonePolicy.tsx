"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Policy = {
  enabled: boolean;
  welcomeDays: number;
  welcomeLimit: number;
  monthlyLimit: number;
  dailyLimit: number;
  emergencyExempt: boolean;
  emergencyDailyFree: number;
  liveMaxTiles: number;
  commentReportAutoHide: number;
};

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";

export function FreeZonePolicy() {
  const [s, setS] = useState<Policy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setS(await readAdminJson<Policy>(await adminFetch("/api/admin/free-zone-policy")));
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
      setS(
        await readAdminJson<Policy>(
          await adminFetch("/api/admin/free-zone-policy", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(s),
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
  const field = (label: string, key: keyof Omit<Policy, "emergencyExempt" | "enabled">, min = 0) => (
    <label className="grid gap-1 text-sm">
      {label}
      <input className={input} type="number" min={min} value={s[key]} onChange={(e) => setS({ ...s, [key]: num(e.target.value) })} />
    </label>
  );

  return (
    <div className="space-y-6" lang="bn">
      <AdminPageHeader
        title="ফ্রি জোন নীতি"
        description="গ্রাহকের ফ্রি পরামর্শের সীমা ও লাইভ রুমের ভিডিও টাইল। দিন ও মাস ঢাকা সময় অনুযায়ী গণনা হয়।"
      />
      <AdminFormSection title="ফ্রি কোটা" description="পরিবর্তন সঙ্গে সঙ্গে নতুন অনুরোধে প্রযোজ্য হবে।">
        <form onSubmit={save} className="grid max-w-xl gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={s.enabled} onChange={(e) => setS({ ...s, enabled: e.target.checked })} />
            ফ্রি জোন চালু (বন্ধ করলে নতুন প্রশ্ন, গ্রহণ ও স্লট বন্ধ)
          </label>
          {field("শুরুর সময়কাল (দিন) — প্রথম ফ্রি অনুরোধ থেকে", "welcomeDays", 1)}
          {field("শুরুর সময়কালে মোট ফ্রি পরামর্শ", "welcomeLimit")}
          {field("এরপর প্রতি মাসে ফ্রি পরামর্শ", "monthlyLimit")}
          {field("প্রতিদিন সর্বোচ্চ অনুরোধ", "dailyLimit", 1)}
          {field("প্রতিদিন ফ্রি জরুরি অনুরোধ (এরপর টাকার বিনিময়ে)", "emergencyDailyFree")}
          {field("লাইভ রুমে মোট ভিডিও টাইল (হোস্টসহ)", "liveMaxTiles", 2)}
          {field("একটি মন্তব্যে এতগুলো রিপোর্ট হলে আপনাআপনি লুকাবে (অ্যাডমিন রিভিউ পর্যন্ত)", "commentReportAutoHide", 1)}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={s.emergencyExempt} onChange={(e) => setS({ ...s, emergencyExempt: e.target.checked })} />
            জরুরি অনুরোধ মাসিক কোটার বাইরে
          </label>
          <AdminToastNotice message={msg} kind="info" />
          <button type="submit" disabled={busy} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
            সংরক্ষণ করুন
          </button>
        </form>
      </AdminFormSection>
    </div>
  );
}
