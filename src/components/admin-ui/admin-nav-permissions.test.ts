import { describe, expect, it } from "vitest";
import { Stethoscope } from "lucide-react";

import { USER_ROLE } from "@/lib/admin-auth/user-role";
import type { AdminNavItem } from "@/components/admin-ui/admin-nav";
import {
  filterAdminNavGroupsForActor,
  navItemVisibleForActor,
} from "@/components/admin-ui/admin-nav-permissions";

const gatedItem: AdminNavItem = {
  href: "/admin/audit",
  labelBn: "অডিট",
  titleEn: "Audit",
  icon: Stethoscope,
  roles: [USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN],
};

const openItem: AdminNavItem = {
  href: "/admin/doctors",
  labelBn: "ডাক্তার",
  titleEn: "Doctors",
  icon: Stethoscope,
};

const supportActor = {
  id: "1",
  email: "s@x.com",
  displayName: null,
  role: USER_ROLE.SUPPORT,
};

describe("admin-nav-permissions", () => {
  it("shows ungated items while auth is loading", () => {
    expect(navItemVisibleForActor(openItem, null, { authLoading: true })).toBe(true);
    expect(navItemVisibleForActor(gatedItem, null, { authLoading: true })).toBe(false);
  });

  it("hides role-gated items for SUPPORT", () => {
    expect(navItemVisibleForActor(gatedItem, supportActor)).toBe(false);
    expect(navItemVisibleForActor(openItem, supportActor)).toBe(true);
  });

  it("filters the full admin navigation by SUPER_ADMIN, ADMIN, and SUPPORT roles", () => {
    const groups = [
      {
        id: "shared",
        labelEn: "Shared",
        labelBn: "Shared",
        titleEn: "Shared",
        icon: Stethoscope,
        children: [openItem, gatedItem],
      },
    ];
    const superAdmin = { ...supportActor, role: USER_ROLE.SUPER_ADMIN };
    const admin = { ...supportActor, role: USER_ROLE.ADMIN };

    expect(filterAdminNavGroupsForActor(groups, superAdmin).flatMap((g) => g.children).map((i) => i.href)).toEqual([
      "/admin/doctors",
      "/admin/audit",
    ]);
    expect(filterAdminNavGroupsForActor(groups, admin).flatMap((g) => g.children).map((i) => i.href)).toEqual([
      "/admin/doctors",
      "/admin/audit",
    ]);
    expect(filterAdminNavGroupsForActor(groups, supportActor).flatMap((g) => g.children).map((i) => i.href)).toEqual([
      "/admin/doctors",
    ]);
  });

  it("filter preserves open groups during auth loading", () => {
    const groups = filterAdminNavGroupsForActor(
      [
        {
          id: "t",
          labelEn: "T",
          labelBn: "T",
          titleEn: "T",
          icon: Stethoscope,
          children: [openItem, gatedItem],
        },
      ],
      null,
      { authLoading: true },
    );
    expect(groups[0]?.children).toHaveLength(1);
    expect(groups[0]?.children[0]?.href).toBe("/admin/doctors");
  });
});
