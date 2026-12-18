import { describe, expect, it } from "vitest";
import { notificationAction, notificationCopy, notificationReason, type AdminNotification } from "./notification-presentation";

const pick = (bn: string, en: string) => en;
const item: AdminNotification = {
  id: "notice", type: "SYSTEM", title: "ডাক্তারের নতুন যাচাই আবেদন",
  body: "ডাক্তারের জমা দেওয়া তথ্য যাচাই করুন।", readAt: null, createdAt: "2026-12-18T00:00:00Z",
};

describe("notification presentation", () => {
  it("translates known system messages and preserves original free text", () => {
    expect(notificationCopy(item.title, pick)).toBe("New doctor verification application");
    expect(notificationCopy("Custom message", pick)).toBe("Custom message");
  });
  it("links a doctor application to its review section", () => {
    const notice = { ...item, metadataJson: { doctorReview: true, subject: "application", id: "doctor-1" } };
    expect(notificationAction(notice, pick)?.href).toBe("/admin/doctors/doctor-1?section=application");
    expect(notificationReason(notice, pick)).toBe("Application review");
  });
  it("only accepts supported roles for coverage links", () => {
    expect(notificationAction({ ...item, metadataJson: { coverageReview: true, role: "DOCTOR", profileId: "d1" } }, pick)?.href)
      .toBe("/admin/doctors/d1?section=areas");
    expect(notificationAction({ ...item, metadataJson: { coverageReview: true, role: "../../other", profileId: "d1" } }, pick)).toBeNull();
  });
});
