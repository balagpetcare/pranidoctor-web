/**
 * Template tags come in two shapes: the catalogue import writes a list of strings, the admin form writes a
 * key-value object. The form must recognise which one it was given, because rewriting a list as an object drops
 * `catalog-key:*`, the only link between a template and its catalogue row.
 */
export type TemplateTags =
  | { kind: "empty" }
  | { kind: "list"; tags: string[] }
  | { kind: "object"; entries: [key: string, value: string][] }
  /** Valid or not, something this form cannot edit without losing data: shown, and saved back untouched. */
  | { kind: "opaque" };

export function readTemplateTags(json: string): TemplateTags {
  if (!json.trim()) return { kind: "empty" };
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return { kind: "opaque" };
  }
  if (value === null) return { kind: "empty" };
  if (Array.isArray(value)) {
    return value.every((v): v is string => typeof v === "string") ? { kind: "list", tags: value } : { kind: "opaque" };
  }
  if (typeof value !== "object") return { kind: "opaque" };
  return {
    kind: "object",
    entries: Object.entries(value).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]),
  };
}

/** Tags the catalogue import looks a template up by. Removing one makes the next import create a duplicate. */
export const isCatalogTag = (tag: string): boolean => tag === "cattle-ai-catalog" || tag.startsWith("catalog-key:");
