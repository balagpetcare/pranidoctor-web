"use client";

import { useState } from "react";

import type { AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export const PAYOUTS_URL = "/api/admin/payouts";

type Words = readonly [bn: string, en: string];

export type BatchRow = {
  id: string;
  periodKey: string;
  scheduledFor: string;
  status: string;
  totalBdt: number;
  partnerCount: number;
  failed: number;
  held: number;
  noAccount: number;
};

export type PayoutRow = {
  id: string;
  userId: string;
  partnerName: string;
  partnerKind: string;
  reference: string;
  status: string;
  holdReason: string | null;
  amountBdt: number;
  grossBdt: number;
  feesBdt: number;
  serviceCount: number;
  method: string | null;
  last4: string | null;
  failureReason: string | null;
  bankRef: string | null;
  paidAt: string | null;
};

export type BatchDetail = Omit<BatchRow, "failed" | "held" | "noAccount"> & {
  createdByAdminId: string | null;
  approvedByAdminId: string | null;
  payouts: PayoutRow[];
};

export type AccountRow = {
  id: string;
  userId: string;
  partnerName: string;
  method: string;
  holderName: string;
  masked: string;
  bankName: string | null;
  status: string;
  reviewNote: string | null;
  isDefault: boolean;
  usableFrom: string | null;
  createdAt: string;
  sameNumberOnOthers: number;
};

export type RuleRow = {
  id: string;
  providerKind: string | null;
  providerId: string | null;
  offeringId: string | null;
  deliveryMode: string | null;
  speciesGroup: string | null;
  platformPct: number | null;
  platformFlatBdt: number | null;
  processingPct: number;
  minFeeBdt: number | null;
  validFrom: string;
  validTo: string | null;
  note: string | null;
};

export type PayoutSettings = {
  autoEnabled: boolean;
  minPayoutBdt: number;
  waitHours: number;
  accountWaitHours: number;
  hourOfDay: number;
  emergencyStop: boolean;
  holidays: string[];
};

export type HoldRow = { id: string; userId: string | null; servicePaymentId: string | null; reason: string; createdAt: string };

export const METHOD_NAMES: Record<string, Words> = {
  BKASH: ["বিকাশ", "bKash"],
  NAGAD: ["নগদ", "Nagad"],
  ROCKET: ["রকেট", "Rocket"],
  BANK: ["ব্যাংক", "Bank"],
};

export const BATCH_STATUS: Record<string, { words: Words; variant: AdminBadgeVariant }> = {
  DRAFT: { words: ["অনুমোদনের অপেক্ষায়", "Waiting for approval"], variant: "warning" },
  APPROVED: { words: ["অনুমোদিত, ফাইল নামানো বাকি", "Approved, file not downloaded"], variant: "info" },
  EXPORTED: { words: ["ফাইল নামানো হয়েছে, ফল বাকি", "File downloaded, results due"], variant: "info" },
  DONE: { words: ["সম্পন্ন", "Done"], variant: "success" },
  CANCELLED: { words: ["বাতিল", "Cancelled"], variant: "neutral" },
};

export const PAYOUT_STATUS: Record<string, { words: Words; variant: AdminBadgeVariant }> = {
  READY: { words: ["প্রস্তুত", "Ready"], variant: "success" },
  HELD: { words: ["হোল্ড", "Held"], variant: "warning" },
  NO_ACCOUNT: { words: ["অ্যাকাউন্ট নেই", "No account"], variant: "danger" },
  PAID: { words: ["পরিশোধিত", "Paid"], variant: "success" },
  FAILED: { words: ["ব্যর্থ", "Failed"], variant: "danger" },
};

export const ACCOUNT_STATUS: Record<string, { words: Words; variant: AdminBadgeVariant }> = {
  PENDING: { words: ["যাচাই বাকি", "To review"], variant: "warning" },
  APPROVED: { words: ["অনুমোদিত", "Approved"], variant: "success" },
  REJECTED: { words: ["ফেরত", "Rejected"], variant: "danger" },
};

export const MODE_NAMES: Record<string, Words> = {
  ONLINE_CONSULTATION: ["অনলাইন পরামর্শ", "Online consultation"],
  HOME_VISIT: ["বাসায় ভিজিট", "Home visit"],
  CLINIC_VISIT: ["ক্লিনিক ভিজিট", "Clinic visit"],
  EMERGENCY_CALL: ["জরুরি কল", "Emergency call"],
  EMERGENCY_HOME: ["জরুরি ভিজিট", "Emergency visit"],
  FIELD_SERVICE: ["মাঠ পর্যায়ের সেবা", "Field service"],
};

/** Sends one change, tells the admin how it went, and answers with the data or null. */
export function useAct() {
  const { lang, pick } = useAdminI18n();
  const [busy, setBusy] = useState(false);
  async function act<T>(url: string, method: "POST" | "PUT", body: object, done: string): Promise<T | null> {
    setBusy(true);
    try {
      const data = await readAdminJson<T>(
        await adminFetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      );
      adminToast.success(done);
      return data;
    } catch (e) {
      adminToast.error(adminErrorText(e, lang, pick("কাজটি করা যায়নি।", "Could not do that.")));
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { busy, act };
}

/** Saves the payment file the server built. The number never appears on screen. */
export async function downloadPaymentFile(url: string): Promise<boolean> {
  const res = await adminFetch(url);
  if (!res.ok) {
    await readAdminJson<unknown>(res);
    return false;
  }
  const blob = await res.blob();
  const name = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? "partner-payout.csv";
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
  URL.revokeObjectURL(href);
  return true;
}

/** Reads a results file: `reference,status,bankRef,reason` (header optional). */
export function parseResultsCsv(text: string): { reference: string; status: "PAID" | "FAILED"; bankRef?: string; reason?: string }[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\uFEFF/, "").trim())
    .filter(Boolean)
    .map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")))
    .filter((c) => /^PD-\d{6}-\d{4}$/.test(c[0] ?? "") && (c[1]?.toUpperCase() === "PAID" || c[1]?.toUpperCase() === "FAILED"))
    .map((c) => ({
      reference: c[0]!,
      status: c[1]!.toUpperCase() as "PAID" | "FAILED",
      ...(c[2] ? { bankRef: c[2] } : {}),
      ...(c[3] ? { reason: c[3] } : {}),
    }));
}
