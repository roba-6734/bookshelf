// Full-resolution screenshots of the running dev server, for design review.
// Usage: node scripts/shots.mjs <outDir> [scenario...]
// Each scenario runs in a fresh browser context (so the dev seed loads).
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const [outDir = 'docs/screenshots/tmp', ...only] = process.argv.slice(2);

const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };
const tablet = { width: 768, height: 1024 };

const waitShelf = (page) => page.waitForSelector('ul[aria-label="Bookshelf"] button', { timeout: 15000 });

/** name -> [viewport, path, async (page) => {...}] */
const scenarios = {
  'shelf-1440': [desktop, '/', waitShelf],
  'shelf-390': [mobile, '/', waitShelf],
  'shelf-768': [tablet, '/', waitShelf],
  'hover-1440': [
    desktop,
    '/',
    async (p) => {
      await waitShelf(p);
      await p.locator('button[aria-label^="Pride and Prejudice"]').hover();
      await p.waitForTimeout(300);
    },
  ],
  'focus-1440': [
    desktop,
    '/',
    async (p) => {
      await waitShelf(p);
      await p.locator('button[aria-label^="The Moonstone"]').focus();
      await p.keyboard.press('ArrowRight');
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(300);
    },
  ],
  'search-1440': [desktop, '/?q=bronte', waitShelf],
  'search-none-390': [mobile, '/?q=tolstoy', waitShelf],
  'sort-color-1440': [desktop, '/?sort=color', waitShelf],
  'sort-color-390': [mobile, '/?sort=color', waitShelf],
  'empty-768': [tablet, '/?empty', (p) => p.getByText('Your shelf is empty.').waitFor()],
  'search-768': [tablet, '/?q=bronte', waitShelf],
  'empty-1440': [desktop, '/?empty', (p) => p.getByText('Your shelf is empty.').waitFor()],
  'empty-390': [mobile, '/?empty', (p) => p.getByText('Your shelf is empty.').waitFor()],
  'many-1440': [
    desktop,
    '/',
    async (p) => {
      await waitShelf(p);
      await p.evaluate(() => window.myLibrary.stress(120));
      await p.waitForFunction(() => document.querySelectorAll('ul[aria-label="Bookshelf"] button').length >= 120);
      await p.waitForTimeout(400);
    },
  ],
};

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
for (const [name, [viewport, path, ready]] of Object.entries(scenarios)) {
  if (only.length && !only.includes(name)) continue;
  const touch = viewport.width < 800;
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.error(`[${name}] page error:`, e.message));
  await page.goto(BASE + path);
  await ready(page);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(outDir, `${name}.png`), fullPage: name.startsWith('many') });
  console.log(`✓ ${name}`);
  await context.close();
}
await browser.close();
