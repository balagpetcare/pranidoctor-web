import type { AdminMessageKey } from "@/lib/admin-i18n/messages";

import type { AdminNavGroup } from "./admin-nav";

export type AdminNavSectionModel = Readonly<{
  id: string;
  titleBn: string;
  /** Translation key of the heading (see lib/admin-i18n/messages). */
  titleKey: AdminMessageKey;
  groups: AdminNavGroup[];
}>;

/**
 * Enterprise IA: visual section headers in the sidebar. Routes and groups are
 * unchanged — this only controls grouping order and Bengali section labels.
 */
const SECTION_SPECS: readonly { id: string; titleBn: string; titleKey: AdminMessageKey; groupIds: readonly string[] }[] = [
  { id: "sec-dash", titleBn: "ড্যাশবোর্ড", titleKey: "sec.dash", groupIds: ["overview"] },
  // Future engines (nutrition, feed formulation…) get their own group id here.
  { id: "sec-engines", titleBn: "ডেডিকেটেড ইঞ্জিন", titleKey: "sec.engines", groupIds: ["engine-vaccination", "engine-deworming", "engine-qurbani", "engine-feed"] },
  { id: "sec-pd-products", titleBn: "নিজস্ব পণ্য", titleKey: "sec.pdProducts", groupIds: ["pd-products"] },
  { id: "sec-loc", titleBn: "লোকেশন ও খামার", titleKey: "sec.loc", groupIds: ["location-area", "farm-setup"] },
  { id: "sec-med", titleBn: "মেডিকেল টিম", titleKey: "sec.med", groupIds: ["medical-team"] },
  { id: "sec-free-zone", titleBn: "ফ্রি জোন", titleKey: "sec.freeZone", groupIds: ["free-zone"] },
  { id: "sec-services", titleBn: "সেবা ব্যবস্থাপনা", titleKey: "sec.services", groupIds: ["service-management"] },
  { id: "sec-ai", titleBn: "এআই অপারেশন", titleKey: "sec.ai", groupIds: ["ai-technician-mgmt"] },
  { id: "sec-ai-center", titleBn: "এআই সেন্টার", titleKey: "sec.aiCenter", groupIds: ["ai-center"] },
  { id: "sec-semen", titleBn: "সিমেন ও ব্রিডিং ব্যবস্থাপনা", titleKey: "sec.semen", groupIds: ["semen-breeding"] },
  { id: "sec-feed", titleBn: "খাদ্য ও পশু ইকোসিস্টেম", titleKey: "sec.feed", groupIds: ["feed-ecosystem"] },
  { id: "sec-cust", titleBn: "গ্রাহক ও প্রাণীর রেকর্ড", titleKey: "sec.cust", groupIds: ["customer-animal"] },
  { id: "sec-svc", titleBn: "সেবা, চিকিৎসা ও আর্থিক", titleKey: "sec.svc", groupIds: ["service-treatment", "finance"] },
  { id: "sec-content", titleBn: "কন্টেন্ট ও যোগাযোগ", titleKey: "sec.content", groupIds: ["content-comms"] },
  { id: "sec-sys", titleBn: "সিস্টেম ও ডেভেলপার", titleKey: "sec.sys", groupIds: ["developer-tools", "system"] },
];

export function getAdminNavSectionsForSidebar(groups: AdminNavGroup[]): AdminNavSectionModel[] {
  const byId = new Map(groups.map((g) => [g.id, g]));
  return SECTION_SPECS.map((spec) => ({
    id: spec.id,
    titleBn: spec.titleBn,
    titleKey: spec.titleKey,
    groups: spec.groupIds.map((id) => byId.get(id)).filter((g): g is AdminNavGroup => Boolean(g)),
  })).filter((s) => s.groups.length > 0);
}

export function flattenSectionOrderedNavItems(sections: AdminNavSectionModel[]) {
  return sections.flatMap((s) => s.groups.flatMap((g) => g.children));
}
