import { expect, test } from '@playwright/test';

/**
 * Photograph a spine: a generated photo of a dark blue spine lying on a
 * table (top of the book on the left), framed with the starting corners,
 * stood upright, and shown on the shelf instead of the cloth spine.
 */
test('photograph the spine and see it on the shelf', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('myLibrary:lastBackupNudge', new Date().toISOString()));
  await page.goto('/');
  const shelfSpine = page.getByRole('button', { name: /^Moby Dick by/ });
  const clothWidth = (await shelfSpine.boundingBox())!.width;
  await shelfSpine.click();
  const book = page.getByRole('dialog', { name: 'Moby Dick' });
  await book.getByRole('button', { name: 'Photograph the spine' }).click();

  const sheet = page.getByRole('dialog', { name: 'Spine of Moby Dick' });
  const chooser = page.waitForEvent('filechooser');
  await sheet.getByRole('button', { name: /Choose a photo|Take photo/ }).first().click();
  await (await chooser).setFiles('tests/fixtures/spine-photo.jpg');
  await sheet.getByRole('button', { name: 'Straighten spine' }).click();
  await expect(sheet.getByText('This is how it will stand on your shelf.')).toBeVisible();
  await sheet.getByRole('button', { name: 'Use this spine' }).click();
  await expect(sheet).toBeHidden();
  await expect(book.getByRole('button', { name: 'Photograph the spine' })).toBeHidden();
  await expect(book.getByRole('button', { name: 'Retake spine photo' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(book).toBeHidden({ timeout: 10_000 });
  // the photo is the spine now: a dark blue image, and a little thinner than the cloth one
  await expect(shelfSpine).toHaveAttribute('data-photo', '');
  await expect.poll(() => shelfSpine.evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/^url\("blob:/);
  const photoWidth = (await shelfSpine.boundingBox())!.width;
  expect(photoWidth).not.toBe(clothWidth);

  // it survives a reload
  await page.reload();
  await expect.poll(() => page.getByRole('button', { name: /^Moby Dick by/ }).evaluate((el) => getComputedStyle(el).backgroundImage)).toMatch(/^url\("blob:/);
});
