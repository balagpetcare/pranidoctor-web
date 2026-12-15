import { describe, expect, it } from "vitest";
import { DEFAULT_ADMIN_THEME, parseAdminThemeFromStorage, PORTAL_UI_STORAGE_KEY, ADMIN_UI_STORAGE_KEY, serializeAdminTheme } from "./admin-theme-types";

describe("theme storage", () => {
  it("uses defaults when storage is empty or corrupt", () => {
    expect(parseAdminThemeFromStorage(null)).toEqual(DEFAULT_ADMIN_THEME);
    expect(parseAdminThemeFromStorage("not-json")).toEqual(DEFAULT_ADMIN_THEME);
  });
  it("round-trips saved settings", () => {
    const saved = { ...DEFAULT_ADMIN_THEME, sidebarTheme: "dark" as const, topbarTheme: "dark" as const, sidebarMode: "collapsed" as const };
    expect(parseAdminThemeFromStorage(serializeAdminTheme(saved))).toEqual(saved);
  });
  it("defines separate admin and portal namespaces", () => {
    expect(ADMIN_UI_STORAGE_KEY).not.toBe(PORTAL_UI_STORAGE_KEY);
  });
});
