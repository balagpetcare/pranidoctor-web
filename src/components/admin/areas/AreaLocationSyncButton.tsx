"use client";

import { useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

type LevelCounts = { created: number; updated: number; total: number };

type SyncReport = {
  division: LevelCounts;
  district: LevelCounts;
  upazila: LevelCounts;
  union: LevelCounts;
  village: LevelCounts;
  pilotDistricts: string[];
  createdActive: number;
};

const SYNC_CONFIRM =
  "লোকেশন মাস্টার থেকে এলাকা তৈরি/আপডেট করা হবে। বিদ্যমান এলাকার চালু/বন্ধ অবস্থা বদলাবে না। চালিয়ে যাবেন?";

/** Builds Area rows from the location master (idempotent). */
export function AreaLocationSyncButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run() {
    if (!window.confirm(SYNC_CONFIRM)) return;
    setBusy(true);
    setMessage(null);
    try {
      const r = await readAdminJson<SyncReport>(
        await adminFetch("/api/admin/areas/sync-from-locations", { method: "POST" }),
      );
      const levels = [r.division, r.district, r.upazila, r.union, r.village];
      const created = levels.reduce((n, l) => n + l.created, 0);
      const updated = levels.reduce((n, l) => n + l.updated, 0);
      setMessage(
        `সিঙ্ক সম্পন্ন — নতুন ${created}, আপডেট ${updated}, পাইলট (${r.pilotDistricts.join(", ")}) সক্রিয় নতুন ${r.createdActive}`,
      );
      window.location.reload();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "সিঙ্ক ব্যর্থ হয়েছে");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <AdminActionButton type="button" variant="secondary" onClick={run} disabled={busy}>
        {busy ? "সিঙ্ক হচ্ছে…" : "লোকেশন থেকে সিঙ্ক"}
      </AdminActionButton>
      {message ? <p className="max-w-md text-right text-xs text-zinc-600">{message}</p> : null}
    </div>
  );
}
