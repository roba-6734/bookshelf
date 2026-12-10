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
