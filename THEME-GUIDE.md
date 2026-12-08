# 站点维护指南

本文记录模块归属、兼容契约和验收方式。当前目标是保持页面外观与功能，降低修改一个功能时
需要追踪的文件和隐含约定。用户已授权 AI 实施；原“陪练不代笔”的协作约定不再适用。

## 1. 修改入口

### 呈现与样式

| 文件 | 职责 |
|---|---|
| `src/styles/global.css` | 样式导入入口，决定功能样式的加载顺序 |
| `src/styles/tokens.css` | 字体、字号、间距、阅读宽度、安全区和动效变量，包含卡片尺寸 |
| `src/lib/theme.ts` | 明暗配色、主题模式和标签；生成 CSS 变量并供首帧脚本与代码高亮配置使用 |
| `src/styles/base.css` / `shared.css` | 页面骨架、基础排版、元信息；公共按钮、共享箭头与状态标记 |
| `src/styles/page.css` | 首页、归档、分类、标签、纯文页与文章的共享页首标题、留白和分隔线 |
| `src/styles/header.css` / `search.css` | 顶栏与菜单；搜索弹窗、结果和重试，各自包含响应式与动效 |
| `src/styles/post-list.css` / `archives.css` | 索引统计与紧凑列表；归档、分类、标签的分组和导航呈现 |
| `src/styles/post.css` / `toc.css` / `comments.css` | 文章布局与上下篇；宽屏侧栏与窄屏顶栏目录；评论状态与备用入口 |
| `src/styles/prose.css` | Markdown 正文及代码块；渲染节点不带 Astro 作用域，因此保持全局样式 |
| `src/styles/transitions.css` / `lightbox.css` | 文档级过渡与进度条；灯箱说明栏与减少动效规则 |
| `src/styles/cards.css` | 正文、仓库、友链卡片的共享表面；各类型文件只管自身内容布局 |
| `src/styles/image-components.css` | 单图图框、多图画廊、前后对比的共享样式（供 Markdown 与 Astro 组件共用） |
| `src/layouts/Base.astro` | HTML 骨架、SEO 元数据、字体、首帧主题脚本与 ClientRouter 挂载 |
| `src/layouts/Post.astro` | 文章页布局（元信息、上下篇、评论挂载点） |
| `src/layouts/Prose.astro` | about/links 等纯文页布局 |
| `src/layouts/Archive.astro` | 归档首页与分页共用的标题、列表和分页呈现 |
| `src/components/Header.astro` | 导航、搜索弹窗、文章目录入口与浮层、主题切换按钮 |
| `src/components/Footer.astro` | 页脚与局部样式 |
| `src/components/PostCard.astro` | 列表卡片与局部样式 |
| `src/components/Pager.astro` | 分页控件与局部样式 |
| `src/components/Giscus.astro` | 评论组件 |
| `src/pages/*.astro`、`src/pages/article/**`、`src/pages/archive/**`、`src/pages/category/**`、`src/pages/tags/**` 的 **markup 部分** | 各页面呈现 |

组件独占的样式优先放在组件内。同一功能的默认、窄屏、触屏和动效规则集中维护；
跨布局、Markdown 输出、第三方输出和文档级伪元素的规则保留在功能 CSS 中。
共享变量从 `tokens.css` 或 `theme.ts` 修改，功能例外留在所属模块；新增规则放进对应文件。

### 内容与路由

- `src/content.config.ts`（zod schema = 内容契约）
- `src/lib/post-url.mjs`（文章年月地址公式 `/article/YYYY/MM/slug/` 的唯一来源）
- `src/lib/posts.ts`（排序、摘要；`postUrl` 转调 `post-url.mjs`——旧地址兼容仍在同一模块）
- `src/lib/post-groups.ts` 提供按 UTC 年份、分类、标签分组的纯查询。保持组内输入顺序；
  分类用小写地址、首次显示名，标签保留大小写并按数量与名称排序。
