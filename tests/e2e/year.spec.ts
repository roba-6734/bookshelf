import { expect, test } from '@playwright/test';

/** The year in books: open it from the shelf, open a book from it, come back. */
test('your year: books by month, open one, return', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('myLibrary:lastBackupNudge', new Date().toISOString()));
  await page.goto('/');
  const year = new Date().getFullYear();
  await page.getByRole('button', { name: `Your ${year}` }).click();

  const yearPage = page.getByRole('dialog', { name: new RegExp(`^${year}`) });
  await expect(yearPage).toBeVisible();
  await expect(yearPage.getByText(/^You finished \d+ books?/)).toBeVisible();

  const first = yearPage.locator('[data-year-book]').first();
  const label = await first.getAttribute('aria-label');
  await first.click();
  await expect(page).toHaveURL(/\/book\//);
  await expect(page.getByRole('dialog', { name: label!.split(' by ')[0] })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(new RegExp(`/year/${year}$`));
  await expect(first).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: `Your ${year}` })).toBeVisible();
});

/** Year shelves fill themselves from finish dates. */
test('a year tab shows the books finished that year', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('myLibrary:lastBackupNudge', new Date().toISOString()));
  await page.goto('/');
  const year = new Date().getFullYear();
  await page.getByRole('navigation', { name: 'Shelves' }).getByRole('button', { name: String(year) }).click();
  await expect(page).toHaveURL(new RegExp(`shelf=${year}`));
  const status = page.getByText(new RegExp(`^\\d+ books? finished in ${year}\\.`));
  await expect(status).toBeVisible();
  const count = Number((await status.textContent())!.match(/^\d+/)![0]);
  await expect(page.locator('li[data-book-id]')).toHaveCount(count);
  await page.getByRole('button', { name: `See your ${year}` }).click();
  await expect(page.getByRole('dialog', { name: new RegExp(`^${year}`) })).toContainText(new RegExp(`You finished ${count} books?`));
});
