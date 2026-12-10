import { expect, test } from '@playwright/test';

/** Sound for reading: one plays at a time, and pressing it again stops it. */
test('rain and fireplace toggle, one at a time', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('myLibrary:lastBackupNudge', new Date().toISOString()));
  await page.goto('/');
  const sound = page.getByRole('group', { name: 'Sound for reading' });
  const rain = sound.getByRole('button', { name: 'Rain' });
  const fire = sound.getByRole('button', { name: 'Fireplace' });
  await expect(rain).toHaveAttribute('aria-pressed', 'false'); // nothing plays on its own
  await rain.click();
  await expect(rain).toHaveAttribute('aria-pressed', 'true');
  await fire.click();
  await expect(rain).toHaveAttribute('aria-pressed', 'false');
  await expect(fire).toHaveAttribute('aria-pressed', 'true');
  await fire.click();
  await expect(fire).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});
