import { describe, expect, it, vi } from "vitest";
import { loadDoctorFormReferences } from "./doctor-form-references";

const labels = { areas: "Areas", categories: "Categories", invalid: "Invalid response" };
const response = (data: unknown, status = 200) =>
  Response.json(data, { status });

describe("doctor form references", () => {
  it("loads both reference lists", async () => {
    const fetcher = vi.fn(async (url: RequestInfo | URL) =>
      response({ ok: true, data: String(url).includes("/areas?")
        ? { areas: [{ id: "district" }] } : { categories: [{ id: "category" }] } }));
    await expect(loadDoctorFormReferences(labels, fetcher)).resolves.toEqual({
      areas: [{ id: "district" }], categories: [{ id: "category" }],
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("identifies the denied reference request", async () => {
    const fetcher = async (url: RequestInfo | URL) => String(url).includes("/areas?")
      ? response({ ok: true, data: { areas: [] } })
      : response({ ok: false, error: { message: "Admin access required" } }, 403);
    await expect(loadDoctorFormReferences(labels, fetcher)).rejects.toThrow("Categories: Access denied");
  });

  it("rejects malformed successful responses", async () => {
    const fetcher = async () => response({ ok: true, data: {} });
    await expect(loadDoctorFormReferences(labels, fetcher)).rejects.toThrow("Invalid response");
  });
});
