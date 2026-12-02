#!/usr/bin/env node
/**
 * Records the demo with Playwright — real browser, real clicks, real output.
 *
 *   node scripts/record-demo.mjs
 *
 * Reads   tools/video/script.json    shot list + per-block scene steps
 *         tools/video/out/timings.json  narration lengths (from tts.mjs)
 * Writes  tools/video/out/raw/demo.webm   one continuous recording
 *         tools/video/out/marks.json      when each block actually started
 *
 * Why one continuous recording and not one file per shot: the app is live, so
 * an AI call can take longer than predicted. A single recording means picture
 * and audio are placed on the *observed* boundary, never the predicted one.
 * Each block is still held for at least its narration length, so blocks can
 * never overlap — an overrun shows up as a gap, not as desync.
 */

import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..', '..', '..');
const videoDir = join(repo, 'tools', 'video');
const outDir = join(videoDir, 'out');
const rawDir = join(outDir, 'raw');
const assets = join(repo, 'docs', 'buildhybridai2026', 'submission');

const TITLE_SECONDS = 3;
const END_SECONDS = 3;
const LEAD_IN = 0.35;

const script = JSON.parse(await readFile(join(videoDir, 'script.json'), 'utf8'));
const timings = JSON.parse(await readFile(join(outDir, 'timings.json'), 'utf8'));

const baseUrl = process.env.DEMO_URL || script.baseUrl;
const byId = new Map(timings.blocks.map((block) => [block.id, block]));

/** Title card, the nine narration blocks, then the end card. */
const only = (process.env.DEMO_ONLY || '')
  .split(',')
  .map((id) => id.trim())
  .filter(Boolean);

const shots = [
  { id: '00-title', still: join(assets, 'video-assets', 'title-card.png'), hold: TITLE_SECONDS },
  ...script.blocks.map((block) => {
    const timing = byId.get(block.id);
    if (!timing) throw new Error(`timings.json has no entry for block ${block.id}`);
    return { ...block, hold: timing.shotDuration, audio: timing.audioDuration };
  }),
  { id: '99-end', still: join(assets, 'video-assets', 'end-card.png'), hold: END_SECONDS }
].filter((shot) => only.length === 0 || only.includes(shot.id));

const sleep = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

