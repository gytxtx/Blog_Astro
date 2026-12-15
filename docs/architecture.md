# 架构与维护指南

本文记录站点的模块归属、内部 API、路由与第三方集成契约、浏览器脚本生命周期以及验证方式。

## 1. 模块归属与修改入口

### 呈现与样式

| 路径 | 职责 |
| --- | --- |
| `src/styles/global.css` | 全站样式导入入口，决定各功能 CSS 加载顺序 |
| `src/styles/tokens.css` | 字体、字号、间距、阅读宽度、安全区、断点名册与动效令牌 |
| `src/lib/browser/theme.ts` | 明暗配色、主题模式与标签；生成 CSS 变量、`color-scheme` 并供代码高亮和 OG/Manifest 复用 |
| `src/styles/base.css` / `shared.css` | 页面骨架、基础排版、焦点环；公共按钮、箭头与状态标记 |
| `src/styles/page.css` | 首页、归档、分类、标签、纯文页与文章的共享页首与分隔线 |
| `src/styles/header.css` / `search.css` | 顶栏、折叠导航与无脚本回退；搜索弹窗、结果与重试 |
| `src/styles/post-list.css` / `archives.css` | 索引统计与紧凑列表；归档、分类、标签分组样式 |
| `src/styles/post.css` / `toc.css` / `comments.css` | 文章布局与上下篇；宽屏侧栏与窄屏顶栏目录；评论状态与备用入口 |
| `src/styles/prose.css` | Markdown 正文与 Expressive Code 代码块（全局样式） |
| `src/styles/transitions.css` / `lightbox.css` | 文档过渡与进度条；GLightbox 灯箱说明栏与减少动效规则 |
| `src/styles/cards.css` / `content-cards.css` / `github-repo-card.css` | 公共卡片表面与各卡片类型布局 |
| `src/styles/image-components.css` | 单图图框、多图画廊、前后对比组件样式 |
| `src/styles/print.css` | 打印视图（强制浅色、隐藏交互控件、优化分页与代码换行） |
| `src/layouts/Base.astro` | HTML 骨架、SEO/OG 元数据、首帧主题脚本、`ClientRouter`、进度条与跳过链接 |
| `src/layouts/Post.astro` | 文章页布局（元信息、浏览量、目录、上下篇、Giscus 评论、`BlogPosting` JSON-LD） |
| `src/layouts/Prose.astro` | `/about/` 等纯文页布局（共享目录、灯箱、更新日期与 `WebPage` JSON-LD） |
| `src/layouts/Archive.astro` | 归档首页与分页共用的标题、列表和分页呈现 |
| `src/components/*.astro` | 局部组件（`Header`、`Footer`、`PostCard`、`PostList`、`Pager`、`Toc`、`TocList`、`Giscus`、`PostViews`、`FriendLinkCard`、`BackToTop`、`FormattedDate`） |

> 样式组织原则：组件独占样式优先写在组件内；跨布局、Markdown 输出、第三方输出与文档级伪元素规则放在 `src/styles/` 对应功能文件中。共享变量从 `tokens.css` 或 `theme.ts` 修改。

### 内容、路由与构建基础设施

