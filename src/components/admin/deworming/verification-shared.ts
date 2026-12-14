export type Stage = "DRAFT" | "PENDING_VET" | "PENDING_FINAL" | "VERIFIED" | "WITHDRAWN";
export type EntityType = "PRODUCT" | "RULE_VERSION";
export type ChecklistItem = { key: string; labelBn: string };

export type QueueItem = {
  entityType: EntityType;
  id: string;
  label: string;
  sublabel: string;
  stage: Stage;
  status: string;
  submittedAt: string | null;
  submittedByEmail: string | null;
  vetReviewedAt: string | null;
  waitingDays: number | null;
  missing: string[];
};
export type QueueData = { items: QueueItem[]; counts: Record<Stage | "READY_TO_ACTIVATE", number> };

export type Me = {
  roles: { isVetReviewer: boolean; isFinalApprover: boolean; canManageReviewers: boolean };
  checklists: Record<EntityType, ChecklistItem[]>;
};

export type Reviewer = { id: string; userId: string; email: string | null; role: "VET_REVIEWER" | "FINAL_APPROVER"; vetLicenseNo: string | null; isActive: boolean; createdAt: string };

export type VerifyState = {
  entityType: EntityType; id: string; stage: Stage; status: string; submittedAt: string | null; submittedByEmail: string | null;
  vetReviewedAt: string | null; vetReviewedByEmail: string | null; changedSinceVetReview: boolean;
};
export type VerifyEvent = { id: string; action: string; actorRole: string; actorEmail: string | null; note: string | null; checklist: Record<string, boolean> | null; createdAt: string };

export const STAGE_BN: Record<Stage, string> = {
  DRAFT: "প্রস্তুতি চলছে",
  PENDING_VET: "ডাক্তারের রিভিউ বাকি",
  PENDING_FINAL: "চূড়ান্ত অনুমোদন বাকি",
  VERIFIED: "যাচাইকৃত",
  WITHDRAWN: "প্রত্যাহার",
};
export const STAGE_VARIANT: Record<Stage, "neutral" | "warning" | "info" | "success" | "danger"> = {
  DRAFT: "neutral", PENDING_VET: "warning", PENDING_FINAL: "info", VERIFIED: "success", WITHDRAWN: "danger",
};
export const ACTION_BN: Record<string, string> = {
  SUBMIT: "রিভিউয়ে জমা", VET_PASS: "ডাক্তার: সঠিক", VET_REJECT: "ডাক্তার: ফেরত", FINAL_APPROVE: "চূড়ান্ত অনুমোদন",
  FINAL_REJECT: "চূড়ান্ত: ফেরত", ACTIVATE: "চালু করা হয়েছে", WITHDRAW: "প্রত্যাহার",
};
export const ROLE_BN: Record<string, string> = { PREPARER: "প্রস্তুতকারী", VET_REVIEWER: "যাচাইকারী ডাক্তার", FINAL_APPROVER: "চূড়ান্ত অনুমোদক" };
export const typeBn = (t: EntityType) => (t === "PRODUCT" ? "প্রোডাক্ট" : "রুল");
export const typePath = (t: EntityType) => (t === "PRODUCT" ? "product" : "rule");
export const reviewHref = (t: EntityType, id: string) => `/admin/deworming/verification/${typePath(t)}/${id}`;
