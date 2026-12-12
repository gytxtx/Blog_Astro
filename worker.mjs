import { DurableObject } from 'cloudflare:workers';
import articles from './dist/api/views.json';

export class PostViews extends DurableObject {
  read(paths) {
    const kv = this.ctx.storage.kv;
    return Object.fromEntries(paths.map((path) => [path, kv.get(path) ?? 0]));
  }

  increment(path) {
    // 同一实例内同步读写，中途不让出执行权，避免并发访问覆盖计数。
    const kv = this.ctx.storage.kv;
    const count = (kv.get(path) ?? 0) + 1;
    kv.put(path, count);
    return { [path]: count };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/views.json') return env.ASSETS.fetch(request);

    const write = request.method === 'POST';
    if (!write && request.method !== 'GET') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
    }
    if (write && request.headers.get('Origin') !== url.origin) {
      return new Response(null, { status: 403 });
    }

    const paths = url.searchParams.getAll('path');
    if (!paths.length || paths.length > (write ? 1 : 50) || paths.some((path) => !Object.hasOwn(articles, path))) {
      return new Response(null, { status: 400 });
    }

    const views = env.POST_VIEWS.getByName('blog');
    const counts = write ? await views.increment(paths[0]) : await views.read(paths);
    return Response.json(counts, { headers: { 'Cache-Control': 'no-store' } });
  },
};
