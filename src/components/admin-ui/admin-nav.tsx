import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Archive,
  Baby,
  Banknote,
  BarChart3,
  Beef,
  Bell,
  BookOpen,
  Bot,
  Box,
  BrainCircuit,
  Briefcase,
  Bug,
  Building2,
  Calculator,
  CalendarClock,
  CalendarDays,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  Coins,
  Combine,
  Cpu,
  Dna,
  Eye,
  FileCheck,
  FilePlus2,
  FileText,
  Flag,
  FlaskConical,
  FolderKanban,
  Gauge,
  Gavel,
  Gift,
  GitBranch,
  Globe,
  Handshake,
  HeartPulse,
  History,
  Image,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  Leaf,
  LineChart,
  ListTree,
  LifeBuoy,
  Lock,
  MapPin,
  MapPinned,
  Megaphone,
  MessageSquare,
  MessagesSquare,
  Mail,
  Package,
  PackageOpen,
  PawPrint,
  PenLine,
  Percent,
  Pill,
  Plug,
  Receipt,
  Rocket,
  Scale,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Store,
  Syringe,
  Tag,
  Tags,
  Target,
  Terminal,
  Ticket,
  Tractor,
  TrendingUp,
  Trophy,
  UserCheck,
  UserRound,
  Users,
  UsersRound,
  Wallet,
  Weight,
  Wheat,
} from "lucide-react";

import { USER_ROLE, type UserRole } from "@/lib/admin-auth/user-role";
import type { ServiceInstanceAdminCapability } from "@/lib/admin-auth/permissions";

export type AdminNavItem = {
  href: string;
  labelBn: string;
  titleEn: string;
  icon: LucideIcon;
  /** The sidebar link this page sits behind; pages sharing a link become tabs. */
  link?: AdminNavLink;
  /** Short name in the tab bar: [Bengali, English]. */
  tab?: readonly [string, string];
  /** Optional sub-heading inside a portal group (portal shell only). */
  section?: string;
  /** Optional capability gate (enterprise review). */
  capability?: ServiceInstanceAdminCapability;
  /** Optional role allow-list; omit for all panel admins. */
  roles?: UserRole[];
  /** @deprecated Use `capability` / `roles` — kept for legacy callers. */
  permission?: string | string[];
};

export type AdminNavGroup = {
  id: string;
  /** English short label (tooltips / diagnostics). */
  labelEn: string;
  /** Bengali label for sidebar parent row (expanded). */
  labelBn: string;
  titleEn: string;
  icon: LucideIcon;
  /** Optional role allow-list for the whole group; omit for all panel admins. */
  roles?: UserRole[];
  children: AdminNavItem[];
};

/** @deprecated Prefer {@link filterAdminNavGroupsForActor} in the shell. */
export function navItemIsVisible(item: AdminNavItem): boolean {
  void item;
  return true;
}

export function filterAdminNavGroups(groups: AdminNavGroup[]): AdminNavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      children: g.children.filter(navItemIsVisible),
    }))
    .filter((g) => g.children.length > 0);
}

export function flattenAdminNavGroups(groups: AdminNavGroup[]): AdminNavItem[] {
  return groups.flatMap((g) => g.children);
}

/**
 * Longest-prefix match so e.g. `/admin/ai-technicians/applications/...` activates
 * the applications item, not the shorter `/admin/ai-technicians` parent path.
 */
export function resolveAdminActiveHref(normalizedPath: string, items: AdminNavItem[]): string | null {
  const roleReview = normalizedPath.match(/^\/admin\/partner-verifications\/(DOCTOR|AI_TECHNICIAN|HEALTH_WORKER)(?:\/|$)/);
  if (roleReview) {
    const roleHrefs: Record<string, string> = { DOCTOR: "/admin/doctors/inbox", AI_TECHNICIAN: "/admin/ai-technicians/verification",
      HEALTH_WORKER: "/admin/health-workers" };
    const href = roleHrefs[roleReview[1]!]!;
    if (items.some(item => item.href === href)) return href;
  }
  const sorted = [...items].sort((a, b) => b.href.length - a.href.length);
  for (const item of sorted) {
    if (item.href === "/admin") {
      if (normalizedPath === "/admin") return "/admin";
    } else if (normalizedPath === item.href || normalizedPath.startsWith(`${item.href}/`)) {
      return item.href;
    }
  }
  return null;
}

/** One sidebar link. Pages that share a link id are shown as tabs on top of the page (see AdminPageTabs). */
export type AdminNavLink = Readonly<{
  id: string;
  labelBn: string;
  labelEn: string;
  /** The pages already draw their own section tabs, so the shared tab bar stays out of the way. */
  ownTabs?: boolean;
}>;

type NavText = readonly [bn: string, en: string];
type PageOptions = Pick<AdminNavItem, "roles" | "capability"> & { tab?: NavText };

const ADMIN_ONLY: UserRole[] = [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN];
const PANEL_ROLES: UserRole[] = [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT];

/** `name` is the full page name (search, breadcrumb, topbar); `tab` is its short name in the tab bar. */
function page(href: string, name: NavText, icon: LucideIcon, { tab, ...gate }: PageOptions = {}): AdminNavItem {
  return { href, labelBn: name[0], titleEn: name[1], icon, tab: tab ?? name, ...gate };
}

function link(id: string, label: NavText, pages: AdminNavItem[], ownTabs = false): AdminNavItem[] {
  const target: AdminNavLink = { id, labelBn: label[0], labelEn: label[1], ownTabs };
  return pages.map((item) => ({ ...item, link: target }));
}

