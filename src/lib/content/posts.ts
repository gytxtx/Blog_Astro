import { getCollection, type CollectionEntry } from 'astro:content';
import { formatContentDate } from './content-date-display.mjs';
import { articleUrl } from './post-url.mjs';
export { categorySlug } from './post-groups';

export type Post = CollectionEntry<'blog'>;

export { PAGE_SIZE } from '../../consts';

/** 文章地址按年、月分层，slug 统一小写；日期取 front matter 的 pubDate（UTC）。 */
export function postUrl(post: Post): string {
  return articleUrl(post.data.pubDate, post.data.slug);
}
/** 评论标识与分享图保留原始 slug 和 UTC 日，不再据此生成跳转。 */
export function postOgPath(post: Post): string {
  return post.data.pubDate.toISOString().slice(0, 10).replaceAll('-', '/') + '/' + post.data.slug;
}

const byDateDesc = (a: Post, b: Post) =>
  b.data.pubDate.valueOf() - a.data.pubDate.valueOf();

export async function getPosts(): Promise<Post[]> {
  // 开发服务器包含草稿，生产构建仍统一排除草稿及其索引、旧地址和分享图。
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  const urls = new Map<string, string>();
  for (const post of posts) {
    const url = postUrl(post);
    const previous = urls.get(url);
    if (previous) throw new Error(`文章 URL 冲突：${url}（${previous} 与 ${post.id}）`);
    urls.set(url, post.id);
  }
  return posts.sort(byDateDesc);
}

/** 博客索引顺序：置顶在前，其余按日期倒序（对应 Material 的 pin 行为） */
export async function getPostsForIndex(): Promise<Post[]> {
  const posts = await getPosts();
  return [...posts.filter((p) => p.data.pin), ...posts.filter((p) => !p.data.pin)];
}

/** "2026年8月16日"，withYear=false 时为 "8月16日"。读者可见日期统一按 UTC+8；URL 仍按 UTC。 */
export function formatDate(d: Date, withYear = true): string {
  return formatContentDate(d, withYear);
}

/** 优先使用 description；缺省时从正文生成限长的纯文本摘要。 */
export function excerpt(post: Post, max = 100): string {
  const description = post.data.description?.trim();
  if (description) return description;
  const body = post.body ?? '';
  // 行内代码先换成占位符，剥完记号再放回，代码里的 * # 等字符原样保留
  const codes: string[] = [];
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`\n]+)`/g, (_, code: string) => `\u0000${codes.push(code) - 1}\u0000`)
    // 标题行不进摘要（如「## 起因」）
    .replace(/^#{1,6}\s.*$/gm, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^:{3,}.*$/gm, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    // 只剥 Markdown 记号；正文里的 2025-12-25、snake_case 之类保留
    .replace(/^\s*([-+*]|\d+\.)\s+/gm, ' ')
    .replace(/-{3,}|_{2,}|\*{1,3}/g, ' ')
    .replace(/[#>`~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => codes[Number(i)]);
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** glob 已在导入 Markdown 时计算统计数据，列表无需再渲染正文。 */
function readingStats(post: Post) {
  return post.rendered?.metadata?.frontmatter as { minutes?: number; words?: number } | undefined;
}

export function readingTime(post: Post): number {
  return post.data.readtime || readingStats(post)?.minutes || 1;
}

export function wordCount(post: Post): number {
  return readingStats(post)?.words ?? 0;
}

/** "3,456 字" */
export function formatWords(n: number): string {
  return `${n.toLocaleString('zh-CN')} 字`;
}
