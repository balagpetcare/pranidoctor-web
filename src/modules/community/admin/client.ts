"use client";

import { useCallback, useEffect, useState } from "react";

/** Every community admin call: same envelope, same session, one place. The message is already in Bengali from the server. */
export async function communityApi<T>(path: string, method: "GET" | "POST" | "PUT" = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/admin/community/${path}`, {
    method,
    cache: "no-store",
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const reply = (await response.json().catch(() => null)) as { ok?: boolean; data?: T; error?: { message?: string } } | null;
  if (!response.ok || !reply?.ok) throw new Error(reply?.error?.message ?? `HTTP ${response.status}`);
  return reply.data as T;
}

export type Loaded<T> = { data: T | null; error: string; loading: boolean; reload: () => Promise<void> };
export function useCommunity<T>(path: string): Loaded<T> {
  const [state, setState] = useState<{ path: string; data: T | null; error: string }>({ path: "", data: null, error: "" });
  const reload = useCallback(async () => {
    try {
      const data = await communityApi<T>(path);
      setState({ path, data, error: "" });
    } catch (cause) {
      setState({ path, data: null, error: cause instanceof Error ? cause.message : String(cause) });
    }
  }, [path]);
  useEffect(() => {
    let current = true;
    communityApi<T>(path).then(
      (data) => current && setState({ path, data, error: "" }),
      (cause: unknown) => current && setState({ path, data: null, error: cause instanceof Error ? cause.message : String(cause) }),
    );
    return () => {
      current = false;
    };
  }, [path]);
  return { data: state.data, error: state.path === path ? state.error : "", loading: state.path !== path, reload };
}

export type Page<T> = { rows: T[]; total: number; page: number; pageSize: number };
export const listPath = (name: string, page: number, filters: Record<string, string | boolean>): string => {
  const query = new URLSearchParams({ page: String(page - 1) });
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, String(value));
  return `${name}?${query}`;
};

export type Media = { mediaAssetId: string; kind: "IMAGE" | "VIDEO"; status: string; url: string | null; posterUrl: string | null; durationSec: number | null };
export type Post = {
  id: string; authorName: string; bodyText: string | null; kind: string; status: string; removedReason: string | null; audience: string;
  likeCount: number; commentCount: number; shareCount: number; openReports: number; createdAt: string; publishedAt: string | null; media: Media[];
};
export type Report = {
  id: string; targetType: string; targetId: string; reasonCode: string; status: string; note: string | null; createdAt: string;
  reporterName: string; ownerName: string | null; targetStatus: string | null; preview: string | null;
};
export type Course = {
  id: string; title: string; description: string; doctorName: string; priceBdt: number; status: string; reviewNote: string | null; pendingLessons: number;
  updatedAt: string; sales: number; doctorShareBdt: number; platformShareBdt: number;
  lessons: { id: string; title: string; isFree: boolean; reviewStatus: string; video: Media | null }[];
};
export type Order = {
  id: string; buyerName: string; courseTitle: string; amountBdt: number; gatewayFeeBdt: number; netBdt: number; status: string; doctorPercent: number;
  doctorShareBdt: number; platformShareBdt: number; gatewayRef: string | null; refundReason: string | null; refundRef: string | null; createdAt: string; paidAt: string | null;
};
export type Purge = { id: string; status: string; messageCount: number; reason: string | null; createdAt: string; executedAt: string | null; scope: { cutoff?: string } };
export type Section = { id: string; key: string; title: string; titleEn: string | null; source: string; itemCount: number; audience: string; enabled: boolean };
export type HomeConfig = { sections: Section[]; rule: { everyN: number; startAfter: number } };
export type Split = { doctorPercent: number; platformPercent: number };
export type SettingsReply = { values: Record<string, number | boolean>; split: Split; history: (Split & { id: string; reason: string | null; effectiveFrom: string })[]; env: string | null };
export type Overview = {
  enabled: boolean; posts: number; scheduled: number; newPosts: number; comments: number; openReports: number; reviewQueue: number; publishedCourses: number;
  messagesThisWeek: number; purgeRequests: number; restrictions: number | null; switches: { posting: boolean; comments: boolean; messaging: boolean; courseSales: boolean }; videoTiers: Record<string, number>; sales: { count: number; grossBdt: number; doctorBdt: number; platformBdt: number; feeBdt: number };
};

export type Restriction = { id: string; kind: string; reason: string; expiresAt: string | null; createdAt: string };
export type Member = {
  userId: string; name: string; role: string; status: string; joinedAt: string; posts: number; removedPosts: number; restrictions: Restriction[];
};
export type MemberDetail = {
  userId: string; name: string; role: string; status: string; joinedAt: string; comments: number; reportsAgainst: number; posts: Record<string, number>;
  history: { id: string; kind: string; reason: string; createdAt: string; expiresAt: string | null; liftedAt: string | null; liftReason: string | null; by: string | null; liftedBy: string | null; active: boolean }[];
};
export type AuditRow = {
  id: string; at: string; action: string; actorId: string; actorRole: string; actorName: string; targetType: string; targetId: string | null;
  reason: string | null; before: unknown; after: unknown;
};
export type AuditPage = Page<AuditRow> & { actions: string[] };
