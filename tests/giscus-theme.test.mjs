import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { THEMES } from '../src/lib/browser/theme.ts';
import { resolveGiscusTheme } from '../src/lib/browser/giscus.ts';

const root = path.resolve(import.meta.dirname, '..');

test('Giscus 自定义主题 CSS 与站点明暗配色令牌保持一致', () => {
  for (const mode of ['light', 'dark']) {
    const css = readFileSync(path.join(root, `public/giscus/${mode}.css`), 'utf8');
    const colors = THEMES[mode].colors;
    assert.match(css, new RegExp(`--color-canvas-default:\\s*${colors.bg};`));
    assert.match(css, new RegExp(`--color-canvas-subtle:\\s*${colors['bg-soft']};`));
    assert.match(css, new RegExp(`--color-canvas-inset:\\s*${colors.paper};`));
    assert.match(css, new RegExp(`--color-fg-default:\\s*${colors.text};`));
    assert.match(css, new RegExp(`--color-fg-muted:\\s*${colors.muted};`));
    assert.match(css, new RegExp(`--color-border-default:\\s*${colors.border};`));
    assert.match(css, new RegExp(`--color-accent-fg:\\s*${colors.accent};`));
    assert.match(css, new RegExp(`--color-accent-subtle:\\s*${colors['accent-weak']};`));
  }
});

test('Giscus 主题解析在 HTTPS 使用自定义样式，HTTP 本地预览回退内置主题', () => {
  assert.equal(resolveGiscusTheme(false, 'https://blog.gytxtx.top'), 'https://blog.gytxtx.top/giscus/light.css');
  assert.equal(resolveGiscusTheme(true, 'https://blog.gytxtx.top'), 'https://blog.gytxtx.top/giscus/dark.css');
  assert.equal(resolveGiscusTheme(false, 'http://127.0.0.1:4322'), 'light');
  assert.equal(resolveGiscusTheme(true, 'http://127.0.0.1:4322'), 'transparent_dark');
});

test('Giscus 自定义主题在 _headers 中允许跨域加载', () => {
  const headers = readFileSync(path.join(root, 'public/_headers'), 'utf8');
  assert.match(headers, /\/giscus\/\*[\s\S]*Access-Control-Allow-Origin:\s*\*/);
});