| 路径 | 职责 |
| --- | --- |
| `src/consts.ts` | 站名（`SITE`）、规范域名、默认描述与每页条数（`PAGE_SIZE = 10`）的唯一来源 |
| `src/content.config.ts` | 文章集合 loader 与 Zod schema 契约 |
| `src/lib/content/post-url.mjs` | 文章正式地址公式 `/article/YYYY/MM/{lowercase-slug}/` 的唯一来源 |
| `src/lib/content/posts.ts` | 文章查询、置顶排序、摘要提取、日期格式化、阅读时长与字数统计 |
| `src/lib/content/post-groups.ts` | 按 UTC 年份、分类（小写 slug、首次显示名）、标签（保留大小写、按数量与名称排序）分组的纯查询 |
| `src/lib/content/content-dates.mjs` | 基于 Git 第一父链快照的内容签名与更新时间计算 |
| `src/lib/content/toc.ts` | 目录显示门槛判断（至少 3 个 `h2`/`h3` 标题） |
| `src/lib/markdown/plugins.mjs` | 生产与测试共用的 Remark 插件注册表与顺序（阅读统计优先于卡片/图片改写） |
| `src/lib/markdown/ec-reading-mode.mjs` | Expressive Code 插件：适配 Chrome 阅读模式与无障碍树，并将复制按钮中文化 |
| `src/data/redirects.mjs` | 冻结的历史地址映射（合并旧站基线 `urls-baseline-raw.xml` 与历史分类/大小写变体） |
| `src/middleware.ts` | 开发模式下的大小写历史文章地址跳转 |
| `src/integrations/serif-subset.mjs` | 构建结束时按页面标题用字裁剪 `/fonts/NotoSerifSC-Bold.woff2`；开发模式实时提供完整 GB2312 子集 |
| `src/pages/og/[...slug].png.ts` | 基于 Satori + Resvg 的逐页 OG 社交分享图生成 |
| `src/pages/rss.xml.ts` | 全文 RSS 2.0 订阅源（绝对地址） |
| `src/pages/api/views.json.ts` | 构建期生成已发布文章路径白名单 `dist/api/views.json` |
| `worker.mjs` / `wrangler.toml` | Cloudflare Worker 入口、静态资源配置与 SQLite Durable Object 浏览量计数 |
| `scripts/*.mjs` | Git 历史补全（`ensure-git-history.mjs`）、Pagefind 中文分词索引（`pagefind-index.mjs`）、URL 验收（`check-urls.mjs`）、字体预裁剪（`subset-font.mjs`） |

## 2. 内部 API 与布局契约

### `src/lib/content/posts.ts`

```ts
PAGE_SIZE = 10                             // 源自 src/consts.ts
postUrl(post): string                      // "/article/2025/03/first-article/"（slug 统一小写）
postOgPath(post): string                   // "2025/03/29/First-Article"（保留原始大小写与日）
getPosts(): Promise<Post[]>                // 日期倒序；生产排除草稿，开发包含草稿，校验 URL 冲突
getPostsForIndex(): Promise<Post[]>        // 置顶在前，其余按日期倒序
categorySlug(c): string                    // "GitHub" -> "github"，中文原样
formatDate(d, withYear = true): string     // "2026-08-16" / "08-16"（UTC+8）；FormattedDate 封装 <time>
excerpt(post, max = 100): string           // 优先使用 description，否则从正文剥离 Markdown 提取纯文本
readingTime(post): number                  // 预计阅读分钟数（由 remark-reading-stats 写入）
wordCount(post): number                    // 汉字 + 英文单词数，不含代码块
formatWords(n): string                     // "3,456 字"
type Post = CollectionEntry<'blog'>
```

### 布局 Props

- **`Base.astro`**：`{ title, description?, ogImage?, tocHeadings?, article? }`
- **`Post.astro`**：`{ post, readtime, headings, prev?, next? }` + `<Content />` slot
- **`Prose.astro`**：`{ frontmatter: { title }, headings? }` + slot
- **`Archive.astro`**：`{ year, years, posts, total, current, totalPages }`

## 3. 核心契约与耦合点

修改架构或样式时必须守住以下契约：

