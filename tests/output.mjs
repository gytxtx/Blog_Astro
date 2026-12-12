import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decodeHTML, decodeXML } from 'entities';
import { SITE } from '../src/consts.ts';
import { redirects } from '../src/data/redirects.mjs';

const read = (path, encoding = 'utf8') => readFileSync(new URL('../dist' + path, import.meta.url), encoding);
const articles = Object.keys(JSON.parse(read('/api/views.json')));

function localPath(url) {
  const parsed = new URL(url);
  assert.equal(parsed.origin, SITE.url);
  return decodeURI(parsed.pathname);
}

test('站点地图与公开文章一致，描述、更新日期、字数及分享图可用', () => {
  assert.ok(articles.length);
  const expected = new Set([...articles, '/about/', '/links/']);
  const maps = [...read('/sitemap-index.xml').matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.ok(maps.length);
  for (const [, map] of maps) {
    for (const [, entry] of read(localPath(map)).matchAll(/<url>([\s\S]*?)<\/url>/g)) {
      const path = localPath(entry.match(/<loc>([^<]+)<\/loc>/)[1]);
      assert.ok(!redirects.has(path) && !/\/page\/\d+\/$/.test(path), path);
      const modified = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
      const article = path.startsWith('/article/');
      if (!article && !['/about/', '/links/'].includes(path)) {
        assert.equal(modified, undefined, path);
        continue;
      }
      assert.ok(expected.delete(path), '非预期或重复的内容页 ' + path);
      const html = read(path + 'index.html');
      const json = JSON.parse(html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)[1]);
      assert.equal(json.url, SITE.url + encodeURI(path), path);
      assert.ok(Number.isFinite(Date.parse(modified)), path);
      assert.equal(new Date(json.dateModified).toISOString(), new Date(modified).toISOString(), path);
      assert.equal(json['@type'], article ? 'BlogPosting' : 'WebPage', path);
      if (!article) continue;
      const meta = Object.fromEntries([...html.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g)]
        .map(([, key, value]) => [key, decodeHTML(value)]));
      assert.ok(meta.description?.trim(), path);
      assert.equal(meta['og:description'], meta.description, path);
      assert.equal(json.description, meta.description, path);
      assert.equal(meta['article:modified_time'], json.dateModified, path);
      assert.ok(Number.isInteger(json.wordCount) && json.wordCount > 0, path);
      assert.equal(meta['og:image'], json.image, path);
      const png = read(localPath(json.image), null);
      assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', path);
      assert.ok(png.length > 1024, path);
    }
  }
  assert.deepEqual([...expected], []);
});

test('RSS 按日期倒序收录全部公开文章，包含全文和绝对站内地址', () => {
  const feed = read('/rss.xml');
  assert.match(feed, /<language>zh-CN<\/language>/);
  let previous = Infinity;
  const paths = [];
  for (const [, item] of feed.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const path = localPath(item.match(/<link>([^<]+)<\/link>/)[1]);
    paths.push(path);
    const date = Date.parse(item.match(/<pubDate>([^<]+)<\/pubDate>/)[1]);
    assert.ok(date <= previous, path);
    previous = date;
    const body = decodeXML(item.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/)[1]);
    assert.ok(body.trim(), path);
    assert.doesNotMatch(body, /\b(?:src|href|poster)="\/(?!\/)/, path);
    if (path === '/article/2025/03/first-article/') {
      assert.match(item, /<title>本站的第一篇文章<\/title>/);
      assert.match(body, /为什么选用 Material for MkDocs/);
    }
  }
  assert.deepEqual(paths.sort(), [...articles].sort());
});

test('构建字体与原版权、OFL 全文一起发布', () => {
  assert.equal(read('/fonts/NotoSerifSC-Bold.woff2', null).subarray(0, 4).toString(), 'wOF2');
  for (const [name, copyright] of [
    ['Sans', '© 2014-2021 Adobe (http://www.adobe.com/).'],
    ['Serif', '© 2017-2024 Adobe (http://www.adobe.com/).'],
  ]) {
    const license = read('/fonts/OFL-Noto' + name + 'SC.txt');
    for (const text of [copyright, 'SIL OPEN FONT LICENSE Version 1.1', 'PERMISSION & CONDITIONS',
      'contains the above copyright notice and this license.', 'OTHER DEALINGS IN THE FONT SOFTWARE.']) {
      assert.ok(license.includes(text), name + ' ' + text);
    }
  }
});
