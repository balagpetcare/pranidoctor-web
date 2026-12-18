import { describe, expect, it } from "vitest";
import { parseServiceKind, SERVICE_KINDS } from "./service-approval-kinds";

describe("service approval provider filters", () => {
  it.each(SERVICE_KINDS)("accepts %s", kind => expect(parseServiceKind(kind)).toBe(kind));
  it("defaults invalid and repeated query values to all providers", () => {
    expect(parseServiceKind("INVALID")).toBe("");
    expect(parseServiceKind(["DOCTOR"])).toBe("");
    expect(parseServiceKind(undefined)).toBe("");
  });
});
