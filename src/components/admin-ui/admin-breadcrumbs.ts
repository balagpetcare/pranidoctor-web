import {
  ADMIN_NAV_GROUPS,
  ADMIN_NAV_ITEMS,
  portalTypeGroupLabelFor,
  resolveAdminActiveHref,
  type AdminNavItem,
} from "./admin-nav";
import type { AdminLang } from "@/lib/admin-i18n/messages";

export type AdminBreadcrumbCrumb = {
  href?: string;
  label: string;
};

const ACTION_LABELS: Record<string, string> = {
  new: "নতুন",
  edit: "সম্পাদনা",
};

const ENTERPRISE_TAB_LABELS: Record<string, string> = {
  pending: "অপেক্ষমাণ",
  "needs-correction": "সংশোধন",
  approved: "অনুমোদিত",
  published: "প্রকাশিত",
  archived: "আর্কাইভ",
  rejected: "প্রত্যাখ্যাত",
  draft: "খসড়া",
};

const EXTRA_SEGMENTS: Record<string, string> = {
  "missing-coords": "কোঅর্ডিনেট বিহীন",
  "pending-verification": "অনিরীক্ষিত",
  categories: "ক্যাটাগরি",
  posts: "পোস্ট",
  billing: "বিলিং সেটিংস",
  "otp-logs": "OTP লগ",
  "service-categories": "সার্ভিস ক্যাটাগরি",
  applications: "আবেদন",
  analytics: "অ্যানালিটিক্স",
  audit: "অডিট",
  cases: "কেস",
  appointments: "অ্যাপয়েন্টমেন্ট",
  users: "ইউজার",
  roles: "ভূমিকা",
  permissions: "অনুমতি",
  "ai-ops": "এআই সেন্টার",
  "ai-technician-complaints": "এআই অভিযোগ",
  marketplace: "মার্কেটপ্লেস",
  logs: "লগ",
  routes: "রাউটিং",
  "api-keys": "API কী",
  prompts: "প্রম্পট",
  providers: "প্রোভাইডার",
  models: "মডেল",
  health: "হেলথ",
  "semen-providers": "সিমেন প্রদানকারী",
  "livestock-breeds": "পশুর জাত",
  "animal-catalog": "প্রাণীর জাতের ছবি",
  "farm-setup": "খামার সেটআপ",
  "semen-service-templates": "সিমেন টেমপ্লেট",
  "service-requests": "সার্ভিস রিকোয়েস্ট",
  "knowledge-hub": "নলেজ হাব",
  "dev-tools": "ডেভ টুলস",
  doctors: "ডাক্তার",
  "ai-technicians": "এআই টেকনিশিয়ান",
  "partner-verifications": "মেডিকেল টিম ভেরিফিকেশন",
  "service-catalog": "সেবা ক্যাটালগ",
  "partner-fees": "এআই ফি নীতি",
  "partner-packages": "সেবাদাতার প্যাকেজ ও বিল",
  "free-zone-policy": "ফ্রি জোন নীতি",
  "free-zone-rewards": "পয়েন্ট ও পুরস্কার",
  "free-zone-reviews": "ফ্রি জোন রিভিউ",
  "free-zone": "ফ্রি জোন",
  "free-zone-live": "লাইভ ফ্রি জোন",
  policy: "নীতি",
  questions: "ফ্রি প্রশ্ন",
  slots: "স্লট ও বুকিং",
  points: "পয়েন্ট ও লিডারবোর্ড",
  comments: "রিপোর্টকৃত মন্তব্য",
  "service-policy": "সেবা ও পেমেন্ট নীতি",
  vaccination: "ভ্যাকসিনেশন ইঞ্জিন",
  catalog: "গ্রুপ ও রোগ",
  rules: "সময়সূচি রুল",
  plans: "ডাক্তারের নজরে",
  weekly: "এই সপ্তাহের টিকা",
  products: "প্রোডাক্ট ও স্পন্সর",
  "co-admin": "একসাথে দেওয়ার নিয়ম",
  "service-disputes": "সেবা যাচাই ও বিরোধ",
  "service-wallet": "ওয়ালেট ক্রেডিট",
  "service-approvals": "কাস্টম সেবা অনুমোদন",
  "service-media": "সেবার বিবরণ ও ছবি অনুমোদন",
  "partner-media": "সেবাদাতার প্রোফাইল ছবি",
  "service-reviews": "সেবার রিভিউ",
  locations: "লোকেশন মাস্টার",
  areas: "এরিয়া",
  customers: "কাস্টমার",
  animals: "প্রাণী",
  reports: "চিকিৎসা রেকর্ড",
  prescriptions: "প্রেসক্রিপশন",
  "telemed-question-bank": "প্রশ্নভাণ্ডার",
  notifications: "নোটিফিকেশন",
  settings: "সেটিংস",
  review: "সেবা পর্যালোচনা",
  services: "সেবা",
};

