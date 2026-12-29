import type { AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";
import type { AdminLang } from "@/lib/admin-i18n/messages";

import type { AiTechnicianApplicationStatus } from "./ai-technician-status-constants";

const STATUS: Record<AiTechnicianApplicationStatus, { bn: string; en: string; variant: AdminBadgeVariant }> = {
  DRAFT: { bn: "খসড়া", en: "Draft", variant: "neutral" },
  SUBMITTED: { bn: "জমা পড়েছে", en: "Submitted", variant: "warning" },
  UNDER_REVIEW: { bn: "পর্যালোচনাধীন", en: "Under review", variant: "warning" },
  NEEDS_CORRECTION: { bn: "সংশোধন প্রয়োজন", en: "Needs correction", variant: "info" },
  APPROVED: { bn: "অনুমোদিত", en: "Approved", variant: "success" },
  PUBLISHED: { bn: "প্রকাশিত", en: "Published", variant: "success" },
  REJECTED: { bn: "প্রত্যাখ্যাত", en: "Rejected", variant: "danger" },
  SUSPENDED: { bn: "স্থগিত", en: "Suspended", variant: "danger" },
};

export function applicationStatusLabel(status: AiTechnicianApplicationStatus, lang: AdminLang): string {
  return STATUS[status]?.[lang === "en" ? "en" : "bn"] ?? status;
}

export function applicationStatusBadgeVariant(status: AiTechnicianApplicationStatus): AdminBadgeVariant {
  return STATUS[status]?.variant ?? "neutral";
}
