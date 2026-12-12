import type { APIRoute } from 'astro';
import { getPosts, postUrl } from '../../lib/content/posts';

// Worker 打包时用作已发布文章白名单。纯静态预览没有计数服务，null 表示不可用。
export const GET: APIRoute = async () => {
  const posts = await getPosts();
  return Response.json(Object.fromEntries(posts.map((post) => [postUrl(post), null])));
};
