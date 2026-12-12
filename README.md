# KFACBT 的博客

基于 [Astro](https://astro.build/) 搭建的个人博客，托管于 Cloudflare Workers。

- 在线地址：<https://blog.gytxtx.top>
- 项目仓库：[gytxtx/Blog_Astro](https://github.com/gytxtx/Blog_Astro)

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [docs/writing.md](docs/writing.md) | 写作指南：文章 frontmatter、分类规范、自定义卡片、GitHub 仓库卡片、图片组件、友链与更新时间规则 |
| [docs/architecture.md](docs/architecture.md) | 架构与维护指南：模块归属、内部 API、路由与兼容契约、浏览器脚本生命周期、基础设施与验证门禁 |
| [docs/design.md](docs/design.md) | UI 与设计规范：布局尺寸、主题配色、排版与令牌、断点、无障碍与打印、动效约定 |
| [docs/glossary.md](docs/glossary.md) | 领域术语：文章正式地址、历史地址、评论标识与内容更新时间 |
| [docs/adr/0001-limit-legacy-article-urls.md](docs/adr/0001-limit-legacy-article-urls.md) | ADR-0001：冻结文章历史跳转地址范围 |
| [docs/content-date-baselines.md](docs/content-date-baselines.md) | 旧站迁移的 17 篇文章历史更新时间基线记录 |
| [src/assets/fonts/README.md](src/assets/fonts/README.md) | 自托管字体来源与 SIL OFL 1.1 许可说明 |
| [AGENTS.md](AGENTS.md) | 面向 AI Agent 的开发约定、验证门禁与文档指针 |

## 快速开始

环境要求：Node.js `>=22.23.4`。

```bash
npm ci                       # 安装依赖
npm run dev -- --background  # 后台启动开发服务器（astro dev stop/status/logs 管理）
npm run build                # 构建站点（含标题字体子集）并生成 Pagefind 索引
npm run preview              # 静态预览 dist 产物
npm run preview:worker       # 构建后在本地 Cloudflare Workers 运行时预览（含浏览量接口）
```

### 常用检查与测试命令

```bash
npm run check         # astro check 类型检查（覆盖 TS 与带 @ts-check 的 .mjs 脚本）
npm test              # 单元测试（内容转换、目录、断点、日期、生命周期等）
npm run check-urls    # 校验 dist 的正式页、浏览量白名单与历史地址跳转
npm run check:output  # 校验 URL、sitemap、SEO、RSS、OG 分享图与字体产物
npm run verify        # 完整构建门禁：check → test → build → check:output
npm run test:browser  # 构建后运行 Playwright Chromium 浏览器回归
npm run verify:all    # 执行 verify 后使用同一份 dist 运行浏览器与本地 Worker 回归
npm run deploy        # 先执行 predeploy（verify），通过后上传 dist 到 Cloudflare Workers
```

首次运行浏览器回归前需安装浏览器内核：

```bash
npx playwright install chromium
```

Playwright 会自动拉起并关闭 `127.0.0.1:4322` 的生产预览，仅在失败时将截图与 trace 写入系统临时目录 `blog-astro-playwright`。第三方服务使用确定性 mock，站内搜索使用本次构建的真实 Pagefind 索引。

## 目录概览

```text
.
├── docs/                  # 项目文档、设计规范、术语与 ADR
├── e2e/                   # Playwright 浏览器端到端回归测试
├── public/                # 静态资源（_headers、图标、Giscus 主题样式、字体许可）
├── scripts/               # 构建辅助脚本（Git 历史检查、Pagefind 索引、URL 验收、字体裁剪）
├── src/
│   ├── assets/fonts/      # 入库的 GB2312 字体子集与许可说明
│   ├── components/        # Astro 组件（Header、Footer、PostCard、Toc、Giscus 等）
│   ├── content/blog/      # Markdown 博客文章（平铺或目录式 index.md）
│   ├── data/              # 友链数据、历史跳转表、历史更新时间基线
│   ├── integrations/      # Astro 自定义集成（标题字体子集裁剪）
│   ├── layouts/           # 页面布局（Base、Post、Prose、Archive）
│   ├── lib/
│   │   ├── browser/       # 客户端交互与主题脚本
│   │   ├── content/       # 文章查询、分组、URL 公式、内容更新时间、目录
│   │   └── markdown/      # Remark 插件与 Expressive Code 阅读模式适配
│   ├── pages/             # 路由页面与端点（文章、分类、归档、标签、RSS、OG 图、API）
│   └── styles/            # 原生 CSS 模块（入口为 global.css，令牌在 tokens.css）
├── tests/                 # Node 原生单元测试与产物验收测试
├── astro.config.mjs       # Astro、Expressive Code、Sitemap、重定向与 Markdown 配置
├── worker.mjs             # Cloudflare Worker 入口（浏览量 API + 静态资源回退）
└── wrangler.toml          # Cloudflare Workers、静态资源与 Durable Object 配置
```

## 部署（Cloudflare Workers）

站点以 Cloudflare Workers 静态资源方式托管（`wrangler.toml` 的 `assets.directory` 指向 `dist`），并通过 Worker + SQLite Durable Object（`PostViews`）提供 `/api/views.json` 浏览量接口。

- **本地发布**：首次登录执行 `npx wrangler login`，之后运行 `npm run deploy`。`predeploy` 会先执行 `npm run verify`，通过后直接上传同一份 `dist`。浏览器回归（`npm run test:browser`）不挂在发布门上，改动交互或动效后单独执行。
- **Cloudflare 自动构建**：构建命令填 `npm run verify`，部署命令填 `npx wrangler deploy`。`prebuild`（`scripts/ensure-git-history.mjs`）会自动检测浅克隆并执行 `git fetch --unshallow --no-tags origin`，补全失败时中止构建，避免内容更新时间丢失。
- **域名与路由**：`wrangler.toml` 通过 `routes` 挂载 `blog.gytxtx.top/*`。DNS 在 Cloudflare 控制台独立维护（`blog` CNAME 指向优选域名 `cf.090227.xyz`，保持**仅 DNS / 灰云**），不要重复添加同名 Custom Domain 以免冲突。默认 `*.workers.dev` 地址保留用于验证与回退。
- **规则文件**：构建生成的 `dist/_redirects` 与 `public/_headers` 在 Workers 静态资源下生效；`public/CNAME` 为历史遗留文件，Workers 不读取。

## 许可

- 站点源码采用 [MIT License](LICENSE)。
- 站点自托管的 Noto Sans SC / Noto Serif SC 字体子集采用 SIL Open Font License 1.1，详见 [src/assets/fonts/README.md](src/assets/fonts/README.md)。
