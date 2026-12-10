import { expect, test } from '@playwright/test';

/**
 * Photograph a page, tap the lines, save them as a quote. The page is a
 * generated photo of public-domain text (Pride and Prejudice) with "217" in
 * the bottom margin; the text is read for real, in the browser.
 */
test('save a quote from a photo of the page', async ({ page }) => {
  // the seeded library; keep the backup reminder out of the way
  await page.addInitScript(() => localStorage.setItem('myLibrary:lastBackupNudge', new Date().toISOString()));
  await page.goto('/');
  await page.getByRole('button', { name: /^Pride and Prejudice by/ }).click();
  const book = page.getByRole('dialog', { name: 'Pride and Prejudice' });
  await book.getByRole('button', { name: 'Add quote' }).click();
  await book.locator('input[type=file][capture]').setInputFiles('tests/fixtures/page-photo.jpg');

  const lines = book.getByRole('group', { name: 'Lines on the page' });
  await expect(lines).toBeVisible({ timeout: 60_000 });
  await expect(lines.getByText('Found page 217.', { exact: false })).toBeVisible();
  for (const start of ['However little known', 'man may be on his first', 'hood, this truth'])
    await lines.getByRole('button', { name: new RegExp(`^${start}`) }).click();
  await lines.getByRole('button', { name: 'Use 3 lines' }).click();

  await expect(book.getByRole('textbox', { name: 'Quote' })).toHaveValue(
    /^However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the$/,
  );
  await expect(book.getByRole('textbox', { name: 'Page' })).toHaveValue('217');
  await book.getByRole('button', { name: 'Save quote' }).click();
  await expect(book.locator('figcaption', { hasText: 'p. 217' })).toBeVisible();
});
