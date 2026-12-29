import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { ADMIN_NAV_GROUPS, groupNavLinks, resolveAdminPageTabs } from "./admin-nav";
import { getAdminNavSectionsForSidebar } from "./admin-nav-sections";

const sections = getAdminNavSectionsForSidebar(ADMIN_NAV_GROUPS);
const groupOf = (href: string) => ADMIN_NAV_GROUPS.find((g) => g.children.some((c) => c.href === href))?.id;
const linkOf = (href: string) => ADMIN_NAV_GROUPS.flatMap((g) => g.children).find((c) => c.href === href)?.link?.id;
const tabsOf = (href: string) => resolveAdminPageTabs(href, ADMIN_NAV_GROUPS).map((t) => t.href);

describe("admin sidebar structure", () => {
  it("has the seven approved sections, in order", () => {
    expect(sections.map((s) => [s.id, s.groups.map((g) => g.labelEn)])).toEqual([
      ["sec-home", ["Dashboard", "Analytics"]],
      ["sec-operations", ["Bookings", "Customers", "Support", "Finance"]],
      ["sec-partners", ["Partners", "Services", "Free Zone"]],
      ["sec-community", ["Community"]],
      ["sec-care", ["Vaccines", "Deworming", "Feed", "Qurbani"]],
      ["sec-products", ["Shop", "Medicine", "Breeding", "Authorities", "Portal Access", "Haat"]],
      ["sec-books", ["Book library"]],
      ["sec-system", ["AI Center", "Content", "Setup", "System"]],
    ]);
  });

  it("renders every group: one that no section names silently disappears", () => {
    const shown = sections.flatMap((s) => s.groups.map((g) => g.id)).sort();
    expect(shown).toEqual(ADMIN_NAV_GROUPS.map((g) => g.id).sort());
  });

  it("has unique page addresses, and a link never spans two groups", () => {
    const hrefs = ADMIN_NAV_GROUPS.flatMap((g) => g.children.map((c) => c.href));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    const linkIds = ADMIN_NAV_GROUPS.flatMap((g) => groupNavLinks(g.children).map((l) => l.id));
    expect(new Set(linkIds).size).toBe(linkIds.length);
  });

  it("keeps the sidebar at 73 links", () => {
    expect(ADMIN_NAV_GROUPS.flatMap((g) => groupNavLinks(g.children))).toHaveLength(73);
  });

  it("gives the community its own section: one dropdown, a link per job, and tabs inside the jobs that have several pages", () => {
    const community = ADMIN_NAV_GROUPS.find((g) => g.id === "community")!;
    expect(sections.find((s) => s.id === "sec-community")?.groups).toEqual([community]);
    expect(groupNavLinks(community.children).map((l) => l.id)).toEqual([
      "community-overview", "community-content", "community-home", "community-courses", "community-messages", "community-members", "community-control", "community-audit",
    ]);
    expect(tabsOf("/admin/community/courses/all")).toEqual(["/admin/community/courses", "/admin/community/courses/all", "/admin/community/orders"]);
    expect(tabsOf("/admin/community/settings/video")).toEqual([
      "/admin/community/settings", "/admin/community/settings/revenue", "/admin/community/settings/messaging", "/admin/community/settings/video",
    ]);
    expect(tabsOf("/admin/community/members")).toEqual([]);
    expect(linkOf("/admin/community/audit")).toBe("community-audit");
  });

  it("keeps related pages behind the same link", () => {
    expect(groupOf("/admin/care-plan/new-animal-policy")).toBe("engine-deworming");
    expect(linkOf("/admin/animal-weight")).toBe(linkOf("/admin/animals"));
    expect(linkOf("/admin/contact-violations")).toBe(linkOf("/admin/service-disputes"));
    expect(groupOf("/admin/service-categories")).toBe("setup");
  });

  it("points every entry at a real page", () => {
    const app = path.join(process.cwd(), "src", "app");
    for (const { href } of ADMIN_NAV_GROUPS.flatMap((g) => g.children)) {
      const [root, ...rest] = href.slice(1).split("/");
      const segments = href.startsWith("/admin/organizations/type/") ? ["organizations", "type", "[type]"] : rest;
      const file = path.join(app, root!, "(dashboard)", ...segments, "page.tsx");
      expect(fs.existsSync(file), href).toBe(true);
    }
  });
});

describe("page tabs", () => {
  it("lists the pages behind the current link", () => {
    expect(tabsOf("/admin/doctors")).toEqual(["/admin/doctors/inbox", "/admin/doctors", "/admin/doctors/activity"]);
    expect(tabsOf("/enterprise/services/review/pending")).toContain("/admin/service-approvals");
  });

  it("stays off detail pages, single pages and pages with their own tabs", () => {
    expect(tabsOf("/admin/doctors/abc12345")).toEqual([]);
    expect(tabsOf("/admin/service-requests")).toEqual([]);
    expect(tabsOf("/admin/feed-ecosystem/items")).toEqual([]);
  });
});
