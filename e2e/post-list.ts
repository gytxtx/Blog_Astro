import type { Page } from '@playwright/test';

// 固定内容的用例可以指明文章，但不能假设它仍在首页。
export async function findEntry(page: Page, path: string) {
  const link = page.locator('.entry h2 a[href="' + path + '"]');
  const visited = new Set<string>();
  while (!visited.has(page.url())) {
    visited.add(page.url());
    if (await link.count()) return link;
    const next = page.locator('.pager a[rel="next"]');
    if (!(await next.count())) break;
    await page.goto((await next.getAttribute('href'))!);
  }
  throw new Error('文章列表缺少 ' + path);
}
