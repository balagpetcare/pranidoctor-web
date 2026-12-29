import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export type ShowcaseType = "guide" | "station" | "bull" | "product";
export type ShowcaseLocale = "bn" | "en";
export type ShowcaseState =
  | "all"
  | "live"
  | "publishable"
  | "blocked"
  | "listed"
  | "unlisted";

export type ShowcaseBlocker = {
  code: string;
  message: string;
  group: "listing" | "source";
};

export type ShowcaseTypeSummary = {
  type: ShowcaseType;
  total: number;
  live: number;
  publishable: number;
  blocked: number;
  listed: number;
  blockers: Array<{ code: string; message: string; group: "listing" | "source"; count: number }>;
};

export type ShowcaseCategoryOption = { value: string; label: string };

export type ShowcaseSummary = {
  locale: ShowcaseLocale;
  types: ShowcaseTypeSummary[];
  categories: Record<ShowcaseType, ShowcaseCategoryOption[]>;
  states: ShowcaseState[];
};

export type ShowcaseCandidate = {
  type: ShowcaseType;
  id: string;
  title: string;
  subtitle: string | null;
  sourceStatus: string | null;
  listed: boolean;
  approved: boolean | null;
  publishedAt: string | null;
  locale: string | null;
  blockers: ShowcaseBlocker[];
  live: boolean;
  publishable: boolean;
};

export type ShowcaseCandidatesQuery = {
  type: ShowcaseType;
  locale: ShowcaseLocale;
  q: string;
  category: string;
  state: ShowcaseState;
  page: number;
  limit: number;
};

export type ShowcaseCandidatesResult = {
  items: ShowcaseCandidate[];
  meta: { type: ShowcaseType; locale: ShowcaseLocale; page: number; limit: number; total: number; hasMore: boolean };
};

export type ShowcasePublishResult = {
  type: ShowcaseType;
  action: "publish" | "unpublish";
  ids: string[];
  items: Array<{ id: string; title: string; live: boolean; blockers: ShowcaseBlocker[] }>;
};

export async function fetchShowcaseSummary(locale: ShowcaseLocale): Promise<ShowcaseSummary> {
  const params = new URLSearchParams({ locale });
  return readAdminJson<ShowcaseSummary>(
    await adminFetch(`/api/admin/public-showcase/summary?${params.toString()}`),
  );
}

export async function fetchShowcaseCandidates(
  query: ShowcaseCandidatesQuery,
): Promise<ShowcaseCandidatesResult> {
  const params = new URLSearchParams({
    type: query.type,
    locale: query.locale,
    state: query.state,
    page: String(query.page),
    limit: String(query.limit),
  });
  if (query.q.trim()) params.set("q", query.q.trim());
  if (query.category) params.set("category", query.category);
  return readAdminJson<ShowcaseCandidatesResult>(
    await adminFetch(`/api/admin/public-showcase/candidates?${params.toString()}`),
  );
}

export async function postShowcasePublish(body: {
  type: ShowcaseType;
  ids: string[];
  action: "publish" | "unpublish";
  locale: ShowcaseLocale;
}): Promise<ShowcasePublishResult> {
  return readAdminJson<ShowcasePublishResult>(
    await adminFetch("/api/admin/public-showcase/publish", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}
