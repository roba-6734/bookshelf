import { expect, test, type Page } from '@playwright/test';

/** Phase 5 acceptance: export, clear the browser data, import → an identical library. */
const snapshot = (page: Page) =>
  page.evaluate(async () => {
    // a dev-server URL, resolved in the browser, not by TypeScript
    const url = '/src/data/library.ts';
    const { library } = (await import(/* @vite-ignore */ url)) as typeof import('../../src/data/library');
    const s = await library.exportAll();
    const by = <T,>(k: keyof T) => (a: T, b: T) => String(a[k]).localeCompare(String(b[k]));
    const covers = await Promise.all(
      [...s.covers].sort(by('id')).map(async (c) => {
        const bytes = new Uint8Array(await c.blob.arrayBuffer());
        return [c.id, c.width, c.height, c.blob.type, bytes.length, bytes.reduce((h, x) => (h * 31 + x) >>> 0, 7)];
      }),
    );
    return JSON.stringify({
      books: [...s.books].sort(by('id')),
      notes: [...s.notes].sort(by('bookId')),
      quotes: [...s.quotes].sort(by('id')),
      shelves: [...s.shelves].sort(by('id')),
      covers,
    });
  });

test('export → clear → import gives back an identical library', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'same code path as desktop');
  await page.goto('/');
  await expect(page.getByRole('list', { name: 'Bookshelf' }).getByRole('button').first()).toBeVisible();

  // something beyond the seed: a note and a quote
  await page.getByRole('button', { name: /^Middlemarch by/ }).click();
  const book = page.getByRole('dialog', { name: 'Middlemarch' });
  await book.getByRole('textbox', { name: 'Notes' }).click();
  await page.keyboard.type('Unhistoric acts.');
  await book.getByRole('button', { name: 'Add quote' }).click();
  await book.getByRole('textbox', { name: 'Quote', exact: true }).fill('The growing good of the world.');
  await book.getByRole('button', { name: 'Save quote' }).click();
  await expect(book.getByRole('button', { name: 'Add quote' })).toBeFocused(); // form closed, quote saved
  await page.keyboard.press('Escape');
  await expect(book).toBeHidden();

  const before = await snapshot(page);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export library' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^my-library-\d{4}-\d{2}-\d{2}\.zip$/);
  const file = info.outputPath('library.zip');
  await download.saveAs(file);

  await page.goto('/?empty');
  await expect(page.getByText('Your shelf is empty.')).toBeVisible();
  await page.locator('footer input[type=file]').setInputFiles(file);
  const confirm = page.locator('dialog[open]');
  await expect(confirm.getByRole('heading')).toHaveText(/^Import \d+ books\?$/);
  await confirm.getByRole('button', { name: /^Import \d+ books$/ }).click();
  await expect(page.getByText(/^Imported \d+ books\.$/)).toBeVisible();

  expect(await snapshot(page)).toBe(before);
});
