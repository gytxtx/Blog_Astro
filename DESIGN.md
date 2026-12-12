# 站点 UI 约定

## 全站改版方案（已定稿：方案 A — 纯净）

改版以极简、安静、专注文字的阅读体验为目标，采用「方案 A（纯净）」：柔和中性灰底色、蓝色强调色、中等字重无衬线标题、细分隔线与均衡留白，保留现有功能和文章链接。

### 首页与阅读布局

- 首页直接展示文章列表。列表上方保留站名「KFACBT 的博客」（强调色并带句点装饰）和格言「Anyway, keep learning.」作为简短介绍。
- 每篇文章依次展示可点击的标题、简短摘要，以及日期、分类和预计阅读时长（以留白间距分隔，不使用中点符号）。浏览量和字数保留在文章页，列表省去单独的「阅读全文」链接。
- 桌面端采用顶部导航和居中单栏。主导航依次为「文章」「分类」「归档」「关于」「友链」「开往」。其中「文章」指向首页，「开往」带外链图标，在新标签页打开，页脚不再重复提供「开往」。
- 顶栏品牌只显示「KFACBT」，右侧保留搜索、窄屏目录与主题切换。分类页提供标签入口。
- 列表与索引页栏宽为 46.25rem（740px），文章阅读栏宽为 43.25rem（692px），宽屏右侧为长文保留目录。代码块和图片在桌面宽屏下可适度宽于正文。

### 视觉与交互

- 以黑白灰为主，使用蓝色强调色标示链接、选中状态与主标题。亮色主题采用柔白底（`#fcfcfd`、浮层 `#ffffff`、正文 `#15171b`、次要 `#454952`、辅助 `#676d78`、分隔线 `#dce0e6`、强调色 `#2563eb`），暗色主题采用深灰底（`#1c1d20`、浮层 `#26282d`、正文 `#f2f3f5`、次要 `#c6cad2`、辅助 `#aaafb8`、分隔线 `#393c42`、强调色 `#86adff`），支持跟随系统。
- 站名、标题、正文、日期和辅助信息统一使用无衬线字体（`--sans`），数字元信息使用等宽数字（`tabular-nums`）；代码保留等宽字体（`--mono`）。
- 主要依靠留白和 `1px` 细分隔线组织内容。文章列表采用平面排版，搜索弹窗、返回顶部和卡片使用小圆角与克制阴影。
- 保留页面转场和文章标题过渡，提供克制的阅读进度反馈，尊重系统的减少动态效果偏好。

## 现行设计

站点使用 Astro 与原生 CSS，采用方案 A（纯净）柔白／深灰配色、蓝色强调色、全站无衬线排版和极简阅读布局；明暗主题由 `src/lib/browser/theme.ts` 管理。

## 公共规则

| 内容 | 来源 | 约定 |
| --- | --- | --- |
| 字体与字号 | `src/styles/tokens.css` | 界面、标题与正文统一 `--sans`，代码 `--mono`；标题、正文、摘要、辅助信息使用对应 `--fs-*` |
| 空间尺度 | `src/styles/tokens.css` | `--space-*` 对应 4、8、12、16、20、24、32、40、48、64px |
| 内容宽度 | `--measure` / `--reading-measure` / `--wrap` | 索引与列表栏宽 46.25rem（740px），文章阅读栏宽 43.25rem（692px）；顶栏与页脚使用 62.5rem（1000px）外框；文章目录位于阅读栏外 |
| 页首 | `src/styles/page.css` | 首页、归档、分类、标签、独立内容页及文章统一起始留白、标题样式、`1px` 细分隔线和底部间距 |
| 页面留白 | `--page-start` | 桌面 64px、手机 40px、矮横屏 24px |
| 分组间距 | `--section-gap` | 桌面 48px、手机 40px；组内使用较小空间令牌 |
| 卡片 | `src/styles/cards.css` | 表面（`--paper`）、边框、内边距、网格间距和圆角统一；内容与仓库卡片、友链共享 `--card-*` |
| 控件 | `src/styles/shared.css` | 图标按钮使用 `.ui-icon-button`，操作／重试使用 `.ui-button`，主操作增加 `.ui-button--primary` |
| 圆角 | `--radius-sm/md/lg` | 标记／行内代码 4px，控件／卡片／图片 6px，弹窗 10px |
| 交互尺寸 | `--control-size` | 独立控件至少 44px；正文行内链接保持自然排版 |
| 滚动阈值 | `--scroll-trigger` | 返回顶部按钮在滚动 320px 后出现，由组件读取令牌而非自带像素 |
| 断点 | `--bp-mini/compact/menu/measure/toc` | 480、640、960、1024、1279px；媒体查询仍写字面值，脚本侧同名常量在 `src/lib/browser/breakpoints.ts`，对应关系由 `npm test` 核对 |
| 键盘入口 | `src/layouts/Base.astro` | 顶栏之前是 `.skip-link`（跳转至正文），`<main id="main" tabindex="-1">`；客户端换页完成后焦点交给 `#main` |
| 无脚本回退 | `src/styles/header.css` | `<html>` 没有 `data-theme` 即判定脚本未执行：隐藏汉堡与三个脚本控件，导航直接展开为换行链接，顶栏不再吸顶 |
| 原生控件配色 | `src/lib/browser/theme.ts` | 每套主题同时输出 `color-scheme`，滚动条与表单底色跟着明暗切换 |
| 打印视图 | `src/styles/print.css` | 强制浅色纸面配色（含深色模式与代码块高亮），隐藏导航／目录／上下篇／评论／弹窗等交互控件，优化分页、表格与代码换行 |
| 焦点 | `src/styles/base.css` | `:focus-visible` 统一 2px 强调色轮廓、3px 偏移；保留键盘可见状态 |

