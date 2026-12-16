import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Render every installed-app icon from the same apple as the wordmark.
const apple = readFileSync('static/favicon.svg').toString('base64');
const out = resolve('static/icons');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const size of [180, 192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    for (const maskable of size === 180 ? [false] : [false, true]) {
      const file =
        size === 180 ? 'apple-touch-icon-180' : `icon${maskable ? '-maskable' : ''}-${size}`;
      // Keep maskable artwork inside the central safe circle.
      await page.setContent(`<!doctype html>
        <style>
          body { margin: 0; display: grid; place-items: center; height: 100vh; background: #fffdf7 }
          img { width: ${maskable ? 76 : 94}%; transform: rotate(-12deg) }
        </style>
        <img src="data:image/svg+xml;base64,${apple}" alt="">
      `);
      await page.screenshot({ path: resolve(out, file + '.png') });
    }
  }
} finally {
  await browser.close();
}
