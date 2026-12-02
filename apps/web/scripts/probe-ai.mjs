#!/usr/bin/env node
/**
 * Asks the live app to generate one revision pack and reports what came back.
 *
 *   node scripts/probe-ai.mjs
 *
 * Prints every console line and every non-2xx response, so an App Check
 * rejection is visible instead of inferred. Read-only: it generates one pack
 * in the page and writes nothing except a screenshot under tools/video/out/.
 */

import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..', '..');
const outDir = join(repo, 'tools', 'video', 'out');
await mkdir(outDir, { recursive: true });

const base = process.env.DEMO_URL || 'https://lerno.mudiageo.tech';
const headless = process.env.HEADLESS === '1';
const profileDir = process.env.CHROME_PROFILE_DIR || join(repo, '.chrome-probe-profile');

const context = await chromium.launchPersistentContext(profileDir, {
  channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
  headless,
  viewport: { width: 1600, height: 1000 },
  args: ['--disable-blink-features=AutomationControlled', '--no-first-run']
});

const page = await context.newPage();
const consoleLines = [];
const failures = [];

// Same injection the recorder uses, so the debug-token path is testable here.
const appCheckToken = process.env.APPCHECK_DEBUG_TOKEN;
if (appCheckToken) {
  await context.addInitScript((token) => {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = token;
  }, appCheckToken);
}

page.on('console', (message) => {
  const text = message.text();
  consoleLines.push(text);
  if (/ai:|appcheck|app check|error/i.test(text)) console.log(`  console: ${text.slice(0, 220)}`);
});
page.on('response', async (response) => {
  if (response.status() < 400) return;
  const url = response.url().split('?')[0];
  const body = await response.text().catch(() => '');
  failures.push({ status: response.status(), url: url.slice(0, 160) });
  console.log(
    `  http ${response.status()}: ${url.slice(0, 160)}${body ? ` — ${body.replace(/\s+/g, ' ').slice(0, 300)}` : ''}`
  );
});

await page.goto(new URL('/hybrid', base).href, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#lab-tab-revision', { timeout: 60000 });
await page.locator('#lab-tab-revision').click();
await page.waitForTimeout(600);

await page.locator('#revision-course-trigger').click();
const combo = page.locator('input[placeholder="Search or type a course code..."]');
await combo.fill('CS101');
await page.keyboard.press('Enter');
await page.locator('#rev-topic').fill('Big-O notation');
await page.locator('#rev-notes').fill(
  'Big-O notation describes an upper bound on growth. Bubble sort is O(n^2). Merge sort is O(n log n). Big-Theta is a tight bound.'
);

await page.getByRole('button', { name: 'Generate pack', exact: true }).click();

const outcome = await Promise.race([
  page
    .waitForFunction(
      () => {
        const text = document.body.innerText;
        return /ON_DEVICE|IN_CLOUD/.test(text) || /could not|failed|error|try again/i.test(text);
      },
      null,
      { timeout: 90000 }
    )
    .then(() => 'settled'),
  new Promise((resolve) => setTimeout(() => resolve('timeout'), 95000))
]);

await page.waitForTimeout(1500);
const body = (await page.innerText('body')).replace(/\n{3,}/g, '\n\n');
await page.screenshot({ path: join(outDir, 'probe-ai.png'), fullPage: true });

// Snap-and-Mark is a different code path (vision + image upload), and the old
// submission screenshots contained a 403 here. Prove it works before recording.
await page.goto(new URL('/hybrid', base).href, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#lab-tab-mark', { timeout: 60000 });
await page.locator('#lab-tab-mark').click();
await page.waitForSelector('#lab-panel-mark', { timeout: 30000 });
await page.locator('#mark-key').fill(
  'Splitting takes log n levels; merging n items at each level is O(n), so the total is O(n log n).'
);
await page
  .locator('#mark-image')
  .setInputFiles(join(repo, 'tools', 'video', 'assets', 'past-question.png'));
await page.waitForTimeout(600);
await page.getByRole('button', { name: 'Mark answer', exact: true }).click();

const markOutcome = await Promise.race([
  page
    .waitForFunction(
      () => {
        const text = document.body.innerText;
        return (
          /Marking result/.test(text) || /could not|failed|try again/i.test(text)
        );
      },
      null,
      { timeout: 120000 }
    )
    .then(() => 'settled'),
  new Promise((resolve) => setTimeout(() => resolve('timeout'), 125000))
]);

await page.waitForTimeout(1500);
const markBody = (await page.innerText('body')).replace(/\n{3,}/g, '\n\n');
await page.screenshot({ path: join(outDir, 'probe-ai-mark.png'), fullPage: true });
await context.close();

const relevant = body
  .split('\n')
  .filter((line) => /on_device|in_cloud|error|could not|failed|try again|card|question|answer|hint/i.test(line))
  .slice(0, 40);

console.log(`\noutcome: ${outcome}`);
console.log(`snap outcome: ${markOutcome}`);
console.log(`http failures: ${JSON.stringify(failures.slice(0, 6))}`);
console.log(`appcheck lines: ${consoleLines.filter((l) => /appcheck|app check/i.test(l)).slice(0, 5).join(' | ') || '(none)'}`);
console.log('\n--- revision page ---');
console.log(relevant.join('\n') || body.slice(0, 1200));
console.log('\n--- snap page ---');
console.log(
  markBody
    .split('\n')
    .filter((line) => /marking result|question|answer|feedback|verdict|in_cloud|on_device|score/i.test(line))
    .slice(0, 25)
    .join('\n') || markBody.slice(0, 1000)
);

// A red panel in the finished video is worse than a failed run. Refuse to
// record unless the live page actually produced both results.
const aiFailure = failures.some((failure) =>
  /appcheck|firebase|googleapis|vertex/i.test(failure.url)
);
const visibleError = /could not|failed|try again/i.test(body);
const hasResult = /ON_DEVICE|IN_CLOUD/.test(body);
const markOk =
  markOutcome === 'settled' &&
  /Marking result/.test(markBody) &&
  !/could not|failed|try again/i.test(markBody);

if (outcome !== 'settled' || !hasResult || aiFailure || visibleError || !markOk) {
  console.error('\nAI preflight failed — not recording.');
  process.exitCode = 1;
}
