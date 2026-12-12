# UI 与设计规范

站点采用原生 CSS 构建，以极简、安静、专注文字阅读为核心：柔和中性底色、蓝色强调色、无衬线排版、`1px` 细分隔线与克制的动效。

## 1. 布局与信息层级

- **首页**：直接展示文章列表。顶部显示站名（`SITE.title`）与简短标语（`SITE.description`）。每篇条目依次展示标题、摘要、日期、分类与预计阅读时长（以留白分隔，不用中点符）；字数与浏览量仅在文章页展示。
- **顶栏与导航**：桌面端采用顶部居中单栏布局。左侧显示简称（`SITE.shortName`），主导航依次为「文章」「分类」「归档」「关于」「友链」「开往」（外链新标签页打开，页脚不重复提供）；右侧保留搜索、窄屏目录与主题切换按钮。分类页提供标签入口。
- **栏宽尺度**：
  - 顶栏与页脚外框（`--wrap`）：`62.5rem`（`1000px`）
  - 列表与索引栏宽（`--measure`）：`46.25rem`（`740px`）
  - 文章阅读栏宽（`--reading-measure`）：`43.25rem`（`692px`）
  - 宽屏（`>=1280px`）文章右侧展示目录（至少 3 个 `h2`/`h3` 标题时启用）；宽屏（`>=1024px`）代码块与图片可适度宽于正文。

## 2. 主题配色与排版

### 主题配色（唯一来源：[src/lib/browser/theme.ts](../src/lib/browser/theme.ts)）

支持「跟随系统 / 浅色 / 深色」三档切换，每套主题同步输出 `color-scheme` 与 `<meta name="theme-color">`，确保滚动条、原生控件与浏览器地址栏跟随明暗切换。

| 语义令牌 | 浅色（`github-light`） | 深色（`github-dark`） | 用途 |
| --- | --- | --- | --- |
| `--bg` | `#fcfcfd` | `#1c1d20` | 页面底色 |
| `--paper` | `#ffffff` | `#26282d` | 卡片、浮层与弹窗表面 |
| `--bg-soft` | `#f2f3f6` | `#25272b` | 柔和填充与标签底色 |
| `--text` | `#15171b` | `#f2f3f5` | 主正文与标题 |
| `--secondary` | `#454952` | `#c6cad2` | 次要文案与摘要 |
| `--muted` | `#676d78` | `#aaafb8` | 辅助信息与日期 |
| `--border` / `--rule` | `#dce0e6` | `#393c42` | 边框与细分隔线 |
| `--accent` | `#2563eb` | `#86adff` | 链接、选中态与主强调色 |
| `--accent-weak` | `#eff4ff` | `#263044` | 强调色柔和底色 |

### 排版尺度（唯一来源：[src/styles/tokens.css](../src/styles/tokens.css)）

- **字体栈**：界面、标题与正文统一使用无衬线字体（`--sans`），代码使用等宽字体（`--mono`），数字元信息启用等宽数字（`tabular-nums`）。
- **正文与行高**：桌面正文 `17px`（`1.0625rem`），手机（`<=640px`）正文 `16px`（`1rem`）；正文行高 `1.9`，界面控件 `1.6`，页首标题 `1.25`。
- **空间尺度**：`--space-1` 至 `--space-16` 对应 `4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64px`。
- **页面节奏**：起始留白 `--page-start`（桌面 `64px` / 手机 `40px` / 矮横屏 `24px`）；分组间距 `--section-gap`（桌面 `48px` / 手机 `40px`）；首页文章条目留白 `32px`（手机 `24px`）、内部间距 `12px`；紧凑列表行留白 `12px`。

## 3. 公共组件、断点与可访问性

