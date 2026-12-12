import { test, expect } from '@playwright/test';

for (const width of [1280, 640, 375]) {
  test(`上下篇导航 ${width}px：边界提示独占一行，链接保持可用`, async ({ page, baseURL, request }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', (route) => route.request().url().startsWith(baseURL!)
      ? route.continue()
      : route.abort());
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    // RSS 按发布时间倒序，不受首页置顶影响。核对相邻文章的实际目标。
    const feed = await (await request.get('/rss.xml')).text();
    const paths = [...feed.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map(([, url]) => new URL(url).pathname);
    expect(paths.length).toBeGreaterThanOrEqual(3);
    for (const index of [0, Math.floor(paths.length / 2), paths.length - 1]) {
      const path = paths[index];
      await page.goto(path);
      await expect(page.locator('main h1')).not.toBeEmpty();
      await expect(page.locator('astro-error-overlay, vite-error-overlay')).toHaveCount(0);
      await page.evaluate(() => document.fonts.ready);
      const nav = page.getByRole('navigation', { name: '上一篇下一篇' });
      await nav.scrollIntoViewIfNeeded();
      await expect(nav.locator(':scope > *')).toHaveCount(2);
      const neighbors = [paths[index + 1], paths[index - 1]].filter(Boolean);
      expect(await nav.locator('a').evaluateAll((links) => links.map((a) => a.getAttribute('href')))).toEqual(neighbors);

      const cards = await nav.locator(':scope > *').evaluateAll((elements) => elements.map((element) => {
        const direction = element.querySelector('.dir')!.getBoundingClientRect();
        const content = element.querySelector('.none, b')!.getBoundingClientRect();
        const bounds = element.getBoundingClientRect();
        return {
          directionBottom: direction.bottom, contentTop: content.top,
          left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom,
          contentLeft: content.left, contentRight: content.right,
        };
      }));
      for (const card of cards) {
        expect(card.contentTop).toBeGreaterThanOrEqual(card.directionBottom);
        expect(card.contentLeft).toBeGreaterThanOrEqual(card.left);
        expect(card.contentRight).toBeLessThanOrEqual(card.right);
      }
      if (width <= 640) expect(cards[1].top).toBeCloseTo(cards[0].bottom, 1);
      else expect(cards[0].top).toBe(cards[1].top);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

      if (neighbors.length === 1) {
        await expect(nav.locator('.none')).toHaveText(index === 0 ? '已是最新一篇' : '已是最早一篇');
      }
      await nav.locator('a').first().click();
      await expect(page).toHaveURL(neighbors[0]);
      await expect(page.locator('main h1')).not.toBeEmpty();
    }
    expect(errors).toEqual([]);
  });
}
