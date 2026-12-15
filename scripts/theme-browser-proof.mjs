import { chromium } from 'playwright-core';
const candidates = [{channel:'msedge'},{channel:'chrome'}];
let browser;
for (const options of candidates) { try { browser = await chromium.launch({headless:true,...options}); console.log('launched', options.channel); break; } catch (e) { console.log('failed', options.channel, e.message); } }
if (!browser) throw new Error('No installed Chromium browser could be launched');
const page = await browser.newPage();
const url = process.env.THEME_PROOF_URL || 'http://localhost:3001/portal/login';
await page.goto(url, {waitUntil:'domcontentloaded'});
console.log('url', page.url());
console.log('storage', await page.evaluate(() => ({admin:localStorage.getItem('pd-admin-ui-v1'), portal:localStorage.getItem('pd-portal-ui-v1')})));
await browser.close();