| 类别 | 来源 | 约定 |
| --- | --- | --- |
| 页首 | `src/styles/page.css` | 所有列表、索引、独立页与文章统一起始留白、标题、分隔线与底部间距 |
| 卡片 | `src/styles/cards.css` | 表面（`--paper`）、边框、内边距、网格间距与圆角统一复用 `--card-*` |
| 控件 | `src/styles/shared.css` | 图标按钮 `.ui-icon-button`、常规操作 `.ui-button`、主操作 `.ui-button--primary` |
| 圆角 | `--radius-sm/md/lg` | 标记与行内代码 `4px`；控件、卡片与图片 `6px`；弹窗 `10px` |
| 触控尺寸 | `--control-size` | 独立交互控件最小 `44px × 44px`；正文行内链接保持自然排版 |
| 安全区 | `--safe-*` / `--page-inset-*` | 顶栏、正文与页脚适配刘海屏与底部安全区；搜索弹窗监听 `VisualViewport` 适配软键盘与横屏 |
| 滚动阈值 | `--scroll-trigger` | 返回顶部按钮在滚动 `320px` 后出现，由脚本读取 CSS 令牌 |
| 焦点与键盘 | `base.css` / `Base.astro` | `:focus-visible` 统一 `2px` 强调色轮廓与 `3px` 偏移；顶栏前提供 `.skip-link`，客户端换页后焦点移至 `#main` |
| 无脚本回退 | `src/styles/header.css` | `html:not([data-theme])` 时隐藏汉堡菜单与脚本控件，导航直接换行展开，顶栏取消吸顶 |
| 打印视图 | `src/styles/print.css` | 强制浅色纸面配色（含深色模式与代码块），隐藏导航、目录、上下篇、评论与弹窗，优化分页与换行 |

### 断点名册

媒体查询不能消费 `var()`，断点在 `src/styles/tokens.css` 集中登记，并在 `src/lib/browser/breakpoints.ts` 保持同名常量，一致性由 `tests/breakpoints.test.mjs` 守卫：

| 令牌 | 像素值 | 用途 |
| --- | --- | --- |
| `--bp-mini` | `480px` | 窄手机：缩窄留白、完整日期独占一行、画廊收为单列 |
| `--bp-compact` | `640px` | 手机：调整字号与留白，卡片与对比图改为纵向单列 |
| `--bp-menu` | `960px` | 顶栏导航折叠为菜单；同时与 `max-height: 500px` 组合控制矮横屏留白 |
| `--bp-measure` | `1024px` | 宽屏下代码块与图片适度超出正文栏宽 |
| `--bp-toc` | `1279px` | 侧栏目录让位给顶栏目录浮层（`>=1280px` 显示右侧目录） |

## 4. 动效规范

| 用途 | 令牌 | 时长 |
| --- | --- | --- |
| 悬停、颜色、箭头与目录指示 | `--motion-fast` | `180ms` |
| 菜单、搜索弹窗、主题、回顶、折叠目录 | `--motion-enter` | `250ms` |
| 分页与共享文章标题变形 | `--motion-page` | `320ms` |
| 页面退出与淡出 | `--motion-exit` / `--motion-fade` | `220ms` / `120ms` |
| 进度条起笔延迟与每段增长 | `--motion-progress-delay` / `-step` / `-ramp` | `200ms` 延迟，`260ms` 起每段 `+90ms` |
| 进度条扫光与标题交接 | `--motion-sweep` / `--motion-handoff` / `-late` | `500ms` / `100ms` / `80ms` |

- 缓动曲线：进入用 `--ease-enter`，退出用 `--ease-exit`，颜色用 `--ease-ui`，进度条用 `--ease-progress`。
- 位移幅度：常规进入 `--motion-distance`（`8px`），分页过渡 `--motion-page-distance`（`32px`）。
- 脚本与 CSS 单源联动：导航进度条与回顶阈值均从 CSS 变量读取实际时长/像素；目录高亮判定线读取 `html` 的 `scroll-padding-top`，与锚点落点保持一致。
- **减少动态效果**：所有非必要动画置于 `prefers-reduced-motion: no-preference` 内；启用减少动效时停止平滑滚动、箭头位移与文档过渡（灯箱保留极短动画结束事件以完成关闭清理）。

## 5. 样式维护约定

- 新页面优先复用 `.content`、`.wrap` 与 `.page-head`（Markdown 首个 `h1` 自动复用同一规则）。
- 新增样式引用现有语义令牌，放入 `src/styles/` 对应功能文件，不向 `global.css` 堆叠规则，不在多页面重复覆盖相同留白。
- 调整断点时需同步 `tokens.css`、`src/lib/browser/breakpoints.ts` 与 `e2e/responsive.spec.ts`，并运行 `npm test` 与 `npm run test:browser` 验证。
