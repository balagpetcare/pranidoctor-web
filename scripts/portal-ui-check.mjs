import { chromium } from 'playwright-core';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = process.cwd();
const backend = root.replace('pranidoctor-web', 'pranidoctor-backend');
const base = process.env.PORTAL_UI_BASE_URL ?? 'http://localhost:3001';
const temp = mkdtempSync(join(tmpdir(), 'pd-portal-ui-'));
const sessionsFile = join(temp, 'sessions.json');
const password = `Portal-UI-${Date.now()}-Safe!`;
execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'portal:dev-seed'], { cwd: backend, env: { ...process.env, NODE_ENV: 'development', PORTAL_DEV_SEED_PASSWORD: password }, stdio: 'ignore', shell: process.platform === 'win32' });
execFileSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['tsx', join(backend, 'scripts', 'portal-ui-sessions.ts'), sessionsFile], { cwd: backend, env: { ...process.env, NODE_ENV: 'development' }, stdio: 'ignore', shell: process.platform === 'win32' });
const sessions = JSON.parse(readFileSync(sessionsFile, 'utf8'));
let browser;
for (const options of [{ channel: 'msedge' }, { channel: 'chrome' }]) { try { browser = await chromium.launch({ headless: true, ...options }); console.log(`BROWSER PASS ${options.channel}`); break; } catch (error) { console.log(`BROWSER FAIL ${options.channel}: ${error.message}`); } }
if (!browser) throw new Error('No supported installed browser');
const failures = [];
for (const session of sessions) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  await context.addCookies([{ name: 'prani_portal_token', value: session.token, domain: 'localhost', path: '/', httpOnly: true, sameSite: 'Lax', secure: false }]);
  const page = await context.newPage();
  const consoleErrors = []; const badRequests = [];
  page.on('console', (m) => { if (m.type() === 'error' || /hydration/i.test(m.text())) consoleErrors.push(m.text()); });
  page.on('request', (r) => { if (r.url().includes('/api/admin/')) badRequests.push(r.url()); });
  await page.goto(`${base}/portal`, { waitUntil: 'networkidle' });
  const initial = await page.evaluate(() => ({ text: document.body.innerText, adminLinks: [...document.querySelectorAll('a')].filter(a => a.getAttribute('href')?.startsWith('/admin')).length, bengali: /[\u0980-\u09FF]/.test(document.body.innerText) }));
  if (initial.adminLinks || initial.bengali || consoleErrors.length || badRequests.length) failures.push(`${session.type}: DOM/console isolation`);
  await page.screenshot({ path: join(root, 'docs', 'marsai', 'portal-ui-screenshots', `${session.type}-desktop-light.png`), fullPage: true });
  await context.close();
}
await browser.close(); rmSync(temp, { recursive: true, force: true });
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log(`PASS portal browser smoke: ${sessions.length} organizations`);
