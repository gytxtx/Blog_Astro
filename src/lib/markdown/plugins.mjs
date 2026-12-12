// @ts-check
import remarkBreaks from 'remark-breaks';
import remarkDirective from 'remark-directive';
import remarkNoLegacyIcons from './remark-no-legacy-icons.mjs';
import remarkReadingStats from './remark-reading-stats.mjs';
import remarkContentCards from './remark-content-cards.mjs';
import remarkGitHubRepoCard from './remark-github-repo-card.mjs';
import remarkImageComponents from './remark-image-components.mjs';
import { SITE } from '../../consts.ts';

// 阅读统计先读取原始文字，随后卡片与图片插件再改写节点。
// 各插件只声明所需的 mdast 字段，在 unified 入口统一适配类型。
/** @type {any[]} */
export const remarkPlugins = [
  remarkDirective,
  remarkNoLegacyIcons,
  remarkBreaks,
  remarkReadingStats,
  [remarkContentCards, { site: SITE.url }],
  remarkGitHubRepoCard,
  remarkImageComponents,
];
