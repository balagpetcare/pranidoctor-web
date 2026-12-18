"use client";


import { AdminToastNotice } from "@/components/admin-ui/AdminToastNotice";
import { useEffect, useState } from "react";

import { AdminActionButton } from "@/components/admin-ui/AdminActionButton";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminConfirm } from "@/components/admin-ui/admin-dialogs";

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
const MSG_KEY = "pd-area-sync-msg";

export function AreaLocationSyncButton({ primary = false }: Readonly<{ primary?: boolean }>) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Show the last sync result after the page reloads (the list re-fetches from scratch).
  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(MSG_KEY);
      if (saved) {
        setMessage(saved);
        window.sessionStorage.removeItem(MSG_KEY);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  async function run() {
    if (!await adminConfirm(SYNC_CONFIRM)) return;
    setBusy(true);
    setMessage(null);
    try {
      const r = await readAdminJson<SyncReport>(
        await adminFetch("/api/admin/areas/sync-from-locations", { method: "POST" }),
      );
      const levels = [r.division, r.district, r.upazila, r.union, r.village];
      const created = levels.reduce((n, l) => n + l.created, 0);
      const updated = levels.reduce((n, l) => n + l.updated, 0);
      const text = `সিঙ্ক সম্পন্ন — নতুন ${created}, আপডেট ${updated}, পাইলট (${r.pilotDistricts.join(", ")}) সক্রিয় নতুন ${r.createdActive}`;
      setMessage(text);
      try {
        window.sessionStorage.setItem(MSG_KEY, text);
      } catch {
        /* storage unavailable */
      }
      window.location.reload();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "সিঙ্ক ব্যর্থ হয়েছে");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <AdminActionButton type="button" variant={primary ? "primary" : "secondary"} onClick={run} disabled={busy}>
        {busy ? "সিঙ্ক হচ্ছে…" : "লোকেশন থেকে সিঙ্ক"}
      </AdminActionButton>
      <AdminToastNotice message={message} kind="info" />
    </div>
  );
}