1. **主题名与 `color-scheme`**：`src/lib/browser/theme.ts` 的 `THEMES` 同时驱动 Expressive Code 高亮主题名（`github-light` / `github-dark`）、`data-theme`、CSS 变量、`color-scheme`、Manifest 和 OG 分享图。改配色只改 `THEMES.*.colors`。
2. **首帧主题引导与无脚本回退**：`src/lib/browser/theme-bootstrap.ts` 由 `Base.astro` 输出为首帧经典内联脚本，使用 `localStorage` 键 `theme`（`auto | light | dark`），在 `astro:before-swap` 预先应用到新文档，切换时派发 `themechange` 事件（供 Giscus 同步）。`<html>` 缺少 `data-theme` 被 `header.css` 用作「脚本未执行」的无脚本导航回退判据，不要拆分。
3. **URL、重定向与 Sitemap**：
   - 正式页面路由：首页 `/` 与 `/page/N/`、文章 `/article/YYYY/MM/{lowercase-slug}/`、分类 `/category/` 与 `/category/{slug}/`、归档 `/archive/YYYY/` 与 `/archive/YYYY/page/N/`、标签 `/tags/`、关于 `/about/`、友链 `/links/`。
   - 历史入口已冻结，见 [ADR-0001](adr/0001-limit-legacy-article-urls.md)。`astro.config.mjs` 在 `astro:build:done` 生成 `dist/_redirects`（同时覆盖有/无末尾斜杠的 301），并由 Astro 为非大小写变体生成静态跳转页；大小写变体不重复输出 HTML（避免 Windows 文件系统覆盖），开发模式由 `src/middleware.ts` 跳转，生产由 `_redirects` 301 跳转。
   - Sitemap 排除 `/blog/` 跳转页、纯分页地址（`/page/N/`、`/archive/YYYY/page/N/`）与重定向源地址，`lastmod` 由 `content-dates.mjs` 注入。
4. **Giscus 评论**：配置位于 `src/lib/browser/giscus.ts`（`gytxtx/Blog_Comments`）。`data-mapping="specific"` 的 `data-term` 固定为 `'blog/' + postOgPath(post) + '/'`，沿用旧站路径以保留历史讨论串。HTTPS 生产环境自动加载本站自定义主题 `/giscus/{light|dark}.css`，本地 HTTP 预览回退到 Giscus 内置主题。
5. **OG 分享图**：路径固定为 `/og/{postOgPath(post)}.png`（非文章页用 `/og/default.png`）。使用入库的 GB2312 字体子集（构建期零网络依赖）；Satori 默认 `content-box`，样式必须显式声明 `boxSizing: 'border-box'`。
6. **Pagefind 搜索**：生产环境 `<head>` 保留 `/pagefind/pagefind-ui.css`（约 2.6 KB gzip，换取首次打开无样式闪烁）；JS 与 UI 由 `src/lib/browser/search-control.ts` 在首次打开搜索时按需加载。`#pagefind-search` 通过 `transition:persist` 复用实例，避免换页打断索引请求。换页清空查询，同页关闭后重开保留查询。需保留加载状态、失败重试和关闭焦点恢复。索引脚本 `scripts/pagefind-index.mjs` 使用 `Intl.Segmenter` 预切中文词（与查询端一致），仅索引带 `data-pagefind-body` 的正文页。
7. **自托管字体**：`src/assets/fonts/` 存放裁剪后的 Noto Sans SC / Noto Serif SC 子集，构建时 `serif-subset.mjs` 按页面用字二次裁剪为 `/fonts/NotoSerifSC-Bold.woff2`。字体以 SIL OFL 1.1 分发，许可文件随 `public/fonts/` 发布，详见 [src/assets/fonts/README.md](../src/assets/fonts/README.md)。
8. **浏览量统计（Cloudflare Workers）**：
   - `worker.mjs` 拦截 `/api/views.json`，其余请求转发给 `env.ASSETS`。
   - `GET /api/views.json?path=...` 批量读取（最多 50 条）；`POST /api/views.json?path=...` 单篇递增（校验同源 `Origin`），仅接受 `dist/api/views.json` 白名单中的已发布文章路径。
   - 数据存于 SQLite Durable Object（`PostViews`），仅记录规范路径与次数，不收集访客标识。前端 `PostViews.astro` 目前挂载在文章页（`Post.astro`），开发环境、静态预览或接口不可用时自动隐藏。
