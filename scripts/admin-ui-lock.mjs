// Design lock for the Larkon admin shell. Usage:
//   node scripts/admin-ui-lock.mjs check
//   ADMIN_UI_CHANGE_REASON="why" node scripts/admin-ui-lock.mjs update
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const LOCK = path.resolve("scripts/admin-ui-lock.json");
const PROTECTED = [
  "src/app/admin/larkon-core.ts",
  "src/app/admin/admin-shell.css",
  "src/app/admin/admin-larkon-theme.css",
  "src/app/admin/larkon-shell.css",
  "src/app/admin/larkon-overrides.css",
  "src/app/admin/larkon-components.css",
  "src/app/admin/(dashboard)/layout.tsx",
  "src/components/admin-ui/AdminLayoutShell.tsx",
  "src/components/admin-ui/AdminSidebar.tsx",
  "src/components/admin-ui/AdminSidebarGroup.tsx",
  "src/components/admin-ui/AdminTopbar.tsx",
  "src/components/admin-ui/AdminFooter.tsx",
  "src/components/admin-ui/AdminThemeProvider.tsx",
  "src/components/admin-ui/admin-nav-sections.ts",
];
const hash = (f) => crypto.createHash("sha256").update(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")).digest("hex");
const current = () => Object.fromEntries(PROTECTED.map((f) => [f, fs.existsSync(f) ? hash(f) : "MISSING"]));

const mode = process.argv[2];
if (mode === "update") {
  const reason = (process.env.ADMIN_UI_CHANGE_REASON || "").trim();
  if (reason.length < 15) {
    console.error("Refusing: set ADMIN_UI_CHANGE_REASON to a real reason (15+ chars). Owner approval is required for admin design changes.");
    process.exit(1);
  }
  const prev = fs.existsSync(LOCK) ? JSON.parse(fs.readFileSync(LOCK, "utf8")) : { history: [] };
  const out = { files: current(), history: [...(prev.history || []), { date: new Date().toISOString().slice(0, 10), reason }] };
  fs.writeFileSync(LOCK, JSON.stringify(out, null, 2) + "\n");
  console.log("Admin UI lock updated.");
} else if (mode === "check") {
  if (!fs.existsSync(LOCK)) { console.error("scripts/admin-ui-lock.json is missing."); process.exit(1); }
  const locked = JSON.parse(fs.readFileSync(LOCK, "utf8")).files;
  const now = current();
  const bad = PROTECTED.filter((f) => locked[f] !== now[f]);
  if (bad.length) {
    console.error("ADMIN DESIGN LOCK VIOLATION. Protected Larkon admin files changed:\n - " + bad.join("\n - ") +
      "\nIf you were working on portals, REVERT these files (git checkout -- <file>). Read docs/ADMIN_UI_DESIGN_LOCK.md.");
    process.exit(1);
  }
  console.log(`Admin design lock OK (${PROTECTED.length} files).`);
} else { console.error("usage: check | update"); process.exit(2); }
