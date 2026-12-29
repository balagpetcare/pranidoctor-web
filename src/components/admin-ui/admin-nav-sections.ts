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
 * Section headers in the sidebar and the order of the groups under them.
 * A group whose id is not listed here does not render at all.
 */
const SECTION_SPECS: readonly { id: string; titleBn: string; titleKey: AdminMessageKey; groupIds: readonly string[] }[] = [
  { id: "sec-home", titleBn: "হোম", titleKey: "sec.dash", groupIds: ["overview", "analytics"] },
  { id: "sec-operations", titleBn: "দৈনিক কাজ", titleKey: "sec.operations", groupIds: ["service-treatment", "customer-animal", "support-center", "finance"] },
  { id: "sec-partners", titleBn: "পার্টনার ও সেবা", titleKey: "sec.partners", groupIds: ["partner-team", "service-management", "free-zone"] },
  { id: "sec-community", titleBn: "কমিউনিটি", titleKey: "sec.community", groupIds: ["community"] },
  { id: "sec-care", titleBn: "প্রাণীর যত্ন", titleKey: "sec.care", groupIds: ["engine-vaccination", "engine-deworming", "engine-feed", "engine-qurbani"] },
  { id: "sec-products", titleBn: "পণ্য ও প্রতিষ্ঠান", titleKey: "sec.products", groupIds: ["shop", "portals-medicine", "portals-semen", "portals-authorities", "portals-admin", "haat"] },
  { id: "sec-books", titleBn: "বইঘর", titleKey: "sec.books", groupIds: ["books"] },
  { id: "sec-system", titleBn: "সিস্টেম", titleKey: "sec.sys", groupIds: ["ai-center", "content-comms", "setup", "system"] },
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
