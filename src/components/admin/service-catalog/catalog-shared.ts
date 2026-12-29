import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";

export type Category = {
  id: string;
  parentId: string | null;
  key: string;
  nameBn: string;
  description: string | null;
  icon: string | null;
  speciesTrack: string | null;
  isActive: boolean;
  sortOrder: number;
  itemCount: number;
};

export type Row = {
  id: string;
  key: string;
  titleBn: string;
  description: string | null;
  type: string;
  providerKinds: string[];
  mode: string;
  minPriceBdt: number | null;
  maxPriceBdt: number | null;
  suggestedDurationMinutes: number | null;
  isActive: boolean;
  archived: boolean;
  sortOrder: number;
  categories: { id: string; nameBn: string }[];
  coverUrl: string | null;
  imageCount: number;
  hasVideo: boolean;
  usedBy: number;
  updatedAt: string;
};

export type Summary = { all: number; active: number; inactive: number; archived: number; categories: number; offerings: number };

export type MediaItem = {
  id: string;
  kind: "IMAGE" | "VIDEO";
  isCover: boolean;
  url: string | null;
  video: { assetId: string; status: string; error: string | null; progress: number; durationSec: number | null } | null;
};

export type Detail = Omit<Row, "categories" | "coverUrl" | "imageCount" | "hasVideo" | "updatedAt"> & {
  includes: string[];
  species: string[];
  categoryIds: string[];
  media: MediaItem[];
};

export const KINDS: Record<string, string> = { DOCTOR: "ডাক্তার", AI_TECHNICIAN: "এআই কর্মী", HEALTH_WORKER: "স্বাস্থ্যকর্মী" };
export const TYPES: Record<string, string> = {
  CONSULTATION: "কনসালটেশন",
  SURGERY: "অপারেশন",
  TREATMENT: "চিকিৎসা",
  VACCINATION: "টিকা",
  DEWORMING: "কৃমিনাশক",
  FIELD: "মাঠ পর্যায়",
  BREEDING: "প্রজনন",
};
/** Modes an admin can choose for a service (retired ones are listed in LEGACY_MODES only). */
export const MODES: Record<string, string> = {
  ONLINE_CONSULTATION: "অনলাইন কনসালটেশন",
  HOME_VISIT: "হোম ভিজিট (বাড়ি/খামারে)",
  CLINIC_VISIT: "ক্লিনিক সার্ভিস (চেম্বারে)",
  EMERGENCY_CALL: "জরুরি কল — এখনই কল করুন",
  EMERGENCY_HOME: "জরুরি হোম কল — এখনই বাসায় ডাকুন",
  FIELD_SERVICE: "মাঠ পর্যায়ের সেবা",
};
export const LEGACY_MODES: Record<string, string> = {
  EMERGENCY: "জরুরি — পুরোনো (বন্ধ)",
};
export const ALL_MODE_LABELS: Record<string, string> = { ...MODES, ...LEGACY_MODES };

/** Same rule as the server: only a consultation can be online or an emergency call; field mode is for field, vaccination and deworming. */
export function modeAllowedForType(type: string, mode: string): boolean {
  if (mode === "ONLINE_CONSULTATION" || mode === "EMERGENCY_CALL") return type === "CONSULTATION";
  if (type === "SURGERY") return mode === "HOME_VISIT" || mode === "CLINIC_VISIT";
  if (mode === "FIELD_SERVICE") return ["FIELD", "VACCINATION", "DEWORMING"].includes(type);
  return mode in MODES;
}
export const MODE_RULE_HINT_BN =
  "অপারেশন, চিকিৎসা, টিকা বা মাঠের সেবা অনলাইনে হয় না — এগুলোর জন্য হোম ভিজিট বা ক্লিনিক সার্ভিস বেছে নিন।";
export const TRACKS: Record<string, string> = { cattle_goat: "গরু-ছাগল", poultry_duck: "হাঁস-মুরগি", pet: "পোষা প্রাণী" , cat: "বিড়াল", dog: "কুকুর", bird: "পাখি", other_pet: "অন্যান্য পোষা প্রাণী" };

export const MAX_VIDEO_SECONDS = 180;
export const MAX_VIDEO_BYTES = 200 * 1024 * 1024;

