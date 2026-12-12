import { test, expect, type Page } from '@playwright/test';

const ARTICLE = '/article/2026/08/pixel-5-volte-troubleshooting/';
const errors = new WeakMap<Page, string[]>();
test.use({ hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

test.beforeEach(async ({ page }) => {
  const messages: string[] = [];
  errors.set(page, messages);
  page.on('pageerror', (error) => messages.push(error.message));
  await page.route('**/*', (route) => {
    if (route.request().url().startsWith('http://127.0.0.1:4322')) return route.continue();
    if (route.request().url().startsWith('https://api.github.com/')) {
      return route.fulfill({ json: { description: '测试项目', language: 'TypeScript', stargazers_count: 12, forks_count: 0 } });
    }
    return route.abort();
  });
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
  await expect(page.locator('astro-error-overlay, vite-error-overlay')).toHaveCount(0);
  await expect(page).toHaveTitle(/KFACBT 的博客/);
});


for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1180, 820], [568, 320], [844, 390]]) {
  test(`触屏 ${width}×${height}：导航和阅读区域不溢出，按钮不被压缩`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ['/', '/tags/', ARTICLE]) {
      await page.goto(path);
      await expect(page.locator('main')).not.toBeEmpty();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      for (const selector of width <= 960 ? ['#nav-btn', '#search-btn', '#theme-btn'] : ['#search-btn', '#theme-btn']) {
        const button = page.locator(selector);
        await expect(button).toBeVisible();
        const box = await button.boundingBox();
        expect(box!.width).toBeGreaterThanOrEqual(44);
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }
      if (path === ARTICLE) {
        const tocButton = page.locator('#toc-btn');
        await expect(tocButton).toBeVisible();
        expect((await tocButton.boundingBox())!.width).toBe(44);
        await tocButton.click();
        const panel = page.locator('#header-toc');
        await panel.evaluate((element) => Promise.all(element.getAnimations().map((animation) => animation.finished)));
        const bounds = await panel.boundingBox();
        const header = await page.locator('.site-header').boundingBox();
        expect(bounds!.y).toBeGreaterThanOrEqual(header!.y + header!.height - 1);
        expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height);
        const last = panel.locator('a').last();
        await last.scrollIntoViewIfNeeded();
        expect((await last.boundingBox())!.y + (await last.boundingBox())!.height).toBeLessThanOrEqual(height);
        await tocButton.click();
        await expect(panel).toBeHidden();
      }
      const title = await page.locator('.brand').boundingBox();
      const actions = await page.locator('.header-actions').boundingBox();
      expect(title!.x + title!.width).toBeLessThanOrEqual(actions!.x);
    }
  });
}

