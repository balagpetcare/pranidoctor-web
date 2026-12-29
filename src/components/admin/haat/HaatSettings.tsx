"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { AdminCard } from "@/components/admin-ui/AdminCard";
import { AdminErrorState } from "@/components/admin-ui/AdminErrorState";
import { AdminLoadingState } from "@/components/admin-ui/AdminLoadingState";
import { AdminPageHeader } from "@/components/admin-ui/AdminPageHeader";
import { adminHintClass, adminInputClass, adminLabelClass } from "@/components/admin-ui/form-styles";
import { haatApi, type HaatLimitKey, type HaatSettings as Settings } from "@/lib/admin/haat-api";

import { useHaatAction, useHaatLoad, useHaatText } from "./haat-shared";

const FIELDS: Array<[HaatLimitKey, string, string]> = [
  ["expiryDays", "বিজ্ঞাপন সর্বোচ্চ কত দিন থাকবে", "Longest time an ad stays (days)"],
  ["maxPhotos", "এক বিজ্ঞাপনে সর্বোচ্চ ছবি", "Most photos in one ad"],
  ["maxActiveListings", "একজনের সর্বোচ্চ চালু বিজ্ঞাপন", "Most live ads per person"],
  ["maxDailyRequests", "একজন দিনে কয়টি অনুরোধ পাঠাতে পারবেন", "Requests one person may send in a day"],
];

export function HaatSettings() {
  const { pick, n } = useHaatText();
  const { data, error, reload } = useHaatLoad(haatApi.settings);
  const { busy, run } = useHaatAction();
  const [draft, setDraft] = useState<Partial<Settings>>({});

  if (!data) return error ? <AdminErrorState message={error} onRetry={() => void reload()} /> : <AdminLoadingState />;
  const { limits, ...saved } = data;
  const value: Settings = { ...saved, ...draft };
  const wrong = FIELDS.some(([key]) => !Number.isInteger(value[key]) || value[key] < limits[key][0] || value[key] > limits[key][1]);

  return (
    <div className="space-y-6">
      <AdminPageHeader title={pick("হাটের সেটিংস", "Haat settings")} description={pick("বদলালে সাথে সাথে সবার জন্য কার্যকর হয়", "Changes apply to everyone at once")} />
      <AdminCard>
        <form
          className="grid max-w-3xl gap-5 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => haatApi.saveSettings(value), pick("সেটিংস সংরক্ষণ হয়েছে", "Settings saved")).then(async (ok) => {
              if (!ok) return;
              await reload();
              setDraft({});
            });
          }}
        >
          {FIELDS.map(([key, bn, en]) => (
            <label key={key} className={adminLabelClass()}>
              {pick(bn, en)}
              <input className={adminInputClass("mt-1")} type="number" min={limits[key][0]} max={limits[key][1]} value={Number.isNaN(value[key]) ? "" : value[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value === "" ? Number.NaN : Number(e.target.value) })} />
              <span className={adminHintClass}>{pick(`${n(limits[key][0])} থেকে ${n(limits[key][1])}`, `${n(limits[key][0])} to ${n(limits[key][1])}`)}</span>
            </label>
          ))}
          <label className="flex items-start gap-3 text-sm sm:col-span-2">
            <input type="checkbox" className="mt-1 size-4" checked={value.phoneRevealEnabled} onChange={(e) => setDraft({ ...draft, phoneRevealEnabled: e.target.checked })} />
            <span>
              <span className="font-medium">{pick("বিক্রেতা চাইলে ক্রেতাকে নিজের নম্বর দেখাতে পারবেন", "Sellers may show their number to a buyer")}</span>
              <span className={adminHintClass}>{pick("বন্ধ করলে আগে দেখানো নম্বরও আর দেখা যাবে না।", "When off, numbers shown earlier are hidden too.")}</span>
            </span>
          </label>
          <div className="sm:col-span-2">
            <AdminActionButton type="submit" disabled={busy || wrong}>{pick("সংরক্ষণ", "Save")}</AdminActionButton>
          </div>
        </form>
      </AdminCard>
    </div>
  );
}
