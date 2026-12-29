"use client";

import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

/** Typed calls to the staff book API (`/api/admin/books`), which the backend answers. */
const BASE = "/api/admin/books";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await adminFetch(`${BASE}${path}`, init);
  return readAdminJson<T>(res);
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export type BookStatus = "DRAFT" | "READY" | "PUBLISHED" | "HIDDEN" | "ARCHIVED";
export type BookRow = {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string | null;
  coverUrl: string | null;
  status: BookStatus;
  access: "FREE" | "PAID";
  priceBdt: number | null;
  pageCount: number;
  isPinned: boolean;
  publishedAt: string | null;
  createdAt: string;
  currentFileId: string | null;
  author: string | null;
  subjects: Array<{ id: string; nameBn: string; slug: string }>;
};
export type SubjectRow = { id: string; slug: string; nameBn: string; nameEn: string | null; kind: "ANIMAL" | "TOPIC"; active: boolean; pictureUrl: string | null; sortOrder: number; _count?: { books: number } };
export type AuthorRow = { id: string; nameBn: string; nameEn: string | null; title: string | null; degree: string | null; photoUrl: string | null; bio: string | null; doctorId: string | null; books?: Array<{ book: { id: string; titleBn: string } }> };
export type RightsRow = { id: string; bookId: string; ownerType: string; documentName: string | null; documentKey: string | null; allowedUses: string | null; authorSharePercent: number | null; validFrom: string | null; validTo: string | null; status: string };
export type TocRow = { id: string; parentId: string | null; sortOrder: number; chapterLabel: string | null; title: string; printedPage: number | null; pdfPage: number | null; isSample: boolean; isEmergency: boolean };
export type IssueRow = { id: string; code: string; severity: "BLOCKER" | "WARNING"; message: string; pdfPage: number | null; acceptedAt: string | null; acceptedNote: string | null };
export type FileRow = {
  id: string;
  version: number;
  status: string;
  progress: number;
  error: string | null;
  pageCount: number;
  sizeBytes: number;
  createdAt: string;
  textStatus: "NONE" | "DRAFT" | "APPROVED";
  samplePageFrom: number | null;
  samplePageTo: number | null;
};
export type BookDetail = {
  book: Omit<BookRow, "subjects"> & { description: string | null; subtitle: string | null; language: string; downloadAllowed: boolean; isNew: boolean; sortOrder: number; coverKey: string | null; authors: Array<{ author: AuthorRow; sortOrder: number }>; subjects: Array<{ subject: SubjectRow }> };
  currentFile: FileRow | null;
  files: FileRow[];
  issues: IssueRow[];
  rights: RightsRow[];
  toc: TocRow[];
  reviews: Array<{ id: string; stars: number; text: string | null; tags: string[]; hidden: boolean; hiddenReason: string | null; createdAt: string }>;
  changes: Array<{ id: string; action: string; actorId: string | null; detail: unknown; createdAt: string }>;
  settings: { uploadMaxMb: number; screenshotBlockPaid: boolean; buyerMarkOnPages: boolean; doctorButton: boolean; downloadsAllowed: boolean };
  textStatus: FileRow["textStatus"];
};
export type Checklist = { ok: boolean; items: Array<{ key: string; done: boolean; message: string; href: string }> };
export type SalesData = {
  salesOpen: boolean;
  orders: Array<{ id: string; orderNo: string; status: string; method: string; priceBdt: number; placedAt: string; book: { titleBn: string } }>;
  total: { count: number; amountBdt: number };
  authors: Array<{ bookId: string; ownerType: string; sharePercent: number | null; amountBdt: number; documentName: string | null }>;
};
export type SettingsData = {
  salesOpen: boolean;
  paymentMethods: string[];
  uploadMaxMb: number;
  devicesPerAccount: number | null;
  screenshotBlockPaid: boolean;
  buyerMarkOnPages: boolean;
  doctorButton: boolean;
  downloadsAllowed: boolean;
};