9. **统计与无障碍**：GA4（`G-29NRC21SS3`）在 `Base.astro` 中挂载并在 `astro:after-swap` 手动补发 `page_view`。`Base.astro` 输出 `.skip-link` 与 `<main id="main" tabindex="-1">`，客户端换页后由 `navigation.ts` 将焦点移至 `#main`。
10. **图标**：通过 `astro-icon` 使用 Lucide 全集（`<Icon name="lucide:..." />`），构建期内联 SVG 并继承 `currentColor`；本地自定义 SVG 放入 `src/icons/` 后按文件名引用。

## 4. 浏览器脚本生命周期与清理

所有客户端脚本位于 `src/lib/browser/`，配合 Astro `ClientRouter` 遵循统一清理规范：

- **页面级功能**：使用 `page-lifecycle.ts` 的 `onPageLoad(mount)`。`mount(document)` 返回清理函数，在换页前或再次挂载前释放事件监听、定时器与动画帧，且保证旧实例只清理一次。
- **顶栏与控件**：`header.ts` 管理折叠导航与窄屏目录（与导航、搜索互斥，支持外部点击、Esc、跨断点与换页清理）；搜索与主题切换分别由 `search-control.ts`、`theme-control.ts` 管理。
- **目录与灯箱**：目录高亮跟踪在 `toc-tracking.ts`（判定线动态读取 `html` 的 `scroll-padding-top`，活动项自动滚动入可见区）；`lightbox.ts` 在确认页面存在含图链接后才按需动态导入 `glightbox`，并包装导航 loader 等待关闭动画清理完成。
- **自定义元素**：`giscus.ts` 与 `github-repo-card-client.ts` 使用 Web Components 的 `connectedCallback` / `disconnectedCallback` 管理观察器、监听与超时。
- **内联引导脚本**：`theme-bootstrap.ts` 输出的函数必须完全自包含，运行时配置全部通过参数传入，不得引用模块作用域变量。

## 5. 验收与回归清单

常规修改跑构建门禁，涉及样式、交互、动效或客户端脚本时补跑浏览器回归：

```bash
npm run verify        # check → test → build → check:output
npm run verify:all    # verify + Chromium 浏览器回归 + 本地 Worker 回归
npm run test:browser  # 构建后单独运行 Chromium 回归
```

人工视觉走查要点：三档主题切换且无闪白 → 搜索弹窗出结果 → 文章页 Giscus 加载与主题同步 → 正文图片灯箱 → 暗色代码块配色 → 375px 移动端与横屏 → 打印预览 → `/rss.xml` 可订阅。

> 守卫说明：
> - 标题共享过渡依赖 `data-post-title="list|post"` 与 `transition:name`。
> - 断点名册（`tokens.css`）↔ 脚本常量（`src/lib/browser/breakpoints.ts`）↔ `@media` 字面值的三处一致性由 `tests/breakpoints.test.mjs` 自动校验。
> - `src/lib/**/*.mjs`、`src/integrations/*.mjs`、`scripts/*.mjs` 均启用 `// @ts-check` 并由 `npm run check` 覆盖。

## 6. 结构决策记录

- **2026-10-25 · 首页即文章列表**：取消独立首页与 `/blog/` 索引，`/` 直接展示文章列表（置顶在前），分页迁至 `/page/N/`；旧 `/blog/` 与 `/blog/page/2/` 重定向至新位置。
- **2026-10-26 · 去掉导航页前缀，文章按年月归类**：标签、归档、分类、关于、友链移至根路径；正式文章地址定为 `/article/YYYY/MM/{lowercase-slug}/`，`/blog/` 仅保留冻结的历史跳转；评论标识与 OG 图片保留原日级路径与大小写。
- **2026-10-27 · 地址公式收敛与 Sitemap 精简**：文章地址公式收口到 `src/lib/content/post-url.mjs`；Sitemap 排除 `/blog/` 跳转页与纯分页地址；构建脚本与 `.mjs` 模块全面启用 `// @ts-check`。
- **2026-10-27 · 发布门与 Pagefind 策略**：单人本地部署采用 `predeploy`（`npm run verify`）作为发布门，不额外维护 CI 工作流；`pagefind-ui.css` 保留在 `<head>` 以消除首次打开搜索时的无样式闪烁。
