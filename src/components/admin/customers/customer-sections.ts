import {
  Activity, BadgeCheck, Beef, Bell, BrainCircuit, BriefcaseMedical, ClipboardList, FileCheck, History, LayoutDashboard, LifeBuoy,
  Settings2, ShieldCheck, ShoppingBag, Star, Syringe, Tractor, UsersRound, Video, Wallet, type LucideIcon,
} from "lucide-react";

import type { CustomerDetail, RecordRow } from "./customer-api";

export type Label = readonly [bn: string, en: string];
export type ColumnKind = "text" | "code" | "status" | "money" | "date" | "datetime" | "number" | "yesno" | "stars" | "codes";
export type Column = { key: string; label: Label; kind?: ColumnKind; /** Cell to use in English when the row carries both. */ en?: string };
/** `D` is the loaded subject: a customer here, an animal in the animal pages. */
export type DatasetView<D = CustomerDetail> = {
  key: string;
  title: Label;
  /** Heading of the leading time column. */
  time: Label;
  /** The time is a calendar day, without a clock time. */
  dayOnly?: boolean;
  columns: Column[];
  href?: (id: string, row: RecordRow) => string;
  /** Admin and super admin only; the backend refuses support as well. */
  private?: boolean;
  /** Shown only when it can apply to this account. */
  when?: (d: D) => boolean;
};
export type Section<D = CustomerDetail> = {
  id: string;
  label: Label;
  icon: LucideIcon;
  group: Label;
  count?: (d: D) => number;
  /** Draws the count as something waiting for attention. */
  alert?: (d: D) => boolean;
  datasets?: DatasetView<D>[];
  private?: boolean;
  when?: (d: D) => boolean;
};

export const column = (key: string, bn: string, en: string, kind: ColumnKind = "text", enKey?: string): Column => ({ key, label: [bn, en], kind, ...(enKey ? { en: enKey } : {}) });
const c = column;
const STATUS = c("status", "অবস্থা", "Status", "status");
const AMOUNT = c("amount", "টাকা", "Amount", "money");
const PAYMENT = c("payment", "পেমেন্ট", "Payment", "status");
const ADDED: Label = ["যোগের সময়", "Added"];
const WHEN: Label = ["সময়", "Time"];

const isProvider = (d: CustomerDetail) => d.accounts.length > 0;
const has = (kind: CustomerDetail["accounts"][number]["kind"]) => (d: CustomerDetail) => d.accounts.some((a) => a.kind === kind);

const PERSON: Label = ["পরিচিতি", "Person"];
const FARM: Label = ["খামার", "Farm"];
const SERVICE: Label = ["সেবা", "Services"];
const MONEY: Label = ["লেনদেন", "Money"];
const CONTROL: Label = ["নিয়ন্ত্রণ", "Control"];

