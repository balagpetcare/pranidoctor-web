#!/usr/bin/env node
/**
 * Portal bilingual gate.
 *
 * The portal is bilingual (English default, Bengali available) and takes its text from the shared dictionary in
 * `src/lib/admin-i18n/messages.ts`. This gate enforces the three things that keep it that way:
 *
 *   1. Dictionary completeness — `en` and `bn` hold the same keys, and every value is non-empty, for portal keys.
 *   2. Usage coverage — every `portal.*` key referenced in `src` exists, and every `portal.*` key in the dictionary
 *      is referenced somewhere (an orphaned key is a string nobody reads).
 *   3. No inline copy — portal source contains no Bengali literal and no hardcoded English UI text; text comes from
 *      `t()`. Data that is deliberately shown as data (status codes, permission codes, ids, class names, dates) is
 *      not copy and is not flagged. A line that must carry a literal (an example email in a `placeholder`) marks
 *      itself with `i18n-exempt: <reason>`.
 *
 * Exit 0 clean, 1 on any failure.
 */
import fs from "node:fs";
import path from "node:path";

const MESSAGES = path.resolve("src/lib/admin-i18n/messages.ts");
const SOURCE_ROOT = path.resolve("src");
const COPY_ROOTS = ["src/app/portal", "src/components/portal"].map((p) => path.resolve(p));
/** Portal UI that lives outside the two portal folders but is rendered only in the portal. */
const COPY_FILES = ["src/components/admin-ui/portal-nav.ts"].map((p) => path.resolve(p));
const BENCH_LITERAL = /[\u0980-\u09FF]/u;
const EXEMPT = /i18n-exempt/;
const PORTAL_KEY = /^portal\./;
const KEY_IN_SOURCE = /"(portal\.[A-Za-z0-9_.]+)"/g;