function normalizePath(pathname: string): string {
  if (!pathname) return "/admin";
  if (pathname.endsWith("/") && pathname !== "/") {
    return pathname.slice(0, -1);
  }
  return pathname;
}

function findNavItem(path: string): AdminNavItem | undefined {
  const href = resolveAdminActiveHref(path, ADMIN_NAV_ITEMS);
  return href ? ADMIN_NAV_ITEMS.find((i) => i.href === href) : undefined;
}

function isLikelyId(segment: string): boolean {
  return /^[a-z0-9-]{8,}$/i.test(segment) || /^\d+$/.test(segment);
}

/**
 * Builds a Bengali breadcrumb trail for admin and enterprise dashboard routes.
 */
function buildBengaliAdminBreadcrumbs(pathname: string): AdminBreadcrumbCrumb[] {
  const normalized = normalizePath(pathname);
  const crumbs: AdminBreadcrumbCrumb[] = [{ href: "/admin", label: "ড্যাশবোর্ড" }];

  if (normalized === "/admin") {
    return crumbs;
  }

  if (normalized.startsWith("/enterprise")) {
    crumbs.push({ href: "/enterprise/services/review", label: "এন্টারপ্রাইজ সেবা পর্যালোচনা" });
    const tab = normalized.split("/").pop();
    if (tab && tab !== "review" && ENTERPRISE_TAB_LABELS[tab]) {
      crumbs.push({ label: ENTERPRISE_TAB_LABELS[tab]! });
    }
    return crumbs;
  }

  const navHit = findNavItem(normalized);
  if (navHit && navHit.href !== "/admin") {
    const parent = portalTypeGroupLabelFor(navHit.href, "bn");
    if (parent) crumbs.push({ label: parent });
    crumbs.push({ href: navHit.href, label: navHit.labelBn });
  }

  const parts = normalized.replace(/^\/admin\/?/, "").split("/").filter(Boolean);
  if (parts.length === 0) {
    return crumbs;
  }

  const lastNav = navHit?.href.replace(/^\/admin\/?/, "").split("/").filter(Boolean) ?? [];
  const tail = parts.slice(lastNav.length);

  for (let i = 0; i < tail.length; i++) {
    const seg = tail[i]!;
    if (ACTION_LABELS[seg]) {
      crumbs.push({ label: ACTION_LABELS[seg]! });
      continue;
    }
    if (ENTERPRISE_TAB_LABELS[seg]) {
      crumbs.push({ label: ENTERPRISE_TAB_LABELS[seg]! });
      continue;
    }
    if (EXTRA_SEGMENTS[seg] && i === 0 && !navHit) {
      const prefix = `/admin/${parts.slice(0, lastNav.length + i + 1).join("/")}`;
      crumbs.push({ href: prefix, label: EXTRA_SEGMENTS[seg]! });
      continue;
    }
    if (isLikelyId(seg)) {
      crumbs.push({ label: "বিস্তারিত" });
      continue;
    }
    if (EXTRA_SEGMENTS[seg]) {
      crumbs.push({ label: EXTRA_SEGMENTS[seg]! });
    }
  }

  return crumbs;
}

