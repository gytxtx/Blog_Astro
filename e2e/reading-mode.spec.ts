import { test, expect, type Page } from '@playwright/test';

const TECH_ARTICLE = '/article/2026/08/pixel-5-volte-troubleshooting/';
const PHOTO_ARTICLE = '/article/2026/12/before-i-forget/';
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

test('文章页的语义边界、元数据与无障碍树适配 Chrome 阅读模式', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(TECH_ARTICLE);

  // 唯一的 <article> 完整包含标题、元信息与正文，同时排除上下篇导航、评论区与目录。
  const article = page.locator('main article');
  await expect(article).toHaveCount(1);
  await expect(article).toHaveAttribute('itemtype', 'https://schema.org/BlogPosting');
  await expect(article.locator('h1[itemprop="headline"]')).toContainText('IMS 故障排查记录');
  await expect(article.locator('time[itemprop="datePublished"]')).toHaveCount(1);
  await expect(article.locator('[itemprop="author"] [itemprop="name"]')).toHaveText('KFACBT');
  await expect(article.locator('[itemprop="articleBody"]')).toHaveCount(1);

  await expect(article.locator('.post-pn')).toHaveCount(0);
  await expect(article.locator('#comments')).toHaveCount(0);
  await expect(article.locator('.toc')).toHaveCount(0);

  // 评论区作为独立的 complementary 地标与 comments 容器存在，避免混入阅读模式正文。
  const comments = page.locator('aside#comments.comments');
  await expect(comments).toHaveCount(1);
  await expect(page.getByRole('complementary', { name: '评论' })).toBeVisible();

  // <head> 输出作者与不含站点名后缀的 og:title，便于阅读器提取标题与作者。
  const meta = await page.evaluate(() => ({
    author: document.querySelector('meta[name="author"]')?.getAttribute('content'),
    articleAuthor: document.querySelector('meta[property="article:author"]')?.getAttribute('content'),
    ogTitle: document.querySelector('meta[property="og:title"]')?.getAttribute('content'),
    h1: document.querySelector('main article h1')?.textContent?.trim(),
  }));
  expect(meta.author).toBe('KFACBT');
  expect(meta.articleAuthor).toBe('KFACBT');
  expect(meta.ogTitle).toBe(meta.h1);

  // 去样式阅读时，文章元信息与作者栏保持空白分隔、不粘连。
  const headerText = await page.evaluate(() => ({
    meta: document.querySelector('.post-header .meta')?.textContent?.replace(/\s+/g, ' ').trim(),
    byline: document.querySelector('.post-header .byline')?.textContent?.replace(/\s+/g, ' ').trim(),
  }));
  expect(headerText.meta).toBe('2026年8月16日 玩机 1,378 字 约 6 分钟');
  expect(headerText.byline).toContain('KFACBT 更新于 ');

  // 无标题终端代码块不再向无障碍树暴露 "Terminal window" 或装饰性 Figcaption。
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const byId = new Map(nodes.map((node) => [node.nodeId, node]));
  const articleNode = nodes.find((node) => !node.ignored && node.role?.value === 'article');
  expect(articleNode, 'AXTree 应包含 article 节点').toBeTruthy();

  const articleSubtree: Array<{ role?: string; name?: string }> = [];
  const walk = (id: string) => {
    const node = byId.get(id);
    if (!node) return;
    if (!node.ignored) {
      articleSubtree.push({ role: node.role?.value, name: node.name?.value });
    }
    for (const childId of node.childIds ?? []) walk(childId);
  };
  walk(articleNode!.nodeId);

  expect(articleSubtree.some((item) => item.role === 'heading' && item.name === meta.h1)).toBe(true);
  expect(articleSubtree.some((item) => item.name?.includes('Terminal window'))).toBe(false);
  expect(articleSubtree.some((item) => item.role === 'Figcaption')).toBe(false);
  expect(articleSubtree.some((item) => item.name?.includes('滚动到此处后加载评论'))).toBe(false);
  expect(articleSubtree.some((item) => item.role === 'navigation' && item.name === '上一篇下一篇')).toBe(false);
});

test('文章页在桌面、侧边栏挤压视口和手机下保持目录对齐且无溢出', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(PHOTO_ARTICLE);
  const bodyTop = await page.locator('.post-article > .post-main').evaluate((el) => el.getBoundingClientRect().top);
  const tocTop = await page.locator('.post-side .toc').evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs(tocTop - bodyTop)).toBeLessThanOrEqual(2);

  // 模拟打开 Chrome 侧边栏阅读模式后主视口被挤压到 900px 宽度，以及手机 375px。
  for (const width of [900, 375]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    await expect(page.locator('main article h1')).toBeVisible();
  }
});

test('关于页卡片在纯文本提取中保留描述与标题分隔', async ({ page }) => {
  await page.goto('/about/');
  const firstCardText = await page.locator('.content-card').first().evaluate((el) => el.textContent?.replace(/\s+/g, ' ').trim());
  expect(firstCardText).toBe('Web 开发 - 语言 HTML CSS JavaScript');
});
