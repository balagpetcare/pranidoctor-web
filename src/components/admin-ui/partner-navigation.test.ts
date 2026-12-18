import { describe, expect, it } from "vitest";
import { ADMIN_NAV_ITEMS, resolveAdminActiveHref } from "./admin-nav";

describe("partner review navigation", () => {
  it.each([
    ["DOCTOR", "/admin/doctors/inbox"],
    ["AI_TECHNICIAN", "/admin/ai-technicians/verification"],
    ["HEALTH_WORKER", "/admin/health-workers"],
  ])("highlights the %s review inbox on shared detail pages", (role, href) => {
    expect(resolveAdminActiveHref("/admin/partner-verifications/" + role + "/profile123", ADMIN_NAV_ITEMS)).toBe(href);
  });
});