const englishCrumbLabels: Record<string, string> = {
  "ড্যাশবোর্ড": "Dashboard",
  "নতুন": "New",
  "সম্পাদনা": "Edit",
  "বিস্তারিত": "Details",
  "এন্টারপ্রাইজ সেবা পর্যালোচনা": "Enterprise service review",
};

export function buildAdminBreadcrumbs(pathname: string, lang: AdminLang = "bn"): AdminBreadcrumbCrumb[] {
  const role = pathname.match(/^\/admin\/partner-verifications\/(DOCTOR|AI_TECHNICIAN|HEALTH_WORKER)(?:\/|$)/)?.[1];
  if (role) {
    const roleInfo: Record<string, { href: string; bn: string; en: string }> = {
      DOCTOR: { href: "/admin/doctors/inbox", bn: "ডাক্তার যাচাই", en: "Doctor verification" },
      AI_TECHNICIAN: { href: "/admin/ai-technicians/verification", bn: "এআই টেকনিশিয়ান যাচাই", en: "AI technician verification" },
      HEALTH_WORKER: { href: "/admin/health-workers", bn: "স্বাস্থ্যকর্মী যাচাই", en: "Health worker verification" },
    };
    const info = roleInfo[role]!;
    const crumbs: AdminBreadcrumbCrumb[] = [
      { href: "/admin", label: lang === "bn" ? "ড্যাশবোর্ড" : "Dashboard" },
      { href: "/admin/partner-verifications", label: lang === "bn" ? "পার্টনার" : "Partners" },
      { href: info.href, label: lang === "bn" ? info.bn : info.en },
    ];
    if (pathname.split("/")[4]) crumbs.push({ label: lang === "bn" ? "বিস্তারিত" : "Details" });
    return crumbs;
  }
  const crumbs = buildBengaliAdminBreadcrumbs(pathname);
  const navHref = resolveAdminActiveHref(normalizePath(pathname), ADMIN_NAV_ITEMS);
  const partnerGroups = new Set(["partner-team", "service-management"]);
  if (ADMIN_NAV_GROUPS.some(group => partnerGroups.has(group.id) && group.children.some(item => item.href === navHref))
      || pathname === "/admin/partner-verifications") {
    crumbs.splice(1, 0, { href: "/admin/partner-verifications", label: "পার্টনার" });
  }
  // A profile is a real destination when editing it.
  const edit = pathname.match(/^(.*\/[^/]+)\/edit\/?$/);
  if (edit && crumbs.length >= 2 && crumbs[crumbs.length - 2]?.label === "বিস্তারিত") {
    crumbs[crumbs.length - 2] = { href: edit[1]!, label: "বিস্তারিত" };
  }
  if (lang === "bn") return crumbs;
  const extraEn = new Map<string, string>([
    ["পার্টনার", "Partners"], ["মেডিকেল টিম ভেরিফিকেশন", "Partner verification"],
    ...Object.entries(EXTRA_SEGMENTS).map(([key, label]) => [label, key.replace(/-/g, " ").replace(/^./, c => c.toUpperCase())] as [string, string]),
    ...Object.entries(ENTERPRISE_TAB_LABELS).map(([key, label]) => [label, key.replace(/-/g, " ").replace(/^./, c => c.toUpperCase())] as [string, string]),
  ]);
  // Group labels (the portal type parents) have no href, so they are not reachable through ADMIN_NAV_ITEMS above.
  const groupLabelEn = new Map(ADMIN_NAV_GROUPS.map((g) => [g.labelBn, g.labelEn]));
  return crumbs.map((crumb) => ({
    ...crumb,
    label: crumb.label === "পার্টনার" ? "Partners" :
      (crumb.href ? ADMIN_NAV_ITEMS.find((item) => item.href === crumb.href?.split("?")[0])?.titleEn : undefined)
      ?? englishCrumbLabels[crumb.label]
      ?? ADMIN_NAV_ITEMS.find(item => item.labelBn === crumb.label)?.titleEn
      ?? groupLabelEn.get(crumb.label)
      ?? extraEn.get(crumb.label) ?? crumb.label,
  }));
}