/**
 * Primary admin navigation: group (dropdown) -> link (sidebar row) -> pages (tabs).
 * A group with a single link renders as a plain row under the group's own label. Page addresses never change here;
 * group ids must be listed in `admin-nav-sections.ts` or the group does not render.
 */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  // --- Home ---
  {
    id: "overview", labelBn: "ড্যাশবোর্ড", labelEn: "Dashboard", titleEn: "Dashboard", icon: LayoutDashboard,
    children: link("dashboard", ["ড্যাশবোর্ড", "Dashboard"], [page("/admin", ["ড্যাশবোর্ড", "Dashboard"], LayoutDashboard)]),
  },
  {
    id: "analytics", labelBn: "অ্যানালিটিক্স", labelEn: "Analytics", titleEn: "Analytics", icon: BarChart3,
    children: link("analytics", ["অ্যানালিটিক্স", "Analytics"], [page("/admin/analytics", ["অ্যানালিটিক্স", "Analytics"], BarChart3)], true),
  },

  // --- Operations ---
  {
    id: "service-treatment", labelBn: "বুকিং", labelEn: "Bookings",
    titleEn: "Service requests, treatment records, telemedicine", icon: CalendarDays,
    children: [
      ...link("requests", ["অনুরোধ", "Requests"], [
        page("/admin/service-requests", ["সার্ভিস রিকোয়েস্ট", "Service requests"], Ticket),
      ]),
      ...link("records", ["রেকর্ড", "Records"], [
        page("/admin/reports", ["চিকিৎসা রেকর্ড", "Treatment records"], FileText, { tab: ["চিকিৎসা", "Treatment"] }),
        page("/admin/prescriptions", ["প্রেসক্রিপশন", "Prescriptions"], Pill),
      ]),
      ...link("telemed", ["টেলিমেডিসিন", "Telemed"], [
        page("/admin/telemedicine", ["টেলিমেডিসিন পর্যবেক্ষণ", "Telemedicine monitoring"], Activity, { tab: ["পর্যবেক্ষণ", "Monitoring"], roles: ADMIN_ONLY }),
        page("/admin/telemed-question-bank", ["প্রশ্নভাণ্ডার", "Telemedicine question bank"], CircleHelp, { tab: ["প্রশ্নভাণ্ডার", "Questions"] }),
      ]),
    ],
  },
  {
    id: "customer-animal", labelBn: "গ্রাহক", labelEn: "Customers", titleEn: "Customers and animal profiles", icon: Users,
    children: [
      ...link("customers", ["গ্রাহক তালিকা", "Users"], [
        page("/admin/customers", ["ইউজার / কাস্টমার", "Users / Customers"], Users),
      ]),
      ...link("animals", ["প্রাণী", "Animals"], [
        page("/admin/animals", ["প্রাণীর প্রোফাইল", "Animal profiles"], PawPrint, { tab: ["প্রোফাইল", "Profiles"] }),
        page("/admin/animal-weight", ["প্রাণীর ওজন সেটিং", "Animal weight settings"], Weight, { tab: ["ওজন", "Weight"] }),
      ]),
    ],
  },
  {
    id: "support-center", labelBn: "সাপোর্ট", labelEn: "Support",
    titleEn: "Support centre: tickets, complaints and account help", icon: LifeBuoy, roles: PANEL_ROLES,
    children: [
      ...link("helpdesk", ["হেল্পডেস্ক", "Helpdesk"], [
        page("/admin/support", ["সাপোর্ট ড্যাশবোর্ড", "Support dashboard"], LifeBuoy, { tab: ["ড্যাশবোর্ড", "Dashboard"] }),
        page("/admin/support/tickets", ["টিকেট", "Tickets"], Ticket),
        page("/admin/support/cases", ["সব কেস", "All cases"], FolderKanban),
        page("/admin/support/accounts", ["অ্যাকাউন্ট সহায়তা", "Account help"], UserRound, { tab: ["অ্যাকাউন্ট", "Accounts"] }),
      ]),
      ...link("complaints", ["অভিযোগ", "Complaints"], [
        page("/admin/service-disputes", ["সেবা বিরোধ", "Service disputes"], Scale, { tab: ["সেবা বিরোধ", "Disputes"] }),
        page("/admin/ai-technician-complaints", ["এআই অভিযোগ", "AI technician complaints"], Flag, { tab: ["এআই কর্মী", "AI techs"] }),
        page("/admin/contact-violations", ["কন্ট্যাক্ট ভায়োলেশন", "Contact guard violations"], ShieldAlert, { tab: ["কন্ট্যাক্ট", "Contact"], roles: ADMIN_ONLY }),
      ]),
    ],
  },
  {
    id: "finance", labelBn: "আর্থিক", labelEn: "Finance", titleEn: "Billing and wallet", icon: Wallet,
    children: link("finance", ["আর্থিক", "Finance"], [
      page("/admin/billing", ["বিলিং", "Billing"], Receipt),
      page("/admin/service-wallet", ["ওয়ালেট ক্রেডিট", "Wallet credit"], Coins, { tab: ["ওয়ালেট", "Wallet"] }),
    ]),
  },

  // --- Partners ---
  {
    id: "partner-team", labelBn: "পার্টনার", labelEn: "Partners",
    titleEn: "Doctors, AI technicians and health workers", icon: Stethoscope,
    children: [
      ...link("doctors", ["ডাক্তার", "Doctors"], [
        page("/admin/doctors/inbox", ["যাচাই তালিকা", "Review inbox"], Inbox, { tab: ["যাচাই", "Review"] }),
        page("/admin/doctors", ["ডাক্তার তালিকা", "Directory"], Stethoscope, { tab: ["তালিকা", "List"] }),
        page("/admin/doctors/activity", ["কার্যক্রম", "Review activity"], History, { tab: ["কার্যক্রম", "Activity"] }),
      ]),
      ...link("ai-technicians", ["এআই কর্মী", "AI Techs"], [
        page("/admin/ai-technicians/verification", ["এআই টেকনিশিয়ান যাচাই", "AI technician verification"], UserCheck, { tab: ["যাচাই", "Review"] }),
        page("/admin/ai-technicians/applications", ["এআই আবেদন", "AI technician applications"], ClipboardList, { tab: ["আবেদন", "Applications"] }),
        page("/admin/ai-technicians", ["টেকনিশিয়ান তালিকা", "AI technicians"], Bot, { tab: ["তালিকা", "List"] }),
      ]),
      ...link("health-workers", ["স্বাস্থ্যকর্মী", "Health Workers"], [
        page("/admin/health-workers", ["স্বাস্থ্যকর্মী যাচাই", "Health worker applications"], HeartPulse),
      ]),
    ],
  },
  {
    id: "service-management", labelBn: "সেবা", labelEn: "Services",
    titleEn: "All provider services, catalog, approvals, reviews and policy", icon: Briefcase,
    children: [
      ...link("service-list", ["তালিকা", "Catalog"], [
        page("/admin/services", ["সব সেবা", "All services"], Briefcase, { tab: ["সব সেবা", "All"] }),
        page("/admin/service-catalog", ["সেবা ক্যাটালগ", "Service catalog"], Tag, { tab: ["ক্যাটালগ", "Catalog"] }),
      ]),
      ...link("service-approvals", ["অনুমোদন", "Approvals"], [
        page("/admin/service-approvals", ["সেবা অনুমোদন", "Service approvals"], FileCheck, { tab: ["সেবা", "Services"] }),
        page("/admin/service-media", ["সেবার বিবরণ ও ছবি অনুমোদন", "Service edits and photos"], Image, { tab: ["বিবরণ ও ছবি", "Edits"] }),
        page("/admin/partner-media", ["সেবাদাতার প্রোফাইল ছবি", "Partner profile photos"], UserRound, { tab: ["প্রোফাইল ছবি", "Photos"] }),
        page("/enterprise/services/review", ["এন্টারপ্রাইজ সেবা পর্যালোচনা", "Enterprise service instance review"], Building2, { tab: ["এন্টারপ্রাইজ", "Enterprise"], capability: "serviceInstance.view" }),
      ]),
      ...link("service-reviews", ["রিভিউ", "Reviews"], [
        page("/admin/service-reviews", ["সেবার রিভিউ", "Service reviews"], Star),
      ]),
      ...link("service-policy", ["নীতি", "Policy"], [
        page("/admin/service-policy", ["সেবা ও পেমেন্ট নীতি", "Service and payment policy"], FileCheck, { tab: ["পেমেন্ট", "Payment"] }),
        page("/admin/partner-fees", ["এআই ফি নীতি", "AI fee policy"], Calculator, { tab: ["এআই ফি", "AI fee"] }),
        page("/admin/partner-packages", ["সেবাদাতার প্যাকেজ ও বিল", "Partner packages and bills"], Banknote, { tab: ["প্যাকেজ ও বিল", "Packages"] }),
        page("/admin/partner-payouts", ["পার্টনার পেআউট", "Partner payouts"], Banknote, { tab: ["পেআউট", "Payouts"] }),
      ]),
    ],
  },
  {
    id: "free-zone", labelBn: "ফ্রি জোন", labelEn: "Free Zone",
    titleEn: "Free Zone: direct free treatment, doctor permission, credits, reviews and rewards", icon: MessagesSquare,
    children: [
      ...link("fz-overview", ["লাইভ ফ্রি জোন", "Live Free Zone"], [
        page("/admin/free-zone-live", ["লাইভ ওভারভিউ", "Live overview"], MessageSquare, { tab: ["লাইভ", "Live"] }),
        page("/admin/free-zone-live/doctors", ["ডাক্তারের অনুমতি", "Doctor permission"], ShieldCheck, { tab: ["ডাক্তার", "Doctors"] }),
        page("/admin/free-zone-live/policy", ["ফ্রি জোন নীতি ও ক্রেডিট", "Free Zone policy and credits"], Gavel, { tab: ["নীতি", "Policy"] }),
      ]),
      ...link("fz-moderation", ["মডারেশন", "Moderation"], [
        page("/admin/free-zone-reviews", ["রিভিউ মডারেশন", "Review moderation"], ShieldCheck, { tab: ["রিভিউ", "Reviews"] }),
      ]),
      ...link("fz-rewards", ["পুরস্কার", "Rewards"], [
        page("/admin/free-zone/points", ["পয়েন্ট ও লিডারবোর্ড", "Points and leaderboard"], Trophy, { tab: ["পয়েন্ট", "Points"] }),
        page("/admin/free-zone-rewards", ["পুরস্কার ও বিজয়ী", "Rewards and winners"], Gift, { tab: ["বিজয়ী", "Winners"] }),
      ]),
    ],
  },

  // --- Animal care ---
  {
    id: "engine-vaccination", labelBn: "টিকা", labelEn: "Vaccines", titleEn: "Vaccination engine", icon: Syringe,
    children: [
      ...link("vac-overview", ["ওভারভিউ", "Overview"], [
        page("/admin/vaccination", ["টিকার ওভারভিউ ও অগ্রগতি", "Vaccination overview and progress"], LayoutDashboard, { tab: ["অগ্রগতি", "Progress"] }),
        page("/admin/vaccination/weekly", ["এই সপ্তাহের টিকা", "This week's vaccinations"], CalendarDays, { tab: ["এই সপ্তাহ", "This week"] }),
        page("/admin/vaccination/plans", ["ডাক্তারের নজরে", "Plans needing a vet"], ClipboardList, { tab: ["ডাক্তারের নজরে", "Needs vet"] }),
      ]),
      ...link("vac-rules", ["নিয়ম", "Rules"], [
        page("/admin/vaccination/catalog", ["গ্রুপ ও রোগ", "Groups and diseases"], ListTree, { tab: ["গ্রুপ", "Groups"] }),
        page("/admin/vaccination/rules", ["টিকার সময়সূচি রুল", "Vaccination schedule rules"], CalendarClock, { tab: ["সময়সূচি", "Schedule"] }),
        page("/admin/vaccination/co-admin", ["একসাথে দেওয়ার নিয়ম", "Co-administration rules"], Combine, { tab: ["একসাথে", "Together"] }),
      ]),
      ...link("vac-products", ["প্রোডাক্ট", "Products"], [
        page("/admin/vaccination/products", ["প্রোডাক্ট ও স্পন্সর", "Products and sponsorship"], Syringe),
      ]),
    ],
  },
  {
    id: "engine-deworming", labelBn: "কৃমিনাশক", labelEn: "Deworming", titleEn: "Deworming engine", icon: Pill,
    children: [
      ...link("dew-overview", ["ওভারভিউ", "Overview"], [
        page("/admin/deworming", ["কৃমিনাশক ওভারভিউ ও অগ্রগতি", "Deworming overview and progress"], LayoutDashboard),
      ]),
      ...link("dew-targets", ["টার্গেট ও গ্রুপ", "Targets & groups"], [
        page("/admin/deworming/catalog", ["টার্গেট ও গ্রুপ", "Targets and groups"], Target),
      ]),
      ...link("dew-rules", ["সময়সূচি রুল", "Schedule rules"], [
        page("/admin/deworming/rules", ["কৃমিনাশক সময়সূচি রুল", "Deworming schedule rules"], CalendarClock),
      ]),
      ...link("dew-new-animal", ["নতুন প্রাণী", "New animal policy"], [
        page("/admin/care-plan/new-animal-policy", ["নতুন প্রাণীর কৃমি-টিকা ক্রম", "New animal: deworm first, vaccine after"], Baby),
      ]),
      ...link("dew-products", ["প্রোডাক্ট", "Products"], [
        page("/admin/deworming/products", ["প্রোডাক্ট ও withdrawal", "Products and withdrawal"], Pill),
      ]),
      ...link("dew-rotation", ["ওষুধ ঘোরানো", "Drug rotation"], [
        page("/admin/deworming/rotation", ["ওষুধ ঘোরানোর ক্রম", "Drug rotation sequence"], GitBranch),
      ]),
      ...link("dew-sponsorship", ["ব্র্যান্ড অগ্রাধিকার", "Brand priority"], [
        page("/admin/deworming/sponsorship", ["ব্র্যান্ড অগ্রাধিকার", "Brand priority"], Tag),
      ]),
      ...link("dew-verification", ["ভেরিফিকেশন", "Verification"], [
        page("/admin/deworming/verification", ["ভেরিফিকেশন সেন্টার", "Verification center"], ClipboardCheck),
      ]),
    ],
  },
  {
    id: "engine-feed", labelBn: "খাদ্য", labelEn: "Feed", titleEn: "Feed formulation engine and feed market", icon: Wheat,
    children: [
      ...link("feed-rations", ["রেশন", "Rations"], [
        page("/admin/feed-engine/oversight", ["রেশন তদারকি কেন্দ্র", "Ration oversight center"], Eye, { tab: ["তদারকি", "Oversight"] }),
        page("/admin/feed-engine/oversight/rations", ["সব রেশন (সার্চ ও ইতিহাস)", "All rations: search & history"], Layers, { tab: ["সব রেশন", "All"] }),
        page("/admin/feed-engine/oversight/log", ["তদারকি অডিট লগ", "Oversight audit log"], FileText, { tab: ["লগ", "Log"] }),
      ]),
      ...link("feed-standards", ["পুষ্টিমান", "Standards"], [
        page("/admin/feed-engine/requirement-sets", ["চাহিদা সহগ-সেট", "Requirement coefficient sets"], Calculator, { tab: ["চাহিদা", "Requirements"] }),
        page("/admin/feed-engine/nutrient-standards", ["পুষ্টির আদর্শ মান", "Nutrient standards (min / ideal / max)"], Percent, { tab: ["আদর্শ মান", "Nutrients"] }),
        page("/admin/feed-engine/ration-lock", ["রেশন বন্ধ খোলা (বিশেষজ্ঞ)", "Ration lock release"], Lock, { tab: ["লক", "Lock"] }),
      ]),
      ...link("feed-ingredients", ["উপাদান", "Ingredients"], [
        page("/admin/feed-engine/ingredients", ["খাদ্য উপাদান ও সীমা", "Feed ingredients & limits"], Wheat, { tab: ["তালিকা", "List"] }),
        page("/admin/feed-engine/prices", ["মূল দাম তালিকা", "Main price table"], Coins, { tab: ["দাম", "Prices"] }),
        page("/admin/feed-engine/price-requests", ["দাম প্রস্তাব অনুমোদন", "Price proposals"], Inbox, { tab: ["প্রস্তাব", "Proposals"] }),
        page("/admin/feed-engine/price-audit", ["দাম পরিবর্তনের লগ", "Price audit log"], FileText, { tab: ["লগ", "Log"] }),
      ]),
      // These pages share FeedEcosystemShell, which draws the full tab row from FEED_ECOSYSTEM_NAV.
      ...link("feed-market", ["খাদ্য বাজার", "Market"], [
        page("/admin/feed-ecosystem", ["ইকোসিস্টেম সারাংশ", "Feed ecosystem hub"], Store),
        page("/admin/feed-ecosystem/items", ["খাদ্য আইটেম", "Feed items"], Leaf),
        page("/admin/feed-ecosystem/vendors", ["ভেন্ডর", "Feed vendors"], Handshake),
        page("/admin/feed-ecosystem/analytics", ["খাদ্য অ্যানালিটিক্স", "Feed analytics"], TrendingUp),
        page("/admin/feed-ecosystem/moderation", ["খাদ্য অনুমোদন", "Feed approval queue"], ShieldCheck),
        page("/admin/feed-catalog", ["লেগাসি ক্যাটালগ", "Legacy feed catalog"], Archive),
      ], true),
    ],
  },
  {
    id: "engine-qurbani", labelBn: "কোরবানি", labelEn: "Qurbani", titleEn: "Qurbani fattening project", icon: Beef,
    children: link("qurbani", ["কোরবানি", "Qurbani"], [
      page("/admin/feed-engine/qurbani", ["প্রকল্প ও মাংস", "Project and meat"], Beef, { tab: ["প্রকল্প", "Project"] }),
      page("/admin/feed-engine/qurbani/growth", ["ওজন বৃদ্ধি (জাত অনুযায়ী)", "Weight gain by breed"], LineChart, { tab: ["ওজন বৃদ্ধি", "Growth"] }),
      page("/admin/feed-engine/qurbani/packages/high", ["উচ্চ প্যাকেজ", "High package"], Package, { tab: ["উচ্চ", "High"] }),
      page("/admin/feed-engine/qurbani/packages/medium", ["মধ্যম প্যাকেজ", "Medium package"], PackageOpen, { tab: ["মধ্যম", "Medium"] }),
      page("/admin/feed-engine/qurbani/packages/low", ["নিম্ন প্যাকেজ", "Low package"], Box, { tab: ["নিম্ন", "Low"] }),
    ]),
  },

  {
    id: "haat", labelBn: "হাট", labelEn: "Haat", titleEn: "Marketplace moderation", icon: Store,
    children: link("haat", ["হাট", "Haat"], [
      page("/admin/haat", ["হাট সারাংশ", "Haat overview"], Store),
      page("/admin/haat/listings", ["বিজ্ঞাপন", "Listings"], ClipboardList),
      page("/admin/haat/categories", ["ক্যাটাগরি", "Categories"], Tags),
      page("/admin/haat/prices", ["দাম রেফারেন্স", "Price references"], Coins),
      page("/admin/haat/reports", ["রিপোর্ট", "Reports"], Flag),
      page("/admin/haat/settings", ["সেটিংস", "Settings"], Settings),
    ]),
  },

  {
    id: "shop", labelBn: "শপ", labelEn: "Shop", titleEn: "Prani Doctor products and the customer app shop", icon: Store,
    children: [
      ...link("pd-products", ["নিজস্ব পণ্য", "PD Products"], [
        page("/admin/pd-products", ["পণ্য তালিকা ও বিস্তারিত", "Products, recipes and farmer guides"], Layers, { tab: ["তালিকা", "List"] }),
        page("/admin/pd-products/orders", ["নিজস্ব পণ্যের অর্ডার", "PD product orders"], Package, { tab: ["অর্ডার", "Orders"] }),
        page("/admin/pd-products/audit", ["পরিবর্তনের লগ", "Change log"], FileText, { tab: ["লগ", "Log"] }),
      ]),
      ...link("app-shop", ["অ্যাপ শপ", "App Shop"], [
        page("/admin/shop-orders", ["অ্যাপ শপ: অর্ডার, ফেরত ও সেটিংস", "App shop orders and settings"], Package),
      ]),
    ],
  },
  {
    id: "books", labelBn: "বইঘর", labelEn: "Book library",
    titleEn: "Book library: books, contents, rights, sales and settings", icon: BookOpen,
    children: [
      ...link("books-all", ["সব বই", "All books"], [
        page("/admin/books", ["সব বই", "All books"], BookOpen, { capability: "books.view" }),
      ]),
      ...link("books-new", ["নতুন বই", "New book"], [
        page("/admin/books/new", ["নতুন বই", "New book"], FilePlus2, { capability: "books.manage" }),
      ]),
      ...link("books-subjects", ["বিষয়", "Subjects"], [
        page("/admin/books/subjects", ["বিষয়", "Subjects"], Tags, { capability: "books.manage" }),
      ]),
      ...link("books-authors", ["লেখক ও অনুমতি", "Authors and rights"], [
        page("/admin/books/authors", ["লেখক ও অনুমতি", "Authors and rights"], PenLine, { capability: "books.manage" }),
      ]),
      ...link("books-sales", ["বিক্রি ও হিসাব", "Sales and accounts"], [
        page("/admin/books/sales", ["বিক্রি ও হিসাব", "Sales and accounts"], Receipt, { capability: "books.finance" }),
      ]),
      ...link("books-settings", ["সেটিংস", "Settings"], [
        page("/admin/books/settings", ["বইঘর সেটিংস", "Book library settings"], Settings, { capability: "books.manage" }),
      ]),
    ],
  },
  {
    id: "portals-medicine", labelBn: "ওষুধ", labelEn: "Medicine",
    titleEn: "Medicine companies, verification queue, quality reports, unmatched terms", icon: Pill,
    children: [
      ...link("medicine-companies", ["কোম্পানি", "Companies"], [
        page("/admin/organizations/type/medicine-company", ["প্রতিষ্ঠান", "Organisations"], Building2, { roles: ADMIN_ONLY }),
      ]),
      ...link("medicine-review", ["যাচাই", "Review"], [
        page("/admin/medicine/verification", ["মেডিসিন যাচাই", "Medicine verification"], ClipboardCheck, { tab: ["মেডিসিন", "Medicines"], roles: ADMIN_ONLY }),
        page("/admin/medicine/quality-reports", ["মান-সংক্রান্ত রিপোর্ট", "Quality reports"], ShieldAlert, { tab: ["মান", "Quality"], roles: ADMIN_ONLY }),
        // Medicine and disease names doctors typed outside the master catalogue.
        page("/admin/unmatched-terms", ["অমিল শব্দ", "Unmatched terms"], ListTree, { tab: ["অমিল শব্দ", "Unmatched"], roles: ADMIN_ONLY }),
      ]),
    ],
  },
  {
    id: "portals-semen", labelBn: "ব্রিডিং", labelEn: "Breeding",
    titleEn: "Semen companies, bulls, batches, templates and breeds", icon: Dna,
    children: [
      ...link("semen-companies", ["কোম্পানি", "Companies"], [
        page("/admin/organizations/type/semen-company", ["প্রতিষ্ঠান", "Organisations"], Building2, { roles: ADMIN_ONLY }),
        page("/admin/semen-portal", ["পোর্টাল নিয়ন্ত্রণ", "Portal control"], Layers, { tab: ["নিয়ন্ত্রণ", "Control"], roles: ADMIN_ONLY }),
        page("/admin/semen-providers", ["সিমেন প্রদানকারী", "Semen providers (master)"], Dna, { tab: ["প্রদানকারী", "Providers"], roles: ADMIN_ONLY }),
      ]),
      ...link("semen-bulls", ["বুল", "Bulls"], [
        page("/admin/semen-bulls", ["ব্রিডিং বুল", "Breeding bulls (every provider)"], Tag, { tab: ["বুল", "Bulls"], roles: ADMIN_ONLY }),
        page("/admin/semen-batches", ["ব্যাচ যাচাই", "Batch verification"], Dna, { tab: ["ব্যাচ", "Batches"], roles: ADMIN_ONLY }),
        page("/admin/semen-service-templates", ["সিমেন টেমপ্লেট", "Semen service templates"], FileText, { tab: ["টেমপ্লেট", "Templates"], roles: ADMIN_ONLY }),
      ]),
      ...link("breeds", ["জাত", "Breeds"], [
        page("/admin/livestock-breeds", ["পশুর জাত", "Livestock breeds (master)"], Beef, { tab: ["তালিকা", "List"], roles: ADMIN_ONLY }),
        page("/admin/animal-catalog", ["প্রাণীর জাতের ছবি", "Animal breed photos"], Image, { tab: ["ছবি", "Photos"], roles: ADMIN_ONLY }),
      ]),
    ],
  },
  {
    id: "portals-authorities", labelBn: "কর্তৃপক্ষ", labelEn: "Authorities",
    titleEn: "Veterinary Council and government authorities", icon: Gavel,
    children: link("authorities", ["কর্তৃপক্ষ", "Authorities"], [
      page("/admin/organizations/type/regulator", ["ভেটেরিনারি কাউন্সিল", "Veterinary Council"], Gavel, { tab: ["কাউন্সিল", "Council"], roles: ADMIN_ONLY }),
      page("/admin/organizations/type/govt-authority", ["সরকারি কর্তৃপক্ষ", "Govt. authorities"], Building2, { tab: ["সরকারি", "Govt."], roles: ADMIN_ONLY }),
    ]),
  },
  {
    id: "portals-admin", labelBn: "পোর্টাল অ্যাক্সেস", labelEn: "Portal Access",
    titleEn: "Portal accounts, passwords, access takeover, invitations, audit", icon: KeyRound,
    children: link("portal-access", ["পোর্টাল অ্যাক্সেস", "Portal Access"], [
      page("/admin/portal-admins", ["পোর্টালের সব সদস্য", "All portal members"], Users, { tab: ["সদস্য", "Members"], roles: ADMIN_ONLY }),
      page("/admin/portal-invitations", ["পোর্টাল আমন্ত্রণ", "Portal invitations"], Mail, { tab: ["আমন্ত্রণ", "Invitations"], roles: ADMIN_ONLY }),
      page("/admin/portal-audit", ["পোর্টাল অডিট লগ", "Portal audit log"], FileText, { tab: ["অডিট", "Audit"], roles: ADMIN_ONLY }),
    ]),
  },

  // --- System ---
  {
    id: "ai-center", labelBn: "এআই সেন্টার", labelEn: "AI Center",
    titleEn: "AI providers, routing, keys, marketplace, health", icon: Cpu, roles: PANEL_ROLES,
    children: [
      ...link("ai-overview", ["ওভারভিউ", "Overview"], [
        page("/admin/ai-ops", ["এআই সেন্টার", "AI Center dashboard"], Sparkles, { tab: ["ড্যাশবোর্ড", "Dashboard"], capability: "ai.view" }),
        page("/admin/ai-ops/operations", ["অপারেশন", "Operations"], Activity, { capability: "ai.view" }),
        page("/admin/ai-ops/analytics", ["এআই অ্যানালিটিক্স", "AI analytics"], Gauge, { tab: ["অ্যানালিটিক্স", "Analytics"], capability: "ai.view" }),
      ]),
      ...link("ai-models", ["মডেল", "Models"], [
        page("/admin/ai-ops/providers", ["প্রোভাইডার", "Providers"], Plug, { capability: "ai.view" }),
        page("/admin/ai-ops/models", ["মডেল", "Models"], BrainCircuit, { capability: "ai.view" }),
        page("/admin/ai-ops/marketplace", ["মার্কেটপ্লেস", "Marketplace"], Store, { capability: "ai.view" }),
        page("/admin/ai-ops/api-keys", ["API কী", "API Keys"], KeyRound, { capability: "ai.secrets.view" }),
        page("/admin/ai-ops/prompts", ["প্রম্পট", "Prompts"], Terminal, { capability: "ai.view" }),
      ]),
      ...link("ai-monitoring", ["মনিটরিং", "Monitoring"], [
        page("/admin/ai-ops/health", ["হেলথ", "Health"], HeartPulse, { capability: "ai.view" }),
        page("/admin/ai-ops/logs", ["লগ", "Logs"], ScrollText, { capability: "ai.view" }),
        page("/admin/ai-ops/readiness", ["রেডিনেস", "Readiness"], ClipboardCheck, { capability: "ai.manage", roles: ADMIN_ONLY }),
      ]),
      ...link("ai-tools", ["বিশেষ এআই", "Tools"], [
        page("/admin/ai-ops/animal-vision", ["প্রাণীর ওজন (ভিশন)", "Animal weight vision"], Eye, { tab: ["ওজন ভিশন", "Weight vision"], capability: "ai.view" }),
        page("/admin/ai-ops/feed-intelligence", ["ফিড ইন্টেলিজেন্স", "Feed Intelligence"], FlaskConical, { tab: ["ফিড এআই", "Feed AI"], capability: "ai.feed.view" }),
      ]),
      ...link("ai-settings", ["সেটিংস", "Settings"], [
        page("/admin/ai-ops/settings", ["এআই সেটিংস", "AI settings"], Settings, { tab: ["সাধারণ", "General"], capability: "ai.manage" }),
        page("/admin/ai-ops/routes", ["রাউটিং", "Routing"], GitBranch, { capability: "ai.view" }),
      ]),
    ],
  },
  {
    id: "content-comms", labelBn: "কন্টেন্ট", labelEn: "Content",
    titleEn: "Knowledge Hub, notifications and public website", icon: Megaphone,
    children: [
      ...link("knowledge", ["নলেজ হাব", "Knowledge"], [page("/admin/knowledge-hub", ["নলেজ হাব", "Knowledge Hub"], BookOpen)]),
      ...link("notifications", ["নোটিফিকেশন", "Notifications"], [page("/admin/notifications", ["নোটিফিকেশন ও SMS", "Notifications & SMS"], Bell)]),
      ...link("website", ["ওয়েবসাইট", "Website"], [
        page("/admin/website-showcase", ["ওয়েবসাইট শোকেস", "Public website showcase"], Globe, { capability: "showcase.view" }),
      ]),
    ],
  },
  {
    id: "setup", labelBn: "সেটআপ", labelEn: "Setup", titleEn: "Locations, farm types and service categories", icon: MapPinned,
    children: [
      ...link("locations", ["লোকেশন", "Locations"], [
        page("/admin/areas", ["এরিয়া", "Areas"], MapPin),
        page("/admin/locations", ["লোকেশন মাস্টার", "BD location master (CSV / verify)"], MapPinned, { tab: ["মাস্টার", "Master"] }),
      ]),
      ...link("farm-types", ["খামারের ধরন", "Farm Types"], [page("/admin/farm-setup", ["খামারের ধরন", "Farm types (master)"], Tractor)]),
      // The booking master list, not the category tree inside the service catalog.
      ...link("service-categories", ["সার্ভিস ক্যাটাগরি", "Categories"], [
        page("/admin/service-categories", ["সার্ভিস ক্যাটাগরি", "Service categories (master)"], ListTree),
      ]),
    ],
  },
  {
    // COMMUNITY BEGIN
    id: "community", labelBn: "কমিউনিটি", labelEn: "Community", titleEn: "Community: feed, courses, messages, members, controls and audit", icon: MessagesSquare, roles: ADMIN_ONLY,
    children: [
      ...link("community-overview", ["ওভারভিউ", "Overview"], [
        page("/admin/community", ["কমিউনিটি ওভারভিউ", "Community overview"], LayoutDashboard, { tab: ["সারাংশ", "Summary"] }),
      ]),
      ...link("community-content", ["কনটেন্ট মডারেশন", "Content moderation"], [
        page("/admin/community/reports", ["অভিযোগ", "Reports"], Flag),
        page("/admin/community/posts", ["সব পোস্ট", "All posts"], FileText),
      ]),
      ...link("community-home", ["হোম নিয়ন্ত্রণ", "Home control"], [
        page("/admin/community/home-control", ["হোম নিয়ন্ত্রণ", "Home control"], Layers),
      ]),
      ...link("community-courses", ["পাঠশালা", "Courses"], [
        page("/admin/community/courses", ["পর্যালোচনা দরকার", "Courses to review"], ClipboardCheck, { tab: ["পর্যালোচনা", "To review"] }),
        page("/admin/community/courses/all", ["সব কোর্স", "All courses"], BookOpen),
        page("/admin/community/orders", ["অর্ডার ও ফেরত", "Orders and refunds"], Banknote),
      ]),
      ...link("community-messages", ["বার্তা", "Messages"], [
        page("/admin/community/messages", ["অভিযোগ করা বার্তা", "Reported messages"], MessageSquare, { tab: ["অভিযোগ", "Reports"] }),
        page("/admin/community/messages/retention", ["মোছার অনুমোদন", "Deletion approvals"], Archive, { tab: ["মোছার অনুমোদন", "Deletions"] }),
      ]),
      ...link("community-members", ["সদস্য", "Members"], [
        page("/admin/community/members", ["সদস্য ও বিধিনিষেধ", "Members and restrictions"], UsersRound),
      ]),
      ...link("community-control", ["নিয়ন্ত্রণ ও সেটিংস", "Controls and settings"], [
        page("/admin/community/settings", ["জরুরি সুইচ", "Switches"], ShieldCheck),
        page("/admin/community/settings/revenue", ["কোর্সের আয় ও নিয়ম", "Course revenue and rules"], Coins, { tab: ["আয় ও নিয়ম", "Revenue"] }),
        page("/admin/community/settings/messaging", ["বার্তার সীমা", "Message limits"], Gauge, { tab: ["বার্তার সীমা", "Limits"] }),
        page("/admin/community/settings/video", ["ভিডিও সংরক্ষণ", "Video storage"], Archive, { tab: ["ভিডিও", "Video"] }),
      ]),
      ...link("community-audit", ["অডিট লগ", "Audit log"], [
        page("/admin/community/audit", ["কমিউনিটি অডিট লগ", "Community audit log"], History),
      ]),
    ],
    // COMMUNITY END
  },
  {
    id: "system", labelBn: "সিস্টেম", labelEn: "System", titleEn: "Settings, roles, launch health, audit and logs", icon: Settings, roles: PANEL_ROLES,

    children: [
      ...link("settings", ["সেটিংস", "Settings"], [
        page("/admin/settings", ["সেটিংস", "Settings"], Settings, { tab: ["সাধারণ", "General"] }),
        page("/admin/settings/roles", ["ভূমিকা", "Roles (read-only)"], UsersRound, { tab: ["ভূমিকা", "Roles"] }),
        page("/admin/settings/permissions", ["অনুমতি", "Permissions (read-only)"], ShieldCheck, { tab: ["অনুমতি", "Permissions"] }),
      ]),
      ...link("system-monitoring", ["মনিটরিং", "Monitoring"], [
        page("/admin/launch-ops", ["লঞ্চ অপারেশন", "Launch operations & health"], Rocket, { tab: ["লঞ্চ", "Launch"] }),
        page("/admin/audit", ["অডিট", "Audit hub"], History, { tab: ["অডিট", "Audit"], roles: ADMIN_ONLY }),
        page("/admin/dev-tools/otp-logs", ["(ডেভ) OTP লগ", "Dev OTP logs"], Bug, { tab: ["OTP লগ", "OTP"], roles: ADMIN_ONLY }),
      ]),
    ],
  },
];