export const booksApi = {
  list: (params: Record<string, string | number>) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "").map(([k, v]) => [k, String(v)]));
    return call<{ items: BookRow[]; total: number; page: number; pageSize: number; counts: Record<string, number>; subjects: SubjectRow[] }>(`?${qs}`);
  },
  create: (input: Record<string, unknown>) => call<{ id: string; slug: string }>("", json("POST", input)),
  get: (id: string) => call<BookDetail>(`/${id}`),
  update: (id: string, input: Record<string, unknown>) => call<{ book: BookRow }>(`/${id}`, json("PATCH", input)),
  remove: (id: string) => call<{ deleted: boolean }>(`/${id}`, { method: "DELETE" }),
  status: (id: string, action: "publish" | "hide" | "archive" | "ready", extra: Record<string, unknown> = {}) =>
    call<{ status: BookStatus }>(`/${id}/status`, json("POST", { action, ...extra })),
  checklist: (id: string) => call<Checklist>(`/${id}/publish-check`),
  prepare: (fileId: string, input: Record<string, unknown> = {}) => call<{ queued: boolean }>(`/${fileId}/prepare`, json("POST", input)),
  pageText: (id: string, page: number, fileId?: string | null) =>
    call<{ page: number; text: string; source: string; fileId?: string }>(`/${id}/pages/${page}/text?page=${page}${fileId ? `&fileId=${encodeURIComponent(fileId)}` : ""}`),
  savePageText: (id: string, page: number, text: string, fileId?: string | null) =>
    call<{ page: number }>(`/${id}/pages/${page}/text?page=${page}${fileId ? `&fileId=${encodeURIComponent(fileId)}` : ""}`, json("PATCH", { text, fileId })),
  approveText: (id: string, fileId?: string | null) => call<{ textStatus: string }>(`/${id}/text-approve`, json("POST", { fileId })),
  pageImageUrl: (id: string, page: number, fileId?: string | null) =>
    `${BASE}/${id}/pages/${page}${fileId ? `?fileId=${encodeURIComponent(fileId)}` : ""}`,
  saveToc: (id: string, input: Record<string, unknown>) => call<{ toc: TocRow[] }>(`/${id}/toc`, json("PUT", input)),
  saveSample: (id: string, input: Record<string, unknown>) => call<{ queued: boolean }>(`/${id}/sample`, json("POST", input)),
  acceptIssue: (id: string, issueId: string, note: string) => call<{ accepted: boolean }>(`/${id}/issues/${issueId}/accept`, json("POST", { note })),
  reviews: (id: string) => call<{ items: BookDetail["reviews"] }>(`/${id}/reviews`),
  setReviewHidden: (id: string, reviewId: string, hidden: boolean, reason: string) =>
    call<{ hidden: boolean }>(`/${id}/reviews?reviewId=${reviewId}`, json("PATCH", { hidden, reason })),
  versions: (id: string) => call<{ items: FileRow[] }>(`/${id}/versions`),
  useVersion: (id: string, version: number) => call<{ currentFileId: string }>(`/${id}/versions`, json("POST", { version })),
  problemPages: (id: string, fileId?: string | null) =>
    call<{ emptyPages: number[]; pages: Array<{ page: number; source: string; chars: number }> }>(`/${id}/problem-pages${fileId ? `?fileId=${encodeURIComponent(fileId)}` : ""}`),
  subjects: () => call<{ items: SubjectRow[] }>("/subjects"),
  saveSubject: (input: Record<string, unknown>, id?: string) =>
    id ? call<SubjectRow>(`/subjects/${id}`, json("PATCH", input)) : call<SubjectRow>("/subjects", json("POST", input)),
  removeSubject: (id: string) => call<{ deleted?: boolean; deactivated?: boolean }>(`/subjects/${id}`, { method: "DELETE" }),
  authors: () => call<{ items: AuthorRow[]; rights: RightsRow[]; rightsEndingSoon: RightsRow[] }>("/authors"),
  saveAuthor: (input: Record<string, unknown>, id?: string) =>
    id ? call<AuthorRow>(`/authors/${id}`, json("PATCH", input)) : call<AuthorRow>("/authors", json("POST", input)),
  addRights: (bookId: string, input: Record<string, unknown>) => call<RightsRow>(`/${bookId}/rights`, json("POST", input)),
  sales: () => call<SalesData>("/sales"),
  startUpload: (bookId: string, fileName: string, sizeBytes: number) =>
    call<{ fileId: string; version: number; partSize: number; parts: number }>("/uploads", json("POST", { bookId, fileName, sizeBytes })),
  // P7: a picture (cover, author photo) or a rights document uploads to shared storage and comes back
  // as an openable URL the form can preview.
  uploadMedia: async (file: File, purpose: "image" | "document") => {
    const res = await adminFetch(`${BASE}/media?purpose=${purpose}`, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    return readAdminJson<{ url: string; name: string; mime: string; size: number }>(res);
  },
  completeUpload: (fileId: string) => call<{ fileId: string; pageCount: number; sha256: string }>(`/uploads/${fileId}/complete`, json("POST", {})),
  settings: () => call<{ settings: SettingsData; defaults: SettingsData }>("/settings"),
  saveSettings: (input: Partial<SettingsData>) => call<{ settings: SettingsData }>("/settings", json("PATCH", input)),
};

/** Uploads one PDF in 8 MB parts, exactly like the admin panel: start, parts, complete. */
export async function uploadPdf(
  bookId: string,
  file: File,
  onProgress: (percent: number, status: "running" | "done") => void,
  transfer?: { signal?: AbortSignal },
): Promise<{ fileId: string; pageCount: number; sha256: string }> {
  const started = await booksApi.startUpload(bookId, file.name, file.size);
  for (let part = 1; part <= started.parts; part += 1) {
    if (transfer?.signal?.aborted) {
      await fetch(`${BASE}/uploads/${started.fileId}`, { method: "DELETE" });
      throw new Error("cancelled");
    }
    const from = (part - 1) * started.partSize;
    const piece = file.slice(from, from + started.partSize);
    const res = await adminFetch(`${BASE}/uploads/${started.fileId}/parts/${part}`, { method: "PUT", body: piece });
    const data = await readAdminJson<{ progress: number }>(res);
    onProgress(data.progress, "running");
  }
  const done = await booksApi.completeUpload(started.fileId);
  onProgress(100, "done");
  return done;
}
