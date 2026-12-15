import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const app = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(app, p), "utf8");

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
