import fs from "node:fs";
import path from "node:path";

const roots = ["src/app/portal", "src/components/portal"];
const bengali = /[\u0980-\u09FF]/u;
const forbidden = /usePortalLang|localStorage.*portal|portalMessages/u;
const files = roots.flatMap((root) => walk(path.resolve(root)));
const failures = [];
for (const file of files) {
  const text = fs.readFileSync(file, "utf8");
  if (bengali.test(text)) failures.push(`${file}: Bengali character`);
  if (forbidden.test(text)) failures.push(`${file}: removed portal language code`);
}
if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
console.log(`Portal English-only scan passed (${files.length} files).`);
function walk(dir) { if (!fs.existsSync(dir)) return []; return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => { const full = path.join(dir, entry.name); return entry.isDirectory() ? walk(full) : /\.(tsx?|css)$/.test(entry.name) ? [full] : []; }); }
