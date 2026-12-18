import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({
  success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: calls }));

import { ADMIN_TOAST_DURATION, adminToast, cleanApiMessage, showToast } from "./toast";

describe("admin notifications", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("window", {});
  });

  it("removes a leading API code while preserving the message", () => {
    expect(cleanApiMessage("REVIEW_CONFLICT: আবেদনটি আগেই যাচাই করা হয়েছে।"))
      .toBe("আবেদনটি আগেই যাচাই করা হয়েছে।");
    expect(cleanApiMessage("Status: pending")).toBe("Status: pending");
  });

  it("uses the top-right position, close button and duration for each kind", () => {
    for (const kind of ["success", "info", "warning", "error"] as const) {
      adminToast[kind]("REVIEW_CONFLICT: Please try again");
      expect(calls[kind]).toHaveBeenCalledWith("Please try again", expect.objectContaining({
        position: "top-right", closeButton: true, duration: ADMIN_TOAST_DURATION[kind],
      }));
    }
  });

  it("supports an explicit duration and ignores server-side calls", () => {
    showToast("Saved", "success", 9000);
    expect(calls.success).toHaveBeenCalledWith("Saved", expect.objectContaining({ duration: 9000 }));
    vi.stubGlobal("window", undefined);
    showToast("Ignored", "error");
    expect(calls.error).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
