import { expect, test, type Page } from '@playwright/test';

/** Your own order: drag a book, nudge one with Alt+arrows, and it stays after a reload. */
const titles = (page: Page) =>
  page.locator('li[data-book-id] button[data-spine]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')!.split(' by ')[0]));

test('arrange the shelf by dragging and with the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'touch drag is checked by hand; the keyboard path is the same on every device');
  await page.addInitScript(() => localStorage.setItem('myLibrary:lastBackupNudge', new Date().toISOString()));
  await page.goto('/?sort=mine');
  await expect(page.getByText('Drag books to arrange them')).toBeVisible();
  const before = await titles(page);

  // drag the first book to just after the third
  const first = page.locator('li[data-book-id]').nth(0).locator('button');
  const third = page.locator('li[data-book-id]').nth(2).locator('button');
  const a = (await first.boundingBox())!;
  const c = (await third.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2, { steps: 4 });
  await page.mouse.move(c.x + c.width * 0.85, c.y + c.height / 2, { steps: 8 });
  await expect(page.locator('[class*=dropMarker]')).toBeVisible();
  await page.mouse.up();
  await expect.poll(() => titles(page)).toEqual([before[1], before[2], before[0], ...before.slice(3)]);
  await expect(page).not.toHaveURL(/\/book\//); // dropping doesn't open it

  // move the (now second) book one place right with Alt+ArrowRight
  const second = page.locator('li[data-book-id]').nth(1).locator('button');
  await second.focus();
  await page.keyboard.press('Alt+ArrowRight');
  await expect.poll(() => titles(page)).toEqual([before[1], before[0], before[2], ...before.slice(3)]);
  await expect(page.getByRole('status').filter({ hasText: /^Moved / })).toHaveText(`Moved ${before[2]} to place 3 of ${before.length}.`);
  await expect(page.locator(`button[aria-label^="${before[2]} by"]`)).toBeFocused();

  await page.reload();
  await expect.poll(() => titles(page)).toEqual([before[1], before[0], before[2], ...before.slice(3)]);
});