export type AdminNavLinkEntry<T> = { id: string; labelBn: string; labelEn: string; items: T[] };

/** Collapses pages into their sidebar links, in order. A page without a `link` is a link of its own. */
export function groupNavLinks<T extends { href: string; labelBn: string; titleEn: string; link?: AdminNavLink }>(
  items: readonly T[],
): AdminNavLinkEntry<T>[] {
  const out = new Map<string, AdminNavLinkEntry<T>>();
  for (const item of items) {
    const id = item.link?.id ?? item.href;
    const entry = out.get(id);
    if (entry) entry.items.push(item);
    else out.set(id, { id, labelBn: item.link?.labelBn ?? item.labelBn, labelEn: item.link?.labelEn ?? item.titleEn, items: [item] });
  }
  return [...out.values()];
}

/**
 * The tabs for a page: every visible page behind the same sidebar link. Empty on detail and edit pages (they have a
 * breadcrumb back), when only one page is visible, and when the pages draw their own tabs.
 */
export function resolveAdminPageTabs(pathname: string, groups: readonly AdminNavGroup[]): AdminNavItem[] {
  const path = pathname.endsWith("/") && pathname !== "/" ? pathname.slice(0, -1) : pathname;
  const items = groups.flatMap((g) => g.children);
  const current = items.find((i) => i.href === path || (i.href.startsWith("/enterprise/") && path.startsWith(`${i.href}/`)));
  if (!current?.link || current.link.ownTabs) return [];
  const tabs = items.filter((i) => i.link?.id === current.link!.id);
  return tabs.length > 1 ? tabs : [];
}

