import { describe, expect, it } from "vitest";

import { ADMIN_NAV_GROUPS, groupNavLinks } from "./admin-nav";
import { buildAdminBreadcrumbs } from "./admin-breadcrumbs";

const links = (id: string) =>
  groupNavLinks(ADMIN_NAV_GROUPS.find((g) => g.id === id)!.children).map((l) => [l.labelEn, l.items.map((i) => i.href)]);

describe("organisation menus", () => {
  it("nests the review pages and unmatched terms under medicine", () => {
    expect(links("portals-medicine")).toEqual([
      ["Companies", ["/admin/organizations/type/medicine-company"]],
      ["Review", ["/admin/medicine/verification", "/admin/medicine/quality-reports", "/admin/unmatched-terms"]],
    ]);
  });

  it("keeps semen companies, bulls and breeds in one menu", () => {
    expect(links("portals-semen")).toEqual([
      ["Companies", ["/admin/organizations/type/semen-company", "/admin/semen-portal", "/admin/semen-providers"]],
      ["Bulls", ["/admin/semen-bulls", "/admin/semen-batches", "/admin/semen-service-templates"]],
      ["Breeds", ["/admin/livestock-breeds", "/admin/animal-catalog"]],
    ]);
  });

  it("has exactly one portal-admin entry and no per-type copies", () => {
    const all = ADMIN_NAV_GROUPS.flatMap((g) => g.children.map((c) => c.href));
    expect(all.filter((h) => h.startsWith("/admin/portal-admins"))).toEqual(["/admin/portal-admins"]);
    expect(all).not.toContain("/admin/portal-users");
  });
});

describe("breadcrumbs keep the type that the child label drops", () => {
  it.each([
    ["/admin/organizations/type/medicine-company", ["ওষুধ", "প্রতিষ্ঠান"]],
    ["/admin/organizations/type/semen-company", ["ব্রিডিং", "প্রতিষ্ঠান"]],
    ["/admin/organizations/type/regulator", ["ড্যাশবোর্ড", "ভেটেরিনারি কাউন্সিল"]],
  ])("%s", (pathname, expected) => {
    expect(buildAdminBreadcrumbs(pathname).map((c) => c.label).slice(-2)).toEqual(expected);
  });

  it("translates both the group and the child in English", () => {
    const labels = buildAdminBreadcrumbs("/admin/organizations/type/medicine-company", "en").map((c) => c.label);
    expect(labels.slice(-2)).toEqual(["Medicine", "Organisations"]);
  });
});
