// @ts-check
import { escape, icons } from './card-html.mjs';

/** 接受 owner/repo 或 GitHub 仓库首页 URL；不接受其他站点、子页面或查询参数。 */
/** @param {unknown} value */
export function parseGitHubRepo(value) {
  let repo = String(value).trim();
  if (/^https:\/\//i.test(repo)) {
    const url = new URL(repo);
    if (url.hostname !== 'github.com' || url.port || url.username || url.password || url.search || url.hash) {
      throw new Error(`不是 GitHub 仓库首页：${value}`);
    }
    repo = url.pathname.replace(/^\/|\/$/g, '');
  }
  if (!/^[a-z\d](?:[a-z\d-]*[a-z\d])?\/[a-z\d_.-]+$/i.test(repo) || /\/(?:\.|\.\.)$/.test(repo)) {
    throw new Error(`仓库格式应为 owner/repo：${value}`);
  }
  const [owner, name] = repo.split('/');
  return { owner, name, fullName: repo, url: `https://github.com/${repo}` };
}


// 复用现有 Lucide 包生成静态 SVG，不把图标库发送给浏览器。
/** @type {Record<'repo' | 'star' | 'fork' | 'arrow', string>} */
const names = { repo: 'book-marked', star: 'star', fork: 'git-fork', arrow: 'arrow-up-right' };
/** @param {'repo' | 'star' | 'fork' | 'arrow'} name */
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[names[name]].body}</svg>`;

/**
 * @param {{ repo: string, description?: string }} props
 */
export function renderGitHubRepoCard({ repo, description }) {
  const data = parseGitHubRepo(repo);
  /** @param {'star' | 'fork'} kind */
  const count = (kind) => '<span class="github-repo-card__metric" data-metric="' + kind + '" hidden>' +
    icon(kind) + '<span data-value></span></span>';
  return `<github-repo-card class="github-repo-card" data-repo="${escape(data.fullName)}"${description !== undefined ? ' data-custom-description' : ''}>
  <a class="github-repo-card__link custom-card" href="${escape(data.url)}" target="_blank" rel="noopener noreferrer" aria-label="在 GitHub 上查看 ${escape(data.fullName)}">
    <span class="github-repo-card__header">${icon('repo')}<span class="github-repo-card__name"><span>${escape(data.owner)} / </span><strong>${escape(data.name)}</strong></span><span class="github-repo-card__arrow">${icon('arrow')}</span></span>
    <span class="github-repo-card__description" data-description>${escape(description ?? '在 GitHub 上查看项目源码与最新动态。')}</span>
    <span class="github-repo-card__meta" data-pagefind-ignore>
      <span class="github-repo-card__metric" data-language hidden><span class="github-repo-card__dot"></span><span data-value></span></span>
      ${count('star')}${count('fork')}
      <span class="github-repo-card__source">GitHub</span>
    </span>
  </a>
</github-repo-card>`;
}
