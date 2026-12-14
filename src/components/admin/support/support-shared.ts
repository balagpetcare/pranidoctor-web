export const TICKET_STATUS: Record<string, string> = {
  OPEN: "খোলা",
  IN_PROGRESS: "চলমান",
  WAITING_CUSTOMER: "ব্যবহারকারীর উত্তরের অপেক্ষায়",
  RESOLVED: "সমাধান হয়েছে",
  CLOSED: "বন্ধ",
};
export const TICKET_PRIORITY: Record<string, string> = { LOW: "কম", MEDIUM: "মাঝারি", HIGH: "উচ্চ", URGENT: "জরুরি" };
export const TICKET_CATEGORY: Record<string, string> = {
  ACCOUNT: "অ্যাকাউন্ট",
  BILLING: "বিল/পেমেন্ট",
  TECHNICAL: "কারিগরি",
  ANIMAL_HEALTH: "পশুর স্বাস্থ্য",
  APP_USAGE: "অ্যাপ ব্যবহার",
  OTHER: "অন্যান্য",
};
export const REQUESTER_TYPE: Record<string, string> = {
  FARMER: "খামারি",
  DOCTOR: "ডাক্তার",
  AI_TECHNICIAN: "এআই টেকনিশিয়ান",
  HEALTH_WORKER: "স্বাস্থ্যকর্মী",
  ORGANIZATION: "প্রতিষ্ঠান",
};
export const ROLE_LABEL: Record<string, string> = {
  CUSTOMER: "খামারি",
  DOCTOR: "ডাক্তার",
  AI_TECHNICIAN: "এআই টেকনিশিয়ান",
  HEALTH_WORKER: "স্বাস্থ্যকর্মী",
  ORG_USER: "প্রতিষ্ঠানের ব্যবহারকারী",
  SUPPORT: "সাপোর্ট",
  ADMIN: "অ্যাডমিন",
  SUPER_ADMIN: "সুপার অ্যাডমিন",
};
export const ACCOUNT_STATUS: Record<string, string> = { ACTIVE: "সক্রিয়", SUSPENDED: "স্থগিত/লক", PENDING: "অপেক্ষমাণ", DELETED: "মুছে ফেলা" };
export const CASE_KIND: Record<string, string> = {
  TICKET: "সাপোর্ট টিকেট",
  COMPLAINT: "অভিযোগ",
  DISPUTE: "সেবা বিরোধ",
  CONTACT_VIOLATION: "কন্ট্যাক্ট নিয়ম ভঙ্গ",
  AI_TECHNICIAN_COMPLAINT: "এআই টেকনিশিয়ান অভিযোগ",
};

export type Party = { userId: string; role: string; status: string; label: string; email: string; phone: string };

export const priorityVariant = (p: string) => (p === "URGENT" ? "danger" : p === "HIGH" ? "warning" : p === "MEDIUM" ? "info" : "neutral") as "danger" | "warning" | "info" | "neutral";
export const statusVariant = (s: string) => (s === "OPEN" ? "warning" : s === "IN_PROGRESS" ? "info" : s === "RESOLVED" ? "success" : "neutral") as "warning" | "info" | "success" | "neutral";

/** Role-gated UI hints only: the backend enforces every rule again. */
export const canSuspendRole = (role: string) => role === "ADMIN" || role === "SUPER_ADMIN";

export const inputClass =
  "mt-1 w-full rounded-md border border-[var(--pd-admin-border)] bg-[var(--pd-admin-surface)] px-3 py-2 text-sm";
export const btnClass =
  "rounded-md border border-[var(--pd-admin-border)] px-3 py-1.5 text-sm font-medium hover:bg-black/5 disabled:opacity-50";
export const btnPrimary = "rounded-md bg-[#1c84ee] px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";
export const btnDanger = "rounded-md bg-[#dc2626] px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";
