// @ts-check
import { readFileSync } from 'node:fs';

// 迁移基线只读。后续发文、新分类和新年份不产生旧站入口。
const baseline = readFileSync(new URL('../../urls-baseline-raw.xml', import.meta.url), 'utf8');
const paths = [...baseline.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => decodeURI(new URL(url).pathname));
const merged = new Map([
  ['/category/github/', '/category/技术/'],
  ['/category/易语言/', '/category/技术/'],
  ['/category/日常/', '/category/生活/'],
]);

/** @type {Map<string, string>} */
export const redirects = new Map(merged);
// Windows 文件系统不能同时写入仅大小写不同的两个 HTML 文件。
/** @type {Map<string, string>} */
export const caseRedirects = new Map();

for (const from of paths) {
  if (from === '/' || from === '/blog/2025/12/26/Site-Announcement/') continue; // e71a18a 删除旧公告
  const article = from.match(/^\/blog\/(\d{4}\/\d{2})\/\d{2}\/([^/]+)\/$/);
  if (article) {
    const [, month, slug] = article;
    const original = '/article/' + month + '/' + slug + '/';
    const to = original.toLowerCase();
    redirects.set(from, to);
    redirects.set('/blog/' + month + '/' + slug + '/', to);
    if (original !== to) caseRedirects.set(original, to);
  } else {
    const target = from.slice('/blog'.length);
    redirects.set(from, merged.get(target) ?? target);
  }
}

// 迁移后、冻结前两篇文章已经生成过日、月跳转页，按既有外链保留。
for (const [date, slug] of [['2026/10/31', 'MkDocs-Astro'], ['2026/12/09', 'Before-I-Forget']]) {
  const month = date.slice(0, 7);
  const to = '/article/' + month + '/' + slug.toLowerCase() + '/';
  for (const part of [date, month]) redirects.set('/blog/' + part + '/' + slug + '/', to);
}