test('横屏搜索充分利用可见高度，输入和关闭入口始终可用', async ({ page }) => {
  for (const [width, height] of [[568, 320], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('#search-btn').click();
    await page.getByPlaceholder('搜索文章').fill('Pixel');
    await expect(page.locator('#search-dialog').getByRole('link', { name: 'Google Pixel 5 开启 VoLTE 实录', exact: true })).toBeVisible();
    const bounds = await page.locator('#search-dialog').boundingBox();
    expect(bounds!.y).toBeLessThanOrEqual(24);
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(height);
    expect(bounds!.height).toBeGreaterThan(height * 0.8);
    const font = await page.getByPlaceholder('搜索文章').evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(font).toBeGreaterThanOrEqual(16);
    await page.getByRole('button', { name: '关闭搜索' }).click();
    await expect(page.locator('#search-btn')).toBeFocused();
  }
});

test('模拟软键盘缩小和移动视觉视口，搜索仍可关闭、进入结果及重新打开', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const viewport = Object.assign(new EventTarget(), { height: 844, offsetTop: 0 });
    Object.defineProperty(window, 'visualViewport', { value: viewport });
  });
  await page.goto('/');
  await page.locator('#search-btn').click();
  await page.getByPlaceholder('搜索文章').fill('Pixel');
  const result = page.locator('#search-dialog').getByRole('link', { name: 'Google Pixel 5 开启 VoLTE 实录', exact: true });
  await expect(result).toBeVisible();
  await page.evaluate(() => {
    Object.assign(window.visualViewport!, { height: 360, offsetTop: 40 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  const dialog = page.locator('#search-dialog');
  const bounds = await dialog.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(40);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(400);
  const input = await page.getByPlaceholder('搜索文章').boundingBox();
  expect(input!.y + input!.height).toBeLessThanOrEqual(400);
  await page.getByRole('button', { name: '关闭搜索' }).click();
  await expect(page.locator('#search-btn')).toBeFocused();
  await page.evaluate(() => {
    Object.assign(window.visualViewport!, { height: 844, offsetTop: 0 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await page.locator('#search-btn').click();
  await expect.poll(async () => (await dialog.boundingBox())!.height).toBeGreaterThan(360);
  await result.click();
  await expect(page).toHaveURL('/article/2025/10/google-pixel-5-volte/');
  await page.locator('#search-btn').click();
  await expect(page.getByPlaceholder('搜索文章')).toBeFocused();
  await page.getByRole('button', { name: '关闭搜索' }).click();
});

test('模拟横屏安全区，菜单可滚动到底部，搜索和按钮避开屏幕边缘', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(ARTICLE);
  await page.addStyleTag({ content: ':root { --safe-top: 20px; --safe-bottom: 20px; --safe-left: 44px; --safe-right: 44px; }' });
  const toggle = await page.locator('#nav-btn').boundingBox();
  const actions = await page.locator('.header-actions').boundingBox();
  expect(toggle!.x).toBeGreaterThanOrEqual(44);
  expect(actions!.x + actions!.width).toBeLessThanOrEqual(844 - 44);
  await page.getByRole('button', { name: '打开导航' }).click();
  const nav = page.getByRole('navigation', { name: '主导航' });
  const last = nav.getByRole('link', { name: '开往' });
  await last.scrollIntoViewIfNeeded();
  const link = await last.boundingBox();
  expect(link!.y + link!.height).toBeLessThanOrEqual(390 - 20);
  await page.locator('#search-btn').click();
  await expect(nav).not.toBeVisible();
  await expect(page.getByPlaceholder('搜索文章')).toBeFocused();
  const modal = await page.locator('#search-dialog').boundingBox();
  expect(modal!.x).toBeGreaterThanOrEqual(44);
  expect(modal!.y).toBeGreaterThanOrEqual(20);
  expect(modal!.x + modal!.width).toBeLessThanOrEqual(844 - 44);
  expect(modal!.y + modal!.height).toBeLessThanOrEqual(390 - 20);
  await page.getByRole('button', { name: '关闭搜索' }).click();
});

test('长表格和代码仅在容器内滚动', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(ARTICLE);
  await page.locator('.prose').evaluate((element) => {
    const table = document.createElement('table');
    table.innerHTML = `<tbody><tr>${'<td>long_unbroken_table_value</td>'.repeat(8)}</tr></tbody>`;
    element.prepend(table);
  });
  const table = page.locator('.prose table').first();
  expect(await table.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
  await table.evaluate((element) => { element.scrollLeft = 100; });
  expect(await table.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  const code = page.locator('.expressive-code pre').first();
  await code.evaluate((element) => {
    const line = document.createElement('div');
    line.textContent = 'long_code_line_'.repeat(80);
    element.append(line);
    element.scrollLeft = 100;
  });
  expect(await code.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('手机完整日期独占一行，分页与标签入口有足够触屏区域', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/tags/');
  const row = page.locator('.post-list.full-date li').first();
  const date = await row.locator('time').boundingBox();
  const title = await row.locator('.title').boundingBox();
  expect(title!.y).toBeGreaterThanOrEqual(date!.y + date!.height);
  expect((await page.locator('.cloud a').first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.goto('/');
  const pagerLink = page.locator('.pager a').first();
  if (await pagerLink.count()) {
    expect((await pagerLink.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test('平板菜单支持整行点击，跨断点旋转后重置展开状态', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/');
  await page.getByRole('button', { name: '打开导航' }).click();
  const nav = page.getByRole('navigation', { name: '主导航' });
  await expect(nav).toBeVisible();
  expect((await nav.getByRole('link', { name: '分类', exact: true }).boundingBox())!.width).toBeGreaterThan(500);
  await page.setViewportSize({ width: 1180, height: 820 });
  await expect(page.locator('#nav-btn')).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 820, height: 1180 });
  await expect(nav).not.toBeVisible();
  await page.getByRole('button', { name: '打开导航' }).click();
  await nav.getByRole('link', { name: '分类', exact: true }).click();
  await expect(page).toHaveURL('/category/');
  await expect(nav).not.toBeVisible();
});
