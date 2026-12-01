#!/usr/bin/env node
/**
 * Dumps what the live app actually renders in each Hybrid Lab panel, so the
 * narration can only describe things that exist.
 *
 *   node scripts/audit-demo.mjs
 *
 * No AI calls, no writes. Read-only text scraped from the real page.
 */

import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const base = process.env.DEMO_URL || 'https://lerno.mudiageo.tech';

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(new URL('/hybrid', base).href, { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#lab-tab-revision', { timeout: 30000 });

const report = { base, tabs: {}, curriculum: {}, chrome: {} };

report.chrome.header = (await page.locator('header').innerText()).replace(/\s+/g, ' ').trim();
report.chrome.tabs = await page.getByRole('tab').allInnerTexts();

for (const id of ['revision', 'private', 'instant', 'mark']) {
  await page.locator(`#lab-tab-${id}`).click();
  await page.waitForTimeout(300);
  const panel = page.locator(`#lab-panel-${id}`);
  report.tabs[id] = {
    text: (await panel.innerText()).replace(/\n{3,}/g, '\n\n').trim(),
    buttons: (await panel.getByRole('button').allInnerTexts()).map((t) => t.trim()).filter(Boolean),
    placeholders: await panel.locator('input, textarea').evaluateAll((nodes) =>
      nodes.map((node) => ({
        tag: node.tagName.toLowerCase(),
        id: node.id,
        placeholder: node.getAttribute('placeholder')
      }))
    )
  };
}

const curriculum = page.locator('section[aria-labelledby="curriculum-heading"]');
report.curriculum.text = (await curriculum.innerText()).replace(/\n{3,}/g, '\n\n').trim();
report.curriculum.buttons = (await curriculum.getByRole('button').allInnerTexts())
  .map((t) => t.trim())
  .filter(Boolean);
report.curriculum.inputs = await curriculum.locator('input, textarea').evaluateAll((nodes) =>
  nodes.map((node) => ({
    tag: node.tagName.toLowerCase(),
    id: node.id,
    placeholder: node.getAttribute('placeholder')
  }))
);

const file = join(here, '..', '..', '..', 'tools', 'video', 'out', 'audit-ondemand.json');
await writeFile(file, JSON.stringify(report, null, 2));
await browser.close();

console.log(JSON.stringify(report, null, 2));
console.log(`\nWritten to ${file}`);
