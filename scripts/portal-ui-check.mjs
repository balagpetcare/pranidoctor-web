import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = process.cwd();
const backend = root.replace('pranidoctor-web', 'pranidoctor-backend');
const base = process.env.PORTAL_UI_BASE_URL ?? 'http://localhost:3001';
const out = join(root, 'docs', 'marsai', 'portal-ui-screenshots'); mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'pd-portal-ui-'));
const sessionsFile = join(temp, 'sessions.json');
const password = `Portal-UI-${Date.now()}-Safe!`;
execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'portal:dev-seed'], { cwd: backend, env: { ...process.env, NODE_ENV: 'development', PORTAL_DEV_SEED_PASSWORD: password }, stdio: 'ignore', shell: process.platform === 'win32' });
execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['tsx', join(backend, 'scripts', 'portal-ui-sessions.ts'), sessionsFile], { cwd: backend, env: { ...process.env, NODE_ENV: 'development' }, stdio: 'ignore', shell: process.platform === 'win32' });
const sessions = JSON.parse(readFileSync(sessionsFile, 'utf8'));
let browser; for (const options of [{ channel: 'msedge' }, { channel: 'chrome' }]) { try { browser = await chromium.launch({ headless: true, ...options }); console.log(`BROWSER PASS ${options.channel}`); break; } catch (e) { console.log(`BROWSER FAIL ${options.channel}: ${e.message}`); } }
if (!browser) throw Error('No supported installed browser');
const routes = { MEDICINE_COMPANY: ['/portal', '/portal/medicine', '/portal/medicine/products', '/portal/medicine/reports'], SEMEN_COMPANY: ['/portal', '/portal/semen', '/portal/semen/catalog', '/portal/semen/tickets'], REGULATOR: ['/portal', '/portal/council/registry', '/portal/council/cases'], GOVT_AUTHORITY: ['/portal', '/portal/authority/disease-surveillance'] };
const failures = [], evidence = [], snapshots = [];
try {
 for (const session of sessions) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await context.addCookies([{ name: 'prani_portal_token', value: session.token, domain: 'localhost', path: '/', httpOnly: true, sameSite: 'Lax', secure: false }]);
  const page = await context.newPage(); const errors = [], adminRequests = [], api = [];
  page.on('console', m => { if (m.type() === 'error' || /hydration|did not match|server html/i.test(m.text())) errors.push(m.text()); });
  page.on('request', r => { if (r.url().includes('/api/admin/')) adminRequests.push(r.url()); });
  page.on('response', async r => { if (r.url().includes('/api/portal/')) api.push({ url: new URL(r.url()).pathname + new URL(r.url()).search, status: r.status() }); });
  for (const route of routes[session.type] ?? []) {
   const response = await page.goto(`${base}${route}`, { waitUntil: 'networkidle' });
   await page.waitForTimeout(300);
   const dom = await page.evaluate(() => ({ text: document.body.innerText, bengali: /[\u0980-\u09FF]/.test(document.body.innerText), adminLinks: [...document.querySelectorAll('a[href]')].filter(a => a.getAttribute('href')?.startsWith('/admin')).map(a => a.getAttribute('href')), logo: [...document.querySelectorAll('.logo-lg,.logo-sm')].map(img => ({ src: img.getAttribute('src'), natural: img.naturalWidth / (img.naturalHeight || 1), rendered: img.getBoundingClientRect().width / (img.getBoundingClientRect().height || 1) })) }));
   const bad = (response?.status() ?? 0) >= 400;
   if (bad) failures.push(`${session.type} ${route}: page HTTP ${response.status()}`);
   if (dom.bengali || dom.adminLinks.length || errors.length || adminRequests.length) failures.push(`${session.type} ${route}: isolation/console`);
   if (route.endsWith('/medicine/reports')) evidence.push({ type: session.type, route, api: api.filter(x => x.url.includes('/medicine/reports')), visibleError: await page.locator('[role=alert]').allTextContents(), visibleText: dom.text.slice(-600) });
   snapshots.push({ type: session.type, route, status: response?.status(), api: api.filter(x => x.status >= 400), errors: [...errors], adminRequests: [...adminRequests], logos: dom.logo });
   for (const theme of ['light', 'dark']) for (const viewport of [{ name: 'desktop', width: 1920, height: 1080 }, { name: 'mobile', width: 390, height: 844 }]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    if (theme === 'dark') { await page.evaluate(() => document.getElementById('light-dark-mode')?.click()); await page.waitForTimeout(150); }
    await page.screenshot({ path: join(out, `${session.type}${route.replaceAll('/', '_')}-${viewport.name}-${theme}.png`), fullPage: true });
    if (theme === 'dark') { await page.evaluate(() => document.getElementById('light-dark-mode')?.click()); await page.waitForTimeout(100); }
   }
  }
  await context.close();
 }
} finally { await browser.close(); rmSync(temp, { recursive: true, force: true }); }
writeFileSync(join(out, 'portal-ui-browser-evidence.json'), JSON.stringify({ generatedAt: new Date().toISOString(), base, screenshots: snapshots, reports: evidence }, null, 2));
console.log(JSON.stringify({ organizations: sessions.map(s => s.type), routes: snapshots.map(s => `${s.type} ${s.route} ${s.status}`), reports: evidence, failures }, null, 2));
if (failures.length) process.exit(1);
console.log(`PASS portal UI browser matrix: ${snapshots.length} routes; screenshots captured.`);