- `src/pages/**` 的 frontmatter 保留 `getStaticPaths`、`params` 和 Astro 分页调用；
  查询规则交给 `post-groups.ts`，归档呈现交给 `Archive.astro`。
- `src/pages/og/[...slug].png.ts`、`src/pages/rss.xml.ts`、`scripts/**`、`astro.config.mjs`

站名和规范域名集中在 `src/consts.ts` 的 `SITE`；页面标题、Astro 构建配置、
`site.webmanifest.ts` 和 `robots.txt.ts` 从这里读取。Manifest 与 OG 图片同时消费 `THEMES` 配色。
上述模块可以因具体需求调整，但内容 frontmatter、URL、评论标识与输出行为必须继续满足第 3 节契约。

## 2. 你消费的 API（`src/lib/posts.ts`）

```ts
PAGE_SIZE = 10
postUrl(post): string          // "/article/2025/03/first-article/"（正文 slug 统一小写）
legacyPostUrl(post): string    // "/blog/2025/03/29/First-Article/"（旧链接、评论标识）
postOgPath(post): string       // "2025/03/29/First-Article"（og 图去前缀路径）
getPosts(): Promise<Post[]>    // 日期倒序，生产排除草稿，开发包含草稿
getPostsForIndex(): Promise<Post[]>  // 置顶在前，其余日期倒序
categorySlug(c): string        // "GitHub" -> "github"，中文原样
formatDate(d, withYear=true): string // "2025年3月29日" / "3月29日"（zh-CN，Asia/Shanghai）；组件 FormattedDate 包了一层 <time>
excerpt(post, max=100): string // 以 <!-- more --> 为界的纯文本摘要
readingTime(post): Promise<number>  // 分钟，front matter readtime 优先
wordCount(post): Promise<number>    // 汉字 + 英文单词，不含代码块（src/lib/remark-reading-stats.mjs）
formatWords(n): string             // "3,902 字"
type Post = CollectionEntry<'blog'>
```

`Post.data`：`title, description?, pubDate, updatedDate?, heroImage?, slug, authors[], categories[], tags[],
readtime?, draft, pin, comments`。作者资料在 `src/data/authors.ts`。

布局 props 现状（可重新设计，但数据来源就这些）：

- `Base.astro` ← `{ title, description?, ogImage?, tocHeadings? }`；文章标题数据经 Base 传给 Header，供窄屏目录使用。
- `Post.astro` ← `{ post, readtime, headings, prev, next }` + `<Content />` slot；`headings` 来自 `render(post)`，供 `Toc.astro` 生成目录；
  "更新于"来自 `content-dates.mjs` 的已提交内容历史，基线为 `content-date-baselines.json` 中旧日期，发布同日隐藏；
  `heroImage` 为可选题图（`astro:assets` 的 ImageMetadata）
- `Prose.astro` ← `{ frontmatter: { title }, headings? }` + slot；Markdown 自动传入标题数据，满足门槛时复用文章目录布局与顶栏入口。
  关于/友链共享内容日期规则，正文末尾显示更新日期，并输出 `WebPage` JSON-LD；公共样式变化不刷新日期。
- `Archive.astro` ← `{ year, years, posts, total, current, totalPages }`，接收当页文章，不获取内容。
- `ArchiveHead.astro` ← `{ year, years }`，只呈现年份导航，不自行查询内容。

## 3. 耦合点（重写时必须保持的协议）

1. **主题名与配色**：`theme.ts` 的 `THEMES` 同时供 Astro 代码高亮配置、`data-theme` 与 CSS 变量使用，
   现在为 `github-light` / `github-dark`。修改站点颜色只改 `THEMES.*.colors`；浏览器地址栏颜色随 `bg` 更新。
   代码块外观覆盖保留在 `prose.css` 的 `html[data-theme] .prose .expressive-code`。
