import { test, expect } from '@playwright/test';
import { unstable_dev } from 'wrangler';

test('首页批量读取，进入正文加一，并发计数不丢失且不同文章互不影响', async ({ page, request }) => {
  const server = await unstable_dev('worker.mjs', {
    ip: '127.0.0.1', port: 0, local: true, persist: false, logLevel: 'error',
    experimental: { disableExperimentalWarning: true, disableDevRegistry: true, watch: false },
  });
  try {
    const origin = `http://127.0.0.1:${server.port}`;
    const methods: string[] = [];
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.fulfill({ body: '' });
      if (url.pathname === '/api/views.json') methods.push(route.request().method());
      return route.continue();
    });
    await page.goto(origin);
    const cards = page.locator('.entry');
    const first = cards.first();
    const link = first.locator('h2 a');
    const path = (await link.getAttribute('href'))!;
    const counter = first.locator('[data-post-views]');
    await expect(counter).toHaveText('0 次浏览');
    await link.click();
    await expect(page.locator('.post-header [data-post-views]')).toHaveText('1 次浏览');
    await page.goBack();
    await expect(counter).toHaveText('1 次浏览');
    await expect(cards.nth(1).locator('[data-post-views]')).toHaveText('0 次浏览');
    expect(methods).toEqual(['GET', 'POST', 'GET']);

    const endpoint = origin + '/api/views.json?path=';
    const post = (key: string) => request.post(endpoint + encodeURIComponent(key), { headers: { origin } });
    expect((await post('/article/2000/01/missing/')).status()).toBe(400);
    expect((await request.post(endpoint + path, { headers: { origin: 'https://example.org' } })).status()).toBe(403);
    const writes = await Promise.all(Array.from({ length: 10 }, () => post(path)));
    expect(writes.every((response) => response.ok())).toBe(true);
    await page.reload();
    await expect(counter).toHaveText('11 次浏览');
  } finally {
    await server.stop();
  }
});

test('统计服务不可用时隐藏浏览量，不影响文章阅读', async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({ body: '' }));
  await page.route('**/api/views.json?*', (route) => route.fulfill({ status: 503 }));
  const response = page.waitForResponse((r) => r.url().includes('/api/views.json?'));
  await page.goto('/article/2026/09/cat/');
  expect((await response).status()).toBe(503);
  await expect(page.locator('[data-post-views]')).toBeHidden();
  await expect(page.locator('.post-header h1')).toBeVisible();
});
