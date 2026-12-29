import { describe, expect, it } from "vitest";

import { isCatalogTag, readTemplateTags } from "./template-tags";

describe("readTemplateTags", () => {
  it("reads a catalogue import as a list, not as broken metadata", () => {
    const tags = ["cattle-ai-catalog", "catalog-key:brac:jersey:100", "breed-code:JER"];
    expect(readTemplateTags(JSON.stringify(tags))).toEqual({ kind: "list", tags });
  });
  it("reads the form's own key-value shape", () => {
    expect(readTemplateTags('{"tier":"premium","n":2}')).toEqual({ kind: "object", entries: [["tier", "premium"], ["n", "2"]] });
  });
  it("treats blank and null as empty, and anything else as opaque", () => {
    expect(readTemplateTags("")).toEqual({ kind: "empty" });
    expect(readTemplateTags("null")).toEqual({ kind: "empty" });
    for (const odd of ["[1,2]", "7", "{oops"]) expect(readTemplateTags(odd)).toEqual({ kind: "opaque" });
  });
  it("marks only the tags the import depends on", () => {
    expect(["cattle-ai-catalog", "catalog-key:x", "breed-code:JER"].map(isCatalogTag)).toEqual([true, true, false]);
  });
});
