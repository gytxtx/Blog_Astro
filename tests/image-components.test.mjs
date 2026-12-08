import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import remarkDirective from 'remark-directive';
import remarkBreaks from 'remark-breaks';
import remarkReadingStats from '../src/lib/remark-reading-stats.mjs';
import remarkContentCards from '../src/lib/remark-content-cards.mjs';
import remarkGitHubRepoCard from '../src/lib/remark-github-repo-card.mjs';
import remarkImageComponents from '../src/lib/remark-image-components.mjs';
import {
  resolveCompareLabels,
  resolveGalleryColumns,
  resolveGalleryRatio,
} from '../src/lib/image-components.mjs';

const renderer = await createMarkdownProcessor({
  syntaxHighlight: false,
  smartypants: false,
  remarkPlugins: [
    remarkDirective,
    remarkBreaks,
    remarkReadingStats,
    [remarkContentCards, { site: 'https://blog.gytxtx.top' }],
    remarkGitHubRepoCard,
    remarkImageComponents,
  ],
});

test('独占一段的原生 Markdown 图片转为单图图框，行内图片保持原样', async () => {
  const withCaption = await renderer.render('![手机屏幕](/screen.png "手滑摔落后的漏液")');
  assert.match(withCaption.code, /<figure class="image-figure"><img src="\/screen\.png" alt="手机屏幕"><figcaption class="image-caption">手滑摔落后的漏液<\/figcaption><\/figure>/);
  assert.ok(!withCaption.code.includes('title='));

  const withoutCaption = await renderer.render('![白底截图](/white.png)');
  assert.match(withoutCaption.code, /<figure class="image-figure"><img src="\/white\.png" alt="白底截图"><\/figure>/);
  assert.ok(!withoutCaption.code.includes('<figcaption'));

  const inline = await renderer.render('行内图标 ![图标](/icon.png "提示") 与文字同行。');
  assert.ok(!inline.code.includes('image-figure'));
  assert.match(inline.code, /<p>行内图标 <img src="\/icon\.png" alt="图标" title="提示"> 与文字同行。<\/p>/);

  const singleNewline = await renderer.render('第一行\n第二行\n![示意](/step.png "就像这样")\n收尾文字');
  assert.match(
    singleNewline.code,
    /<p>第一行<br>\n?第二行<\/p>\n?<figure class="image-figure"><img src="\/step\.png" alt="示意"><figcaption class="image-caption">就像这样<\/figcaption><\/figure>\n?<p>收尾文字<\/p>/,
  );
});

test('gallery 按张数自动排布列数，并支持手动 columns、ratio 与多种排版写法', async () => {
  const two = await renderer.render(':::gallery\n![一](/1.png "图一")\n![二](/2.png)\n:::');
  assert.match(two.code, /<div class="image-gallery" data-columns="2" data-ratio="4\/3">/);
  assert.equal((two.code.match(/<figure class="image-gallery__item">/g) ?? []).length, 2);
  assert.match(two.code, /<figcaption class="image-caption">图一<\/figcaption>/);
  assert.equal((two.code.match(/<figcaption/g) ?? []).length, 1);

  const three = await renderer.render(':::gallery\n![一](/1.png)\n\n![二](/2.png)\n\n![三](/3.png)\n:::');
  assert.match(three.code, /data-columns="3" data-ratio="4\/3"/);

  const four = await renderer.render(':::gallery{ratio=16/9}\n- ![一](/1.png)\n- ![二](/2.png)\n- ![三](/3.png)\n- ![四](/4.png)\n:::');
  assert.match(four.code, /data-columns="2" data-ratio="16\/9"/);

  const five = await renderer.render(':::gallery\n![1](/1.png)\n![2](/2.png)\n![3](/3.png)\n![4](/4.png)\n![5](/5.png)\n:::');
  assert.match(five.code, /data-columns="3" data-ratio="4\/3"/);

  const override = await renderer.render(':::gallery{columns=2 ratio=auto}\n![1](/1.png)\n![2](/2.png)\n![3](/3.png)\n:::');
  assert.match(override.code, /data-columns="2" data-ratio="auto"/);
});

