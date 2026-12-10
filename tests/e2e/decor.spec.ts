import { expect, test } from '@playwright/test';

/** Dressing the shelf: wood and the object at each end, kept after a reload. */
test('choose the wood and what stands at each end', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('myLibrary:lastBackupNudge', new Date().toISOString()));
  await page.goto('/');
  const style = page.getByRole('group', { name: 'Your shelf' });
  await style.getByRole('combobox', { name: 'Wood' }).selectOption('oak');
  await style.getByRole('combobox', { name: 'Left end' }).selectOption('lamp');
  await style.getByRole('combobox', { name: 'Right end' }).selectOption('none');

  const shelf = page.locator('[data-wood]').first();
  await expect(shelf).toHaveAttribute('data-wood', 'oak');
  await expect(shelf.locator('[data-side="start"][class*="lamp"]')).toHaveCount(1);
  await expect(shelf.locator('[data-side="end"]')).toHaveCount(0);

  await page.reload();
  await expect(page.locator('[data-wood]').first()).toHaveAttribute('data-wood', 'oak');
  await expect(page.getByRole('combobox', { name: 'Left end' })).toHaveValue('lamp');
});