/** The detail page's menu, top to bottom. */
export const SECTIONS: Section[] = [
  { id: "overview", label: ["সারাংশ", "Overview"], icon: LayoutDashboard, group: PERSON },
  { id: "activity", label: ["সব কার্যক্রম", "All activity"], icon: Activity, group: PERSON },
  { id: "accounts", label: ["অ্যাকাউন্টসমূহ", "Accounts"], icon: UsersRound, group: PERSON, count: (d) => d.accountKinds.length + d.farmJobs.length },

  {
    id: "farm", label: ["খামার", "Farms"], icon: Tractor, group: FARM, count: (d) => d.counts.farms,
    datasets: [
      { key: "farms", title: ["খামার ও সেকশন", "Farms and sections"], time: ADDED, columns: [c("name", "নাম", "Name"), c("type", "ধরন", "Type", "code"), c("place", "ঠিকানা", "Address"), c("animals", "পশু", "Animals", "number"), c("active", "চালু", "Active", "yesno")] },
      { key: "flocks", title: ["হাঁস-মুরগির ব্যাচ", "Flocks"], time: ADDED, columns: [c("name", "নাম", "Name"), c("farm", "খামার", "Farm"), c("quantity", "সংখ্যা", "Birds", "number"), c("placedAt", "তোলার তারিখ", "Placed", "date"), STATUS] },
      { key: "fattening", title: ["মোটাতাজাকরণ ব্যাচ", "Fattening batches"], time: ADDED, columns: [c("name", "নাম", "Name"), c("goal", "লক্ষ্য", "Goal", "code"), c("startAt", "শুরু", "Start", "date"), c("targetAt", "লক্ষ্যের তারিখ", "Target", "date"), STATUS] },
      { key: "workers", title: ["খামারের কর্মী", "Farm staff"], time: ADDED, columns: [c("name", "নাম", "Name"), c("phone", "ফোন", "Phone"), c("role", "ভূমিকা", "Role", "code"), c("farm", "খামার", "Farm"), STATUS] },
      { key: "farmFinance", title: ["খামারের আয়-ব্যয়", "Farm income and expense"], time: ADDED, private: true, columns: [c("type", "ধরন", "Type", "code"), c("category", "খাত", "Category", "code"), AMOUNT, c("day", "তারিখ", "Date", "date")] },
    ],
  },
  {
    id: "animals", label: ["পশু-পাখি", "Animals"], icon: Beef, group: FARM, count: (d) => d.counts.animals,
    datasets: [
      { key: "animals", title: ["নিবন্ধিত পশু", "Registered animals"], time: ["নিবন্ধন", "Registered"], href: (id) => `/admin/animals/${id}`, columns: [c("name", "নাম", "Name"), c("tag", "ট্যাগ", "Tag"), c("species", "প্রজাতি", "Species", "text", "speciesEn"), c("breed", "জাত", "Breed"), c("sex", "লিঙ্গ", "Sex", "code"), c("farm", "খামার", "Farm"), STATUS] },
      { key: "milk", title: ["দুধের হিসাব", "Milk records"], time: ADDED, columns: [c("animal", "পশু", "Animal"), c("day", "তারিখ", "Date", "date"), c("session", "বেলা", "Session", "code"), c("litres", "লিটার", "Litres", "number")] },
    ],
  },
  {
    id: "care", label: ["টিকা, কৃমি ও খাদ্য", "Vaccine, deworming, feed"], icon: Syringe, group: FARM,
    datasets: [
      { key: "vaccinations", title: ["টিকা", "Vaccinations"], time: ADDED, columns: [c("name", "রোগ", "Disease", "text", "nameEn"), c("givenAt", "দেওয়ার তারিখ", "Given", "date"), c("source", "কে জানিয়েছেন", "Reported by", "code"), STATUS] },
      { key: "dewormings", title: ["কৃমিনাশক", "Dewormings"], time: ADDED, columns: [c("name", "লক্ষ্য", "Target", "text", "nameEn"), c("product", "ওষুধ", "Product"), c("givenAt", "দেওয়ার তারিখ", "Given", "date"), STATUS] },
      { key: "rations", title: ["রেশন পরিকল্পনা", "Ration plans"], time: ADDED, columns: [c("animal", "পশু", "Animal"), c("tier", "মান", "Tier", "code"), c("amount", "দৈনিক খরচ", "Cost per day", "money"), c("until", "মেয়াদ", "Until", "date"), STATUS] },
      { key: "health", title: ["স্বাস্থ্য রেকর্ড", "Health records"], time: ADDED, private: true, columns: [c("animal", "পশু", "Animal"), c("type", "ধরন", "Type", "code"), c("title", "বিবরণ", "Title"), c("day", "তারিখ", "Date", "date")] },
    ],
  },

  {
    id: "services", label: ["সেবার অনুরোধ", "Service requests"], icon: ClipboardList, group: SERVICE, count: (d) => d.counts.services,
    datasets: [
      { key: "serviceRequests", title: ["ডাক্তার ও অন্যান্য সেবা", "Doctor and other services"], time: ["অনুরোধের সময়", "Requested"], href: (id) => `/admin/service-requests/${id}`, columns: [c("title", "সেবা", "Service"), c("type", "ধরন", "Type", "code"), c("provider", "সেবাদাতা", "Provider"), AMOUNT, c("emergency", "জরুরি", "Emergency", "yesno"), STATUS] },
      { key: "aiRequests", title: ["কৃত্রিম প্রজনন", "Artificial insemination"], time: ["অনুরোধের সময়", "Requested"], columns: [c("animal", "পশু", "Animal", "code"), c("breed", "জাত", "Breed"), c("provider", "টেকনিশিয়ান", "Technician"), AMOUNT, PAYMENT, STATUS] },
    ],
  },
  {
    id: "telemed", label: ["টেলিমেডিসিন", "Telemedicine"], icon: Video, group: SERVICE, count: (d) => d.counts.consultations,
    datasets: [
      { key: "consultations", title: ["অনলাইন পরামর্শ", "Online consultations"], time: ["বুকিং", "Booked"], columns: [c("mode", "ধরন", "Mode", "code"), c("provider", "ডাক্তার", "Doctor"), AMOUNT, PAYMENT, c("scheduledAt", "নির্ধারিত সময়", "Scheduled", "datetime"), STATUS] },
      { key: "prescriptions", title: ["প্রেসক্রিপশন (শুধু তালিকা)", "Prescriptions (list only)"], time: ["তৈরি", "Created"], private: true, columns: [c("serial", "নম্বর", "Serial"), c("provider", "ডাক্তার", "Doctor"), c("submittedAt", "জমা", "Submitted", "datetime"), c("followUpAt", "ফলোআপ", "Follow-up", "date"), STATUS] },
    ],
  },
  {
    id: "work", label: ["সেবাদাতা হিসেবে কাজ", "Work as provider"], icon: BriefcaseMedical, group: SERVICE, when: isProvider, count: (d) => d.counts.work,
    datasets: [
      { key: "work", title: ["পাওয়া অনুরোধ", "Requests received"], time: ["অনুরোধের সময়", "Requested"], href: (id) => `/admin/service-requests/${id}`, columns: [c("title", "সেবা", "Service"), c("customer", "গ্রাহক", "Customer"), AMOUNT, c("completedAt", "সম্পন্ন", "Completed", "datetime"), STATUS] },
      { key: "aiWork", title: ["প্রজনন সেবার কাজ", "Insemination jobs"], time: ["অনুরোধের সময়", "Requested"], when: has("AI_TECHNICIAN"), columns: [c("animal", "পশু", "Animal", "code"), c("breed", "জাত", "Breed"), c("place", "এলাকা", "Area"), AMOUNT, PAYMENT, STATUS] },
      { key: "doctorCalls", title: ["অনলাইনে দেখা রোগী", "Online patients"], time: ["বুকিং", "Booked"], when: has("DOCTOR"), columns: [c("mode", "ধরন", "Mode", "code"), c("customer", "গ্রাহক", "Customer"), AMOUNT, PAYMENT, STATUS] },
      { key: "earnings", title: ["আয়", "Earnings"], time: WHEN, private: true, when: has("DOCTOR"), columns: [AMOUNT, c("completedAt", "সেবা সম্পন্ন", "Completed", "datetime"), c("paidAt", "টাকা দেওয়া", "Paid out", "date"), STATUS] },
    ],
  },
  { id: "reviews", label: ["রিভিউ ও পয়েন্ট", "Reviews and points"], icon: Star, group: SERVICE,
    datasets: [
      { key: "reviews", title: ["দেওয়া রিভিউ", "Reviews written"], time: WHEN, columns: [c("title", "সেবা", "Service"), c("rating", "রেটিং", "Rating", "stars"), c("comment", "মন্তব্য", "Comment"), STATUS] },
      { key: "points", title: ["ফ্রি জোন পয়েন্ট", "Free Zone points"], time: WHEN, columns: [c("action", "কারণ", "Reason", "code"), c("points", "পয়েন্ট", "Points", "number")] },
    ],
  },

  {
    id: "wallet", label: ["ব্যালেন্স ও ওয়ালেট", "Balance and wallet"], icon: Wallet, group: MONEY,
    datasets: [
      { key: "walletTxns", title: ["ওয়ালেট লেনদেন", "Wallet transactions"], time: WHEN, columns: [c("kind", "ধরন", "Type", "code"), c("reason", "কারণ", "Reason", "code"), AMOUNT, c("balance", "পরের ব্যালেন্স", "Balance after", "money"), c("note", "নোট", "Note")] },
      { key: "topUps", title: ["ওয়ালেটে টাকা যোগ", "Top-ups"], time: WHEN, columns: [c("no", "লেনদেন নম্বর", "Reference"), AMOUNT, STATUS] },
    ],
  },
  {
    id: "payments", label: ["পেমেন্ট ও বিল", "Payments and bills"], icon: FileCheck, group: MONEY,
    datasets: [
      { key: "payments", title: ["সেবার পেমেন্ট", "Service payments"], time: WHEN, columns: [AMOUNT, c("method", "মাধ্যম", "Method", "code"), c("refunded", "ফেরত", "Refunded", "money"), STATUS] },
      { key: "telemedPayments", title: ["টেলিমেডিসিন পেমেন্ট", "Telemedicine payments"], time: WHEN, columns: [c("no", "লেনদেন নম্বর", "Reference"), AMOUNT, c("method", "মাধ্যম", "Method", "code"), STATUS] },
      { key: "bills", title: ["বিল", "Bills"], time: WHEN, columns: [AMOUNT, c("collected", "আদায়", "Collected", "money"), c("method", "মাধ্যম", "Method", "code"), PAYMENT, STATUS] },
    ],
  },
  {
    id: "orders", label: ["অর্ডার", "Orders"], icon: ShoppingBag, group: MONEY, count: (d) => d.counts.orders,
    datasets: [
      { key: "shopOrders", title: ["শপ অর্ডার", "Shop orders"], time: ["অর্ডারের সময়", "Placed"], columns: [c("no", "অর্ডার নম্বর", "Order no."), AMOUNT, c("method", "মাধ্যম", "Method", "code"), PAYMENT, STATUS] },
      { key: "pdOrders", title: ["প্রাণী ডাক্তার পণ্য", "Prani Doctor products"], time: ["অর্ডারের সময়", "Placed"], columns: [c("no", "অর্ডার নম্বর", "Order no."), c("title", "পণ্য", "Product"), c("quantity", "পরিমাণ", "Quantity", "number"), AMOUNT, STATUS] },
      { key: "shopReturns", title: ["ফেরত", "Returns"], time: WHEN, columns: [c("no", "অর্ডার নম্বর", "Order no."), c("reason", "কারণ", "Reason"), AMOUNT, STATUS] },
    ],
  },

  {
    id: "support", label: ["সাপোর্ট ও অভিযোগ", "Support and complaints"], icon: LifeBuoy, group: CONTROL, count: (d) => d.counts.tickets + d.counts.complaints + d.counts.violations, alert: (d) => d.counts.openTickets > 0,
    datasets: [
      { key: "tickets", title: ["টিকেট", "Tickets"], time: WHEN, href: (id) => `/admin/support/tickets/${id}`, columns: [c("title", "বিষয়", "Subject"), c("category", "ধরন", "Category", "code"), c("priority", "গুরুত্ব", "Priority", "code"), STATUS] },
      { key: "complaints", title: ["অভিযোগ", "Complaints"], time: WHEN, columns: [c("provider", "কার বিরুদ্ধে", "Against"), c("note", "সমাধান", "Resolution"), STATUS] },
      { key: "violations", title: ["যোগাযোগ নিয়মভঙ্গ", "Contact rule violations"], time: WHEN, columns: [c("kinds", "কী পাওয়া গেছে", "Found"), c("source", "কোথায়", "Where", "code"), c("strike", "কততম", "Strike", "number"), STATUS] },
    ],
  },
  { id: "notifications", label: ["নোটিফিকেশন", "Notifications"], icon: Bell, group: CONTROL,
    datasets: [{ key: "notifications", title: ["পাঠানো নোটিফিকেশন", "Notifications sent"], time: WHEN, columns: [c("title", "শিরোনাম", "Title"), c("type", "ধরন", "Type", "code"), c("readAt", "পড়েছেন", "Read", "datetime")] }],
  },
  { id: "documents", label: ["যাচাই ও কাগজপত্র", "Verification documents"], icon: BadgeCheck, group: CONTROL, private: true, when: isProvider,
    datasets: [{ key: "documents", title: ["জমা দেওয়া কাগজপত্র", "Submitted documents"], time: ["জমা", "Submitted"], columns: [c("type", "কাগজ", "Document", "code"), c("role", "কোন অ্যাকাউন্টের", "For account", "code"), c("reviewedAt", "যাচাই", "Reviewed", "datetime"), c("note", "মন্তব্য", "Note"), STATUS] }],
  },
  {
    id: "security", label: ["লগইন ও নিরাপত্তা", "Sign-in and security"], icon: ShieldCheck, group: CONTROL,
    datasets: [
      { key: "sessions", title: ["সেশন", "Sessions"], time: ["শুরু", "Started"], private: true, columns: [c("channel", "কোথা থেকে", "Channel", "code"), c("agent", "ডিভাইস", "Device"), c("ip", "আইপি", "IP"), c("seenAt", "শেষ ব্যবহার", "Last used", "datetime"), STATUS] },
      { key: "devices", title: ["ডিভাইস", "Devices"], time: ADDED, private: true, columns: [c("platform", "প্ল্যাটফর্ম", "Platform"), c("version", "অ্যাপ সংস্করণ", "App version"), c("seenAt", "শেষ ব্যবহার", "Last used", "datetime"), STATUS] },
      { key: "logins", title: ["লগইনের ইতিহাস", "Sign-in history"], time: WHEN, private: true, columns: [c("action", "ঘটনা", "Event", "code"), c("channel", "কোথা থেকে", "Channel", "code"), c("ip", "আইপি", "IP"), c("agent", "ডিভাইস", "Device")] },
      { key: "consents", title: ["শর্তে সম্মতি", "Accepted terms"], time: WHEN, columns: [c("title", "দলিল", "Document", "code"), c("version", "সংস্করণ", "Version"), c("channel", "কোথা থেকে", "Channel", "code")] },
    ],
  },
  { id: "ai-usage", label: ["এআই ব্যবহার", "AI usage"], icon: BrainCircuit, group: CONTROL, private: true,
    datasets: [{ key: "aiUsage", title: ["দৈনিক এআই ব্যবহার", "AI usage by day"], time: ["দিন", "Day"], columns: [c("feature", "ফিচার", "Feature", "code"), c("model", "মডেল", "Model"), c("requests", "অনুরোধ", "Requests", "number"), c("tokens", "টোকেন", "Tokens", "number"), c("costUsd", "খরচ (USD)", "Cost (USD)")] }],
  },
  { id: "admin-log", label: ["অ্যাডমিন লগ", "Admin log"], icon: History, group: CONTROL, private: true,
    datasets: [{ key: "adminLog", title: ["এই অ্যাকাউন্টে স্টাফের কাজ", "Staff actions on this account"], time: WHEN, columns: [c("action", "কাজ", "Action", "code"), c("actor", "কে", "By"), c("role", "ভূমিকা", "Role", "code"), c("reason", "কারণ", "Reason")] }],
  },
  { id: "manage", label: ["অ্যাকাউন্ট নিয়ন্ত্রণ", "Manage account"], icon: Settings2, group: CONTROL },
];

/** The part of a menu this admin may see for this subject. */
export function visibleSections<D extends { can: { seePrivate: boolean } }>(sections: Section<D>[], d: D): Section<D>[] {
  return sections.filter((s) => (!s.private || d.can.seePrivate) && (!s.when || s.when(d))).map((s) =>
    s.datasets ? { ...s, datasets: s.datasets.filter((x) => (!x.private || d.can.seePrivate) && (!x.when || x.when(d))) } : s,
  );
}
