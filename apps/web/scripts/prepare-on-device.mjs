#!/usr/bin/env node
/**
 * Tries to actually get Gemini Nano running on this machine, using real Chrome
 * and a persistent profile, then reports what Chrome says.
 *
 *   node scripts/prepare-on-device.mjs
 *
 * Writes tools/video/out/on-device/report.json plus screenshots of the app
 * badge and chrome://on-device-internals.
 *
 * Nothing is faked: it clicks the product's own "Prepare model" button, which
 * is a genuine user gesture (Chrome refuses to download the model without one),
 * then polls the same API the app polls.
 */

import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..', '..');
const outDir = join(repo, 'tools', 'video', 'out', 'on-device');
await mkdir(outDir, { recursive: true });

const base = process.env.DEMO_URL || 'https://lerno.mudiageo.tech';
const profileDir = process.env.CHROME_PROFILE_DIR || join(repo, '.chrome-on-device-profile');
const headless = process.env.HEADLESS === '1';
const waitSeconds = Number(process.env.PREPARE_WAIT_SECONDS || 900);

const report = {
  startedAt: new Date().toISOString(),
  base,
  profileDir,
  headless,
  chromeVersion: null,
  before: null,
  after: null,
  appButton: null,
  progress: [],
  internals: null,
  verdict: 'unknown'
};

const availability = async (page) =>
  page
    .evaluate(async () => {
      const model = globalThis.LanguageModel;
      if (!model) return { hasApi: false };
      const out = { hasApi: true };
      try {
        out.availability = await model.availability();
      } catch (error) {
        out.availabilityError = String(error);
      }
      if (model.params) {
        try {
          out.params = await model.params();
        } catch (error) {
          out.paramsError = String(error);
        }
      }
      out.deviceMemory = navigator.deviceMemory ?? null;
      out.hardwareConcurrency = navigator.hardwareConcurrency ?? null;
      out.userAgent = navigator.userAgent;
      return out;
    })
    .catch((error) => ({ evaluateError: String(error) }));

const browser = await chromium.launchPersistentContext(profileDir, {
  channel: 'chrome',
  headless,
  viewport: { width: 1600, height: 1000 },
  args: ['--no-first-run', '--no-default-browser-check']
});

