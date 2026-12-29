"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";
import type { HaatStatus } from "@/lib/admin/haat-api";

const STATUS: Record<HaatStatus, [string, string, AdminBadgeVariant]> = {
  DRAFT: ["খসড়া", "Draft", "neutral"],
  PENDING: ["অপেক্ষায়", "Pending", "warning"],
  ACTIVE: ["চালু", "Live", "success"],
  REJECTED: ["ফেরত", "Returned", "danger"],
  SUSPENDED: ["স্থগিত", "Suspended", "danger"],
  SOLD: ["বিক্রি হয়েছে", "Sold", "info"],
  CLOSED: ["বন্ধ", "Closed", "neutral"],
  EXPIRED: ["মেয়াদ শেষ", "Expired", "neutral"],
};

export function useHaatText() {
  const i18n = useAdminI18n();
  const { pick, lang } = i18n;
  return {
    ...i18n,
    status: (s: HaatStatus) => pick(STATUS[s][0], STATUS[s][1]),
    label: (v: { labelBn: string; labelEn: string } | null | undefined) => (v ? pick(v.labelBn, v.labelEn) : ""),
    area: (v: { name: string; nameBn: string } | null) => (v ? pick(v.nameBn, v.name) : ""),
    date: (iso: string | null, withTime = false) =>
      iso ? new Date(iso).toLocaleString(lang === "en" ? "en-GB" : "bn-BD", { dateStyle: "medium", ...(withTime ? { timeStyle: "short" } : {}), timeZone: "Asia/Dhaka" }) : "—",
  };
}

export function HaatStatusBadge({ status }: Readonly<{ status: HaatStatus }>) {
  const { pick } = useAdminI18n();
  const [bn, en, variant] = STATUS[status];
  return <AdminBadge variant={variant}>{pick(bn, en)}</AdminBadge>;
}

/** Loads once and on demand; a failure keeps what is on screen and offers another try. */
export function useHaatLoad<T>(load: () => Promise<T>) {
  const { pick } = useAdminI18n();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(async () => {
    try {
      setData(await load());
      setError(null);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : pick("তথ্য আনা যায়নি", "Could not load"));
    }
  }, [load, pick]);
  useEffect(() => {
    // Runs after paint, so the first render is never blocked by the request.
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);
  return { data, error, reload };
}

/** One save at a time, with the server's own message when it refuses. */
export function useHaatAction() {
  const { pick } = useAdminI18n();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async (action: () => Promise<unknown>, done: string): Promise<boolean> => {
      setBusy(true);
      try {
        await action();
        adminToast.success(done);
        return true;
      } catch (e) {
        adminToast.error(e instanceof Error && e.message ? e.message : pick("কাজটি হয়নি", "That did not work"));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [pick],
  );
  return { busy, run };
}
