import { test, expect, type Page } from '@playwright/test';
import { findEntry } from './post-list';

test.beforeEach(async ({ page }) => {
  await page.route('**/*', (route) => route.request().url().startsWith('http://127.0.0.1:4322')
    ? route.continue()
    : route.abort());
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const apply = () => {
      const root = document.documentElement.style;
      root.setProperty('--motion-title', '1s');
      root.setProperty('--motion-handoff', '200ms');
      root.setProperty('--motion-handoff-late', '120ms');
    };
    document.addEventListener('DOMContentLoaded', apply);
    document.addEventListener('astro:after-swap', apply);
  });
});

const titleAnimations = (page: Page) => page.evaluate(() => document.getAnimations()
  .filter((animation): animation is CSSAnimation => animation instanceof CSSAnimation && animation.animationName.startsWith('vt-title-'))
  .map((animation) => ({ name: animation.animationName, ...animation.effect!.getTiming() })));

test('调整标题动效令牌后，放大与缩小的淡变交接跟随总时长', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  // 单字标题在列表和文章内均不换行，可以覆盖缩小时的延后交接。
  const entry = await findEntry(page, '/article/2026/09/cat/');
  const list = page.url();
  await entry.click();
  await expect.poll(() => titleAnimations(page)).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'vt-title-grow-new', duration: 1000 }),
    expect.objectContaining({ name: 'vt-title-fade-out', duration: 200, delay: 0 }),
  ]));
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))));
  await page.goBack();
  await expect(page).toHaveURL(list);
  await expect.poll(() => titleAnimations(page)).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'vt-title-grow-old', duration: 1000 }),
    expect.objectContaining({ name: 'vt-title-fade-out', duration: 120, delay: 880 }),
  ]));
});

test('进度条的起笔延迟与逐段时长都来自令牌，不在脚本里另写毫秒', async ({ page }) => {
  await page.addInitScript(() => {
    const apply = () => {
      const root = document.documentElement.style;
      root.setProperty('--motion-progress-delay', '400ms');
      root.setProperty('--motion-progress-step', '700ms');
      root.setProperty('--motion-progress-ramp', '111ms');
      root.setProperty('--motion-progress-interval', '200ms');
      root.setProperty('--motion-page', '2s');
    };
    document.addEventListener('DOMContentLoaded', apply);
    document.addEventListener('astro:after-swap', apply);
  });
  await page.goto('/');
  await page.locator('.nav-progress').evaluate((element) => {
    const seen: string[] = [];
    Object.assign(window, { progressTransitions: seen });
    new MutationObserver(() => seen.push(element.style.transition)).observe(element, { attributes: true, attributeFilter: ['style'] });
  });
  await page.route('**/category/', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '分类', exact: true }).click();
  const seen = () => page.evaluate(() => (window as unknown as { progressTransitions: string[] }).progressTransitions.join('\n'));
  // 700 → 811 → 922：首段时长加上每段增量，增长间隔与分页时长无关。
  await expect.poll(seen).toContain('transform 700ms');
  await expect.poll(seen).toContain('transform 811ms');
  await expect.poll(seen).toContain('transform 922ms');
  await expect(page).toHaveURL('/category/');
});

test('慢导航结束后补满并淡出，无扫光，合计 200ms', async ({ page }) => {
  await page.goto('/');
  await page.route('**/category/', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await route.continue();
  });
  await page.locator('#site-nav a[href="/category/"]').click();
  await expect(page).toHaveURL('/category/');
  const progress = page.locator('.nav-progress');
  await expect(progress).toHaveCSS('transition-duration', '0.08s, 0.12s');
  await expect(progress).toHaveCSS('transition-delay', '0s, 0.08s');
  await expect(progress).toHaveCSS('opacity', '0');
  expect(await progress.evaluate(el => getComputedStyle(el, '::after').animationName)).toBe('none');
});

test('减少动态效果时慢导航仅显示静态提示，取消后不残留', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  let release!: () => void;
  const paused = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/category/', async (route) => {
    await paused;
    await route.continue();
  });
  await page.locator('#site-nav a[href="/category/"]').click();
  const progress = page.locator('.nav-progress');
  try {
    await expect(progress).toHaveCSS('opacity', '1');
    await expect(progress).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
    await expect(progress).toHaveCSS('transition-duration', '0s');
    await page.locator('#site-nav a[href="/about/"]').click();
    await expect(page).toHaveURL('/about/');
    await expect(progress).toHaveCSS('opacity', '0');
  } finally {
    release();
  }
});