try {
  const page = await browser.newPage();
  await page.goto(new URL('/hybrid', base).href, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#lab-tab-revision', { timeout: 60000 });
  await page.waitForTimeout(2500);

  report.chromeVersion = await page.evaluate(() => navigator.userAgent);
  report.before = await availability(page);
  await page.screenshot({ path: join(outDir, '01-badge-before.png') });

  // availability() does NOT trigger a download. create() does. We start it
  // from a real user gesture and track downloadprogress, per Chrome docs.
  await page.evaluate(() => {
    window.__onDevice = { status: 'idle', progress: null, error: null, answer: null };
  });

  const prepare = page.getByRole('button', { name: /prepare model/i });
  const visible = await prepare.isVisible().catch(() => false);
  const enabled = visible ? await prepare.isEnabled().catch(() => false) : false;
  report.appButton = { visible, enabled };

  // Click the product button for the gesture, then explicitly call create()
  // so we can observe downloadprogress regardless of the app's internal flow.
  if (enabled) {
    await prepare.click();
    report.appButton.clicked = true;
  }

  try {
    await page.evaluate(() => {
      const S = window.__onDevice;
      S.status = 'creating';
      void (async () => {
        try {
          const model = globalThis.LanguageModel;
          if (!model) {
            S.status = 'no-api';
            return;
          }
          const session = await model.create({
            monitor(m) {
              m.addEventListener('downloadprogress', (e) => {
                S.progress = e.loaded;
                S.status = 'downloading';
              });
            }
          });
          S.status = 'ready';
          try {
            S.answer = await session.prompt('What are you, in one sentence?');
          } catch (error) {
            S.promptError = String(error);
          }
          try {
            session.destroy();
          } catch {}
        } catch (error) {
          S.status = 'error';
          S.error = String(error);
        }
      })();
    });
    report.createStarted = true;
  } catch (error) {
    report.createStarted = false;
    report.createError = String(error);
  }

  const deadline = Date.now() + waitSeconds * 1000;
  let last = '';
  while (Date.now() < deadline) {
    const current = await availability(page);
    const createState = await page
      .evaluate(() => window.__onDevice)
      .catch((error) => ({ readError: String(error) }));
    const status = `${current.availability ?? current.availabilityError ?? 'none'}`;
    const prog = createState?.progress;
    const key = `${status}:${createState?.status}:${prog}`;
    if (key !== last) {
      report.progress.push({
        at: new Date().toISOString(),
        status,
        create: createState?.status,
        progress: prog,
        error: createState?.error ?? null
      });
      console.log(
        `  availability=${status} create=${createState?.status} progress=${prog ?? '-'}`
      );
      last = key;
    }
    if (status === 'available' && createState?.status === 'ready') break;
    if (createState?.status === 'error' && status === 'unavailable') {
      // give it a little more time in case it's a transient throttle, but
      // keep polling; the error is recorded.
    }
    await page.waitForTimeout(5000);
  }

  report.after = await availability(page);
  report.createState = await page.evaluate(() => window.__onDevice).catch((e) => ({ readError: String(e) }));
  await page.screenshot({ path: join(outDir, '02-badge-after.png') });

  // The page that actually knows what Chrome did with the model component.
  // Debug pages ship disabled on stable, so enable them first.
  const internals = await browser.newPage();
  try {
    await internals.goto('chrome://chrome-urls');
    await internals.waitForTimeout(1500);
    const enable = internals.getByRole('button', { name: /enable debug pages/i });
    if (await enable.isVisible().catch(() => false)) {
      await enable.click();
      await internals.waitForTimeout(1200);
      report.debugPagesEnabled = true;
    }

    await internals.goto('chrome://on-device-internals');
    await internals.waitForTimeout(2500);
    await internals.screenshot({ path: join(outDir, '03-on-device-internals.png'), fullPage: true });
    report.internals = (await internals.innerText('body')).slice(0, 6000);
  } catch (error) {
    report.internals = { error: String(error) };
  }

  // Which components Chrome actually has, and whether the model one is present.
  const components = await browser.newPage();
  try {
    await components.goto('chrome://components');
    await components.waitForTimeout(3000);
    await components.screenshot({ path: join(outDir, '04-components.png'), fullPage: true });
    const text = await components.innerText('body');
    report.components = text.slice(0, 6000);
    report.componentsFound = /optimization guide/i.test(text);
    report.onDeviceModelFound = /on device model|on-device model/i.test(text);
  } catch (error) {
    report.components = { error: String(error) };
  }

  const status = report.after?.availability;
  report.verdict =
    status === 'available'
      ? 'ready'
      : status === 'downloadable' || status === 'downloading'
        ? 'would-download'
        : 'blocked';
} catch (error) {
  report.error = String(error);
  report.verdict = 'error';
} finally {
  await browser.close();
}

report.finishedAt = new Date().toISOString();
await writeFile(join(outDir, 'report.json'), JSON.stringify(report, null, 2));

console.log(`\nVERDICT: ${report.verdict}`);
console.log(`  before: ${JSON.stringify(report.before?.availability ?? report.before)}`);
console.log(`  after:  ${JSON.stringify(report.after?.availability ?? report.after)}`);
console.log(`  report: ${join(outDir, 'report.json')}`);

if (report.internals && typeof report.internals === 'string') {
  console.log('\n--- chrome://on-device-internals ---');
  console.log(report.internals.slice(0, 2500));
}

if (report.components && typeof report.components === 'string') {
  console.log('\n--- chrome://components (optimization guide) ---');
  console.log(
    report.components
      .split('\n')
      .filter((line) => /optimization|model|nano/i.test(line))
      .slice(0, 20)
      .join('\n') || '(no matching component listed)'
  );
}

// Keep the run honest about disk, which Chrome cares about.
try {
  console.log('\n--- disk ---');
  console.log(execFileSync('df', ['-h', '/'], { encoding: 'utf8' }));
} catch {
  /* not on Linux */
}
