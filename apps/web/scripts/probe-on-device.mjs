/**
 * Probes the Chrome on-device model (Prompt API) across three browsers and
 * checks whether Playwright can record video while doing it.
 *
 *   node tools/video/probe-on-device.mjs
 *
 * Answers two questions with evidence instead of assumption:
 *   1. Is `LanguageModel` exposed, and what does availability() return?
 *   2. Does headless mode actually block it, or is it the hardware/Chromium?
 */

import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const VIDEOS = join(here, '..', '..', 'tools', 'video', 'out', 'probe-video');
await mkdir(VIDEOS, { recursive: true });

const PROBE = async () => {
  const out = {
    hasLanguageModel: typeof globalThis.LanguageModel !== 'undefined',
    hasWindowAI: typeof globalThis.ai !== 'undefined',
    userAgent: navigator.userAgent,
    hardwareConcurrency: navigator.hardwareConcurrency,
    deviceMemory: navigator.deviceMemory ?? null,
  };
  if (out.hasLanguageModel && globalThis.LanguageModel.availability) {
    try {
      out.availability = await globalThis.LanguageModel.availability();
    } catch (error) {
      out.availabilityError = String(error);
    }
    try {
      out.params = globalThis.LanguageModel.params
        ? await globalThis.LanguageModel.params()
        : null;
    } catch (error) {
      out.paramsError = String(error);
    }
  }
  return out;
};

const CASES = [
  { name: 'bundled-chromium-headless', options: { headless: true } },
  { name: 'chrome-headless', options: { channel: 'chrome', headless: true } },
  { name: 'chrome-headed', options: { channel: 'chrome', headless: false } },
];

const results = {};

for (const testCase of CASES) {
  let browser;
  try {
    browser = await chromium.launch({
      ...testCase.options,
      args: ['--enable-features=OptimizationGuideModelDownloading,PromptAPIForGeminiNano'],
    });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: { dir: join(VIDEOS, testCase.name), size: { width: 1280, height: 720 } },
    });
    const page = await context.newPage();
    // A real https origin: built-in AI APIs are gated on secure contexts.
    await page.goto('https://example.com', { waitUntil: 'domcontentloaded' });
    results[testCase.name] = await page.evaluate(PROBE);

    // Prove video recording works: play a visible animation for ~2s.
    await page.setContent(`
      <body style="margin:0;background:#0b1220;color:#fff;font:600 48px system-ui;
                   display:grid;place-items:center;height:100vh">
        <div id="n">recording…</div>
        <script>
          let i = 0;
          setInterval(() => { document.getElementById('n').textContent = 'frame ' + (++i); }, 100);
        </script>
      </body>`);
    await page.waitForTimeout(2200);

    const video = page.video();
    await context.close();
    results[testCase.name].video = video ? await video.path() : null;
  } catch (error) {
    results[testCase.name] = { launchError: String(error).slice(0, 300) };
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

console.log(JSON.stringify(results, null, 2));
