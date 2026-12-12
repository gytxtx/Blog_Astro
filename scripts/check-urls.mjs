// @ts-check
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PAGE_SIZE } from '../src/consts.ts';
import { redirects, caseRedirects } from '../src/data/redirects.mjs';
import { markdown } from '../src/lib/content/content-dates.mjs';
import { articleUrl } from '../src/lib/content/post-url.mjs';

const dist = path.resolve(import.meta.dirname, '../dist');
const pages = new Set(['/', '/about/', '/links/', '/tags/', '/category/']);
const articles = new Set();
/** @type {Map<number, number>} */
const years = new Map();

// 从源文章独立计算正式页，避免用同一构建中可能一并漏掉文章的 sitemap 当基线。
for (const file of globSync('**/*.md', { cwd: 'src/content/blog' })) {
  const { data } = markdown(readFileSync(path.join('src/content/blog', file), 'utf8'));
  if (data.draft) continue;
  assert.ok(data.pubDate && data.slug, file);
  const date = new Date(data.pubDate);
  const article = articleUrl(date, data.slug);
  assert.ok(!articles.has(article), '文章地址冲突 ' + article);
  articles.add(article);
  pages.add(article);
  const year = date.getUTCFullYear();
  years.set(year, (years.get(year) ?? 0) + 1);
  for (const category of data.categories ?? []) pages.add('/category/' + category.toLowerCase() + '/');
}

/** @param {string} root @param {number} count */
function addPages(root, count) {
  pages.add(root);
  for (let i = 2; i <= Math.ceil(count / PAGE_SIZE); i++) pages.add(root + 'page/' + i + '/');
}
addPages('/', articles.size);
for (const [year, count] of years) addPages('/archive/' + year + '/', count);

const actual = new Set(globSync('**/index.html', { cwd: dist })
  .map((file) => '/' + file.replaceAll('\\', '/').slice(0, -'index.html'.length)));
assert.deepEqual(actual, new Set([...pages, ...redirects.keys()]));
const views = JSON.parse(readFileSync(path.join(dist, 'api/views.json'), 'utf8'));
assert.deepEqual(views, Object.fromEntries([...articles].map((url) => [url, null])));

const rules = readFileSync(path.join(dist, '_redirects'), 'utf8').trim().split(/\r?\n/).map(decodeURI);
const expected = [];
for (const [from, to] of [...redirects, ...caseRedirects]) {
  assert.ok(!pages.has(from) && pages.has(to), '跳转覆盖正文或目标不是正式页 ' + from + ' → ' + to);
  for (const source of [from, from.slice(0, -1)]) expected.push(source + ' ' + to + ' 301');
  if (caseRedirects.has(from)) continue;
  const html = readFileSync(path.join(dist, from, 'index.html'), 'utf8');
  const target = html.match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1];
  assert.equal(decodeURI(target ?? ''), to, from);
  assert.match(html, /name="robots" content="noindex"/, from);
}
assert.deepEqual(rules.sort(), expected.sort());
console.log('URL 验收通过：%d 篇文章，%d 个正式页，%d 个静态跳转，%d 条 301 规则。',
  articles.size, pages.size, redirects.size, rules.length);
