// @ts-check
import { defineConfig } from 'astro/config';
import expressiveCode from 'astro-expressive-code';
import sitemap from '@astrojs/sitemap';
import icon from 'astro-icon';
import { unified } from '@astrojs/markdown-remark';
import { remarkPlugins } from './src/lib/markdown/plugins.mjs';
import ecReadingModePlugin from './src/lib/markdown/ec-reading-mode.mjs';
import serifSubset from './src/integrations/serif-subset.mjs';
import { SITE } from './src/consts.ts';
import { THEMES } from './src/lib/browser/theme.ts';
import { getPageDates } from './src/lib/content/content-dates.mjs';
import { writeFile } from 'node:fs/promises';
import { redirects, caseRedirects } from './src/data/redirects.mjs';

const site = SITE.url;

export default defineConfig({
  site,
  // 页面地址统一使用末尾斜杠，动态旧地址直接跳到规范地址。
  trailingSlash: 'always',
  redirects: Object.fromEntries([...redirects].map(([from, to]) => [from.slice(0, -1), to])),
  integrations: [
    {
      name: 'legacy-redirects',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          const rules = [...redirects, ...caseRedirects].flatMap(([from, to]) =>
            [from, from.slice(0, -1)].map((url) => encodeURI(url) + ' ' + encodeURI(to) + ' 301'),
          );
          await writeFile(new URL('_redirects', dir), rules.join('\n') + '\n');
        },
      },
    },
    expressiveCode({
      themes: Object.values(THEMES).map((theme) => theme.name),
      // 明暗切换通过 <html data-theme="github-light|github-dark"> 控制
      themeCssSelector: (theme) =>
        `[data-theme="${theme.name.toLowerCase().replace(/\s+/g, '-')}"]`,
      plugins: [ecReadingModePlugin()],
    }),
    sitemap({
      // /blog/ 下只保留旧地址跳转，站点地图不再发布这些地址。
      // 纯分页地址（/page/N/、/archive/YYYY/page/N/）也不发布：正文条目已由首页与
      // 归档页的分页链路串通，抓取不依赖站点地图，收录这些近重复页只会摊薄抓取预算。
      filter: (page) => {
        const pathname = new URL(page).pathname;
        return !pathname.startsWith('/blog/') && !/\/page\/\d+\/?$/.test(pathname)
          && !redirects.has(decodeURI(pathname));
      },
      serialize(item) {
        const { modified } = getPageDates(new URL(item.url).pathname);
        return { ...item, lastmod: modified?.toISOString() };
      },
    }),
    // 图标：Lucide 图标集（@iconify-json/lucide），用法 <Icon name="lucide:sun" />；
    // 本地 SVG 放 src/icons/ 后用 <Icon name="文件名" />
    icon(),
    // 标题衬线字体按页面实际用字裁子集并自托管（/fonts/NotoSerifSC-Bold.woff2）
    serifSubset(),
  ],
  markdown: { processor: unified({ remarkPlugins }) },
});
