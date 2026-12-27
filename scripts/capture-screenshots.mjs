import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';

const base = process.env.SCREENSHOT_BASE_URL || 'https://qa-management-platform.vercel.app';
const out = 'docs/screenshots';
await fs.mkdir(out, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1600, height: 800 },
  deviceScaleFactor: 1,
  locale: 'en-US',
  colorScheme: 'dark',
  reducedMotion: 'reduce',
});
await context.addInitScript(() => {
  try {
    localStorage.setItem('qa_locale', 'en');
    localStorage.setItem('qa_theme', 'dark');
    localStorage.setItem('qa_sidebar_collapsed', '0');
  } catch {}
});
const page = await context.newPage();

async function settle(ms = 1500) {
  await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
  await page.addStyleTag({ content: '[data-sonner-toaster]{display:none!important}' }).catch(() => {});
  await page.waitForTimeout(ms);
}
async function shot(name) {
  await settle();
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log('saved', `${out}/${name}.png`, page.url());
}

await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
await shot('landing');

await page.getByRole('button', { name: 'Try live sandbox demo' }).first().click();
await page.waitForURL('**/dashboard', { timeout: 30000 });
await page.getByText('Explore the Demo').waitFor({ timeout: 30000 }).catch(() => {});
await shot('dashboard');

await page.goto(base + '/test-runs', { waitUntil: 'domcontentloaded' });
await settle();
const runHref = await page.locator('a[href^="/test-runs/"]').evaluateAll((links) =>
  links
    .filter((a) => a.getClientRects().length)
    .map((a) => a.getAttribute('href'))
    .find((h) => h && !['/test-runs/new', '/test-runs/trash'].includes(h) && /^\/test-runs\/[^/]+$/.test(h)) || null
);
if (runHref) await page.goto(new URL(runHref, base).toString(), { waitUntil: 'domcontentloaded' });
await shot('test-run');

await page.goto(base + '/traceability', { waitUntil: 'domcontentloaded' });
await shot('traceability');

await page.goto(base + '/reports', { waitUntil: 'domcontentloaded' });
await shot('reports');

await browser.close();
