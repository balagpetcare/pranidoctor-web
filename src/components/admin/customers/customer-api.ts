import type { AdminBadgeVariant } from "@/components/admin-ui/AdminBadge";

export type AccountKind = "CUSTOMER" | "DOCTOR" | "AI_TECHNICIAN" | "HEALTH_WORKER" | "ORG_USER";
export type AccountStatus = "ACTIVE" | "LOCKED" | "SUSPENDED" | "PENDING_VERIFICATION" | "INVITED" | "DELETED";

export type CustomerRow = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  photoUrl: string | null;
  role: string;
  accounts: AccountKind[];
  status: AccountStatus;
  lockedUntil: string | null;
  place: string | null;
  farmCount: number;
  animalCount: number;
  requestCount: number;
  walletBdt: string | null;
  lastSeenAt: string | null;
  createdAt: string;
};
export type CustomerPage = {
  rows: CustomerRow[];
  next: string | null;
  prev: string | null;
  total: { count: number; more: boolean };
  capped: boolean;
};
export type CustomerStats = {
  total: number;
  active: number;
  suspended: number;
  joinedToday: number;
  joined7Days: number;
  byRole: Record<string, number>;
  asOf: string;
};

export type CustomerDetail = {
  id: string;
  customerId: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  /** Support staff: name, email and phone arrive partly hidden. */
  masked: boolean;
  photoUrl: string | null;
  role: string;
  accountKinds: AccountKind[];
  status: AccountStatus;
  lockedUntil: string | null;
  lockReason: string | null;
  lockedBy: string | null;
  createdAt: string;
  updatedAt: string;
  lastSeenAt: string | null;
  lastChannel: string | null;
  profile: {
    displayName: string;
    locale: string | null;
    completedAt: string | null;
    villageName: string | null;
    area: { bn: string; en: string } | null;
    location: { lat: number; lng: number; at: string | null } | null;
    farmSite: { name: string; address: string | null } | null;
  } | null;
  accounts: { kind: "DOCTOR" | "AI_TECHNICIAN" | "HEALTH_WORKER"; profileId: string; name: string | null; title: string | null; status: string; verifiedAt: string | null; rating: string; ratingCount: number; createdAt: string }[];
  organizations: { id: string; nameBn: string; nameEn: string; type: string; status: string; role: string; active: boolean; createdAt: string }[];
  farmJobs: { id: string; role: string; status: string; farm: string; farmType: string; createdAt: string }[];
  counts: Record<
    "farms" | "animals" | "flocks" | "services" | "consultations" | "orders" | "tickets" | "openTickets" | "complaints" | "violations" | "unread" | "activeSessions" | "work",
    number
  >;
  money: { walletBdt: string | null; shopSpentBdt: string; earnedBdt: string | null };
  can: Record<"edit" | "lock" | "suspend" | "unlock" | "signOut" | "revealPhone" | "seePrivate", boolean>;
};

export type Cell = string | number | boolean | null;
export type RecordRow = { id: string; at: string } & Record<string, Cell>;
export type RecordPage = { rows: RecordRow[]; next: string | null };

type Label = readonly [bn: string, en: string];

export const ACCOUNT_KIND: Record<AccountKind, Label> = {
  CUSTOMER: ["খামারি / গ্রাহক", "Customer"],
  DOCTOR: ["ডাক্তার", "Doctor"],
  AI_TECHNICIAN: ["এআই টেকনিশিয়ান", "AI technician"],
  HEALTH_WORKER: ["স্বাস্থ্যকর্মী", "Health worker"],
  ORG_USER: ["প্রতিষ্ঠান", "Organisation"],
};

export const ACCOUNT_STATUS: Record<AccountStatus, { label: Label; variant: AdminBadgeVariant }> = {
  ACTIVE: { label: ["সক্রিয়", "Active"], variant: "success" },
  LOCKED: { label: ["সাময়িক লক", "Locked"], variant: "warning" },
  SUSPENDED: { label: ["স্থগিত", "Suspended"], variant: "danger" },
  PENDING_VERIFICATION: { label: ["যাচাই বাকি", "Pending verification"], variant: "warning" },
  INVITED: { label: ["আমন্ত্রিত", "Invited"], variant: "info" },
  DELETED: { label: ["মুছে ফেলা", "Deleted"], variant: "neutral" },
};

