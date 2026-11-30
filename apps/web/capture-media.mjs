import { chromium } from '@playwright/test';
import fs from 'node:fs';

const out = 'C:/Users/User/lerno/docs/buildhybridai2026/submission/screenshots';
fs.mkdirSync(out, { recursive: true });

const base = 'https://lerno.mudiageo.tech';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({
  viewport: { width: 1200, height: 800 },
  deviceScaleFactor: 1,
  ignoreHTTPSErrors: true,
});
const page = await context.newPage();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function saveShot(name) {
  await page.evaluate(() => document.fonts.ready);
  const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 120);
  await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 92, fullPage: false });
  console.log('saved', name, '|', text);
}

async function shot(name, path) {
  await page.goto(`${base}${path}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(1800);
  await saveShot(name);
}

// Wait until the themed landing page is deployed.
let deployed = false;
for (let i = 0; i < 30; i++) {
  try {
    const res = await page.goto(base, { waitUntil: 'domcontentloaded', timeout: 10000 });
    const text = await page.locator('body').innerText();
    const src = await page.locator('header img').first().getAttribute('src').catch(() => null);
    let logoReady = false;
    if (src) {
      const svg = src.startsWith('data:')
        ? decodeURIComponent(src.slice(src.indexOf(',') + 1))
        : await (await context.request.get(new URL(src, base).toString())).text();
      logoReady = svg.includes('lernoBlue') && svg.includes('M77 54 V135 H130');
    }
    if (res?.ok() && text.includes('Study keeps going') && logoReady) {
      deployed = true;
      break;
    }
  } catch {
    /* retry while the deploy settles */
  }
  await wait(2000);
}
console.log('new landing deployed:', deployed);

await shot('01-landing', '/');
await shot('02-hybrid-public', '/hybrid');

const studyNote =
  'Binary search works on a sorted array by comparing the middle element and halving the range. O(log n) time, O(1) space iterative.';
const piiNote = 'Student: Ada Example, matric DEMO/000/000 needs a study plan.';

await page.getByRole('tab', { name: 'Revision Pack' }).click();
await page.locator('textarea').first().fill(studyNote);
await page.getByRole('button', { name: 'Generate pack' }).click();
await wait(12000);
await saveShot('03-revision-pack');

await page.getByRole('tab', { name: 'Private Pass' }).click();
await page.locator('textarea').first().fill(piiNote);
await page.getByRole('button', { name: 'Run Private Pass' }).click();
await wait(1200);
await saveShot('04-private-pass');

await page.getByRole('tab', { name: 'Instant + Enhanced' }).click();
await page.locator('textarea').first().fill(studyNote);
await page.getByRole('button', { name: 'Answer both ways' }).click();
await wait(14000);
await saveShot('05-instant-enhanced');

await page.getByRole('tab', { name: 'Snap-and-Mark' }).click();
await wait(400);
await saveShot('06-snap-and-mark');

const pasteText = page.getByRole('button', { name: 'Paste text', exact: true }).first();
await pasteText.click();
await page.locator('textarea:visible').first().fill(
  'MTH111 Algebra and Trigonometry — first semester. MTH112 Calculus. PHY101 Mechanics.'
);
await page.getByRole('button', { name: 'Read curriculum' }).click();
await wait(12000);
await saveShot('07-curriculum');

const authResponse = await context.request.post(`${base}/api/auth/sign-in/email`, {
  data: { email: 'judge@lerno.app', password: 'HybridJudge2026!' },
});
console.log('sign-in status:', authResponse.status());
const cookies = authResponse
  .headersArray()
  .filter((h) => h.name.toLowerCase() === 'set-cookie')
  .map((h) => {
    const pair = h.value.split(';')[0];
    const split = pair.indexOf('=');
    return { name: pair.slice(0, split), value: pair.slice(split + 1), url: base };
  });
await context.addCookies(cookies);

await shot('08-app-feed', '/feed');
await shot('09-ai-tools', '/ai-tools');
await shot('10-ai-history', '/ai-tools/history');
await shot('11-courses', '/courses');
await shot('12-hybrid-signed-in', '/hybrid');

await browser.close();