2. **主题引导脚本**（`theme-bootstrap.ts`，由 Base 输出为经典内联脚本）：必须早于首帧执行、localStorage key `theme`
   取值 `auto|light|dark`、`astro:before-swap` 时预先应用到新文档、切换时 `document.dispatchEvent(new CustomEvent('themechange'))`
   （Giscus 靠这个事件同步主题）。
   每套主题同时输出 `color-scheme`，滚动条与原生控件随明暗切换；`<html>` 缺少 `data-theme`
   因此等价于「脚本没跑」，header.css 靠这个判别给出无脚本导航回退，两者都不要拆。
3. **Pagefind**：生产构建的 head 保留 `/pagefind/pagefind-ui.css`；JS 和 UI 由
   `src/lib/search-control.ts` 在首次打开搜索时加载，必须保留加载、失败重试和关闭焦点恢复。
   dev 弹窗显示预览提示；保留 `#pagefind-search` 容器挂 PagefindUI。
   head 阻塞样式是明确取舍（2026-10-27 复核）：该文件 2.6 KB gzip、只描述搜索面板外观，
   换来的是首次打开不出现无样式闪烁；不要改成打开时再注入。
4. **OG 图约定**：`ogImage` 指向 `/og/{postOgPath(post)}.png`，非文章页用 `/og/default.png`。
   端点是基础设施，你只管传对路径。
5. **Giscus**：`data-repo / data-repo-id / data-category / data-category-id` 逐字保留。
   `data-mapping="specific"` 的 `data-term` 使用 `legacyPostUrl(post).slice(1)`，
   与旧版 pathname 的搜索词一致；不要改成新的年月地址，否则匹配不到既有评论。
6. **GA**：gtag 片段（G-29NRC21SS3）保留在 head。
7. **`.prose`**：Markdown 渲染的正文样式挂钩。已知内容事实：单换行会渲染为 `<br>`
   （remark-breaks）；admonition 已转成 `> **标题**` 引用块；脚注是 GFM 原生。
8. **键盘入口**：Base 在顶栏之前输出 `.skip-link`（`href="#main"`），`<main id="main" tabindex="-1">`；
   `navigation.ts` 在 `astro:after-swap` 后把焦点交给 `#main`，读屏才会播报新页标题。
   桌面目录的活动项用 `scrollIntoView({ block: 'nearest' })` 留在可见区，判定线读 `html` 的
   `scroll-padding-top`，不再自带像素。三项都由 `e2e/accessibility.spec.ts` 守着。
8. **图标**：`astro-icon` 已在 `astro.config.mjs` 注册，Lucide 全集可用。用法：
   `import { Icon } from 'astro-icon/components'` → `<Icon name="lucide:sun" size={24} />`，
   构建期内联为 SVG、继承 `currentColor`（明暗模式免处理）。本地自定义图标放
   `src/icons/*.svg` 后 `<Icon name="文件名" />`。Header 使用对应的 Lucide 图标。

## 4. 客户端脚本的初始化与清理

- `header.ts` 管理导航与窄屏目录，搜索和主题按钮分别由 `search-control.ts`、`theme-control.ts` 管理。
  目录沿用至少 3 个 h2/h3 标题的门槛：1280px 起显示文章右侧目录，其余宽度在搜索按钮右侧显示目录图标。
  顶栏目录与导航、搜索互斥；选择章节、点击外部或按 Esc 关闭，跨断点与换页时清理状态。
- 普通页面功能使用 `page-lifecycle.ts` 的 `onPageLoad(mount)`：`mount(document)` 挂载当前页面，
  返回清理函数。换页前或再次挂载前，旧实例只清理一次。监听器、定时器和待执行的动画帧在清理函数中释放。
- `article-behaviors.ts` 接入文章图片灯箱；目录跟踪在 `toc-tracking.ts`，由 `Toc.astro` 统一挂载，文章与独立 Markdown 页面共用；图片灯箱在 `lightbox.ts`。
  灯箱包装导航 loader，等待关闭动画清理键盘监听后才交换文档，保留独立的异步卸载协议。
