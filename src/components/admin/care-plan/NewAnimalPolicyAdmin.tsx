"use client";

import { useCallback, useEffect, useState } from "react";
import { adminToast as toast } from "@/lib/admin/toast";

import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type Policy = { enabled: boolean; dewormWaitDays: number; vaccineGapDays: number; maxHoldDays: number; newWindowDays: number };
type Resp = { policy: Policy; defaults: Policy; limits: Record<Exclude<keyof Policy, "enabled">, [number, number]> };

const FIELDS: { key: Exclude<keyof Policy, "enabled">; label: string; hint: string }[] = [
  { key: "dewormWaitDays", label: "কৃমিনাশকের আগে অপেক্ষা (দিন)", hint: "নতুন প্রাণী নিবন্ধনের কত দিন পরে প্রথম কৃমিনাশক অ্যাপে দেখাবে। এর আগে মালিক শুধু অপেক্ষার কার্ড দেখবেন।" },
  { key: "vaccineGapDays", label: "কৃমিনাশকের পর টিকার ব্যবধান (দিন)", hint: "কৃমিনাশক দেওয়ার কত দিন পরে টিকার কাজ শুরু হবে।" },
  { key: "maxHoldDays", label: "টিকা আটকে রাখার সর্বোচ্চ সময় (দিন)", hint: "কৃমিনাশক রেকর্ড না হলে নিবন্ধনের এত দিন পর্যন্ত টিকা আটকে থাকবে; এরপর আর আটকাবে না, যাতে কোনো প্রাণী চিরকাল আটকে না থাকে।" },
  { key: "newWindowDays", label: "\"নতুন প্রাণী\" ধরার সময়কাল (দিন)", hint: "নিবন্ধনের এত দিন পর্যন্তই এই নিয়ম চলবে। পুরোনো প্রাণীর ওপর কোনো প্রভাব নেই।" },
];

const input = "w-24 rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-right text-sm dark:border-zinc-600 dark:bg-zinc-950";
const btnSolid = "inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50";
const btn = "inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm font-medium text-zinc-700 shadow-sm transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-200";

export function NewAnimalPolicyAdmin() {
  const [data, setData] = useState<Resp | null>(null);
  const [draft, setDraft] = useState<Policy | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await readAdminJson<Resp>(await adminFetch("/api/admin/care-plan/new-animal-policy"));
      setData(r);
      setDraft(r.policy);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      const r = await readAdminJson<{ policy: Policy }>(
        await adminFetch("/api/admin/care-plan/new-animal-policy", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) }),
      );
      setData((d) => (d ? { ...d, policy: r.policy } : d));
      setDraft(r.policy);
      toast.success("সংরক্ষিত — সব প্রাণীর করণীয়তে এখনই কার্যকর");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setBusy(false);
    }
  };

  if (!data || !draft) return <p className="text-sm text-zinc-500">লোড হচ্ছে…</p>;
  const dirty = JSON.stringify(draft) !== JSON.stringify(data.policy);

  return (
    <AdminFormSection
      title="নতুন প্রাণীর যত্ন — কৃমিনাশক আগে, টিকা পরে"
      description="নতুন নিবন্ধিত প্রাণীর প্রথম দিনেই কৃমিনাশক বা টিকা দেখানো হয় না। কয়েক দিন অপেক্ষার পর কৃমিনাশক, আর কৃমিনাশক দেওয়ার কয়েক দিন পরে টিকার কাজ শুরু হয়। মালিক এই সময়ে একটি অপেক্ষার কার্ড দেখেন।"
    >
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })} />
        নিয়মটি চালু
      </label>
      <div className="space-y-4">
        {FIELDS.map((f) => {
          const [lo, hi] = data.limits[f.key];
          return (
            <div key={f.key} className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-zinc-200 pb-3 dark:border-zinc-700">
              <div className="max-w-xl">
                <div className="text-sm font-medium">{f.label}</div>
                <p className="text-xs text-zinc-500">{f.hint}</p>
                <p className="text-xs text-zinc-400">সীমা {lo}–{hi}, ডিফল্ট {data.defaults[f.key]}</p>
              </div>
              <input
                type="number"
                min={lo}
                max={hi}
                disabled={!draft.enabled}
                className={input}
                value={draft[f.key]}
                onChange={(e) => setDraft({ ...draft, [f.key]: Number(e.target.value) })}
              />
            </div>
          );
        })}
      </div>
      <div className="flex gap-3">
        <button type="button" className={btnSolid} disabled={busy || !dirty} onClick={() => void save()}>
          সংরক্ষণ করুন
        </button>
        <button type="button" className={btn} disabled={busy} onClick={() => setDraft(data.defaults)}>
          ডিফল্ট মান বসান
        </button>
      </div>
    </AdminFormSection>
  );
}