手机的正文统一为 16px；较大的页面使用 17px。正文行高为 1.9，界面控件为 1.6，页首标题为 1.25。首页文章条目保留 32px／手机 24px 的对称留白与 12px 内部间距；紧凑文章列表保留 12px 行留白。

## 动效

| 用途 | 令牌 | 时长 |
| --- | --- | --- |
| 悬停、颜色、箭头、目录指示 | `--motion-fast` | 180ms |
| 菜单、搜索弹窗、主题、返回顶部、折叠目录 | `--motion-enter` | 250ms |
| 分页与共享文章标题 | `--motion-page` | 320ms |
| 页面退出 | `--motion-exit` / `--motion-fade` | 220ms / 120ms |
| 进度条起笔延迟 | `--motion-progress-delay` | 200ms |
| 进度条每段增长 | `--motion-progress-step` + `--motion-progress-ramp` | 260ms 起，每段加 90ms |

进入使用 `--ease-enter`，退出使用 `--ease-exit`，颜色变化使用 `--ease-ui`。普通进入位移为 `--motion-distance`（8px），分页为 `--motion-page-distance`（32px）。保留已有翻页方向、共享标题变形和延迟进度条机制。

标题淡变交接使用 `--motion-handoff`（100ms），排版一致的缩小过渡使用 `--motion-handoff-late`（80ms），开始时间由总时长减去交接时长计算。进度条扫光使用 `--motion-sweep`（500ms），脚本读取实际 CSS 动画时长后再淡出，避免变量调整造成截断；起笔延迟与每段时长也由脚本读取 `--motion-progress-*` 和 `--motion-page`，不在 JS 里另写毫秒。目录高亮的判定线取 `html` 的实际 `scroll-padding-top`，与锚点落点保持同一条线。

动效与触控／焦点规则属于交互可访问性扩展。所有非必要控件动画放在 `prefers-reduced-motion: no-preference` 内；减少动态效果时停止平滑滚动、箭头位移与文档过渡。灯箱保留极短动画结束事件，确保关闭清理完成。

## 维护方式

- 新页面先复用 `.content` 或 `.wrap`，页首复用 `.page-head`；Markdown 的首个 h1 自动采用同一规则。
- 新增样式引用现有语义令牌；媒体查询不能消费 `var()`，所以断点集中在 `tokens.css` 的 `--bp-*` 名册，
  脚本侧同名常量在 `src/lib/browser/breakpoints.ts`，两处对应关系和新增字面值由 `npm test` 核对；
  避免在多个页面重复覆盖相同留白。
- 保留字形光学校正、图片尺寸、表格／代码横向滚动等局部几何规则。
- 样式入口为 `src/styles/global.css`，功能规则放入对应文件，避免继续堆叠覆盖规则。
- 修改后运行 `npm run check`、`npm test`、`npm run test:browser`，检查桌面、手机、横屏、明暗主题与减少动态效果。

实现遵循 [Astro 样式指南](https://docs.astro.build/en/guides/styling/) 和 [Astro 组件指南](https://docs.astro.build/en/basics/astro-components/)。