- `giscus.ts`、`github-repo-card-client.ts` 使用自定义元素的 connected/disconnected 生命周期。
- 全站监听由模块注册一次；不要把每页 DOM 或状态放进无法清理的全局闭包。
- `theme-bootstrap.ts` 的内联函数必须自包含，运行时配置全部经参数传入。模块作用域变量不会随
  函数源码一同进入 HTML；调整后同时跑单元测试和生产浏览器回归。

## 5. 验收清单

```bash
npm run build        # 零报错
npm run check        # 类型检查零诊断
npm run check-urls   # ✅ 未解释差异为 0（URL 门）
npm test             # 内容及请求恢复回归
npm run test:browser # Chromium 交互回归（包含构建）
npm run dev -- --background # 开发走查；用 astro dev stop/status/logs 管理
```

视觉走查：三档主题切换且无闪白 → 搜索弹窗出结果 → 文章页 Giscus 加载 →
正文图片灯箱 → 暗色下代码块配色 → 375px 移动端 → `/rss.xml` 可订阅。

公共卡片外观由 `src/styles/cards.css` 管理，避免在三种卡片中分别覆写表面样式。
标题动效通过项目自有的 `data-post-title="list|post"` 定位，保留该标记与 transition:name。
导航进度位于 `src/lib/navigation.ts`。
Giscus 通过自定义元素管理加载/销毁，保留原 repo/category/term 协议及讨论区备用入口。

维护任务的验收：改搜索留白能在 `search.css` 看全相关状态；改卡片间距只需改变量或卡片模块；
改归档展示只改 `Archive.astro`；改目录算法无需打开灯箱实现；改站名只改 `SITE.title`。
重构以当前工作树为外观基准，先记录截图，再检查桌面/手机、明暗主题及搜索展开状态。
文章列表间距测试包含 1680/1280/768/640/375px 和触屏点击区域，保留既有调整。

## 6. 结构决策记录

- **2026-10-25 · 首页即文章列表**：原「独立首页 + /blog/ 索引」取消。`/` 直接呈现文章卡片
  （置顶在前），分页迁至 `/page/N/`；基线 URL `/blog/` 与 `/blog/page/2/` 以静态重定向
  （meta refresh + noindex）接到新位置，URL 门保持绿色。`/blog/` 前缀下的文章、归档、
  分类、标签、about、links 一概不动。标签入口移入主导航。
- **2026-10-26 · 去掉导航页前缀，文章按年月归类**：标签、归档、分类、关于、友链移到根路径；
  正式文章地址改为 `/article/YYYY/MM/slug/`。`/blog/` 下只保留旧地址的直接跳转，
  不进入搜索或站点地图。评论标识和 OG 图片继续使用迁移前的日级路径。
  正文 slug 统一转为小写，原大小写地址保留 301；不生成仅大小写不同的两份 HTML，避免 Windows 路径覆盖。
- **2026-10-27 · 地址公式收进 `post-url.mjs`**：同一公式原本抄写在 `posts.ts`、`content-dates.mjs`
  两处（站点地图经由前者），漏改一处仍能构建成功，只是 `lastmod` 与页面「更新于」静默丢失。
  现在两处都转调 `articleUrl()`，守卫是 `e2e/metadata.spec.ts` 的站点地图 `lastmod` 可解析断言。
- **2026-10-27 · 站点地图只发布稳定入口**：`astro.config.mjs` 的 sitemap filter 排除 `/blog/`
  跳转页与纯分页地址（`/page/N/`、`/archive/YYYY/page/N/`）。分页条目已由首页和归档页的
  分页链路串通，抓取不依赖站点地图；发布这些近重复页只会摊薄抓取预算。
- **2026-10-27 · 构建脚本纳入类型检查**：`src/lib/*.mjs`、`src/integrations/*.mjs`、`scripts/*.mjs`
  统一加 `// @ts-check`，由 `npm run check` 覆盖。remark 插件共用 `src/lib/remark-mdast.mjs`
  声明的最小 AST 形状，因此 `astro.config.mjs` 注册处需要一次 `any[]` 收敛；
  插件的实际输入输出仍以 `tests/*.test.mjs` 为准。