test('compare 输出两张并排对比卡片，优先取 title 并在缺省时回退默认标签', async () => {
  const custom = await renderer.render(':::compare\n![优选前](/before.png "优化前")\n![优选后](/after.png "优化后")\n:::');
  assert.match(custom.code, /<div class="image-compare">/);
  assert.match(custom.code, /<figure class="image-compare__item"><img src="\/before\.png" alt="优选前"><figcaption class="image-caption">优化前<\/figcaption><\/figure>/);
  assert.match(custom.code, /<figure class="image-compare__item"><img src="\/after\.png" alt="优选后"><figcaption class="image-caption">优化后<\/figcaption><\/figure>/);

  const fallback = await renderer.render(':::compare\n- ![旧图](/old.png)\n- ![新图](/new.png "新版")\n:::');
  assert.match(fallback.code, /<figcaption class="image-caption">对比前<\/figcaption>/);
  assert.match(fallback.code, /<figcaption class="image-caption">新版<\/figcaption>/);
});

test('支持引用式图片，转义图注特殊字符，并保留代码块示例原样', async () => {
  const markdown = [
    '![引用图][img1]',
    '',
    ':::compare',
    '![图A][img1]',
    '![图B][img2]',
    ':::',
    '',
    '```md',
    ':::gallery',
    '![示例](/demo.png)',
    ':::',
    '```',
    '',
    '[img1]: /a.png "<script> & 引号"',
    '[img2]: /b.png',
  ].join('\n');
  const { code } = await renderer.render(markdown);
  assert.ok(code.includes('&#x3C;script> &#x26; 引号'));
  assert.ok(!code.includes('<script>'));
  assert.ok(code.includes(':::gallery'));
  assert.match(code, /<figcaption class="image-caption">对比后<\/figcaption>/);
});

test('错误写法在构建期报错并附带源位置', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const [markdown, pattern] of [
    [':::gallery{columns=4}\n![1](/1.png)\n![2](/2.png)\n:::', /columns/],
    [':::gallery{ratio=21/9}\n![1](/1.png)\n![2](/2.png)\n:::', /ratio/],
    [':::gallery{caption="总图注"}\n![1](/1.png)\n![2](/2.png)\n:::', /仅支持 columns 和 ratio/],
    [':::gallery\n![只有一张](/1.png)\n:::', /至少需要 2 张图片/],
    [':::gallery\n![1](/1.png)\n\n这里混了说明文字\n:::', /只能放置图片/],
    [':::compare{columns=2}\n![1](/1.png)\n![2](/2.png)\n:::', /不支持额外属性/],
    [':::compare\n![1](/1.png)\n:::', /必须且只能包含 2 张图片/],
    [':::compare\n![1](/1.png)\n![2](/2.png)\n![3](/3.png)\n:::', /必须且只能包含 2 张图片/],
    [':::compare\n![1][missing]\n![2](/2.png)\n:::', /只能放置图片/],
  ]) {
    await assert.rejects(renderer.render(markdown), (error) => {
      assert.match(error.message, pattern);
      assert.ok(error.line >= 1);
      return true;
    });
  }
});

test('图片组件辅助函数按约定解析列数、比例与默认对比标签', () => {
  assert.equal(resolveGalleryColumns(2, undefined), 2);
  assert.equal(resolveGalleryColumns(3, undefined), 3);
  assert.equal(resolveGalleryColumns(4, undefined), 2);
  assert.equal(resolveGalleryColumns(5, undefined), 3);
  assert.equal(resolveGalleryColumns(5, 2), 2);
  assert.equal(resolveGalleryRatio(undefined), '4/3');
  assert.equal(resolveGalleryRatio('auto'), 'auto');
  assert.deepEqual(resolveCompareLabels(undefined, ''), ['对比前', '对比后']);
  assert.deepEqual(resolveCompareLabels(' 优化前 ', '优化后'), ['优化前', '优化后']);
});
