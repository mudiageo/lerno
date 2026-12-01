#!/usr/bin/env node
/**
 * Proof frames: opens the recorded WebM, seeks to chosen seconds and saves PNGs
 * so a human can check what the recording actually shows.
 *
 *   node scripts/frames.mjs <video.webm> <seconds,seconds,...>
 */

import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [file, times = '1,5,10'] = process.argv.slice(2);
const outDir = join(here, '..', '..', '..', 'tools', 'video', 'out', 'frames');
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });

// A file:// page so the local video is same-origin and actually decodes.
const videoUrl = pathToFileURL(resolve(file)).href;
const html = join(outDir, 'viewer.html');
await writeFile(
  html,
  `<body style="margin:0;background:#000"><video id="v" src="${videoUrl}" muted
     style="width:1920px;height:1080px"></video></body>`
);
await page.goto(pathToFileURL(html).href);
await page.waitForFunction(() => document.getElementById('v').readyState >= 2, null, {
  timeout: 20000
});

for (const time of times.split(',').map(Number)) {
  await page.evaluate(async (t) => {
    const video = document.getElementById('v');
    await new Promise((done) => {
      video.addEventListener('seeked', done, { once: true });
      video.currentTime = t;
    });
  }, time);
  await page.waitForTimeout(120);
  const name = join(outDir, `frame-${String(time).padStart(5, '0')}.png`);
  await page.screenshot({ path: name });
  console.log(name);
}

await browser.close();
