"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useCallback, useEffect, useState } from "react";

import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminFormSection } from "@/components/admin-ui/AdminFormSection";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type PrepayRule =
  | { type: "NONE" }
  | { type: "OPTIONAL" }
  | { type: "PERCENT"; percent: number }
  | { type: "FULL" };
type Mode = "ONLINE_CONSULTATION" | "HOME_VISIT" | "EMERGENCY_CALL" | "EMERGENCY_HOME";
type Group = "pet" | "livestock";

type Policy = {
  processingPct: number;
  platformPct: number;
  totalCapPct: number;
  prepay: Record<Mode, Record<Group, PrepayRule>>;
  confirmMinutes: { emergency: number; instant: number };
  maxConfirmMinutes: number;
  locationIntervalSec: number;
  heartbeatStaleSec: number;
  offlineOptionsMin: number[];
  trailRetentionDays: number;
  otpTtlHours: number;
  slotMinutes: number;
  bookingHorizonDays: number;
  minLeadMinutes: number;
  emergencyRadiiKm: number[];
};
type Payload = { policy: Policy; smsTemplates: Record<string, string> };

const MODES: { key: Mode; label: string }[] = [
  { key: "ONLINE_CONSULTATION", label: "অনলাইন পরামর্শ" },
  { key: "HOME_VISIT", label: "বাসায় ভিজিট" },
  { key: "EMERGENCY_CALL", label: "জরুরি কল" },
  { key: "EMERGENCY_HOME", label: "জরুরি বাসায় ভিজিট" },
];
const GROUPS: { key: Group; label: string }[] = [
  { key: "pet", label: "পোষা প্রাণী" },
  { key: "livestock", label: "গবাদি/হাঁস-মুরগি" },
];
const SMS_LABELS: Record<string, string> = {
  BOOKING_SCHEDULED: "শিডিউল বুকিং নিশ্চিত",
  BOOKING_INSTANT: "ইনস্ট্যান্ট অনুরোধ পাঠানো",
  BOOKING_CONFIRMED: "ডাক্তার কনফার্ম করেছেন",
  BOOKING_REFUNDED: "টাকা ফেরত",
  BOOKING_CANCELLED: "বুকিং বাতিল",
  HOME_RECOMMENDED: "বাসায় ভিজিটের পরামর্শ",
  PROVIDER_NEW_REQUEST: "ডাক্তারের জন্য নতুন অনুরোধ",
};

const input =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
const num = (v: string) => (v === "" ? 0 : Number(v));
const list = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x !== "")
    .map(Number)
    .filter((n) => Number.isFinite(n));

