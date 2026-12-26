import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';

const base = process.env.SCREENSHOT_BASE_URL || 'https://qa-management-platform.vercel.app';
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1200, height: 630 },
  deviceScaleFactor: 1,
  locale: 'en-US',
  colorScheme: 'dark',
  reducedMotion: 'reduce',
});
await context.addInitScript(() => {
  try {
    localStorage.setItem('qa_locale', 'en');
    localStorage.setItem('qa_theme', 'dark');
  } catch {}
});
const page = await context.newPage();
await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
await page.addStyleTag({ content: '[data-sonner-toaster]{display:none!important}' }).catch(() => {});
await page.waitForTimeout(1500);
await page.screenshot({ path: 'src/app/opengraph-image.png' });
await browser.close();
await fs.copyFile('src/app/opengraph-image.png', 'src/app/twitter-image.png');
console.log('saved src/app/opengraph-image.png and src/app/twitter-image.png');
