import { test, expect } from '@playwright/test';

test('заявка проходит анализ, маскирование, сохранение и проверку', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#ticket-list .ticket-row')).toHaveCount(3);
  await page.locator('#open-assistant').click();
  await page.locator('#title').fill('Подозрение на фишинг');
  await page.locator('select[name="channel"]').selectOption('Почта');
  await page.locator('#description').fill('Получено фишинговое письмо. Почта test@example.com');
  await page.locator('.analyze-button').click();
  await expect(page.locator('.draft')).toContainText('[EMAIL]');
  await expect(page.locator('.draft')).not.toContainText('test@example.com');
  await expect(page.locator('.warning')).toBeVisible();
  await page.locator('.save-ticket').click();
  const row = page.locator('#ticket-list-full .ticket-row').filter({ hasText: 'Подозрение на фишинг' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Нужна проверка');
  await expect(row).toContainText('Почта');
  page.once('dialog', dialog => dialog.accept());
  await row.getByRole('button', { name: 'Подтвердить проверку' }).click();
  await expect(row).toContainText('В работе');
  expect(errors).toEqual([]);
});