/** Codes from the backend in the admin's language. A code missing here is shown in readable form, never hidden. */
const CODE: Record<string, Label> = {
  ACTIVE: ["সক্রিয়", "Active"], INACTIVE: ["নিষ্ক্রিয়", "Inactive"], PENDING: ["অপেক্ষমাণ", "Pending"], ACCEPTED: ["গৃহীত", "Accepted"], ASSIGNED: ["দায়িত্ব দেওয়া", "Assigned"],
  IN_PROGRESS: ["চলমান", "In progress"], COMPLETED: ["সম্পন্ন", "Completed"], CANCELLED: ["বাতিল", "Cancelled"], REJECTED: ["প্রত্যাখ্যাত", "Rejected"], DECLINED: ["প্রত্যাখ্যাত", "Declined"],
  APPROVED: ["অনুমোদিত", "Approved"], HIDDEN: ["লুকানো", "Hidden"], OPEN: ["খোলা", "Open"], CLOSED: ["বন্ধ", "Closed"], RESOLVED: ["সমাধান হয়েছে", "Resolved"], IN_REVIEW: ["পর্যালোচনায়", "In review"],
  WAITING_CUSTOMER: ["গ্রাহকের অপেক্ষায়", "Waiting for customer"], PENDING_REVIEW: ["পর্যালোচনা বাকি", "Pending review"], PENDING_VERIFICATION: ["যাচাই বাকি", "Pending verification"],
  SUSPENDED: ["স্থগিত", "Suspended"], REVOKED: ["বাতিল", "Revoked"], EXPIRED: ["মেয়াদ শেষ", "Expired"], VERIFIED: ["যাচাইকৃত", "Verified"], UNVERIFIED: ["যাচাই হয়নি", "Unverified"],
  SOLD: ["বিক্রি", "Sold"], DECEASED: ["মৃত", "Deceased"], ARCHIVED: ["আর্কাইভ", "Archived"], DRAFT: ["খসড়া", "Draft"], SUPERSEDED: ["বদলানো হয়েছে", "Replaced"], INVITED: ["আমন্ত্রিত", "Invited"],
  ON_THE_WAY: ["পথে", "On the way"], ARRIVED: ["পৌঁছেছেন", "Arrived"], PLACED: ["অর্ডার হয়েছে", "Placed"], CONFIRMED: ["নিশ্চিত", "Confirmed"], PACKING: ["প্যাকিং", "Packing"], DELIVERED: ["পৌঁছেছে", "Delivered"], NEW: ["নতুন", "New"],
  PAID: ["পরিশোধিত", "Paid"], UNPAID: ["বাকি", "Unpaid"], PARTIAL: ["আংশিক", "Partial"], PARTIALLY_PAID: ["আংশিক পরিশোধ", "Partly paid"], DUE: ["বকেয়া", "Due"], CASH_PAID: ["নগদে পরিশোধ", "Paid in cash"], MANUAL_PAID: ["হাতে হাতে পরিশোধ", "Paid manually"],
  CAPTURED: ["টাকা এসেছে", "Received"], AUTHORIZED: ["অনুমোদিত", "Authorised"], INITIATED: ["শুরু হয়েছে", "Started"], FAILED: ["ব্যর্থ", "Failed"], REFUNDED: ["ফেরত", "Refunded"], REFUND_PENDING: ["ফেরত বাকি", "Refund pending"], VOIDED: ["বাতিল", "Voided"], ISSUED: ["ইস্যু হয়েছে", "Issued"],
  PENDING_PAYMENT: ["পেমেন্ট বাকি", "Awaiting payment"], PAYMENT_FAILED: ["পেমেন্ট ব্যর্থ", "Payment failed"], AWAITING_DOCTOR: ["ডাক্তারের অপেক্ষায়", "Awaiting doctor"], DOCTOR_DECLINED: ["ডাক্তার নেননি", "Declined by doctor"], SCHEDULED: ["সময় ঠিক হয়েছে", "Scheduled"],
  CANCELLED_BY_PATIENT: ["গ্রাহক বাতিল করেছেন", "Cancelled by customer"], CANCELLED_BY_DOCTOR: ["ডাক্তার বাতিল করেছেন", "Cancelled by doctor"], NO_SHOW_PATIENT: ["গ্রাহক আসেননি", "Customer absent"], NO_SHOW_DOCTOR: ["ডাক্তার আসেননি", "Doctor absent"], DISPUTED: ["বিরোধ", "Disputed"], SETTLEMENT_ELIGIBLE: ["নিষ্পত্তিযোগ্য", "Ready to settle"], SETTLED: ["নিষ্পন্ন", "Settled"], ELIGIBLE: ["প্রদানযোগ্য", "Payable"], FROZEN: ["আটকানো", "Frozen"], SUBMITTED: ["জমা হয়েছে", "Submitted"],
  INSTANT: ["তাৎক্ষণিক", "Instant"], DOCTOR_HOME_VISIT: ["ডাক্তারের হোম ভিজিট", "Doctor home visit"], EMERGENCY_DOCTOR: ["জরুরি ডাক্তার", "Emergency doctor"], AI_SERVICE: ["এআই সেবা", "AI service"], ONLINE_CONSULTATION_LATER: ["অনলাইন পরামর্শ", "Online consultation"], FREE_CONSULTATION: ["ফ্রি পরামর্শ", "Free consultation"],
  CATTLE: ["গরু", "Cattle"], CATTLE_DAIRY: ["ডেইরি", "Dairy"], CATTLE_FATTENING: ["মোটাতাজাকরণ", "Fattening"], GOAT: ["ছাগল", "Goat"], POULTRY: ["পোলট্রি", "Poultry"], POULTRY_LAYER: ["লেয়ার", "Layer"], POULTRY_BROILER: ["ব্রয়লার", "Broiler"], POULTRY_SONALI: ["সোনালি", "Sonali"], DUCK: ["হাঁস", "Duck"], DOG: ["কুকুর", "Dog"], CAT: ["বিড়াল", "Cat"], OTHER: ["অন্যান্য", "Other"],
  MALE: ["পুরুষ", "Male"], FEMALE: ["স্ত্রী", "Female"], UNKNOWN: ["অজানা", "Unknown"], MORNING: ["সকাল", "Morning"], EVENING: ["বিকাল", "Evening"], INCOME: ["আয়", "Income"], EXPENSE: ["ব্যয়", "Expense"],
  CREDIT: ["জমা", "Credit"], DEBIT: ["খরচ", "Debit"], ADMIN_CREDIT: ["অ্যাডমিন জমা", "Admin credit"], COD: ["ক্যাশ অন ডেলিভারি", "Cash on delivery"], CASH: ["নগদ", "Cash"], WALLET: ["ওয়ালেট", "Wallet"], BKASH: ["বিকাশ", "bKash"], NAGAD: ["নগদ (Nagad)", "Nagad"], ROCKET: ["রকেট", "Rocket"],
  OWNER: ["মালিক", "Owner"], MANAGER: ["ম্যানেজার", "Manager"], WORKER: ["কর্মী", "Worker"], TECHNICIAN: ["টেকনিশিয়ান", "Technician"], VET: ["ভেট", "Vet"], IMPORTED: ["আমদানি করা", "Imported"],
  DOCTOR: ["ডাক্তার", "Doctor"], AI_TECHNICIAN: ["এআই টেকনিশিয়ান", "AI technician"], HEALTH_WORKER: ["স্বাস্থ্যকর্মী", "Health worker"],
  LOW: ["কম", "Low"], MEDIUM: ["মাঝারি", "Medium"], HIGH: ["উচ্চ", "High"], URGENT: ["জরুরি", "Urgent"], ACCOUNT: ["অ্যাকাউন্ট", "Account"], BILLING: ["বিল/পেমেন্ট", "Billing"], TECHNICAL: ["কারিগরি", "Technical"], ANIMAL_HEALTH: ["পশুর স্বাস্থ্য", "Animal health"], APP_USAGE: ["অ্যাপ ব্যবহার", "App usage"],
  LOGIN_SUCCESS: ["লগইন সফল", "Signed in"], LOGIN_FAILURE: ["লগইন ব্যর্থ", "Sign-in failed"], LOGOUT: ["লগআউট", "Signed out"], OTP_REQUEST: ["ওটিপি চাওয়া", "OTP requested"], OTP_VERIFY_SUCCESS: ["ওটিপি সঠিক", "OTP accepted"], OTP_VERIFY_FAILURE: ["ওটিপি ভুল", "OTP rejected"], REFRESH_SUCCESS: ["সেশন নবায়ন", "Session renewed"], REFRESH_FAILURE: ["সেশন নবায়ন ব্যর্থ", "Session renewal failed"], PERMISSION_DENIED: ["অনুমতি নেই", "Permission denied"], SESSION_REVOKED: ["সেশন বাতিল", "Session ended"], PASSWORD_RESET_REQUESTED: ["পাসওয়ার্ড রিসেট চাওয়া", "Password reset requested"], PASSWORD_RESET_COMPLETED: ["পাসওয়ার্ড রিসেট হয়েছে", "Password reset"], DEVICE_REGISTERED: ["ডিভাইস যুক্ত", "Device added"], DEVICE_REVOKED: ["ডিভাইস বাতিল", "Device removed"], LEGAL_ACCEPTED: ["শর্তে সম্মতি", "Terms accepted"],
  MOBILE: ["মোবাইল অ্যাপ", "Mobile app"], mobile: ["মোবাইল অ্যাপ", "Mobile app"], DOCTOR_PANEL: ["ডাক্তার প্যানেল", "Doctor panel"], TECHNICIAN_PANEL: ["টেকনিশিয়ান প্যানেল", "Technician panel"], ADMIN_PANEL: ["অ্যাডমিন প্যানেল", "Admin panel"], ORG_PORTAL: ["প্রতিষ্ঠান পোর্টাল", "Organisation portal"],
  SYSTEM: ["সিস্টেম", "System"], REQUEST_UPDATE: ["অনুরোধের আপডেট", "Request update"], PAYMENT: ["পেমেন্ট", "Payment"], CHAT: ["চ্যাট", "Chat"], MARKETING: ["প্রচার", "Marketing"], COMPLAINT: ["অভিযোগ", "Complaint"], REVIEW: ["রিভিউ", "Review"],
  CUSTOMER_PROFILE_VIEWED: ["প্রোফাইল দেখা", "Profile viewed"], CUSTOMER_PROFILE_EDITED: ["প্রোফাইল সম্পাদনা", "Profile edited"], CUSTOMER_SIGNED_OUT: ["সব ডিভাইস থেকে লগআউট", "Signed out everywhere"], SUPPORT_ACCOUNT_LOCKED: ["সাময়িক লক", "Locked"], SUPPORT_ACCOUNT_UNLOCKED: ["লক খোলা", "Unlocked"], SUPPORT_ACCOUNT_SUSPENDED: ["স্থগিত", "Suspended"], SUPPORT_LOCK_EXPIRED: ["লকের মেয়াদ শেষ", "Lock expired"], SUPPORT_PHONE_REVEALED: ["ফোন নম্বর দেখা", "Phone number viewed"], SUPPORT_VIEW_AS_OPENED: ["অ্যাকাউন্ট সারাংশ দেখা", "Account summary opened"],
  ADMIN: ["অ্যাডমিন", "Admin"], SUPER_ADMIN: ["সুপার অ্যাডমিন", "Super admin"], SUPPORT: ["সাপোর্ট", "Support"],
  NID_FRONT: ["এনআইডি (সামনে)", "NID front"], NID_BACK: ["এনআইডি (পেছনে)", "NID back"], SELFIE: ["সেলফি", "Selfie"], BVC_CERTIFICATE: ["বিভিসি সনদ", "BVC certificate"], DEGREE_CERTIFICATE: ["ডিগ্রি সনদ", "Degree certificate"], TRAINING_CERTIFICATE: ["প্রশিক্ষণ সনদ", "Training certificate"], AI_CERTIFICATE: ["এআই সনদ", "AI certificate"], EXPERIENCE_PROOF: ["অভিজ্ঞতার প্রমাণ", "Experience proof"], SIGNATURE: ["স্বাক্ষর", "Signature"], STAMP_SEAL: ["সিল", "Seal"], ORGANIZATION_ID: ["প্রতিষ্ঠানের আইডি", "Organisation ID"],
  FINALIZED: ["চূড়ান্ত", "Finalised"], DAIRY_MILKING: ["দুধের গাভী", "Milking"], DRY: ["শুকনো গাভী", "Dry"], CLOSE_UP: ["প্রসব আসন্ন", "Close to calving"], HEIFER: ["বকনা", "Heifer"], CALF: ["বাছুর", "Calf"], GROWING: ["বাড়ন্ত", "Growing"], FATTENING: ["মোটাতাজাকরণ", "Fattening"], BREEDING_BULL: ["প্রজনন ষাঁড়", "Breeding bull"], SICK_ISOLATED: ["অসুস্থ, আলাদা রাখা", "Sick, isolated"],
  TRANSFER: ["খামার বদল", "Moved farm"], TRANSFERRED: ["হস্তান্তর", "Given away"], RESTORED: ["আবার সক্রিয়", "Restored"], EAR_TAG: ["কানের ট্যাগ", "Ear tag"], RFID: ["আরএফআইডি", "RFID"], FARM_CODE: ["খামারের কোড", "Farm code"],
  LEFT: ["বাঁ পাশ", "Left side"], RIGHT: ["ডান পাশ", "Right side"], FRONT: ["সামনে", "Front"], REAR: ["পেছনে", "Rear"], TOP: ["ওপর", "Top"], BOTTOM: ["নিচ", "Bottom"], MOTHER: ["মা", "Mother"],
  TAPE: ["ফিতার মাপ", "Tape"], SCALE: ["স্কেল", "Scale"], KNOWN: ["জানা ওজন", "Known weight"], ESTIMATE: ["আন্দাজ", "Estimate"], AI: ["ছবি থেকে এআই", "AI from photo"], DONE: ["সম্পন্ন", "Done"], AUTO_AGE: ["বয়স অনুযায়ী", "By age"], SUGGESTION: ["পরামর্শ মেনে", "From a suggestion"],
  HEAT: ["গরম হয়েছে", "In heat"], INSEMINATED: ["প্রজনন করানো হয়েছে", "Inseminated"], PREGNANCY_CONFIRMED: ["গর্ভ নিশ্চিত", "Pregnancy confirmed"], PREGNANCY_LOST: ["গর্ভ নষ্ট", "Pregnancy lost"], CALVED: ["বাচ্চা দিয়েছে", "Calved"], MILKING_STARTED: ["দোহন শুরু", "Milking started"], DRY_OFF: ["দোহন বন্ধ", "Dried off"], PREGNANCY_CHECK: ["গর্ভ পরীক্ষা", "Pregnancy check"], NEXT_HEAT: ["পরের গরম হওয়া", "Next heat"], SENT: ["পাঠানো হয়েছে", "Sent"], SKIPPED: ["বাদ", "Skipped"],
  WELL: ["ভালো", "Well"], WATCH: ["নজরে রাখুন", "Watch"], SICK: ["অসুস্থ", "Sick"], NOT_EATING: ["খাচ্ছে না", "Not eating"], LESS_APPETITE: ["কম খাচ্ছে", "Less appetite"], FEVER: ["জ্বর", "Fever"], BLOATED: ["পেট ফাঁপা", "Bloated"], LIMPING: ["খোঁড়াচ্ছে", "Limping"], LOOSE_DUNG: ["পাতলা পায়খানা", "Loose dung"], MILK_DROP: ["দুধ কমেছে", "Milk drop"], DISCHARGE: ["স্রাব", "Discharge"], NO_RUMINATION: ["জাবর কাটছে না", "Not ruminating"],
  GRASS: ["ঘাস", "Grass"], STRAW: ["খড়", "Straw"], CONCENTRATE: ["দানাদার", "Concentrate"], MINERAL: ["মিনারেল", "Mineral"], SILAGE: ["সাইলেজ", "Silage"], KG: ["কেজি", "kg"], BAG: ["বস্তা", "bag"], BUNDLE: ["আঁটি", "bundle"], LITER: ["লিটার", "litre"],
  FEED: ["খাদ্য", "Feed"], MEDICINE: ["ওষুধ", "Medicine"], LABOR: ["শ্রম", "Labour"], EQUIPMENT: ["যন্ত্রপাতি", "Equipment"], TRANSPORT: ["পরিবহন", "Transport"], MILK_SALE: ["দুধ বিক্রি", "Milk sale"], ANIMAL_SALE: ["পশু বিক্রি", "Animal sale"], OTHER_INCOME: ["অন্য আয়", "Other income"], WAGE: ["মজুরি", "Wages"], UTILITY: ["বিদ্যুৎ-পানি", "Utilities"], REPAIR: ["মেরামত", "Repairs"], OTHER_EXPENSE: ["অন্য খরচ", "Other expense"], MILK: ["দুধ", "Milk"], HEALTH: ["স্বাস্থ্য", "Health"], NOTE: ["নোট", "Note"],
  FARMER: ["খামারি", "Farmer"], CUSTOMER: ["খামারি / গ্রাহক", "Customer"], SPECIALIST: ["বিশেষজ্ঞ", "Specialist"], FARMER_EMERGENCY_CHANGE: ["খামারির জরুরি বদল", "Emergency change by farmer"], LOCK_RELEASED: ["রেশনের লক খোলা", "Ration unlocked"], LOCK_REINSTATED: ["রেশন আবার লক", "Ration locked again"], NOTE_ADDED: ["নোট যোগ", "Note added"],
  ANIMAL_EDITED: ["প্রাণীর তথ্য সম্পাদনা", "Animal details edited"], ANIMAL_CLOSED: ["খামার ছাড়া হিসেবে চিহ্নিত", "Marked as left"], ANIMAL_RESTORED: ["আবার সক্রিয় করা", "Restored"], NEEDS_MEASUREMENT: ["মাপ দরকার", "Needs a measurement"], NO_PHOTOS: ["ছবি নেই", "No photos"], VISION_PROVIDER_ERROR: ["এআই সেবায় ত্রুটি", "AI service error"],
  SYMPTOM: ["লক্ষণ", "Symptom"], DIAGNOSIS: ["রোগ নির্ণয়", "Diagnosis"], DISEASE: ["রোগ", "Disease"], CHECKUP: ["চেকআপ", "Check-up"], TREATMENT_REF: ["চিকিৎসা", "Treatment"],
};

