import { describe, expect, it } from "vitest";
import { translateDoctorCopy } from "./doctor-copy";
import { doctorStatusLabel } from "./doctor-labels";

describe("doctor section localization", () => {
  it("uses the selected language for review and status labels", () => {
    expect(translateDoctorCopy("ডাক্তারের সেবা যাচাই", "en")).toBe("Doctor service review");
    expect(translateDoctorCopy("ডাক্তারের সেবা যাচাই", "bn")).toBe("ডাক্তারের সেবা যাচাই");
    expect(doctorStatusLabel("VERIFIED_ACTIVE", "en")).toBe("Verified and active");
    expect(doctorStatusLabel("VERIFIED_ACTIVE", "bn")).toBe("যাচাইকৃত ও সক্রিয়");
  });

  it("preserves unrecognized values", () => {
    expect(translateDoctorCopy("Submitted name", "en")).toBe("Submitted name");
    expect(doctorStatusLabel("UNKNOWN", "en")).toBe("Unknown");
  });
});
