/**
 * Browser evidence for the bull dossier surface.
 *
 * The shared matrix (`pranidoctor-web/scripts/portal-ui-check.mjs`) signs all four personas for one demo user, and the
 * portal resolves the acting organisation to that user's first live membership — so the matrix has been sampling a
 * single organisation four times. `pranidoctor-backend/scripts/portal-ui-single-session.ts` signs a session for a user
 * who belongs to exactly one demo organisation; this script drives that session through the bull pages.
 *
 * Usage (from pranidoctor-web, with both servers up):
 *   node scripts/portal-bull-ui-evidence.mjs <session.json>
 */
import { chromium } from "playwright-core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const base = process.env.PORTAL_UI_BASE_URL ?? "http://localhost:3001";
const sessionFile = process.argv[2];
if (!sessionFile) throw new Error("usage: node scripts/portal-bull-ui-evidence.mjs <session.json>");
const session = JSON.parse(readFileSync(sessionFile, "utf8"));
const out = join(process.cwd(), "..", "reports", "agent-work", "semen-bull-dossier", "screenshots");
mkdirSync(out, { recursive: true });

const routes = ["/portal/semen/bulls", "/portal/semen/bulls/new", ...process.argv.slice(3)];
const viewports = [
  { name: "desktop", width: 1920, height: 1080 },
  { name: "laptop", width: 1280, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 390, height: 844 },
];

let browser;
for (const options of [{ channel: "msedge" }, { channel: "chrome" }]) {
  try {
    browser = await chromium.launch({ headless: true, ...options });
    break;
  } catch {
    /* next channel */
  }
}
if (!browser) throw new Error("No supported installed browser");

const report = [];
try {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await context.addCookies([
    { name: "prani_portal_token", value: session.token, domain: "localhost", path: "/", httpOnly: true, sameSite: "Lax", secure: false },
    { name: "pd-admin-lang", value: "en", domain: "localhost", path: "/", httpOnly: false, sameSite: "Lax", secure: false },
  ]);
  const page = await context.newPage();
  let api = [];
  page.on("response", (r) => {
    if (r.url().includes("/api/portal/")) api.push({ url: new URL(r.url()).pathname, status: r.status() });
  });

  for (const route of routes) {
    const slug = route.replaceAll("/", "_");
    api = [];
    const response = await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(400);
    const text = await page.evaluate(() => document.body.innerText);
    const entry = {
      route,
      status: response?.status() ?? 0,
      denied: /No access to this section/i.test(text),
      heading: (await page.locator("h1, h2").allTextContents()).slice(0, 4),
      apiFailures: api.filter((x) => x.status >= 400),
    };
    report.push(entry);

    for (const viewport of viewports) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(150);
      await page.screenshot({ path: join(out, `bulls${slug}-${viewport.name}-light.png`), fullPage: true });
      await page.evaluate(() => document.getElementById("light-dark-mode")?.click());
      await page.waitForTimeout(200);
      await page.screenshot({ path: join(out, `bulls${slug}-${viewport.name}-dark.png`), fullPage: true });
      await page.evaluate(() => document.getElementById("light-dark-mode")?.click());
      await page.waitForTimeout(150);
    }

    await page.setViewportSize({ width: 1920, height: 1080 });
    await context.addCookies([
      { name: "pd-admin-lang", value: "bn", domain: "localhost", path: "/", httpOnly: false, sameSite: "Lax", secure: false },
    ]);
    await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const bengali = await page.evaluate(() => /[\u0980-\u09FF]/.test(document.body.innerText));
    report[report.length - 1].bengali = bengali;
    await page.screenshot({ path: join(out, `bulls${slug}-desktop-bengali.png`), fullPage: true });
    await context.addCookies([
      { name: "pd-admin-lang", value: "en", domain: "localhost", path: "/", httpOnly: false, sameSite: "Lax", secure: false },
    ]);
  }
  await context.close();
} finally {
  await browser.close();
}

writeFileSync(join(out, "bull-ui-evidence.json"), JSON.stringify({ generatedAt: new Date().toISOString(), base, organization: session.name, routes: report }, null, 2));
console.log(JSON.stringify(report, null, 2));