/** Flattened nav items (legacy export); same routes as the grouped config. */
export const ADMIN_NAV_ITEMS: AdminNavItem[] = flattenAdminNavGroups(ADMIN_NAV_GROUPS);

/**
 * Portal type groups whose children carry a short label ("প্রতিষ্ঠান"). The dropdown supplies the type visually, but
 * the topbar title and the breadcrumb show the child alone, so those two places prepend the parent group label.
 */
export const PORTAL_TYPE_GROUP_IDS: readonly string[] = [
  "portals-medicine",
  "portals-semen",
];

/** The group a nav item belongs to — sidebar data is the single source of these labels. */
export function findAdminNavGroupForHref(href: string | null | undefined): AdminNavGroup | undefined {
  if (!href) return undefined;
  return ADMIN_NAV_GROUPS.find((g) => g.children.some((c) => c.href === href));
}

/** The parent label for a context-dependent item, or `null` when the item's own label stands alone. */
export function portalTypeGroupLabelFor(
  href: string | null | undefined,
  lang: "bn" | "en",
): string | null {
  const group = findAdminNavGroupForHref(href);
  if (!group || !PORTAL_TYPE_GROUP_IDS.includes(group.id)) return null;
  return lang === "en" ? group.labelEn : group.labelBn;
}

export function getSectionTitleFromPath(pathname: string, lang: "bn" | "en" = "bn"): string {
  const label = (i: AdminNavItem) => (lang === "en" ? i.titleEn : i.labelBn);
  const normalized =
    pathname.endsWith("/") && pathname !== "/" ? pathname.slice(0, -1) : pathname;
  if (normalized.startsWith("/enterprise")) {
    const sorted = [...ADMIN_NAV_ITEMS].sort((a, b) => b.href.length - a.href.length);
    for (const item of sorted) {
      if (!item.href.startsWith("/enterprise")) continue;
      if (normalized === item.href || normalized.startsWith(`${item.href}/`)) {
        return label(item);
      }
    }
    const tab = normalized.split("/").pop();
    const tabLabels: Record<string, string> = {
      pending: "অপেক্ষমাণ",
      "needs-correction": "সংশোধন",
      approved: "অনুমোদিত",
      published: "প্রকাশিত",
      archived: "আর্কাইভ",
    };
    if (tab && tabLabels[tab]) {
      return tabLabels[tab]!;
    }
    return "এন্টারপ্রাইজ";
  }
  const activeHref = resolveAdminActiveHref(normalized, ADMIN_NAV_ITEMS);
  if (activeHref) {
    const hit = ADMIN_NAV_ITEMS.find((i) => i.href === activeHref);
    if (hit) {
      // "প্রতিষ্ঠান" on its own says nothing; inside a type dropdown the parent row supplies the type, up here it does not.
      const parent = portalTypeGroupLabelFor(activeHref, lang);
      return parent ? `${parent} — ${label(hit)}` : label(hit);
    }
  }
  return label(ADMIN_NAV_ITEMS[0]);
}