test('分页只横移，前进与后退方向相反', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    document.addEventListener('astro:after-swap', () => {
      document.documentElement.style.setProperty('--motion-page', '1s');
    });
  });
  const animations = () => page.evaluate(() => document.getAnimations()
    .filter((a): a is CSSAnimation => a instanceof CSSAnimation)
    .map(a => a.animationName));
  await page.locator('.pager [rel=next]').click();
  await expect.poll(animations).toEqual(expect.arrayContaining(['vt-in-right', 'vt-out-left']));
  await page.goBack();
  await expect.poll(animations).toEqual(expect.arrayContaining(['vt-in-left', 'vt-out-right']));
});

test('主题图标仅在手动切换时转入，减少动态效果时保持静止', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const button = page.locator('#theme-btn');
  const icon = button.locator('svg:visible');
  await expect(icon).toHaveCSS('animation-name', 'none');
  for (const mode of ['light', 'dark', 'auto']) {
    await button.click();
    await expect(icon).toHaveClass(new RegExp(`\\bi-${mode}\\b`));
    await expect(icon).toHaveCSS('animation-name', 'icon-in');
    await expect(icon).toHaveCSS('animation-duration', '0.25s');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-switching');
  }
  await page.locator('#site-nav a[href="/category/"]').click();
  await expect(page).toHaveURL('/category/');
  await expect(icon).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button.click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
  await expect(icon).toHaveCSS('animation-name', 'none');
});

test('同色主题跳过整页过渡，连点后只保留最后的模式', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const root = page.locator('html');
  const button = page.locator('#theme-btn');
  await button.evaluate(el => (el as HTMLElement).click());
  await expect(root).toHaveAttribute('data-mode', 'light');
  await expect(root).not.toHaveAttribute('data-theme-switching');
  const started = await button.evaluate((el) => {
    const btn = el as HTMLElement;
    btn.click();
    const started = document.documentElement.hasAttribute('data-theme-switching');
    btn.click();
    return started;
  });
  expect(started).toBe(true);
  await expect(root).toHaveAttribute('data-mode', 'auto');
  await expect(root).toHaveAttribute('data-theme', 'github-light');
  await expect(root).not.toHaveAttribute('data-theme-switching');
  await page.reload();
  await expect(root).toHaveAttribute('data-mode', 'auto');
});

test('窄屏菜单、目录与搜索互切时旧面板不参与退场', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/article/2026/08/pixel-5-volte-troubleshooting/');
  await page.locator('#nav-btn').click();
  await expect(page.locator('#site-nav')).toHaveCSS('transition-duration', '0.16s, 0.16s, 0.16s');
  await page.locator('#toc-btn').click();
  await expect(page.locator('#site-nav')).toHaveCSS('transition-property', 'none');
  await expect(page.locator('#site-nav')).toBeHidden();
  await expect(page.locator('#header-toc')).toHaveCSS('transition-duration', '0.16s, 0.16s, 0.16s');
  await page.keyboard.press('Control+k');
  await expect(page.locator('#header-toc')).toHaveCSS('transition-property', 'none');
  await expect(page.locator('#header-toc')).toBeHidden();
  await expect(page.locator('#search-dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-btn')).toBeFocused();
  await expect(page.locator('#search-dialog')).toBeHidden();
});

for (const scenario of ['减少动态效果', '不支持文档过渡']) {
  test(`${scenario}时换页和主题切换不执行标题变形或整页动画`, async ({ page }) => {
    if (scenario === '减少动态效果') await page.emulateMedia({ reducedMotion: 'reduce' });
    else await page.addInitScript(() => Object.defineProperty(document, 'startViewTransition', { value: undefined }));
    await page.goto('/');
    const entry = await findEntry(page, '/article/2026/09/cat/');
    await entry.evaluate((link) => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await entry.click();
    await expect(page.locator('[data-post-title="post"]')).toBeVisible();
    expect(await titleAnimations(page)).toEqual([]);
    await expect(page.locator('#main')).toBeFocused();
    await page.locator('#theme-btn').click();
    await page.locator('#theme-btn').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'github-dark');
    await expect(page.locator('html')).not.toHaveAttribute('data-theme-switching');
    expect(await titleAnimations(page)).toEqual([]);
  });
}
