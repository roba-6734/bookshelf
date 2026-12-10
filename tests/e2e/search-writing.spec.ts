import { expect, test } from '@playwright/test';

/** Search finds a book by a word in one of its quotes, and the result opens it. */
test('search finds what you wrote', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('myLibrary:lastBackupNudge', new Date().toISOString()));
  await page.goto('/');
  await page.getByRole('button', { name: /^Moby Dick by/ }).click();
  const book = page.getByRole('dialog', { name: 'Moby Dick' });
  await book.getByRole('button', { name: 'Add quote' }).click();
  await book.getByRole('textbox', { name: 'Quote' }).fill('It is a damp, drizzly November in my soul.');
  await book.getByRole('textbox', { name: 'Page' }).fill('3');
  await book.getByRole('button', { name: 'Save quote' }).click();
  // Esc while the quote form is open closes only the form, so wait for it to go
  await expect(book.getByRole('button', { name: 'Add quote' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(book).toBeHidden({ timeout: 10_000 }); // the closing sequence takes about 2s

  await page.getByRole('searchbox', { name: 'Search books, notes and quotes' }).fill('drizzly novembr'.replace('novembr', 'november'));
  await expect(page.getByText('1 of', { exact: false })).toContainText('by your notes or quotes');
  const found = page.getByRole('region', { name: 'In your notes and quotes' });
  await expect(found.locator('mark')).toHaveText(['drizzly', 'November']);
  await found.getByRole('button', { name: /Moby Dick/ }).click();
  await expect(page.getByRole('dialog', { name: 'Moby Dick' })).toBeVisible();
});
