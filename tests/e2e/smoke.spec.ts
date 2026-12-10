import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

/**
 * The brief's smoke test: add → shelf → open → edit note → close, then reload.
 * OCR runs for real (in the browser); Open Library is mocked so the test is
 * deterministic and works offline.
 */
const fixture = JSON.parse(readFileSync('tests/fixtures/cover-photo.json', 'utf8')) as {
  corners: [number, number][];
  size: [number, number];
};

test('add a book from a photo, write a note, and find it after a reload', async ({ page, isMobile }) => {
  const searches: string[] = [];
  await page.route('https://openlibrary.org/search.json*', (route) => {
    searches.push(new URL(route.request().url()).searchParams.get('q') ?? '');
    return route.fulfill({
      json: {
        docs: [
          { key: '/works/OL450063W', title: 'Frankenstein; or, The Modern Prometheus', author_name: ['Mary Shelley'], first_publish_year: 1818, number_of_pages_median: 240 },
        ],
      },
    });
  });
  await page.route('https://covers.openlibrary.org/**', (route) => route.abort());

  await page.goto('/?empty'); // dev builds start from an empty library with ?empty
  await page.getByRole('button', { name: 'Add your first book' }).click();
  const sheet = page.getByRole('dialog', { name: 'Add a book' });
  await expect(sheet).toBeVisible();

  // Photo
  const input = isMobile ? 'input[type=file][capture]' : 'input[type=file][accept="image/*"]:not([capture])';
  await sheet.locator(input).setInputFiles('tests/fixtures/cover-photo.jpg');

  // Straighten: drag each corner onto the cover
  const photo = page.getByRole('img', { name: 'Your photo of the cover' });
  await expect(sheet.getByRole('button', { name: 'Straighten cover' })).toBeVisible();
  const box = (await photo.boundingBox())!;
  const s = box.width / fixture.size[0];
  for (const [i, name] of ['Top-left', 'Top-right', 'Bottom-right', 'Bottom-left'].entries()) {
    const h = (await sheet.getByRole('button', { name: `${name} corner` }).boundingBox())!;
    await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + fixture.corners[i]![0] * s, box.y + fixture.corners[i]![1] * s, { steps: 4 });
    await page.mouse.up();
  }
  await sheet.getByRole('button', { name: 'Straighten cover' }).click();

  // Identify: OCR reads the cover, the lookup offers the match, one tap fills the form
  const match = sheet.getByRole('button', { name: /Frankenstein; or, The Modern Prometheus/ });
  await expect(match).toBeVisible({ timeout: 60_000 });
  expect(searches[0]?.toUpperCase()).toContain('FRANKENSTEIN');
  await match.click();
  await expect(sheet.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('Frankenstein');
  await expect(sheet.getByRole('textbox', { name: 'Author' })).toHaveValue('Mary Shelley');
  await sheet.getByRole('button', { name: 'Add to shelf' }).click();

  // Shelf: the book is there, focused
  await expect(sheet).toBeHidden();
  const spine = page.getByRole('button', { name: 'Frankenstein by Mary Shelley' });
  await expect(spine).toBeVisible();
  await expect(spine).toBeFocused();

  // Open, write a note, close
  await spine.click();
  const book = page.getByRole('dialog', { name: 'Frankenstein' });
  await expect(book).toBeVisible();
  const notes = book.getByRole('textbox', { name: 'Notes' });
  await notes.click();
  await page.keyboard.type('## The creature\nMore eloquent than his maker.');
  await expect(book.getByText('Saved')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(book).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  await expect(spine).toBeFocused();

  // Reload: the book and the note are still there
  await page.reload();
  await page.getByRole('button', { name: 'Frankenstein by Mary Shelley' }).click();
  const reopened = page.getByRole('dialog', { name: 'Frankenstein' });
  await expect(reopened.getByRole('heading', { name: 'The creature' })).toBeVisible();
  await expect(reopened.getByText('More eloquent than his maker.')).toBeVisible();
});
