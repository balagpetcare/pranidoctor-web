import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Archive,
  Baby,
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
  FileText,
  Flag,
  FlaskConical,
  FolderKanban,
  Gauge,
  Gavel,
  Gift,
  GitBranch,
  Handshake,
  HeartPulse,
  History,
  Image,
  Inbox,
  KeyRound,
  Layers,
  ListTree,
  LayoutDashboard,
  Leaf,
  LineChart,
  Mail,
  LifeBuoy,
  Lock,
  MapPin,
  MapPinned,
  Megaphone,
  MessageSquare,
  MessageSquareWarning,
  MessagesSquare,
  Package,
  PackageOpen,
  PawPrint,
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
  /** Optional sub-heading inside the group: related items sit together under it (order of first appearance). */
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

/**
 * Primary admin navigation — Bangla labels on links, English section titles + tooltips.
 * Group order follows operational workflow; routes unchanged from the legacy flat list.
 */
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    id: "overview",
    labelEn: "Overview",
    labelBn: "ওভারভিউ",
    titleEn: "Overview — dashboard and summary",
    icon: LayoutDashboard,
    children: [
      {
        href: "/admin",
        labelBn: "ড্যাশবোর্ড",
        titleEn: "Dashboard",
        icon: LayoutDashboard,
      },
      {
        href: "/admin/analytics",
        labelBn: "অ্যানালিটিক্স",
        titleEn: "Analytics",
        icon: BarChart3,
      },
    ],
  },
  {
    id: "support-center",
    labelEn: "Support",
    labelBn: "সাপোর্ট",
    titleEn: "Support centre — tickets, cases and account help",
    icon: LifeBuoy,
    roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT],
    children: [
      { href: "/admin/support", labelBn: "সাপোর্ট ড্যাশবোর্ড", titleEn: "Support dashboard", icon: LifeBuoy },
      { href: "/admin/support/tickets", labelBn: "টিকেট", titleEn: "Tickets", icon: Ticket },
      { href: "/admin/support/cases", labelBn: "সব কেস", titleEn: "All cases", icon: FolderKanban },
      { href: "/admin/support/accounts", labelBn: "অ্যাকাউন্ট সহায়তা", titleEn: "Account help", icon: UserRound },
    ],
  },
  {
    id: "location-area",
    labelEn: "Location & Area Management",
    labelBn: "লোকেশন ও এরিয়া",
    titleEn: "Areas and Bangladesh location master",
    icon: MapPinned,
    children: [
      {
        href: "/admin/areas", section: "এরিয়া",
        labelBn: "এরিয়া",
        titleEn: "Areas",
        icon: MapPin,
      },
      {
        href: "/admin/locations", section: "এরিয়া",
        labelBn: "লোকেশন মাস্টার",
        titleEn: "BD location master (CSV / verify)",
        icon: MapPinned,
      },
    ],
  },
  {
    id: "medical-team",
    labelEn: "Medical Team",
    labelBn: "মেডিকেল টিম",
    titleEn: "Doctors and AI technicians",
    icon: Stethoscope,
    children: [
      {
        href: "/admin/partner-verifications", section: "যাচাই ও নীতি",
        labelBn: "ভেরিফিকেশন",
        titleEn: "Partner verification queue",
        icon: UserCheck,
      },
      {
        href: "/admin/service-policy", section: "যাচাই ও নীতি",
        labelBn: "সেবা ও পেমেন্ট নীতি",
        titleEn: "Service and payment policy",
        icon: FileCheck,
      },
      {
        href: "/admin/service-disputes", section: "যাচাই ও নীতি",
        labelBn: "সেবা যাচাই ও বিরোধ",
        titleEn: "Service verification and disputes",
        icon: Scale,
      },
      {
        href: "/admin/service-wallet", section: "যাচাই ও নীতি",
        labelBn: "ওয়ালেট ক্রেডিট",
        titleEn: "Wallet credit",
        icon: Coins,
      },
      {
        href: "/admin/partner-fees", section: "যাচাই ও নীতি",
        labelBn: "এআই ফি নীতি",
        titleEn: "AI fee policy",
        icon: Calculator,
      },
      {
        href: "/admin/doctors", section: "ডাক্তার ও টেকনিশিয়ান",
        labelBn: "ডাক্তার",
        titleEn: "Doctors",
        icon: Stethoscope,
      },
      {
        href: "/admin/ai-technicians", section: "ডাক্তার ও টেকনিশিয়ান",
        labelBn: "এআই টেকনিশিয়ান",
        titleEn: "AI Technicians",
        icon: Bot,
      },
    ],
  },
  {
    id: "free-zone",
    labelEn: "Free Zone",
    labelBn: "ফ্রি জোন",
    titleEn: "Free Zone — free consultations, comments, slots, points and rewards",
    icon: MessagesSquare,
    children: [
      { href: "/admin/free-zone", section: "প্রশ্ন ও মডারেশন", labelBn: "ওভারভিউ", titleEn: "Overview", icon: MessageSquare },
      { href: "/admin/free-zone/questions", section: "প্রশ্ন ও মডারেশন", labelBn: "ফ্রি প্রশ্ন", titleEn: "Free questions", icon: CircleHelp },
      { href: "/admin/free-zone/comments", section: "প্রশ্ন ও মডারেশন", labelBn: "রিপোর্টকৃত মন্তব্য", titleEn: "Reported comments", icon: MessageSquareWarning },
      { href: "/admin/free-zone/slots", section: "স্লট, পয়েন্ট ও পুরস্কার", labelBn: "স্লট ও বুকিং", titleEn: "Slots and bookings", icon: CalendarClock },
      { href: "/admin/free-zone/points", section: "স্লট, পয়েন্ট ও পুরস্কার", labelBn: "পয়েন্ট ও লিডারবোর্ড", titleEn: "Points and leaderboard", icon: Trophy },
      { href: "/admin/free-zone-rewards", section: "স্লট, পয়েন্ট ও পুরস্কার", labelBn: "পুরস্কার ও বিজয়ী", titleEn: "Rewards and winners", icon: Gift },
      { href: "/admin/free-zone-reviews", section: "প্রশ্ন ও মডারেশন", labelBn: "রিভিউ মডারেশন", titleEn: "Review moderation", icon: ShieldCheck },
      { href: "/admin/free-zone-policy", section: "নীতি", labelBn: "নীতি", titleEn: "Policy", icon: Gavel },
    ],
  },
  {
    id: "service-management",
    labelEn: "Service Management",
    labelBn: "সেবা ব্যবস্থাপনা",
    titleEn: "All provider services, catalog, approvals and reviews",
    icon: Briefcase,
    children: [
      {
        href: "/admin/services", section: "সেবার তালিকা",
        labelBn: "সব সেবা",
        titleEn: "All services",
        icon: Briefcase,
      },
      {
        href: "/admin/service-catalog", section: "সেবার তালিকা",
        labelBn: "সেবা ক্যাটালগ",
        titleEn: "Service catalog",
        icon: Tag,
      },
      {
        href: "/admin/service-approvals", section: "সেবার তালিকা",
        labelBn: "কাস্টম সেবা অনুমোদন",
        titleEn: "Custom service approvals",
        icon: FileCheck,
      },
      {
        href: "/admin/service-media", section: "অনুমোদন ও মান",
        labelBn: "সেবার বিবরণ ও ছবি অনুমোদন",
        titleEn: "Service edits and photos",
        icon: Image,
      },
      {
        href: "/admin/partner-media", section: "অনুমোদন ও মান",
        labelBn: "সেবাদাতার প্রোফাইল ছবি",
        titleEn: "Partner profile photos",
        icon: UserRound,
      },
      {
        href: "/admin/service-reviews", section: "অনুমোদন ও মান",
        labelBn: "সেবার রিভিউ",
        titleEn: "Service reviews",
        icon: Star,
      },
    ],
  },
  {
    id: "ai-technician-mgmt",
    labelEn: "AI Technician Operations",
    labelBn: "এআই অপারেশন",
    titleEn: "Applications, complaints, and enterprise review",
    icon: Bot,
    children: [
      {
        href: "/admin/ai-technicians/applications", section: "আবেদন ও অভিযোগ",
        labelBn: "এআই আবেদন",
        titleEn: "AI technician applications",
        icon: ClipboardList,
      },
      {
        href: "/admin/ai-technician-complaints", section: "আবেদন ও অভিযোগ",
        labelBn: "এআই অভিযোগ",
        titleEn: "AI technician complaints",
        icon: Flag,
      },
      {
        href: "/enterprise/services/review", section: "এন্টারপ্রাইজ",
        labelBn: "এন্টারপ্রাইজ সেবা পর্যালোচনা",
        titleEn: "Enterprise service instance review",
        icon: Building2,
        capability: "serviceInstance.view",
      },
    ],
  },
  {
    id: "ai-center",
    labelEn: "AI Center",
    labelBn: "এআই সেন্টার",
    titleEn: "AI Operating System — providers, routing, keys, marketplace, health",
    icon: Cpu,
    roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT],
    children: [
      {
        href: "/admin/ai-ops", section: "পরিচালনা",
        labelBn: "এআই সেন্টার",
        titleEn: "Dashboard",
        icon: Sparkles,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/operations", section: "পরিচালনা",
        labelBn: "অপারেশন",
        titleEn: "Operations",
        icon: Activity,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/providers", section: "মডেল ও প্রোভাইডার",
        labelBn: "প্রোভাইডার",
        titleEn: "Providers",
        icon: Plug,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/models", section: "মডেল ও প্রোভাইডার",
        labelBn: "মডেল",
        titleEn: "Models",
        icon: BrainCircuit,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/animal-vision", section: "বিশেষ এআই",
        labelBn: "প্রাণীর ওজন (ভিশন)",
        titleEn: "Animal weight vision",
        icon: Eye,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/routes", section: "পরিচালনা",
        labelBn: "রাউটিং",
        titleEn: "Routing",
        icon: GitBranch,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/api-keys", section: "মডেল ও প্রোভাইডার",
        labelBn: "API কী",
        titleEn: "API Keys",
        icon: KeyRound,
        capability: "ai.secrets.view",
      },
      {
        href: "/admin/ai-ops/prompts", section: "মডেল ও প্রোভাইডার",
        labelBn: "প্রম্পট",
        titleEn: "Prompts",
        icon: Terminal,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/analytics", section: "পর্যবেক্ষণ",
        labelBn: "অ্যানালিটিক্স",
        titleEn: "Analytics",
        icon: Gauge,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/marketplace", section: "মডেল ও প্রোভাইডার",
        labelBn: "মার্কেটপ্লেস",
        titleEn: "Marketplace",
        icon: Store,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/health", section: "পর্যবেক্ষণ",
        labelBn: "হেলথ",
        titleEn: "Health",
        icon: HeartPulse,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/logs", section: "পর্যবেক্ষণ",
        labelBn: "লগ",
        titleEn: "Logs",
        icon: ScrollText,
        capability: "ai.view",
      },
      {
        href: "/admin/ai-ops/feed-intelligence", section: "বিশেষ এআই",
        labelBn: "ফিড ইন্টেলিজেন্স",
        titleEn: "Feed Intelligence — VKL ingredients & toxic alerts",
        icon: FlaskConical,
        capability: "ai.feed.view",
      },
      {
        href: "/admin/ai-ops/readiness", section: "পর্যবেক্ষণ",
        labelBn: "রেডিনেস",
        titleEn: "Readiness",
        icon: ClipboardCheck,
        capability: "ai.manage",
        roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN],
      },
      {
        href: "/admin/ai-ops/settings", section: "পরিচালনা",
        labelBn: "সেটিংস",
        titleEn: "Settings",
        icon: Settings,
        capability: "ai.manage",
      },
    ],
  },
  {
    id: "feed-ecosystem",
    labelEn: "Feed & Livestock Ecosystem",
    labelBn: "খাদ্য ও পশু",
    titleEn: "Phase 4 feed master, vendors, analytics",
    icon: Wheat,
    children: [
      {
        href: "/admin/feed-ecosystem", section: "ইকোসিস্টেম",
        labelBn: "ইকোসিস্টেম সারাংশ",
        titleEn: "Feed ecosystem hub",
        icon: Wheat,
      },
      {
        href: "/admin/feed-ecosystem/items", section: "ইকোসিস্টেম",
        labelBn: "খাদ্য আইটেম",
        titleEn: "Phase 4 feed items",
        icon: Leaf,
      },
      {
        href: "/admin/feed-ecosystem/vendors", section: "ইকোসিস্টেম",
        labelBn: "ভেন্ডর",
        titleEn: "Feed vendors",
        icon: Handshake,
      },
      {
        href: "/admin/feed-ecosystem/analytics", section: "ইকোসিস্টেম",
        labelBn: "খাদ্য অ্যানালিটিক্স",
        titleEn: "Feed analytics",
        icon: TrendingUp,
      },
      {
        href: "/admin/feed-ecosystem/moderation", section: "অনুমোদন ও পুরোনো",
        labelBn: "অনুমোদন",
        titleEn: "Approval queue",
        icon: ShieldCheck,
      },
      {
        href: "/admin/feed-catalog", section: "অনুমোদন ও পুরোনো",
        labelBn: "লেগাসি ক্যাটালগ",
        titleEn: "Legacy feed catalog",
        icon: Archive,
      },
    ],
  },
  {
    id: "semen-breeding",
    labelEn: "Semen / Breeding Management",
    labelBn: "সিমেন ও ব্রিডিং",
    titleEn: "Semen providers, breeds, and service templates",
    icon: Dna,
    children: [
      {
        href: "/admin/semen-providers", section: "সিমেন",
        labelBn: "সিমেন প্রদানকারী",
        titleEn: "Semen providers (master)",
        icon: Dna,
      },
      {
        href: "/admin/livestock-breeds", section: "জাত",
        labelBn: "পশুর জাত",
        titleEn: "Livestock breeds (master)",
        icon: Beef,
      },
      {
        href: "/admin/animal-catalog", section: "জাত",
        labelBn: "প্রাণীর জাতের ছবি",
        titleEn: "Animal breed photos",
        icon: Image,
      },
      {
        href: "/admin/semen-service-templates", section: "সিমেন",
        labelBn: "সিমেন টেমপ্লেট",
        titleEn: "Semen service templates",
        icon: FileText,
      },
    ],
  },
  {
    id: "farm-setup",
    labelEn: "Farm Setup",
    labelBn: "খামার সেটআপ",
    titleEn: "Farm types and sub types",
    icon: Tractor,
    children: [
      {
        href: "/admin/farm-setup",
        labelBn: "খামারের ধরন",
        titleEn: "Farm types (master)",
        icon: Tractor,
      },
    ],
  },
  {
    id: "customer-animal",
    labelEn: "Customer & Animal Records",
    labelBn: "গ্রাহক ও প্রাণী",
    titleEn: "Customers and animal profiles",
    icon: Users,
    children: [
      {
        href: "/admin/customers", section: "গ্রাহক",
        labelBn: "ইউজার / কাস্টমার",
        titleEn: "Users / Customers",
        icon: Users,
      },
      {
        href: "/admin/animals", section: "প্রাণী",
        labelBn: "প্রাণীর প্রোফাইল",
        titleEn: "Animal profiles",
        icon: PawPrint,
      },
      { href: "/admin/animal-weight", section: "প্রাণী", labelBn: "প্রাণীর ওজন সেটিং", titleEn: "Animal weight settings", icon: Weight },
    ],
  },
  {
    id: "service-treatment",
    labelEn: "Service & Treatment",
    labelBn: "সেবা ও চিকিৎসা",
    titleEn: "Service requests, treatment records, prescriptions",
    icon: HeartPulse,
    children: [
      {
        href: "/admin/service-requests", section: "অনুরোধ ও কেস",
        labelBn: "সার্ভিস রিকোয়েস্ট",
        titleEn: "Service requests",
        icon: Ticket,
      },
      {
        href: "/admin/cases", section: "অনুরোধ ও কেস",
        labelBn: "কেস",
        titleEn: "Cases (service requests)",
        icon: FolderKanban,
      },
      {
        href: "/admin/appointments", section: "অনুরোধ ও কেস",
        labelBn: "অ্যাপয়েন্টমেন্ট",
        titleEn: "Appointments (service requests)",
        icon: CalendarDays,
      },
      {
        href: "/admin/reports", section: "চিকিৎসা রেকর্ড",
        labelBn: "চিকিৎসা রেকর্ড",
        titleEn: "Treatment records",
        icon: FileText,
      },
      {
        href: "/admin/prescriptions", section: "চিকিৎসা রেকর্ড",
        labelBn: "প্রেসক্রিপশন",
        titleEn: "Prescriptions",
        icon: Pill,
      },
      {
        href: "/admin/telemed-question-bank", section: "চিকিৎসা রেকর্ড",
        labelBn: "প্রশ্নভাণ্ডার",
        titleEn: "Telemedicine question bank",
        icon: FileText,
      },
    ],
  },
  {
    id: "finance",
    labelEn: "Finance",
    labelBn: "আর্থিক",
    titleEn: "Billing",
    icon: Wallet,
    children: [
      {
        href: "/admin/billing",
        labelBn: "বিলিং",
        titleEn: "Billing",
        icon: Receipt,
      },
    ],
  },
  {
    id: "content-comms",
    labelEn: "Content & Communication",
    labelBn: "কন্টেন্ট ও যোগাযোগ",
    titleEn: "Knowledge Hub and notifications",
    icon: Megaphone,
    children: [
      {
        href: "/admin/knowledge-hub",
        labelBn: "নলেজ হাব",
        titleEn: "Knowledge Hub",
        icon: BookOpen,
      },
      {
        href: "/admin/notifications",
        labelBn: "নোটিফিকেশন ও SMS",
        titleEn: "Notifications & SMS",
        icon: Bell,
      },
    ],
  },
  {
    id: "external-portals",
    labelEn: "External Portals",
    labelBn: "বাইরের পোর্টাল",
    titleEn: "Portal administration and monitoring",
    icon: Building2,
    children: [
      { href: "/admin/portal-overview", section: "ওভারভিউ", labelBn: "পোর্টাল ওভারভিউ", titleEn: "Portal overview", icon: LayoutDashboard, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/portal-users", section: "সদস্য ব্যবস্থাপনা", labelBn: "পোর্টাল ব্যবহারকারী", titleEn: "Portal users", icon: Users, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/portal-invitations", section: "সদস্য ব্যবস্থাপনা", labelBn: "আমন্ত্রণ", titleEn: "Invitations", icon: Mail, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/data-grants", section: "অ্যাক্সেস", labelBn: "ডেটা গ্রান্ট", titleEn: "Data grants", icon: KeyRound, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/portal-review-queues", section: "তদারকি", labelBn: "রিভিউ কিউ", titleEn: "Review queues", icon: ClipboardList, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/council-cases", section: "তদারকি", labelBn: "কাউন্সিল কেস", titleEn: "Council cases", icon: Gavel, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/medicine/quality-reports", section: "তদারকি", labelBn: "মান প্রতিবেদন", titleEn: "Quality reports", icon: FileCheck, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/portal-tickets", section: "সহায়তা", labelBn: "পোর্টাল টিকেট", titleEn: "Portal tickets", icon: Ticket, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN, USER_ROLE.SUPPORT] },
      { href: "/admin/portal-sessions", section: "নিরাপত্তা", labelBn: "সক্রিয় সেশন", titleEn: "Active sessions", icon: Activity, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/organizations", section: "প্রতিষ্ঠান", labelBn: "প্রতিষ্ঠান ও সদস্য", titleEn: "Organizations and members", icon: Building2, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/unmatched-terms", section: "তথ্য", labelBn: "অমিল ওষুধ/রোগ", titleEn: "Unmatched medicine & disease terms", icon: ListTree, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/semen-batches", section: "সিমেন", labelBn: "সিমেন ব্যাচ যাচাই", titleEn: "Semen batch verification", icon: Dna, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },
      { href: "/admin/portal-mail-outbox", section: "নিরাপত্তা ও অডিট", labelBn: "ডেভ মেইল আউটবক্স", titleEn: "Development mail outbox", icon: Mail, roles: [USER_ROLE.SUPER_ADMIN] },
      { href: "/admin/portal-audit", section: "নিরাপত্তা ও অডিট", labelBn: "পোর্টাল অডিট", titleEn: "Portal & admin audit", icon: FileText, roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN] },

    ],
  },
  {
    id: "developer-tools",
    labelEn: "Developer Tools",
    labelBn: "ডেভেলপার টুলস",
    titleEn: "Development and diagnostics",
    icon: Terminal,
    children: [
      {
        href: "/admin/dev-tools/otp-logs", section: "ডেভেলপার",
        labelBn: "(ডেভ) OTP লগ",
        titleEn: "Dev OTP logs",
        icon: Bug,
        roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN],
      },
      {
        href: "/admin/contact-violations", section: "নিরাপত্তা ও অডিট",
        labelBn: "কন্ট্যাক্ট ভায়োলেশন",
        titleEn: "Contact guard violations",
        icon: ShieldAlert,
        roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN],
      },
      {
        href: "/admin/audit", section: "নিরাপত্তা ও অডিট",
        labelBn: "অডিট",
        titleEn: "Audit hub",
        icon: History,
        roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN],
      },
    ],
  },
  {
    id: "system",
    labelEn: "System",
    labelBn: "সিস্টেম",
    titleEn: "Admin settings and configuration",
    icon: Settings,
    children: [
      {
        href: "/admin/service-categories", section: "কনফিগারেশন",
        labelBn: "সার্ভিস ক্যাটাগরি",
        titleEn: "Service categories (master)",
        icon: ListTree,
      },
      {
        href: "/admin/launch-ops", section: "কনফিগারেশন",
        labelBn: "লঞ্চ অপারেশন",
        titleEn: "Launch operations & health",
        icon: Rocket,
      },
      {
        href: "/admin/settings", section: "সেটিংস ও অনুমতি",
        labelBn: "সেটিংস",
        titleEn: "Settings",
        icon: Settings,
      },
      {
        href: "/admin/settings/roles", section: "সেটিংস ও অনুমতি",
        labelBn: "ভূমিকা",
        titleEn: "Roles (read-only)",
        icon: UsersRound,
      },
      {
        href: "/admin/settings/permissions", section: "সেটিংস ও অনুমতি",
        labelBn: "অনুমতি",
        titleEn: "Permissions (read-only)",
        icon: ShieldCheck,
      },
    ],
  },
  {
    id: "engine-vaccination",
    labelEn: "Vaccination",
    labelBn: "ভ্যাকসিনেশন",
    titleEn: "Dedicated engine — vaccination",
    icon: Syringe,
    children: [
      { href: "/admin/vaccination", section: "সময়সূচি ও ক্যাটালগ", labelBn: "ওভারভিউ ও অগ্রগতি", titleEn: "Overview and progress", icon: LayoutDashboard },
      { href: "/admin/vaccination/catalog", section: "সময়সূচি ও ক্যাটালগ", labelBn: "গ্রুপ ও রোগ", titleEn: "Groups and diseases", icon: ListTree },
      { href: "/admin/vaccination/rules", section: "সময়সূচি ও ক্যাটালগ", labelBn: "সময়সূচি রুল", titleEn: "Schedule rules", icon: CalendarClock },
      { href: "/admin/vaccination/weekly", section: "তদারকি", labelBn: "এই সপ্তাহের টিকা", titleEn: "This week's vaccinations", icon: CalendarDays },
      { href: "/admin/vaccination/plans", section: "তদারকি", labelBn: "ডাক্তারের নজরে", titleEn: "Plans needing a vet", icon: ClipboardList },
      { href: "/admin/vaccination/products", section: "প্রোডাক্ট", labelBn: "প্রোডাক্ট ও স্পন্সর", titleEn: "Products and sponsorship", icon: Syringe },
      { href: "/admin/vaccination/co-admin", section: "সময়সূচি ও ক্যাটালগ", labelBn: "একসাথে দেওয়ার নিয়ম", titleEn: "Co-administration rules", icon: Combine },
    ],
  },
  {
    id: "engine-deworming",
    labelEn: "Deworming",
    labelBn: "কৃমিনাশক",
    titleEn: "Dedicated engine — deworming",
    icon: Pill,
    children: [
      { href: "/admin/deworming", section: "সময়সূচি ও ক্যাটালগ", labelBn: "ওভারভিউ ও অগ্রগতি", titleEn: "Overview and progress", icon: LayoutDashboard },
      { href: "/admin/deworming/catalog", section: "সময়সূচি ও ক্যাটালগ", labelBn: "টার্গেট ও গ্রুপ", titleEn: "Targets and groups", icon: Target },
      { href: "/admin/deworming/rules", section: "সময়সূচি ও ক্যাটালগ", labelBn: "সময়সূচি রুল", titleEn: "Schedule rules", icon: CalendarClock },
      { href: "/admin/deworming/products", section: "প্রোডাক্ট", labelBn: "প্রোডাক্ট ও withdrawal", titleEn: "Products and withdrawal", icon: Pill },
      { href: "/admin/deworming/verification", section: "প্রোডাক্ট", labelBn: "ভেরিফিকেশন সেন্টার", titleEn: "Verification center", icon: ClipboardCheck },
      { href: "/admin/deworming/sponsorship", section: "প্রোডাক্ট", labelBn: "ব্র্যান্ড অগ্রাধিকার", titleEn: "Brand priority", icon: Tag },
      { href: "/admin/care-plan/new-animal-policy", section: "নতুন প্রাণীর নিয়ম", labelBn: "নতুন প্রাণীর কৃমি-টিকা ক্রম", titleEn: "New animal: deworm first, vaccine after", icon: Baby },
    ],
  },
  {
    id: "engine-feed",
    labelEn: "Feed formulation",
    labelBn: "ফিড ফর্মুলেশন",
    titleEn: "Dedicated engine — feed formulation",
    icon: FlaskConical,
    children: [
      { href: "/admin/feed-engine/requirement-sets", section: "চাহিদা ও মান", labelBn: "চাহিদা সহগ-সেট", titleEn: "Requirement coefficient sets", icon: Calculator },
      { href: "/admin/feed-engine/nutrient-standards", section: "চাহিদা ও মান", labelBn: "পুষ্টির আদর্শ মান", titleEn: "Nutrient standards (min / ideal / max)", icon: Percent },
      { href: "/admin/feed-engine/ration-lock", section: "চাহিদা ও মান", labelBn: "রেশন বন্ধ খোলা (বিশেষজ্ঞ)", titleEn: "Ration lock release", icon: Lock },
      { href: "/admin/feed-engine/oversight", section: "রেশন তদারকি", labelBn: "রেশন তদারকি কেন্দ্র", titleEn: "Ration oversight center", icon: Lock },
      { href: "/admin/feed-engine/oversight/rations", section: "রেশন তদারকি", labelBn: "সব রেশন (সার্চ ও ইতিহাস)", titleEn: "All rations — search & history", icon: Lock },
      { href: "/admin/feed-engine/oversight/log", section: "রেশন তদারকি", labelBn: "তদারকি অডিট লগ", titleEn: "Oversight audit log", icon: FileText },
      { href: "/admin/feed-engine/ingredients", section: "খাদ্য উপাদান", labelBn: "খাদ্য উপাদান ও সীমা", titleEn: "Feed ingredients & limits", icon: Wheat },
      { href: "/admin/feed-engine/prices", section: "দাম", labelBn: "মূল দাম তালিকা", titleEn: "Main price table", icon: Coins },
      { href: "/admin/feed-engine/price-requests", section: "দাম", labelBn: "দাম প্রস্তাব অনুমোদন", titleEn: "Price proposals", icon: Inbox },
      { href: "/admin/feed-engine/price-audit", section: "দাম", labelBn: "দাম পরিবর্তনের লগ", titleEn: "Price audit log", icon: FileText },
    ],
  },
  {
    id: "pd-products",
    labelEn: "Prani Doctor products",
    labelBn: "প্রাণী ডাক্তার পণ্য",
    titleEn: "Prani Doctor own products (feed additives)",
    icon: Package,
    children: [
      { href: "/admin/pd-products", section: "পণ্য", labelBn: "পণ্য তালিকা ও বিস্তারিত", titleEn: "Products, recipes and farmer guides", icon: Layers },
      { href: "/admin/pd-products/audit", section: "লগ", labelBn: "পরিবর্তনের লগ", titleEn: "Change log", icon: FileText },
    ],
  },
  {
    id: "engine-qurbani",
    labelEn: "Qurbani project",
    labelBn: "কোরবানি প্রকল্প",
    titleEn: "Qurbani fattening project",
    icon: Beef,
    children: [
      { href: "/admin/feed-engine/qurbani", section: "প্রকল্প", labelBn: "প্রকল্প ও মাংস", titleEn: "Project and meat", icon: Beef },
      { href: "/admin/feed-engine/qurbani/growth", section: "প্রকল্প", labelBn: "ওজন বৃদ্ধি (জাত অনুযায়ী)", titleEn: "Weight gain by breed", icon: LineChart },
      { href: "/admin/feed-engine/qurbani/packages/high", section: "প্যাকেজ", labelBn: "উচ্চ প্যাকেজ", titleEn: "High package", icon: Package },
      { href: "/admin/feed-engine/qurbani/packages/medium", section: "প্যাকেজ", labelBn: "মধ্যম প্যাকেজ", titleEn: "Medium package", icon: PackageOpen },
      { href: "/admin/feed-engine/qurbani/packages/low", section: "প্যাকেজ", labelBn: "নিম্ন প্যাকেজ", titleEn: "Low package", icon: Box },
    ],
  },
];

/** Flattened nav items (legacy export); same routes and order as the grouped config. */
export const ADMIN_NAV_ITEMS: AdminNavItem[] = flattenAdminNavGroups(ADMIN_NAV_GROUPS);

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
    if (hit) return label(hit);
  }
  return label(ADMIN_NAV_ITEMS[0]);
}
