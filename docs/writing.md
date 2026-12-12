# 写作与内容指南

本文说明文章组织方式、frontmatter 字段、分类规范、Markdown 扩展组件、友链维护以及内容更新时间规则。

## 1. 文章文件与 Frontmatter

文章存放在 `src/content/blog/`，支持平铺文件（如 `2026-08-13_Android-Root.md`）或目录式组织（如 `2026-12-09_Before-I-Forget/index.md`，便于将配图与文章放在一起）。

字段契约由 [src/content.config.ts](../src/content.config.ts) 定义：

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | 是 | — | 文章标题 |
| `pubDate` | `Date` | 是 | — | 发布日期；URL 年月与归档分组按 UTC 取值，页面展示按 UTC+8 |
| `slug` | `string` | 是 | — | 标识名；正式地址自动转小写，评论标识与 OG 图片保留原始大小写 |
| `description` | `string` | 否 | — | 纯文本摘要，用于列表、SEO 与 RSS；缺省时从正文自动提取限长摘要 |
| `heroImage` | `image()` | 否 | — | 可选题图（相对路径，经 `astro:assets` 处理） |
| `categories` | `string[]` | 否 | `[]` | 文章分类（建议每篇选 1 个主分类） |
| `tags` | `string[]` | 否 | `[]` | 具体产品、平台、语言或系列标签 |
| `draft` | `boolean` | 否 | `false` | `true` 时仅开发模式可见，生产构建自动排除 |
| `pin` | `boolean` | 否 | `false` | `true` 时在首页文章列表中置顶 |
| `comments` | `boolean` | 否 | `true` | 是否在文末挂载 Giscus 评论区 |

> 写作注意事项：
> - 正文启用了 `remark-breaks`，单个换行会渲染为 `<br>`。
> - 脚注使用 GFM 原生语法；提示块使用 `> **标题**` 引用块。
> - 禁止使用旧版 MkDocs 图标短码（`remark-no-legacy-icons.mjs` 会在构建时报错），请改用 `:icon[lucide:图标名]`。
> - 字数与预计阅读时长由构建期 `remark-reading-stats.mjs` 自动计算（不含代码块），无需手填。

## 2. 文章分类

每篇文章按主要写作目的选择一个分类，细分主题交给 `tags`：

| 分类 | 收录内容 | 示例 |
| --- | --- | --- |
| 技术 | 软件工具、开发经历、资源处理与技术问题记录 | GitHub 访问问题、易语言项目回顾、Spine 资源提取 |
| 建站 | 博客建设、域名、网站部署及本站公告 | 建站选型、Cloudflare 重定向、域名变更 |
| 玩机 | 手机系统、Root、模块与通信功能调试 | Android Root、Pixel 5 VoLTE |
| 生活 | 日常经历、个人感想、周记和近况总结 | 琐事记、中考、猫、月度近况 |

综合近况文章即使涉及技术内容，仍归入「生活」；可复用的独立教程按对应技术/建站/玩机分类。历史分类（如原「GitHub」「易语言」「日常」）的旧链接由 `src/data/redirects.mjs` 保持 301 跳转。

## 3. 正文自定义卡片（`:::cards`）

在 Markdown 中使用 `:::cards` 容器，每个无序列表项渲染为一张卡片。第一行为顶部描述，第二行为下方主标题；两处均自动换行不截断。

```markdown
:::cards{columns=2}
- :icon[lucide:book-open] [从这里开始了解博客](/about/)
  阅读指南

- [查看官方使用说明](https://docs.astro.build)
  Astro 文档

- 不带链接的介绍文字
  展示卡片
:::
```

- `columns` 支持 `1`、`2`、`3`，省略时默认 `2`；视口宽度 ≤640px 时统一单列。
- 第一行开头可选 `:icon[lucide:图标名]`，使用内置 Lucide 图标集，构建期内联 SVG。
- 描述或标题中包含一个 Markdown 链接时，整张卡片可点击（站内当前页打开，站外新标签页打开）；不填链接则为纯展示卡片。每张卡片最多一个链接。
- 支持加粗、斜体、删除线与行内代码；不支持图片、嵌套列表或其他块级元素。
- 容器前后留空行，第二行缩进两格。列数、图标名或格式错误会在构建期抛出带源文件位置的错误。

## 4. GitHub 仓库卡片

### 单张卡片

将带 `"github-card"` 标题的链接独占一段（前后留空行）：

```markdown
[gytxtx/OpenJBD](https://github.com/gytxtx/OpenJBD "github-card")
```

