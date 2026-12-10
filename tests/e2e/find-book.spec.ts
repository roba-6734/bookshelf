import { expect, test, type Page } from '@playwright/test';

/**
 * Finding a book without photographing its cover: by ISBN, and by a photo of
 * the barcode (the live camera isn't available to the test browser, which is
 * itself a path worth testing). Open Library is mocked; the cover it returns
 * is a made-up dark green one, so the spine should come out green.
 */
const ISBN = '9780141439518';

async function mockOpenLibrary(page: Page) {
  const searches: string[] = [];
  await page.route('https://openlibrary.org/search.json*', (route) => {
    searches.push(new URL(route.request().url()).searchParams.get('q') ?? '');
    return route.fulfill({
      json: {
        docs: [
          { key: '/works/OL66554W', title: 'Pride and Prejudice', author_name: ['Jane Austen'], first_publish_year: 1813, number_of_pages_median: 351, cover_i: 14348537 },
        ],
      },
    });
  });
  await page.route('https://covers.openlibrary.org/**', (route) => route.fulfill({ path: 'tests/fixtures/ol-cover.jpg', contentType: 'image/jpeg' }));
  return searches;
}

const isGreen = (rgb: string) => {
  const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
  return g! > r! + 15 && g! > b! - 10;
};

test('add a book by typing its ISBN: filled in, with its cover', async ({ page }) => {
  const searches = await mockOpenLibrary(page);
  await page.goto('/?empty');
  await page.getByRole('button', { name: 'Add your first book' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add a book' });
  await sheet.getByRole('searchbox', { name: 'Find your book' }).fill('978-0-14-143951-8');
  await sheet.getByRole('button', { name: 'Search' }).click();

  await expect(sheet.getByRole('textbox', { name: 'Title' })).toHaveValue('Pride and Prejudice');
  await expect(sheet.getByRole('textbox', { name: 'Author' })).toHaveValue('Jane Austen');
  expect(new Set(searches)).toEqual(new Set([`isbn:${ISBN}`])); // dev mode runs the first search twice
  await expect(sheet.getByRole('img', { name: 'Cover from Open Library' })).toBeVisible();

  await sheet.getByRole('button', { name: 'Add to shelf' }).click();
  const spine = page.getByRole('button', { name: /^Pride and Prejudice by Jane Austen/ });
  await expect(spine).toBeVisible();
  expect(isGreen(await spine.evaluate((el) => getComputedStyle(el).backgroundColor))).toBe(true);
});

test('a mistyped ISBN says so instead of searching', async ({ page }) => {
  const searches = await mockOpenLibrary(page);
  await page.goto('/?empty');
  await page.getByRole('button', { name: 'Add your first book' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add a book' });
  await sheet.getByRole('searchbox', { name: 'Find your book' }).fill('978-0-14-143951-9');
  await sheet.getByRole('button', { name: 'Search' }).click();
  await expect(sheet.getByText('That ISBN doesn’t check out. Check the digits.')).toBeVisible();
  expect(searches).toEqual([]);
});

test('add a book from a photo of its barcode', async ({ page }) => {
  await mockOpenLibrary(page);
  await page.goto('/?empty');
  await page.getByRole('button', { name: 'Add your first book' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add a book' });
  await sheet.getByRole('button', { name: 'Scan the barcode' }).click();

  // no camera here: the scanner says so and offers a photo instead
  await expect(sheet.getByRole('alert')).toBeVisible({ timeout: 15_000 });
  const chooser = page.waitForEvent('filechooser');
  await sheet.getByRole('button', { name: 'Photograph the barcode instead' }).click();
  await (await chooser).setFiles('tests/fixtures/barcode-photo.jpg');

  await expect(sheet.getByRole('textbox', { name: 'Title' })).toHaveValue('Pride and Prejudice', { timeout: 15_000 });
  await sheet.getByRole('button', { name: 'Add to shelf' }).click();
  await expect(page.getByRole('button', { name: /^Pride and Prejudice by Jane Austen/ })).toBeVisible();
});
