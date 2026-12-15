import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const app = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(app, p), "utf8");

/**
 * Selector preludes of every top-level style rule in a CSS file.
 * @media blocks are flattened (their inner rules count); other at-rules
 * such as @keyframes are skipped because their steps are not selectors.
 */
function topLevelSelectors(css: string): string[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out: string[] = [];
  let i = 0;
  while (i < src.length) {
    const open = src.indexOf("{", i);
    if (open < 0) break;
    const prelude = src.slice(i, open).trim();
    let depth = 0;
    let j = open;
    for (; j < src.length; j++) {
      if (src[j] === "{") depth++;
      else if (src[j] === "}") {
        depth--;
        if (depth === 0) break;
      }
    }
    const body = src.slice(open + 1, j);
    if (prelude.startsWith("@media")) out.push(...topLevelSelectors(body));
    else if (!prelude.startsWith("@") && prelude.length > 0) out.push(prelude);
    i = j + 1;
  }
  return out;
}

/** Splits a selector list on commas that are not inside parentheses, e.g. :is(h1, h2). */
function splitTopLevel(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of list) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  parts.push(cur.trim());
  return parts.filter(Boolean);
}

describe("Larkon admin design lock (static)", () => {
  it("core imports the Larkon css in the canonical order", () => {
    const core = read("admin/larkon-core.ts");
    const order = ["admin-shell.css", "admin-larkon-theme.css", "larkon-shell.css", "larkon-overrides.css", "larkon-components.css"];
    const idx = order.map((f) => core.indexOf(f));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });
  it("admin and portal layouts both use the single core entry", () => {
    expect(read("admin/(dashboard)/layout.tsx")).toContain('import "../larkon-core"');
    expect(read("portal/layout.tsx")).toContain('import "../admin/larkon-core"');
  });
  it("root layout imports larkon-core once, right after globals.css", () => {
    const root = read("layout.tsx");
    const globals = root.indexOf('import "./globals.css";');
    const core = root.indexOf('import "./admin/larkon-core";');
    expect(globals).toBeGreaterThanOrEqual(0);
    expect(core).toBeGreaterThan(globals);
    expect(root.split('import "./admin/larkon-core";').length - 1).toBe(1);
  });
  it("every top-level rule in the five Larkon css files is scoped under #pd-admin-root", () => {
    const files = ["admin-shell.css", "admin-larkon-theme.css", "larkon-shell.css", "larkon-overrides.css", "larkon-components.css"];
    const bad: string[] = [];
    for (const f of files) {
      for (const sel of topLevelSelectors(read(`admin/${f}`))) {
        for (const part of splitTopLevel(sel)) {
          if (!part.startsWith("#pd-admin-root")) bad.push(`${f}: ${part}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
  it("no other file imports the Larkon shell css directly", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.(tsx?|css)$/.test(e.name) && !e.name.endsWith(".test.ts") && e.name !== "larkon-core.ts") {
          const t = fs.readFileSync(p, "utf8");
          if (/import\s+["'][^"']*(larkon-shell|larkon-overrides|larkon-components|admin-larkon-theme|admin-shell)\.css["']/.test(t) || /@import[^;]*larkon/.test(t)) hits.push(p);
        }
      }
    };
    walk(path.resolve(app, ".."));
    expect(hits).toEqual([]);
  });
  it("every portal css rule is scoped under #pd-portal-root", () => {
    const css = read("portal/portal-larkon.css").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).not.toMatch(/@import/);
    const selectors = css.split("\n").filter((l) => /\{\s*$|\{.*\}\s*$/.test(l) && !/^\s/.test(l) && !l.startsWith("@") && !l.startsWith("}"));
    const bad = selectors.filter((l) => !l.trim().startsWith("#pd-portal-root"));
    expect(bad).toEqual([]);
  });
});
