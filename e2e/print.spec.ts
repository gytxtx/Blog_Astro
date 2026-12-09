import { test, expect, type Page } from '@playwright/test';

const TECH_ARTICLE = '/article/2026/08/pixel-5-volte-troubleshooting/';
const errors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page, baseURL }) => {
  const messages: string[] = [];
  errors.set(page, messages);
  page.on('pageerror', (error) => messages.push(error.message));
  await page.route('**/*', (route) =>
    route.request().url().startsWith(baseURL!) ? route.continue() : route.abort(),
  );
});

test.afterEach(async ({ page }) => {
  expect(errors.get(page) ?? []).toEqual([]);
  await expect(page.locator('astro-error-overlay, vite-error-overlay')).toHaveCount(0);
});

test('文章页在打印视图下隐藏交互控件并优化排版与分页结构', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(TECH_ARTICLE);
  await page.emulateMedia({ media: 'print' });

  // 交互与导航控件全部隐藏，正文与版权页脚保持可见。
  for (const selector of [
    '.site-header',
    '.post-side',
    '.post-pn',
    '#comments',
    '#back-to-top',
    '.footer-links',
    '.expressive-code .copy',
  ]) {
    await expect(page.locator(selector).first()).toBeHidden();
  }

  await expect(page.locator('main article h1')).toBeVisible();
  await expect(page.locator('.post-header .meta')).toBeVisible();
  await expect(page.locator('.post-header .byline')).toBeVisible();
  await expect(page.locator('.prose')).toBeVisible();
  await expect(page.locator('.footer-copyright')).toBeVisible();

  // 布局切回 block 以避免 flex/subgrid 分页截断，代码块自动换行不裁剪。
  const layout = await page.evaluate(() => {
    const bodyStyle = getComputedStyle(document.body);
    const postLayout = document.querySelector('.post-layout');
    const postArticle = document.querySelector('.post-layout > .post-article');
    const codePre = document.querySelector('.expressive-code pre');
    const codeLine = document.querySelector('.expressive-code .ec-line .code');
    const table = document.querySelector('.prose table');
    return {
      bodyDisplay: bodyStyle.display,
      bodyBg: bodyStyle.backgroundColor,
      bodyColor: bodyStyle.color,
      postLayoutDisplay: postLayout ? getComputedStyle(postLayout).display : null,
      postArticleDisplay: postArticle ? getComputedStyle(postArticle).display : null,
      preOverflowX: codePre ? getComputedStyle(codePre).overflowX : null,
      codeWhiteSpace: codeLine ? getComputedStyle(codeLine).whiteSpace : null,
      tableDisplay: table ? getComputedStyle(table).display : null,
    };
  });

  expect(layout.bodyDisplay).toBe('block');
  expect(layout.bodyBg).toBe('rgb(255, 255, 255)');
  expect(layout.bodyColor).toBe('rgb(17, 17, 17)');
  expect(layout.postLayoutDisplay).toBe('block');
  expect(layout.postArticleDisplay).toBe('block');
  expect(layout.preOverflowX).toBe('visible');
  expect(layout.codeWhiteSpace).toBe('pre-wrap');
  if (layout.tableDisplay !== null) {
    expect(layout.tableDisplay).toBe('table');
  }
});

test('深色模式下打印视图仍切换为白底深字与浅色代码高亮', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));
  await page.emulateMedia({ colorScheme: 'dark', media: 'screen' });
  await page.goto(TECH_ARTICLE);

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'github-dark');

  // 切换到打印媒体，深色主题应自动覆盖为白底深字，代码高亮切回 --0（浅色）。
  await page.emulateMedia({ colorScheme: 'dark', media: 'print' });

  const printColors = await page.evaluate(() => {
    const bodyStyle = getComputedStyle(document.body);
    const ec = document.querySelector('.expressive-code');
    const token = document.querySelector<HTMLElement>(
      ".expressive-code .ec-line span[style^='--']:not([class])",
    );
    let expectedLightColor: string | null = null;
    if (token) {
      const probe = document.createElement('span');
      probe.style.color = token.style.getPropertyValue('--0').trim();
      document.body.append(probe);
      expectedLightColor = getComputedStyle(probe).color;
      probe.remove();
    }
    return {
      bodyBg: bodyStyle.backgroundColor,
      bodyColor: bodyStyle.color,
      ecCodeFg: ec ? getComputedStyle(ec).getPropertyValue('--ec-codeFg').trim() : null,
      tokenColor: token ? getComputedStyle(token).color : null,
      expectedLightColor,
    };
  });

  expect(printColors.bodyBg).toBe('rgb(255, 255, 255)');
  expect(printColors.bodyColor).toBe('rgb(17, 17, 17)');
  expect(printColors.ecCodeFg).toBe('#24292e');
  if (printColors.expectedLightColor) {
    expect(printColors.tokenColor).toBe(printColors.expectedLightColor);
  }
});

test('首页与友链页在打印视图下隐藏分页与阅读入口并保留主体列表', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.emulateMedia({ media: 'print' });

  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.entry .go').first()).toBeHidden();
  const pagerCount = await page.locator('.pager').count();
  if (pagerCount > 0) {
    await expect(page.locator('.pager')).toBeHidden();
  }
  await expect(page.locator('.intro h1')).toBeVisible();
  await expect(page.locator('.entry h2').first()).toBeVisible();

  await page.goto('/links/');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.friend-card').first()).toBeVisible();
  const cardBreakInside = await page.locator('.friend-grid > li').first().evaluate((el) => getComputedStyle(el).breakInside);
  expect(cardBreakInside).toBe('avoid');
});