链接文字为 `owner/repo` 或仓库 URL 时自动拉取简介；写为其他文字则作为自定义简介：

```markdown
[通过蓝牙连接 JBD 智能 BMS 的 Android 应用](https://github.com/gytxtx/OpenJBD "github-card")
```

### 多列网格（`:::github-cards`）

```markdown
:::github-cards{columns=2}
- [gytxtx/OpenJBD](https://github.com/gytxtx/OpenJBD)
- [为 AI Agent 提供 Windows 桌面观察与交互能力](https://github.com/gytxtx/kagami-desktop)
:::
```

- `columns` 接受正整数（省略默认 `2`），≤640px 自动单列。
- 容器内无需再写 `"github-card"`（也兼容直接放入带 `"github-card"` 的独立段落链接）。
- 容器外的普通链接、行内链接和代码块不会转换。
- 仓库名和链接直接输出在静态 HTML 中（无 JS 仍可访问）；进入视口后客户端按需请求 GitHub 公开 API 补全简介、语言、Stars 与 Forks，同一仓库请求去重并在会话内缓存 30 分钟。请求失败或限流时保留静态卡片，不显示虚假的零统计。构建期不请求 GitHub API，无需 Token。

## 5. 图片展示组件

所有图片展示组件统一带 `1px` 细边框（`var(--border)`）与 `6px` 圆角，图注／对比标签居中位于图片下方，并共用整页 GLightbox 灯箱队列（图注自动同步至灯箱说明）。

### 单图图框（Markdown 原生语法）

将普通图片独占一段即可，行内混排图片保持原样：

```markdown
![测试图片](./image.jpg "相应的描述")

![纯白背景的小截图](./small.png)
```

- 保持原比例居中，不强行放大原图，过高竖图自动限制最大高度。
- `title` 显示为下方居中图注；省略时不显示图注。

### 多图网格画廊（`:::gallery`）

```markdown
:::gallery{ratio=16/9}
![步骤 1](./step-1.png "第一步：导出资源")
![步骤 2](./step-2.png "第二步：导入预览")
:::
```

- 容器内只放图片（支持直接换行、空行分段或无序列表），至少 2 张，每张图的 `title` 作为单图图注。
- 列数默认按张数排布（2 张→2 列、3 张→3 列、4 张→2×2、5 张及以上→3 列），可用 `columns=2` 或 `columns=3` 覆盖；≤640px 收为 2 列，≤480px 收为 1 列。
- `ratio` 默认 `4/3` 居中裁切（灯箱中查看完整原图），可选 `4/3`、`16/9`、`1/1`、`3/4`、`auto`（不裁切）。

### 前后对比（`:::compare`）

```markdown
:::compare
![优化前图片](./image_site-before.png "优化前")
![优化后图片](./image_site-after.png "优化后")
:::
```

- 固定放 2 张图片，桌面端左右并排，≤640px 上下堆叠，完整保留画面不裁切。
- 对比标签取图片 `title`，省略时默认回退为「对比前」与「对比后」。

## 6. 友链维护

`/links/` 的友链数据维护在 [src/data/friends.ts](../src/data/friends.ts)，按数组顺序渲染。每条记录包含：

- `name`：网站或博主名称
- `url`：网站链接（整卡可点击，新标签页打开）
- `avatar`：外部头像 URL（不下载入库；加载失败自动显示名称首字）
- `description`（可选）：简介（留空时显示「暂无简介」）

## 7. 内容更新时间规则

文章、关于页（`/about/`）与友链页（`/links/`）的更新时间由 [src/lib/content/content-dates.mjs](../src/lib/content/content-dates.mjs) 比较 Git 已提交快照自动计算，无需手填：

- **会触发更新**：正文（含错字、代码、链接与排版）、标题、摘要、题图、分类、标签、直接引用的本地图片变化；友链页同时跟踪 `src/data/friends.ts` 的数据变化。
- **不触发更新**：源文件重命名、仅修改日期/slug/发布控制字段、公共组件或样式调整、CRLF/LF 与文件首尾空白变化、未提交的本地修改。
- **展示与 SEO**：读者可见日期按 UTC+8 显示；文章在发布当天内的更新隐藏「更新于」提示，SEO 元数据（JSON-LD / Open Graph / sitemap `lastmod`）保留完整时间。关于页与友链页的更新提示显示在正文末尾。
- **历史基线**：旧站迁移的 17 篇文章沿用 [src/data/content-date-baselines.json](../src/data/content-date-baselines.json) 中的历史修订时间，核对来源见 [content-date-baselines.md](content-date-baselines.md)。
