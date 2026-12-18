import { describe, expect, it } from "vitest";
import { Cpu } from "lucide-react";

import { ADMIN_NAV_GROUPS } from "./admin-nav";
import { getAdminNavSectionsForSidebar } from "./admin-nav-sections";

describe("admin-nav-sections", () => {
  it("includes AI Center in sidebar sections", () => {
    const aiCenterGroup = ADMIN_NAV_GROUPS.find((g) => g.id === "ai-center");
    expect(aiCenterGroup).toBeDefined();

    const sections = getAdminNavSectionsForSidebar(ADMIN_NAV_GROUPS);
    const aiCenterSection = sections.find((s) => s.id === "sec-ai-center");

    expect(aiCenterSection).toBeDefined();
    expect(aiCenterSection?.titleBn).toBe("এআই সেন্টার");
    expect(aiCenterSection?.groups).toHaveLength(1);
    expect(aiCenterSection?.groups[0]?.id).toBe("ai-center");
    expect(aiCenterSection?.groups[0]?.labelEn).toBe("AI Center");
    expect(aiCenterSection?.groups[0]?.icon).toBe(Cpu);
    expect(aiCenterSection?.groups[0]?.children.length).toBeGreaterThanOrEqual(11);
  });

  it("groups partner operations while keeping AI Center separate", () => {
    const sections = getAdminNavSectionsForSidebar(ADMIN_NAV_GROUPS);
    const partnerSection = sections.find((s) => s.id === "sec-partners");
    const aiCenterSection = sections.find((s) => s.id === "sec-ai-center");

    expect(partnerSection?.groups.map((g) => g.id)).toEqual([
      "medical-team", "ai-technician-mgmt", "health-worker-mgmt", "service-management",
    ]);
    const groups = partnerSection!.groups;
    expect(groups[0]?.children.map(c => c.href)).toContain("/admin/doctors/inbox");
    expect(groups[1]?.children.map(c => c.href)).toContain("/admin/ai-technicians/verification");
    expect(groups[2]?.children.map(c => c.href)).toContain("/admin/health-workers");
    expect(aiCenterSection?.groups.map((g) => g.id)).toEqual(["ai-center"]);
    expect(partnerSection?.id).not.toBe(aiCenterSection?.id);
  });

  it("keeps related items inside their own group", () => {
    const where = (href: string) => ADMIN_NAV_GROUPS.find((g) => g.children.some((c) => c.href === href))?.id;
    expect(where("/admin/care-plan/new-animal-policy")).toBe("engine-deworming");
    expect(where("/admin/animal-weight")).toBe("customer-animal");
    expect(where("/admin/feed-engine/nutrient-standards")).toBe("engine-feed");
  });

  it("has no duplicate links and no group mixes unrelated engines", () => {
    const hrefs = ADMIN_NAV_GROUPS.flatMap((g) => g.children.map((c) => c.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    const feed = ADMIN_NAV_GROUPS.find((g) => g.id === "engine-feed")!;
    expect(feed.children.every((c) => c.href.startsWith("/admin/feed-engine/"))).toBe(true);
  });
});
