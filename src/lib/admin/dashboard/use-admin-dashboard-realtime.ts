"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { AdminDashboardPageData } from "@/lib/admin/dashboard/dashboard-types";
import {
  DASHBOARD_POLL_INTERVAL_MS,
  fetchDashboardPageDataClient,
  refreshDashboardPageDataClient,
  writeDashboardClientCache,
} from "@/lib/admin/dashboard/dashboard-client-cache";

export type UseAdminDashboardRealtimeOptions = {
  /** Initial SSR payload — written to client cache on mount. */
  initialData: AdminDashboardPageData;
  initialTimestamp: number;
  pollIntervalMs?: number;
  enabled?: boolean;
};

export type UseAdminDashboardRealtimeResult = {
  data: AdminDashboardPageData;
  isRefreshing: boolean;
  lastUpdated: Date;
  error: string | null;
  refresh: () => Promise<void>;
};

function coerceDashboardTimestamp(value: Date | string | undefined, fallback: number): Date {
  const date = value instanceof Date ? value : typeof value === "string" ? new Date(value) : null;
  return date && Number.isFinite(date.getTime()) ? date : new Date(fallback);
}

export function useAdminDashboardRealtime({
  initialData,
  initialTimestamp,
  pollIntervalMs = DASHBOARD_POLL_INTERVAL_MS,
  enabled = true,
}: UseAdminDashboardRealtimeOptions): UseAdminDashboardRealtimeResult {
  const [data, setData] = useState(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState(
    () => coerceDashboardTimestamp(initialData.generatedAt, initialTimestamp),
  );
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    writeDashboardClientCache(initialData);
  }, [initialData]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const next = await refreshDashboardPageDataClient();
      if (!mountedRef.current) return;
      setData(next);
      setLastUpdated(coerceDashboardTimestamp(next.generatedAt, Date.now()));
    } catch (e) {
      if (!mountedRef.current) return;
      setError(e instanceof Error ? e.message : "ড্যাশবোর্ড রিফ্রেশ ব্যর্থ");
    } finally {
      if (mountedRef.current) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function poll() {
      try {
        const next = await fetchDashboardPageDataClient();
        if (cancelled) return;
        setData(next);
        setLastUpdated(coerceDashboardTimestamp(next.generatedAt, Date.now()));
        setError(null);
      } catch {
        if (!cancelled) {
          setError("লাইভ আপডেট ব্যর্থ — শেষ ডেটা দেখানো হচ্ছে");
        }
      }
    }

    const id = window.setInterval(() => {
      void poll();
    }, pollIntervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [enabled, pollIntervalMs]);

  return { data, isRefreshing, lastUpdated, error, refresh };
}
