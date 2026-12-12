import { createRepoLoader } from './github-metadata';

const getMetadata = createRepoLoader();
const compactNumber = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

class GitHubRepoCard extends HTMLElement {
  #started = false;
  #observer?: IntersectionObserver;

  connectedCallback() {
    if (this.#started) return;
    if ('IntersectionObserver' in window) {
      this.#observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          this.#observer?.disconnect();
          void this.#load();
        }
      }, { rootMargin: '200px' });
      this.#observer.observe(this);
    } else {
      void this.#load();
    }
  }

  disconnectedCallback() {
    this.#observer?.disconnect();
  }

  async #load() {
    if (this.#started) return;
    const repo = this.dataset.repo;
    // 也校验直接写在 HTML 里的实例，确保网络请求始终限定在 GitHub 仓库 API。
    if (!repo || !/^[a-z\d-]+\/[a-z\d_.-]+$/i.test(repo)) return;
    this.#started = true;
    this.setAttribute('aria-busy', 'true');
    const data = await getMetadata(repo);
    this.removeAttribute('aria-busy');
    if (!data) {
      this.#started = false;
      return;
    }

    const description = this.querySelector('[data-description]');
    if (description && !this.hasAttribute('data-custom-description')) {
      description.textContent = data.description || '项目暂未提供简介。';
    }
    const language = this.querySelector<HTMLElement>('[data-language]');
    if (language) {
      language.hidden = !data.language;
      const value = language.querySelector('[data-value]');
      if (value) value.textContent = data.language ?? '';
    }
    for (const [kind, count, label] of [
      ['star', data.stars, '个星标'],
      ['fork', data.forks, '个分支'],
    ] as const) {
      const metric = this.querySelector<HTMLElement>(`[data-metric="${kind}"]`);
      const value = metric?.querySelector('[data-value]');
      if (!metric || !value) continue;
      metric.hidden = false;
      metric.title = count.toLocaleString('en-US');
      metric.setAttribute('aria-label', `${metric.title} ${label}`);
      value.textContent = compactNumber.format(count);
    }
  }
}

if (!customElements.get('github-repo-card')) {
  customElements.define('github-repo-card', GitHubRepoCard);
}
