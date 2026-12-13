import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

test('автономное демо использует движок и не отправляет данные наружу', async ({ page }) => {
  execFileSync(process.execPath, ['scripts/build-demo.mjs']);
  const files = {
    '/demo/': ['demo/index.html', 'text/html; charset=utf-8'],
    '/demo/app.js': ['demo/app.js', 'text/javascript; charset=utf-8'],
    '/src/engine.js': ['src/engine.js', 'text/javascript; charset=utf-8'],
    '/data/knowledge-base.json': ['data/knowledge-base.json', 'application/json']
  };
  const external = [];
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://helio-demo.test' || !files[url.pathname]) {
      external.push(url.href);
      await route.abort();
      return;
    }
    const [file, contentType] = files[url.pathname];
    await route.fulfill({ path: resolve('dist-demo', file), contentType });
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://helio-demo.test/demo/');
  await page.locator('#analyze').click();
  await expect(page.locator('#route')).toContainText('Сеть и VPN');
  await expect(page.locator('#draft')).toContainText('[EMAIL]');
  await page.locator('#scenario').selectOption('security');
  await page.locator('#analyze').click();
  await expect(page.locator('#route')).toContainText('P1');
  await expect(page.locator('#status')).toContainText('Нужна проверка');
  await page.locator('#approve').click();
  await expect(page.locator('#status')).toContainText('Проверка отмечена');
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
