import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRenderer } from 'rehype-expressive-code';
import { toHtml } from '@expressive-code/core/hast';
import ecReadingModePlugin from '../src/lib/markdown/ec-reading-mode.mjs';

const { ec: engine } = await createRenderer({
  themes: ['github-light'],
  plugins: [ecReadingModePlugin()],
});

test('无标题终端框的装饰顶栏改为 aria-hidden div，移除 Terminal window 并本地化复制按钮', async () => {
  const { renderedGroupAst } = await engine.render({ code: 'echo hello', language: 'sh' });
  const html = toHtml(renderedGroupAst);

  assert.match(html, /<div class="header" aria-hidden="true"><span class="title"><\/span><\/div>/);
  assert.ok(!html.includes('<figcaption'));
  assert.ok(!html.includes('Terminal window'));
  assert.match(html, /<div class="copy" data-pagefind-ignore="">/);
  assert.match(html, /title="复制代码"/);
  assert.match(html, /data-copied="已复制！"/);
});

test('无标题普通代码块也隐藏装饰顶栏，有标题代码块保留 figcaption', async () => {
  const plain = toHtml((await engine.render({ code: 'plain text', language: 'text' })).renderedGroupAst);
  assert.match(plain, /<div class="header" aria-hidden="true"><\/div>/);
  assert.ok(!plain.includes('<figcaption'));

  const titled = toHtml((await engine.render({
    code: 'export default {}',
    language: 'js',
    meta: 'title="astro.config.mjs"',
  })).renderedGroupAst);
  assert.match(titled, /<figcaption class="header"><span class="title">astro\.config\.mjs<\/span><\/figcaption>/);
  assert.ok(!titled.includes('Terminal window'));
});
