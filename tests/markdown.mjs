import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { remarkPlugins } from '../src/lib/markdown/plugins.mjs';

export const renderer = await createMarkdownProcessor({
  syntaxHighlight: false,
  smartypants: false,
  remarkPlugins,
});
