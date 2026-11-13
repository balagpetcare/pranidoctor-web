"use client";

import { useCallback, useEffect, useState } from "react";

import { AdminBadge, type AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export const QUESTION_STATUS: Record<string, { label: string; variant: AdminBadgeVariant }> = {
  PENDING: { label: "অপেক্ষমাণ", variant: "warning" },
  ACCEPTED: { label: "গৃহীত", variant: "info" },
  ASSIGNED: { label: "ডাক্তার নির্ধারিত", variant: "info" },
  IN_PROGRESS: { label: "চলমান", variant: "info" },
  COMPLETED: { label: "সম্পন্ন", variant: "success" },
  CANCELLED: { label: "বাতিল", variant: "neutral" },
  REJECTED: { label: "প্রত্যাখ্যাত", variant: "danger" },
};

export const COMMENT_STATUS: Record<string, { label: string; variant: AdminBadgeVariant }> = {
  VISIBLE: { label: "প্রদর্শিত", variant: "success" },
  HIDDEN_BY_OWNER: { label: "প্রশ্নকারী লুকিয়েছেন", variant: "neutral" },
  AUTO_HIDDEN: { label: "রিপোর্টে অটো-হাইড", variant: "warning" },
  HIDDEN_BY_ADMIN: { label: "অ্যাডমিন লুকিয়েছেন", variant: "danger" },
};

export function StatusBadge({ map, value }: { map: Record<string, { label: string; variant: AdminBadgeVariant }>; value: string }) {
  const m = map[value] ?? { label: value, variant: "default" as const };
  return <AdminBadge variant={m.variant}>{m.label}</AdminBadge>;
}

/** Date/time in Bangladesh time, Bengali locale. */
export function fmt(iso: string): string {
  return new Date(iso).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });
}

/** Loads one admin JSON endpoint; `path === null` skips loading. */
export function useAdminData<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    if (path === null) return;
    try {
      setError(null);
      setData(await readAdminJson<T>(await adminFetch(path)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "লোড করা যায়নি");
    }
  }, [path]);
  useEffect(() => {
    void load();
  }, [load]);
  return { data, error, reload: load };
}

export const pointer = "cursor-pointer";