/** When a scene fails, keep the evidence: what was on screen and what it said. */
async function captureFailure(page, shot, error) {
  const dir = join(outDir, 'failures');
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${shot.id}.png`), fullPage: true }).catch(() => {});
  const text = await page
    .innerText('body')
    .then((value) => value.replace(/\n{2,}/g, '\n').slice(0, 3000))
    .catch(() => '(could not read page text)');
  await writeFile(
    join(dir, `${shot.id}.txt`),
    `${String(error)}\n\n--- visible text ---\n${text}\n`
  );
}

/** A visible cursor, because browser recordings do not capture the real one. */
function installCursor() {
  if (document.getElementById('__demo_cursor')) return;
  const style = document.createElement('style');
  style.textContent = `
    #__demo_cursor {
      position: fixed; left: 0; top: 0; z-index: 2147483647;
      width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 9999px;
      background: #2563eb; box-shadow: 0 0 0 2px #fff, 0 2px 10px rgba(0,0,0,.45);
      pointer-events: none; transition: transform 60ms linear;
    }
    #__demo_cursor.__down { transform-origin: center; scale: 1.9; background: #FFD447; }
    #__demo_ripple {
      position: fixed; left: 0; top: 0; z-index: 2147483646; width: 26px; height: 26px;
      margin: -13px 0 0 -13px; border-radius: 9999px; border: 2px solid #FFD447;
      opacity: 0; pointer-events: none;
    }
    #__demo_ripple.__go { animation: __demo_pulse 520ms ease-out; }
    @keyframes __demo_pulse {
      0% { opacity: .95; scale: .4; }
      100% { opacity: 0; scale: 2.6; }
    }`;
  const dot = document.createElement('div');
  dot.id = '__demo_cursor';
  const ripple = document.createElement('div');
  ripple.id = '__demo_ripple';
  document.documentElement.append(style, dot, ripple);

  let x = innerWidth / 2;
  let y = innerHeight / 2;
  const place = () => {
    dot.style.transform = `translate(${x}px, ${y}px)`;
    ripple.style.transform = `translate(${x}px, ${y}px)`;
  };
  place();
  addEventListener('mousemove', (event) => {
    x = event.clientX;
    y = event.clientY;
    place();
  }, true);
  addEventListener('mousedown', () => {
    dot.classList.add('__down');
    ripple.classList.remove('__go');
    void ripple.offsetWidth;
    ripple.classList.add('__go');
  }, true);
  addEventListener('mouseup', () => dot.classList.remove('__down'), true);
}

async function showStill(page, file) {
  const data = await readFile(file);
  const mime = file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
  await page.setContent(
    `<body style="margin:0;height:100vh;background:#070a12;display:grid;place-items:center;overflow:hidden">
       <img src="data:${mime};base64,${data.toString('base64')}"
            style="width:100%;height:100%;object-fit:contain">
     </body>`,
    { waitUntil: 'load' }
  );
}

async function humanClick(page, locator) {
  await locator.scrollIntoViewIfNeeded().catch(() => {});
  const box = await locator.boundingBox();
  if (box) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 14 });
    await page.waitForTimeout(180);
  }
  await locator.click();
}

async function waitForText(page, pattern, timeout) {
  await page.waitForFunction(
    (source) => new RegExp(source, 'i').test(document.body?.innerText || ''),
    pattern,
    { timeout, polling: 250 }
  );
}

async function runStep(page, step) {
  if (step.onDeviceOnly && process.env.DEMO_ON_DEVICE !== '1') {
    console.log('    (on-device only step skipped)');
    return;
  }
  if (step.goto) {
    await page.goto(new URL(step.goto, baseUrl).href, { waitUntil: 'domcontentloaded' });
    // AI pages keep long-lived connections open, so networkidle can burn the
    // whole 15s budget on a page whose header is already painted.
    if (step.networkIdle !== false) {
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    }
    await page.evaluate(installCursor);
    return;
  }
  if (step.still) {
    await showStill(page, join(assets, step.still));
    return;
  }
  if (step.click) {
    await humanClick(page, page.locator(step.click).first());
    return;
  }
  if (step.clickText) {
    // Prefer a real button: prose can contain the same words.
    const byRole = page.getByRole('button', { name: step.clickText, exact: true });
    const target =
      (await byRole.count()) > 0
        ? byRole.first()
        : page.getByText(step.clickText, { exact: false }).first();
    await humanClick(page, target);
    return;
  }
  if (step.fill) {
    await page.locator(step.fill).first().fill(step.value);
    return;
  }
  if (step.setInputFiles) {
    await page
      .locator(step.setInputFiles.selector)
      .first()
      .setInputFiles(resolve(repo, step.setInputFiles.path));
    return;
  }
  if (step.type) {
    await page.locator(step.type).first().pressSequentially(step.value, {
      delay: step.delay ?? 40
    });
    return;
  }
  if (step.key) {
    await page.keyboard.press(step.key);
    return;
  }
  if (step.scrollTo) {
    await page.locator(step.scrollTo).first().scrollIntoViewIfNeeded();
    return;
  }
  if (step.scrollToText) {
    // Centre the result, not just its heading, so generated output is visible
    // instead of sitting below the fold.
    const target = page.getByText(step.scrollToText, { exact: step.exact !== false }).last();
    await target.evaluate(
      (element, block) =>
        element.scrollIntoView({ block, inline: 'nearest', behavior: 'instant' }),
      step.block ?? 'center'
    );
    return;
  }
  if (typeof step.scrollBy === 'number') {
    await page.mouse.wheel(0, step.scrollBy);
    return;
  }
  if (step.waitForSelector) {
    await page.waitForSelector(step.waitForSelector, {
      timeout: step.timeout ?? 30000,
      state: 'visible'
    });
    return;
  }
  if (step.waitForText) {
    await waitForText(page, step.waitForText, step.timeout ?? 60000);
    return;
  }
  if (typeof step.wait === 'number') {
    await page.waitForTimeout(step.wait);
    return;
  }
  throw new Error(`Unknown step: ${JSON.stringify(step)}`);
}

await mkdir(rawDir, { recursive: true });

const profileDir = process.env.CHROME_PROFILE_DIR || join(outDir, 'profile');

// A persistent profile is what lets a downloaded model survive between runs.
const context = await chromium.launchPersistentContext(profileDir, {
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  headless: process.env.HEADLESS === '1',
  viewport: script.viewport,
  deviceScaleFactor: 1,
  reducedMotion: 'no-preference',
  recordVideo: { dir: rawDir, size: script.video },
  // reCAPTCHA scores navigator.webdriver as a bot. The demo is a scripted
  // browser, not a human, so App Check cannot be satisfied by pretending
  // otherwise from a datacenter IP. A safelisted debug token is the supported
  // way to attest a non-production client; inject it before Firebase starts.
  // Without the env var the recorder behaves exactly like a normal visitor.
  ignoreDefaultArgs: ['--enable-automation'],
  args: ['--disable-blink-features=AutomationControlled', '--no-first-run', '--no-default-browser-check']
});

const appCheckToken = process.env.APPCHECK_DEBUG_TOKEN;
if (appCheckToken) {
  await context.addInitScript((token) => {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = token;
  }, appCheckToken);
  console.log('• App Check debug token injected (safelisted in the Firebase console)');
}

const createdAt = Date.now();

// A persistent profile reopens an about:blank tab, and Playwright records every
// page in the context. Reuse that tab so there is exactly one recording. Do not
// close it first: closing the only page shuts the persistent context down.
const page = context.pages()[0] ?? (await context.newPage());

// App Check failures otherwise appear only as a red panel inside the finished
// video. Surface the real endpoint and response while recording.
page.on('console', (message) => {
  const text = message.text();
  if (/appcheck|firebasevertexai|hybrid:ai|\bAI:/i.test(text)) {
    console.log(`    console: ${text.replace(/\s+/g, ' ').slice(0, 300)}`);
  }
});
page.on('response', async (response) => {
  if (response.status() < 400) return;
  const url = response.url();
  if (!/appcheck|firebase|googleapis|vertex/i.test(url)) return;
  const path = url.split('?')[0];
  const body = await response.text().catch(() => '');
  console.log(
    `    http ${response.status()} ${path.slice(0, 160)}${body ? ` — ${body.replace(/\s+/g, ' ').slice(0, 300)}` : ''}`
  );
});

// A cached profile is useful for the model component, but stale app data would
// let an old pack appear as if it had just been generated. Start clean, and
// keep the App Check exchange honest rather than reusing a cached token.
await context.clearCookies().catch(() => {});
await page
  .goto(new URL('/', baseUrl).href, { waitUntil: 'domcontentloaded', timeout: 30000 })
  .catch(() => {});
await page
  .evaluate(async () => {
    localStorage.clear();
    sessionStorage.clear();
    for (const database of (await indexedDB.databases?.()) ?? []) {
      if (database.name) indexedDB.deleteDatabase(database.name);
    }
  })
  .catch(() => {});

// /ai-tools and /ai-tools/history are behind the app shell. A dedicated demo
// account (no real student data) unlocks them without putting credentials in
// the recording. The request context shares cookies with this browser context.
const demoEmail = process.env.DEMO_EMAIL;
const demoPassword = process.env.DEMO_PASSWORD;
if (demoEmail && demoPassword) {
  const signIn = await context.request.post(new URL('/api/auth/sign-in/email', baseUrl).href, {
    data: { email: demoEmail, password: demoPassword },
    headers: { origin: new URL(baseUrl).origin }
  });
  if (!signIn.ok()) {
    throw new Error(`Demo sign-in failed: ${signIn.status()} ${await signIn.text()}`);
  }
  console.log('• Demo account signed in');
} else {
  console.log('• No demo credentials; recording signed out');
}

await page.goto('about:blank');
await page.evaluate(installCursor);

const startedAt = Date.now();
const marks = [];

for (const shot of shots) {
  const blockStart = (Date.now() - createdAt) / 1000;
  const sceneStart = Date.now();

  try {
    if (shot.still) await showStill(page, shot.still);
    else
      for (const step of shot.scene ?? []) {
        try {
          await runStep(page, step);
        } catch (error) {
          if (!step.optional) throw error;
          console.log(`    (optional step skipped: ${JSON.stringify(step).slice(0, 60)})`);
        }
      }
  } catch (error) {
    console.warn(`  ! ${shot.id}: ${String(error).split('\n')[0]}`);
    console.warn('    continuing — the shot is still held, so timing stays intact');
    await captureFailure(page, shot, error);
  }

  await page.evaluate(installCursor).catch(() => {});

  // Hold long enough for the narration, never shorter than the action took.
  const budget = shot.hold * 1000 - (Date.now() - sceneStart);
  const overRan = budget < 0 ? -budget : 0;
  await sleep(budget + 400);
  if (overRan > 400) {
    console.warn(`  ! ${shot.id} overran its narration by ${(overRan / 1000).toFixed(1)}s`);
  }

  marks.push({
    id: shot.id,
    start: Number(blockStart.toFixed(3)),
    hold: Number(((Date.now() - sceneStart) / 1000).toFixed(3)),
    narrated: Boolean(shot.audio),
    // What was actually on screen, so claims can be checked against the frame.
    screen: await page
      .innerText('body')
      .then((value) => value.replace(/\n{2,}/g, '\n').trim().slice(0, 700))
      .catch(() => '')
  });
  console.log(`• ${shot.id.padEnd(13)} start ${blockStart.toFixed(2)}s`);
}

const elapsed = (Date.now() - startedAt) / 1000;
const video = page.video();
await page.close();
const videoPath = video ? await video.path() : null;
await context.close();

if (!videoPath) throw new Error('Playwright recorded no video.');

await writeFile(
  join(outDir, 'marks.json'),
  JSON.stringify(
    {
      baseUrl,
      leading: Number(((startedAt - createdAt) / 1000).toFixed(3)),
      recorded: Number(elapsed.toFixed(3)),
      video: videoPath.replaceAll('\\', '/'),
      marks
    },
    null,
    2
  )
);

console.log(`\nRecorded ${elapsed.toFixed(1)}s from ${baseUrl}`);
console.log(videoPath);
