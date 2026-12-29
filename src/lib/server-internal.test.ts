import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ getAll: () => [] }),
}));

import { serverInternalJson } from "./server-internal";

describe("serverInternalJson", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("reports a refused backend as 503 instead of throwing", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("fetch failed")));
    const res = await serverInternalJson("/api/admin/auth/me");
    expect(res).toEqual({
      ok: false,
      status: 503,
      body: { error: { code: "BACKEND_UNAVAILABLE", message: expect.stringContaining("unreachable") } },
    });
  });
});