export const inputCls =
  "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-600 dark:bg-zinc-950";
export const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--pd-admin-primary,#ff6c2f)] px-3.5 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50";
export const btnGhost =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-600 dark:bg-zinc-900 dark:hover:bg-zinc-800";

export function taka(v: number | null): string {
  return v === null ? "—" : `৳${v.toLocaleString("bn-BD")}`;
}
export function priceRange(min: number | null, max: number | null): string {
  if (min === null && max === null) return "দাম নির্ধারিত নয়";
  if (min !== null && max !== null) return min === max ? taka(min) : `${taka(min)} – ${taka(max)}`;
  return min !== null ? `${taka(min)} থেকে` : `সর্বোচ্চ ${taka(max)}`;
}

/** JSON call against the admin API; throws a Bengali-friendly Error. */
export async function api<T = unknown>(url: string, method = "GET", body?: unknown): Promise<T> {
  return readAdminJson<T>(
    await adminFetch(url, {
      method,
      ...(body !== undefined ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
    }),
  );
}

/** Reads the clip length in the browser so an over-long file is rejected before any bytes are uploaded. */
export function probeVideoSeconds(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const el = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (v: number | null) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    el.preload = "metadata";
    el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? el.duration : null);
    el.onerror = () => done(null);
    el.src = url;
  });
}

type InitOut = { uploadId: string; mediaId: string; mode: "SINGLE" | "MULTIPART"; uploadUrl?: string; partSizeBytes?: number; partCount?: number };

function put(url: string, body: Blob, onBytes: (n: number) => void): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("PUT", url);
    x.upload.onprogress = (e) => onBytes(e.loaded);
    x.onload = () =>
      x.status >= 200 && x.status < 300 ? resolve(x.getResponseHeader("ETag")?.replace(/"/g, "") ?? null) : reject(new Error(`আপলোড ব্যর্থ (${x.status})`));
    x.onerror = () => reject(new Error("আপলোড ব্যর্থ — নেটওয়ার্ক বা স্টোরেজ CORS পরীক্ষা করুন।"));
    x.send(body);
  });
}

/**
 * Admin video upload through the central media pipeline: init → PUT (single or multipart) → complete.
 * Returns the media asset id; the worker then builds the HLS ladder.
 */
export async function uploadServiceVideo(file: File, onProgress: (pct: number) => void): Promise<string> {
  const init = await api<InitOut>("/api/admin/catalog/video-upload/init", "POST", {
    fileName: file.name,
    mimeType: file.type || "video/mp4",
    sizeBytes: file.size,
  });
  let sent = 0;
  const report = (extra: number) => onProgress(Math.min(99, Math.round(((sent + extra) / file.size) * 100)));

  if (init.mode === "SINGLE" && init.uploadUrl) {
    await put(init.uploadUrl, file, report);
    sent = file.size;
    const done = await api<{ mediaId: string }>(`/api/admin/catalog/video-upload/${init.uploadId}/complete`, "POST", {});
    onProgress(100);
    return done.mediaId;
  }

  const partSize = init.partSizeBytes ?? 8 * 1024 * 1024;
  const count = init.partCount ?? Math.ceil(file.size / partSize);
  const parts: { partNumber: number; etag: string; sizeBytes: number }[] = [];
  for (let from = 1; from <= count; from += 20) {
    const nums = Array.from({ length: Math.min(20, count - from + 1) }, (_, i) => from + i);
    const signed = await api<{ parts: { partNumber: number; url: string }[] }>(`/api/admin/catalog/video-upload/${init.uploadId}/parts`, "POST", { partNumbers: nums });
    for (const s of signed.parts) {
      const blob = file.slice((s.partNumber - 1) * partSize, Math.min(file.size, s.partNumber * partSize));
      const etag = await put(s.url, blob, report);
      if (!etag) throw new Error("স্টোরেজ ETag ফেরত দেয়নি — বাকেট CORS-এ ETag expose করুন।");
      sent += blob.size;
      parts.push({ partNumber: s.partNumber, etag, sizeBytes: blob.size });
    }
  }
  const done = await api<{ mediaId: string }>(`/api/admin/catalog/video-upload/${init.uploadId}/complete`, "POST", { parts });
  onProgress(100);
  return done.mediaId;
}
