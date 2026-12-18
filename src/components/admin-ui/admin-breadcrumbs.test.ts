import { describe, expect, it } from "vitest";

import { buildAdminBreadcrumbs } from "./admin-breadcrumbs";

describe("buildAdminBreadcrumbs", () => {
  it("returns dashboard only for /admin", () => {
    expect(buildAdminBreadcrumbs("/admin")).toEqual([{ href: "/admin", label: "ড্যাশবোর্ড" }]);
  });

  it("builds doctors edit trail", () => {
    const crumbs = buildAdminBreadcrumbs("/admin/doctors/abc123/edit");
    expect(crumbs[0]?.label).toBe("ড্যাশবোর্ড");
    expect(crumbs.some((c) => c.label === "ডাক্তার তালিকা")).toBe(true);
    expect(crumbs.at(-1)?.label).toBe("সম্পাদনা");
  });

  it("localizes the doctor trail to English", () => {
    const crumbs = buildAdminBreadcrumbs("/admin/doctors/abc12345/edit", "en");
    expect(crumbs.map((c) => c.label)).toEqual(["Dashboard", "Partners", "Directory", "Details", "Edit"]);
    expect(crumbs.at(-2)?.href).toBe("/admin/doctors/abc12345");
  });

  it("links partner review details back to the selected role", () => {
    const crumbs = buildAdminBreadcrumbs("/admin/partner-verifications/HEALTH_WORKER/abc12345", "en");
    expect(crumbs.map(c => c.label)).toEqual(["Dashboard", "Partners", "Health worker verification", "Details"]);
    expect(crumbs[2]?.href).toBe("/admin/health-workers");
  });

  it("builds AI Center trail", () => {
    const crumbs = buildAdminBreadcrumbs("/admin/ai-ops/providers");
    expect(crumbs.some((c) => c.label === "প্রোভাইডার")).toBe(true);
  });

  it("builds enterprise tab trail", () => {
    const crumbs = buildAdminBreadcrumbs("/enterprise/services/review/pending");
    expect(crumbs.some((c) => c.label === "এন্টারপ্রাইজ সেবা পর্যালোচনা")).toBe(true);
    expect(crumbs.at(-1)?.label).toBe("অপেক্ষমাণ");
  });
});