export function codeLabel(code: string, pick: (bn: string, en: string) => string): string {
  const known = Object.hasOwn(CODE, code) ? CODE[code] : undefined;
  if (known) return pick(known[0], known[1]);
  const words = code.replace(/[_-]+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const GOOD = new Set(["ACTIVE", "FINALIZED", "DONE", "AUTHORIZED", "COMPLETED", "APPROVED", "RESOLVED", "VERIFIED", "DELIVERED", "PAID", "CAPTURED", "SETTLED", "CASH_PAID", "MANUAL_PAID", "ACCEPTED", "CONFIRMED", "SUBMITTED"]);
const BAD = new Set(["CANCELLED", "REJECTED", "DECLINED", "FAILED", "PAYMENT_FAILED", "SUSPENDED", "DISPUTED", "DOCTOR_DECLINED", "CANCELLED_BY_PATIENT", "CANCELLED_BY_DOCTOR", "NO_SHOW_PATIENT", "NO_SHOW_DOCTOR", "REVOKED", "DECEASED"]);
const WAITING = new Set(["PENDING", "OPEN", "PENDING_REVIEW", "PENDING_VERIFICATION", "PENDING_PAYMENT", "AWAITING_DOCTOR", "UNPAID", "DUE", "WAITING_CUSTOMER", "REFUND_PENDING", "IN_REVIEW", "PLACED", "NEW", "UNVERIFIED"]);

export function statusVariant(code: string): AdminBadgeVariant {
  if (GOOD.has(code)) return "success";
  if (BAD.has(code)) return "danger";
  if (WAITING.has(code)) return "warning";
  return "neutral";
}