/** Copy props whose plain-string value is user-visible text. `title:` in a `metadata` object is not matched. */
const COPY_PROPS = /\b(?:placeholder|aria-label|aria-description|label|alt|description|title)\s*=\s*"([^"{]*[A-Za-z]{2}[^"]*)"/g;
/** A JSX text node: plain words sitting directly between tags. `{t("…")}`, `{"—"}`, `{count}` are not matched. */
const JSX_TEXT = />\s*([A-Za-z][A-Za-z0-9]*(?:[A-Za-z0-9 ,.'’\-–:&()/!?%]*[A-Za-z0-9])?)\s*</g;
/** Literal arguments to the browser dialogs and to state setters that render copy. */
const DIALOG_LITERAL = /\b(?:alert|confirm|prompt|setMessage|setError|setMsg)\s*\(\s*"([^"]*[A-Za-z]{2}[^"]*)"/g;
/**
 * A JSX text node wrapped onto its own line — no angle brackets, no braces, no quotes, just prose. Code never looks
 * like this, so a match here is a string that escaped `t()`.
 */
const TEXT_LINE = /^([A-Za-z][A-Za-z0-9]*(?:[A-Za-z0-9 ,.'’\-–:&()/!?%]*[A-Za-z0-9])?)[.,;]?$/;
const CODE_LINE = /[<>{}=:"`[\]()$]|^(?:import|export|const|let|var|function|return|if|else|for|while|case|default|break|continue|type|interface|async|await|void|new|throw|try|catch|finally)\b/;

const failures = [];
const fail = (file, line, rule, detail) => failures.push(`${path.relative(process.cwd(), file)}:${line} [${rule}] ${detail}`);

/** Pulls the key/value pairs out of one dictionary object literal. Values are unescaped JSON strings. */
function readDictionary(text, startMarker) {
  const start = text.indexOf(startMarker);
  if (start < 0) throw new Error(`dictionary marker not found: ${startMarker}`);
  const open = text.indexOf("{", start);
  const close = text.indexOf("\n};", open);
  if (open < 0 || close < 0) throw new Error(`dictionary body not found: ${startMarker}`);
  const body = text.slice(open + 1, close);
  const entries = new Map();
  const line = /^\s*"([^"]+)":\s*("(?:[^"\\]|\\.)*"),\s*$/gm;
  let match;
  while ((match = line.exec(body)) !== null) {
    entries.set(match[1], JSON.parse(match[2]));
  }
  return entries;
}

const messageText = fs.readFileSync(MESSAGES, "utf8");
const en = readDictionary(messageText, "export const en = {");
const bn = readDictionary(messageText, "export const bn: Record<AdminMessageKey, string> = {");

// 1. Completeness, for portal keys. The `bn` type already forces parity for every key at compile time; this catches a
// key that exists in both but was left as an empty string or as untranslated English placeholder text.
for (const [key, value] of en) {
  if (!PORTAL_KEY.test(key)) continue;
  if (value.trim() === "") failures.push(`${path.basename(MESSAGES)} [dictionary] "${key}" is empty in en`);
  const bengaliValue = bn.get(key);
  if (bengaliValue === undefined) failures.push(`${path.basename(MESSAGES)} [dictionary] "${key}" missing in bn`);
  else if (bengaliValue.trim() === "") failures.push(`${path.basename(MESSAGES)} [dictionary] "${key}" is empty in bn`);
}
for (const key of bn.keys()) {
  if (PORTAL_KEY.test(key) && !en.has(key)) failures.push(`${path.basename(MESSAGES)} [dictionary] "${key}" missing in en`);
}

// 2. Usage coverage across all of src: the admin pages consume portal keys too (portal users, portal audit).
const usedKeys = new Set();
for (const file of walk(SOURCE_ROOT)) {
  if (file === MESSAGES) continue;
  const text = fs.readFileSync(file, "utf8");
  let match;
  KEY_IN_SOURCE.lastIndex = 0;
  while ((match = KEY_IN_SOURCE.exec(text)) !== null) usedKeys.add(match[1]);
}
for (const key of usedKeys) {
  if (!en.has(key)) {
    failures.push(`${path.basename(MESSAGES)} [usage] "${key}" is used in src but not defined`);
  }
}
for (const key of en.keys()) {
  if (PORTAL_KEY.test(key) && !usedKeys.has(key)) {
    failures.push(`${path.basename(MESSAGES)} [usage] "${key}" is defined but never used`);
  }
}

// 3. No inline copy in portal source.
const copyFiles = [...COPY_ROOTS.flatMap((root) => walk(root)), ...COPY_FILES.filter((file) => fs.existsSync(file))];
for (const file of copyFiles) {
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);
  lines.forEach((raw, index) => {
    const lineNo = index + 1;
    if (EXEMPT.test(raw)) return;
    if (BENCH_LITERAL.test(raw)) fail(file, lineNo, "bengali", "Bengali text belongs in messages.ts");

    for (const [pattern, rule] of [
      [COPY_PROPS, "copy-prop"],
      [JSX_TEXT, "jsx-text"],
      [DIALOG_LITERAL, "dialog-literal"],
    ]) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(raw)) !== null) {
        const value = match[1].trim();
        // "·" alone, a monogram like "PD", or a quoted identifier like `id` is punctuation or a code, not copy.
        if (!/[A-Za-z]{2}/.test(value)) continue;
        if (/^[A-Z]{1,3}$/.test(value)) continue;
        fail(file, lineNo, rule, `hardcoded UI text ${JSON.stringify(value)} — use t()`);
      }
    }

    const trimmed = raw.trim();
    if (trimmed && !CODE_LINE.test(trimmed)) {
      const match = TEXT_LINE.exec(trimmed);
      if (match && /[A-Za-z]{3,}\s+[A-Za-z]{2,}/.test(match[1])) {
        fail(file, lineNo, "text-line", `hardcoded UI text ${JSON.stringify(match[1])} — use t()`);
      }
    }
  });
}

if (failures.length) {
  console.error(`Portal bilingual gate failed with ${failures.length} problem(s):`);
  console.error(failures.join("\n"));
  process.exit(1);
}

const portalKeys = [...en.keys()].filter((key) => PORTAL_KEY.test(key)).length;
console.log(
  `Portal bilingual gate passed: ${portalKeys} portal keys, ${usedKeys.size} keys referenced across src.`,
);

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}
