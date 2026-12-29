import { describe, expect, it } from "vitest";

import { adminErrorText } from "./admin-error-text";

describe("adminErrorText", () => {
  it("translates a known code whatever language the server used", () => {
    const e = new Error("INVALID_CREDENTIALS: পাসওয়ার্ড সঠিক নয়।");
    expect(adminErrorText(e, "en", "Failed.")).toBe("The password is not correct.");
    expect(adminErrorText(e, "bn", "ব্যর্থ।")).toBe("পাসওয়ার্ড সঠিক নয়।");
  });
  it("keeps an unknown message only in the active language", () => {
    expect(adminErrorText(new Error("ODD_ONE: কিছু একটা"), "en", "Failed.")).toBe("Failed. (ODD_ONE)");
    expect(adminErrorText(new Error("ODD_ONE: Something"), "en", "Failed.")).toBe("Something");
  });
  it("falls back when there is no message", () => {
    expect(adminErrorText(undefined, "en", "Failed.")).toBe("Failed.");
  });
});
