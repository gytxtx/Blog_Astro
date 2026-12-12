import { test, expect } from '@playwright/test';

for (const width of [1680, 1280, 768, 640, 375]) {
  test.describe(`文章列表间距 ${width}px`, () => {
    // 触屏笔记本也会命中 any-pointer: coarse，不能只测试手机。
    test.use({ viewport: { width, height: 900 }, hasTouch: width !== 1280, isMobile: width <= 768 });

    test.beforeEach(async ({ page }) => {
      await page.route('**/*', (route) => {
        return route.request().url().startsWith('http://127.0.0.1:4322') ? route.continue() : route.abort();
      });
    });

    test('卡片有无摘要均保持相同内部间距，上下留白对称', async ({ page }) => {
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      // 在同一次布局中覆盖有、无摘要两种状态，不依赖某篇文章恰好缺少摘要。
      const summaries = page.locator('.entry > p');
      await expect(summaries.first()).not.toBeEmpty();
      await summaries.last().evaluate((element) => element.remove());
      const cards = await page.locator('.entry').evaluateAll((entries) => entries.map((entry) => {
        const css = getComputedStyle(entry);
        const children = Array.from(entry.children);
        const bounds = entry.getBoundingClientRect();
        const stats = entry.querySelector('.more .stats')!.getBoundingClientRect();
        return {
          hasSummary: children.some((child) => child.tagName === 'P'),
          paddingTop: parseFloat(css.paddingTop),
          paddingBottom: parseFloat(css.paddingBottom),
          spaceBelowStats: bounds.bottom - parseFloat(css.borderBottomWidth) - stats.bottom,
          readMoreHeight: entry.querySelector('.go')!.getBoundingClientRect().height,
          gaps: children.slice(1).map((child, index) => child.getBoundingClientRect().top - children[index].getBoundingClientRect().bottom),
        };
      }));
      expect(cards.length).toBeGreaterThan(0);
      for (const card of cards) {
        expect(card.paddingTop).toBe(width <= 640 ? 24 : 32);
        expect(card.paddingBottom).toBe(card.paddingTop);
        expect(card.spaceBelowStats).toBeCloseTo(card.paddingTop, 1);
        if (width !== 1280) expect(card.readMoreHeight).toBeGreaterThanOrEqual(44);
        for (const gap of card.gaps) expect(gap).toBeCloseTo(12, 1);
      }
      expect(cards.some((card) => card.hasSummary)).toBe(true);
      expect(cards.some((card) => !card.hasSummary)).toBe(true);
    });

    test('归档、分类和标签的行留白一致，左右对齐内容区', async ({ page }) => {
      await page.goto('/');
      const category = await page.locator('.entry .meta a').first().getAttribute('href');
      expect(category).toBeTruthy();
      const archive = await page.locator('#site-nav a[href^="/archive/"]').getAttribute('href');
      for (const path of [archive!, category!, '/tags/']) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const rows = await page.locator('.post-list li').evaluateAll((elements) => elements.map((element) => {
          const css = getComputedStyle(element);
          const bounds = element.getBoundingClientRect();
          const head = document.querySelector('.page-head')!.getBoundingClientRect();
          return { paddingTop: css.paddingTop, paddingBottom: css.paddingBottom, left: bounds.left - head.left, right: bounds.right - head.right };
        }));
        expect(rows.length).toBeGreaterThan(0);
        for (const row of rows) {
          expect(row).toEqual({ paddingTop: '12px', paddingBottom: '12px', left: 0, right: 0 });
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

      }
    });
  });
}
