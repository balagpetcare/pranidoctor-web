import type { AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import type { AdminLang } from "@/lib/admin-i18n/messages";

const doctorLabels: Record<string, readonly [string, string]> = {
  REJECTED: ["প্রত্যাখ্যাত", "Rejected"],
  SUSPENDED: ["স্থগিত", "Suspended"],
  PENDING_VERIFICATION: ["যাচাইয়ের অপেক্ষা", "Pending verification"],
  VERIFIED_PENDING_APPROVAL: ["যাচাইকৃত, অনুমোদনের অপেক্ষা", "Verified, pending approval"],
  VERIFIED_ACTIVE: ["যাচাইকৃত ও সক্রিয়", "Verified and active"],
  APPROVED_ACTIVE: ["অনুমোদিত ও সক্রিয়", "Approved and active"],
  ACTIVE: ["সক্রিয়", "Active"],
  INVITED: ["আমন্ত্রিত", "Invited"],
  DELETED: ["মুছে ফেলা", "Deleted"],
  UNKNOWN: ["অজানা", "Unknown"],
};

export function doctorStatusLabel(key: string, lang: AdminLang): string {
  return doctorLabels[key]?.[lang === "bn" ? 0 : 1] ?? key.replace(/_/g, " ");
}

/** UI string from `verificationSummary()` in doctor-admin-service. */
export function doctorVerificationBn(key: string): string {
  switch (key) {
    case "REJECTED":
      return "প্রত্যাখ্যাত";
    case "SUSPENDED":
      return "সাসপেন্ডেড";
    case "PENDING_VERIFICATION":
      return "যাচাইয়ের অপেক্ষা";
    case "VERIFIED_PENDING_APPROVAL":
      return "যাচাইকৃত — অনুমোদন অপেক্ষমাণ";
    case "VERIFIED_ACTIVE":
      return "যাচাইকৃত ও সক্রিয়";
    case "APPROVED_ACTIVE":
      return "অনুমোদিত ও সক্রিয়";
    case "UNKNOWN":
      return "অজানা";
    default:
      return key.replace(/_/g, " ");
  }
}

export function verificationBadgeVariant(key: string): AdminBadgeVariant {
  switch (key) {
    case "VERIFIED_ACTIVE":
    case "APPROVED_ACTIVE":
      return "success";
    case "VERIFIED_PENDING_APPROVAL":
    case "PENDING_VERIFICATION":
      return "warning";
    case "REJECTED":
      return "danger";
    case "SUSPENDED":
      return "neutral";
    default:
      return "default";
  }
}

export function userStatusBn(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "সক্রিয়";
    case "SUSPENDED":
      return "সাসপেন্ডেড";
    case "PENDING_VERIFICATION":
      return "যাচাইয়ের অপেক্ষা";
    case "INVITED":
      return "আমন্ত্রিত";
    case "DELETED":
      return "মুছে ফেলা";
    default:
      return status;
  }
}

export function providerStatusBn(status: string): string {
  switch (status) {
    case "PENDING_VERIFICATION":
      return "অনুমোদন অপেক্ষমাণ";
    case "ACTIVE":
      return "সক্রিয়";
    case "SUSPENDED":
      return "সাসপেন্ডেড";
    case "REJECTED":
      return "প্রত্যাখ্যাত";
    default:
      return status;
  }
}

export function userStatusBadgeVariant(status: string): AdminBadgeVariant {
  if (status === "ACTIVE") return "success";
  if (status === "SUSPENDED") return "warning";
  return "neutral";
}

export function providerStatusBadgeVariant(status: string): AdminBadgeVariant {
  if (status === "ACTIVE") return "success";
  if (status === "PENDING_VERIFICATION") return "warning";
  if (status === "REJECTED") return "danger";
  if (status === "SUSPENDED") return "neutral";
  return "default";
}
