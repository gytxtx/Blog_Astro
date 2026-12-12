interface RepoMetadata {
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
}

const CACHE_MS = 30 * 60 * 1000;

function validMetadata(value: unknown): value is RepoMetadata {
  if (!value || typeof value !== 'object') return false;
  const data = value as RepoMetadata;
  return (data.description === null || typeof data.description === 'string') &&
    (data.language === null || typeof data.language === 'string') &&
    Number.isSafeInteger(data.stars) && data.stars >= 0 &&
    Number.isSafeInteger(data.forks) && data.forks >= 0;
}

async function fetchMetadata(repo: string, request: typeof fetch): Promise<RepoMetadata | null> {
  const key = `github-repo-card:v1:${repo.toLowerCase()}`;
  try {
    const cached = JSON.parse(globalThis.window?.sessionStorage.getItem(key) ?? 'null');
    if (cached?.expires > Date.now() && validMetadata(cached.data)) return cached.data;
  } catch { /* 存储被禁用或缓存损坏时仍可获取公开信息。 */ }

  const controller = new AbortController();
  const timeout = globalThis.setTimeout(() => controller.abort(), 5000);
  try {
    const response = await request(`https://api.github.com/repos/${repo}`, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const payload = await response.json();
    const data = {
      description: payload.description,
      language: payload.language,
      stars: payload.stargazers_count,
      forks: payload.forks_count,
    };
    if (!validMetadata(data)) return null;
    try {
      globalThis.window?.sessionStorage.setItem(key, JSON.stringify({ expires: Date.now() + CACHE_MS, data }));
    } catch { /* 无持久缓存时，仍使用下方的内存缓存去重。 */ }
    return data;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timeout);
  }
}

export function createRepoLoader(request: typeof fetch = fetch) {
  const requests = new Map<string, { expires: number; result: Promise<RepoMetadata | null> }>();
  return function getMetadata(repo: string) {
    const key = repo.toLowerCase();
    let cached = requests.get(key);
    if (!cached || cached.expires <= Date.now()) {
      const result = fetchMetadata(repo, request).then((data) => {
        // 并发调用共享请求，但失败不阻止下一次访问恢复。
        if (!data && requests.get(key)?.result === result) requests.delete(key);
        return data;
      });
      cached = { expires: Date.now() + CACHE_MS, result };
      requests.set(key, cached);
    }
    return cached.result;
  };
}