export function ServicePolicySettings() {
  const [p, setP] = useState<Policy | null>(null);
  const [sms, setSms] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const d = await readAdminJson<Payload>(await adminFetch("/api/admin/service-policy"));
      setP(d.policy);
      setSms(d.smsTemplates);
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!p) return;
    setBusy(true);
    setMsg(null);
    try {
      const d = await readAdminJson<Payload>(
        await adminFetch("/api/admin/service-policy", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ policy: p, smsTemplates: sms }),
        }),
      );
      setP(d.policy);
      setSms(d.smsTemplates);
      setMsg("সংরক্ষিত হয়েছে");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "সংরক্ষণ হয়নি");
    } finally {
      setBusy(false);
    }
  }

  if (error) return <AdminErrorState message={error} onRetry={() => void load()} />;
  if (!p) return <AdminLoadingState message="লোড হচ্ছে…" />;

  const setRule = (m: Mode, g: Group, r: PrepayRule) =>
    setP({ ...p, prepay: { ...p.prepay, [m]: { ...p.prepay[m], [g]: r } } });

  return (
    <form onSubmit={save} className="space-y-6" lang="bn">
      <AdminPageHeader
        title="সেবা ও পেমেন্ট নীতি"
        description="প্রিপেইড নিয়ম, ফি, টাইমার ও SMS টেমপ্লেট। পরিবর্তন শুধু নতুন বুকিংয়ে প্রযোজ্য; পুরোনো পেমেন্টের ফি স্ন্যাপশট করা থাকে।"
      />

      <AdminFormSection title="ফি (প্রোভাইডারের অংশ থেকে কাটা হয়)" description="দুটি ফি আলাদা ভাবে সম্পাদনযোগ্য; যোগফল সীমার বেশি হতে পারবে না।">
        <div className="grid max-w-xl gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm">
            প্রসেসিং ফি (%)
            <input className={input} type="number" min={0} step="0.5" value={p.processingPct} onChange={(e) => setP({ ...p, processingPct: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            প্ল্যাটফর্ম ফি (%)
            <input className={input} type="number" min={0} step="0.5" value={p.platformPct} onChange={(e) => setP({ ...p, platformPct: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            মোট সীমা (%)
            <input className={input} type="number" min={0} max={100} value={p.totalCapPct} onChange={(e) => setP({ ...p, totalCapPct: num(e.target.value) })} />
          </label>
        </div>
      </AdminFormSection>

      <AdminFormSection title="প্রিপেমেন্ট ম্যাট্রিক্স" description="প্রতিটি সেবা-ধরন ও প্রাণীর জন্য অনলাইনে কতটা অগ্রিম দিতে হবে।">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left">
                <th className="p-2">সেবা</th>
                {GROUPS.map((g) => (
                  <th key={g.key} className="p-2">{g.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MODES.map((m) => (
                <tr key={m.key} className="border-t border-zinc-200 dark:border-zinc-700">
                  <td className="p-2 font-medium">{m.label}</td>
                  {GROUPS.map((g) => {
                    const r = p.prepay[m.key][g.key];
                    return (
                      <td key={g.key} className="p-2">
                        <div className="flex items-center gap-2">
                          <select
                            className={input}
                            value={r.type}
                            onChange={(e) => {
                              const t = e.target.value as PrepayRule["type"];
                              setRule(m.key, g.key, t === "PERCENT" ? { type: "PERCENT", percent: 50 } : ({ type: t } as PrepayRule));
                            }}
                          >
                            <option value="NONE">অগ্রিম নেই</option>
                            <option value="OPTIONAL">অনলাইন বা নগদ (গ্রাহক বেছে নেবে)</option>
                            <option value="PERCENT">শতাংশ অগ্রিম</option>
                            <option value="FULL">সম্পূর্ণ অগ্রিম</option>
                          </select>
                          {r.type === "PERCENT" ? (
                            <input className={input + " max-w-20"} type="number" min={1} max={100} value={r.percent} onChange={(e) => setRule(m.key, g.key, { type: "PERCENT", percent: num(e.target.value) })} />
                          ) : null}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminFormSection>

      <AdminFormSection title="টাইমার ও শিডিউল" description="">
        <div className="grid max-w-3xl gap-4 sm:grid-cols-3">
          <label className="grid gap-1 text-sm">
            জরুরি কনফার্ম (মিনিট)
            <input className={input} type="number" min={1} value={p.confirmMinutes.emergency} onChange={(e) => setP({ ...p, confirmMinutes: { ...p.confirmMinutes, emergency: num(e.target.value) } })} />
          </label>
          <label className="grid gap-1 text-sm">
            ইনস্ট্যান্ট কনফার্ম (মিনিট)
            <input className={input} type="number" min={1} value={p.confirmMinutes.instant} onChange={(e) => setP({ ...p, confirmMinutes: { ...p.confirmMinutes, instant: num(e.target.value) } })} />
          </label>
          <label className="grid gap-1 text-sm">
            সর্বোচ্চ কনফার্ম (মিনিট)
            <input className={input} type="number" min={1} value={p.maxConfirmMinutes} onChange={(e) => setP({ ...p, maxConfirmMinutes: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            স্লট দৈর্ঘ্য (মিনিট)
            <input className={input} type="number" min={5} value={p.slotMinutes} onChange={(e) => setP({ ...p, slotMinutes: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            বুকিং-সীমা (দিন)
            <input className={input} type="number" min={1} value={p.bookingHorizonDays} onChange={(e) => setP({ ...p, bookingHorizonDays: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            ন্যূনতম অগ্রিম সময় (মিনিট)
            <input className={input} type="number" min={0} value={p.minLeadMinutes} onChange={(e) => setP({ ...p, minLeadMinutes: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            লোকেশন ব্যবধান (সেকেন্ড)
            <input className={input} type="number" min={3} value={p.locationIntervalSec} onChange={(e) => setP({ ...p, locationIntervalSec: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            হার্টবিট বাসি হবে (সেকেন্ড)
            <input className={input} type="number" min={15} value={p.heartbeatStaleSec} onChange={(e) => setP({ ...p, heartbeatStaleSec: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            ট্রেইল সংরক্ষণ (দিন)
            <input className={input} type="number" min={1} value={p.trailRetentionDays} onChange={(e) => setP({ ...p, trailRetentionDays: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm">
            OTP মেয়াদ (ঘণ্টা)
            <input className={input} type="number" min={1} value={p.otpTtlHours} onChange={(e) => setP({ ...p, otpTtlHours: num(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm sm:col-span-2">
            অফলাইন অপশন (মিনিট, কমা দিয়ে; ০ = আবার অন না করা পর্যন্ত)
            <input className={input} value={p.offlineOptionsMin.join(", ")} onChange={(e) => setP({ ...p, offlineOptionsMin: list(e.target.value) })} />
          </label>
          <label className="grid gap-1 text-sm sm:col-span-3">
            জরুরি সার্চ ব্যাসার্ধ (কিমি, কমা দিয়ে)
            <input className={input} value={p.emergencyRadiiKm.join(", ")} onChange={(e) => setP({ ...p, emergencyRadiiKm: list(e.target.value) })} />
          </label>
        </div>
      </AdminFormSection>

      <AdminFormSection title="SMS টেমপ্লেট" description="ব্যবহারযোগ্য চিহ্ন: {service} {time} {minutes} {amount} {name}">
        <div className="grid max-w-3xl gap-4">
          {Object.keys(sms).map((k) => (
            <label key={k} className="grid gap-1 text-sm">
              {SMS_LABELS[k] ?? k}
              <textarea className={input} rows={2} value={sms[k] ?? ""} onChange={(e) => setSms({ ...sms, [k]: e.target.value })} />
            </label>
          ))}
        </div>
      </AdminFormSection>

      <AdminToastNotice message={msg} kind="info" />
      <button type="submit" disabled={busy} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
        সংরক্ষণ করুন
      </button>
    </form>
  );
}
