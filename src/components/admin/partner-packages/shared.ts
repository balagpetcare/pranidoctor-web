"use client";

import { useState } from "react";

import type { AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import { adminErrorText } from "@/lib/admin/admin-error-text";
import { adminFetch } from "@/lib/admin/admin-fetch";
import { readAdminJson } from "@/lib/admin/read-admin-json";
import { adminToast } from "@/lib/admin/toast";
import { useAdminI18n } from "@/lib/admin-i18n/AdminLanguageProvider";

export const PACKAGES_URL = "/api/admin/partner-packages";

export type PartnerKind = "DOCTOR" | "AI_TECHNICIAN";
export type ManualMethod = "BKASH" | "NAGAD" | "ROCKET" | "BANK";
export type ManualAccount = { method: ManualMethod; number: string; note: string };

export type PackageSettings = {
  doctorRequiredFrom: string | null;
  doctorGraceDays: number;
  technicianBillingFrom: string | null;
  technicianDueDay: number;
  warnDays: number;
  onlinePayment: boolean;
  manualAccounts: ManualAccount[];
};

export type PackageInput = {
  nameBn: string;
  nameEn: string;
  descriptionBn: string | null;
  descriptionEn: string | null;
  priceBdt: number;
  durationMonths: number;
  contactsMin: number | null;
  contactsMax: number | null;
  maxDistricts: number | null;
  isActive: boolean;
  sortOrder: number;
};
export type PartnerPackage = PackageInput & { id: string };

export type Overview = {
  settings: PackageSettings;
  packages: PartnerPackage[];
  counts: {
    submitted: number;
    due: number;
    duplicates: number;
    activeDoctors: number;
    activeTechnicians: number;
    doctorsWithoutPackage: number;
    paidLast30DaysBdt: number;
  };
};

export type InvoiceStatus = "DUE" | "SUBMITTED" | "PAID" | "WAIVED" | "CANCELLED";
export type Invoice = {
  id: string;
  invoiceNo: string;
  type: "PACKAGE" | "MONTHLY";
  status: InvoiceStatus;
  kind: PartnerKind;
  month: string | null;
  packageNameBn: string | null;
  packageNameEn: string | null;
  amountBdt: number;
  dueAt: string | null;
  overdue: boolean;
  method: string | null;
  trxRef: string | null;
  submittedAt: string | null;
  paidAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  payerNumber: string | null;
  partnerName: string | null;
  partnerPhone: string | null;
  duplicatePayments: number;
};

export type Member = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  state: string;
  packageNameBn: string | null;
  packageNameEn: string | null;
  visibleUntil: string | null;
  freeUntil: string | null;
  customFeeBdt: number | null;
  adminNote: string | null;
  openBillsBdt: number;
};

export type Paged<T> = { page: number; pageSize: number; total: number; items: T[] };

type Words = readonly [bn: string, en: string];

export const METHOD_NAMES: Record<string, Words> = {
  BKASH: ["বিকাশ", "bKash"],
  NAGAD: ["নগদ", "Nagad"],
  ROCKET: ["রকেট", "Rocket"],
  BANK: ["ব্যাংক", "Bank"],
  CASH: ["হাতে নগদ টাকা", "Cash"],
  EPS: ["অনলাইন (ইপিএস)", "Online (EPS)"],
};

export const INVOICE_STATUS: Record<InvoiceStatus, { words: Words; variant: AdminBadgeVariant }> = {
  DUE: { words: ["বাকি", "Due"], variant: "warning" },
  SUBMITTED: { words: ["যাচাই বাকি", "To confirm"], variant: "info" },
  PAID: { words: ["পরিশোধিত", "Paid"], variant: "success" },
  WAIVED: { words: ["মওকুফ", "Waived"], variant: "neutral" },
  CANCELLED: { words: ["বাতিল", "Cancelled"], variant: "neutral" },
};

/** The same states the partner app shows, with whether the profile is in the customer lists. */
export const MEMBER_STATE: Record<string, { words: Words; variant: AdminBadgeVariant }> = {
  NOT_REQUIRED: { words: ["দেখাচ্ছে, নিয়ম চালু নয়", "Listed, rule is off"], variant: "neutral" },
  FREE: { words: ["দেখাচ্ছে, ফ্রি সময়", "Listed, free time"], variant: "info" },
  ACTIVE: { words: ["দেখাচ্ছে, প্যাকেজ চালু", "Listed, package active"], variant: "success" },
  GRACE: { words: ["দেখাচ্ছে, মেয়াদ শেষ", "Listed, in grace days"], variant: "warning" },
  NONE: { words: ["দেখাচ্ছে না, প্যাকেজ নেই", "Hidden, no package"], variant: "danger" },
  EXPIRED: { words: ["দেখাচ্ছে না, মেয়াদ শেষ", "Hidden, expired"], variant: "danger" },
  CLEAR: { words: ["দেখাচ্ছে, বিল বাকি নেই", "Listed, nothing due"], variant: "success" },
  DUE: { words: ["দেখাচ্ছে, বিল বাকি", "Listed, bill due"], variant: "warning" },
  OVERDUE: { words: ["দেখাচ্ছে না, বিল বাকি", "Hidden, bill overdue"], variant: "danger" },
};

/** Saves one change, tells the admin how it went, and answers whether it worked. */
export function useSave() {
  const { lang, pick } = useAdminI18n();
  const [busy, setBusy] = useState(false);
  async function save(url: string, method: "POST" | "PUT", body: object, done: string): Promise<boolean> {
    setBusy(true);
    try {
      await readAdminJson<unknown>(
        await adminFetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      );
      adminToast.success(done);
      return true;
    } catch (e) {
      adminToast.error(adminErrorText(e, lang, pick("সংরক্ষণ করা যায়নি।", "Could not save.")));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, save };
}

/** A blank number field means "not set", never zero. */
export const numberOrNull = (text: string): number | null => (text.trim() === "" ? null : Number(text));

/** Calendar date in Dhaka, as a date input needs it. */
export const dhakaDate = (iso: string): string => new Date(Date.parse(iso) + 6 * 3_600_000).toISOString().slice(0, 10);

/** "2026-10" as a month name. */
export const monthName = (month: string | null, lang: string): string =>
  month
    ? new Date(`${month}-01T00:00:00Z`).toLocaleDateString(lang === "en" ? "en-GB" : "bn-BD", { month: "long", year: "numeric", timeZone: "UTC" })
    : "";
