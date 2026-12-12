# 文章历史更新时间基线

核对日期：2026-10-27。来源为旧仓库 `Blog_MkDocs`，Git 快照 `48154cc8ca0d1deaff60a20a64b268890c5c33a2`。

本记录对应 [src/data/content-date-baselines.json](../src/data/content-date-baselines.json)，供迁移后的 Astro 站点保留旧站 17 篇文章的历史修订时间。

## 取值规则

- 逐篇匹配旧站 `docs/blog/posts/` 与本站 `src/content/blog/` 的相对路径，并核对 `slug`。
- 优先使用旧文章显式声明的 `date.updated`（兼容 `updatedDate`）；缺失时取 `git log -1 --follow --format=%cI <快照> -- <文章路径>`。
- 迁移的 17 篇文章均未显式声明更新时间，因此全部取自 Git，保留完整时间与原时区。
- 历史修订时间包含旧仓库中的文件重命名、资源路径调整和发布当天提交，以保存旧站 Git 修订日期语义；后续 Astro 仓库提交按内容签名规则计算。
- 只有首次提交的文章同样保留该提交时间作为基线。页面展示按 UTC+8 隐藏发布同日更新；SEO 修改时间不早于发布日期。
- `Example-Article.md`（示例草稿）与 `2025-12-26_Site-Announcement.md` 未迁入当前文章集合。
- 本基线仅覆盖文章；关于页、友链页使用 Astro 仓库自身提交历史。

## 核对结果

路径相对于文章目录；下列提交号均属于旧 `Blog_MkDocs` 仓库：

| 文章 | 相对路径 | 历史修订时间 | 来源提交 |
| --- | --- | --- | --- |
| 本站的第一篇文章 | `2025-03-29_First-Article.md` | `2025-08-23T10:30:56Z` | `714380a` |
| GitHub 屏蔽中国地区访问的解决方案 | `2025-04-13_GitHub-Block-CN-IP.md` | `2025-08-23T10:25:03Z` | `ce59dbb` |
| GitHub 暂时取消未登录用户从中国访问的限制 | `2025-04-14_GitHub-Unblock-CN.md` | `2025-08-23T10:25:03Z` | `ce59dbb` |
| 停更三年项目后，一个中学生亲历的易语言消亡史 | `2025-06-03_eyuyan-KFACBT_Toolkit.md` | `2025-06-06T02:59:10Z` | `323a1cd` |
| 中考必胜 | `2025-06-26_Zhongkao.md` | `2025-06-25T21:30:13Z` | `e55c4bb` |
| 本站域名已更改 | `2025-08-23_Domain-Changed.md` | `2025-10-22T14:01:56Z` | `289f4fe` |
| 使用 Cloudflare DNS 轻松实现域名重定向 | `2025-10-01_Cloudflare-Redirect/index.md` | `2025-12-26T11:52:33Z` | `4a5c654` |
| Google Pixel 5 开启 VoLTE 实录 | `2025-10-18_Google-Pixel-5-VoLTE.md` | `2025-10-18T14:08:32Z` | `fd571df` |
| 琐事记 #1：生日、入团、技能大赛 | `2025-12-14_Weekly-Diary.md` | `2025-12-14T09:58:32Z` | `989e6e8` |
| 琐事记 #2：被打、大赛后续、办卡 | `2025-12-21_Weekly-Diary_2.md` | `2025-12-21T15:20:00Z` | `f37e8e7` |
| 琐事记 #3：训练日常、烫伤、长春一日游 | `2025-12-28_Weekly-Diary_3.md` | `2026-05-22T23:14:50+08:00` | `a70ac3d` |
| Blue Archive Spine 立绘提取与自定义导出全流程 | `2026-01-18_Blue-Archive-Spine/index.md` | `2026-05-22T23:14:50+08:00` | `a70ac3d` |
| 停更的这几个月，我在做什么 | `2026-05-22_Monthly-Summary/index.md` | `2026-05-22T22:21:20+08:00` | `1438964` |
| 记录我的 Android Root 方案 | `2026-08-13_Android-Root.md` | `2026-08-16T20:38:56+08:00` | `88627fb` |
| Pixel 5 的 VoLTE 又坏了：一次 IMS 故障排查记录 | `2026-08-16_Pixel-5-VoLTE-Troubleshooting/index.md` | `2026-08-16T20:38:56+08:00` | `88627fb` |
| 反思（草稿） | `2026-09-17_Fuck.md` | `2026-09-17T22:29:12+08:00` | `5a4d8b0` |
| 猫 | `2026-09-26_Cat.md` | `2026-09-26T20:37:30+08:00` | `48154cc` |

其中《本站域名已更改》的 `289f4fe` 为文件重命名，《使用 Cloudflare DNS 轻松实现域名重定向》的 `4a5c654` 为文章和图片路径调整，两者均保留旧仓库最后修订时间。

## 与 Astro 仓库提交历史的关系

本基线仅记录迁移前的旧站时间；Astro 侧的「更新于」由 [src/lib/content/content-dates.mjs](../src/lib/content/content-dates.mjs) 按已提交内容签名计算。若本仓库执行历史重写（`git filter-repo`、squash、regroup 等），须立即复核两项：

1. `scripts/ensure-git-history.mjs`（`prebuild`）能否取得完整历史，避免浅克隆导致内容日期静默缺失；
2. `src/data/content-date-baselines.json` 中的路径与 `slug` 是否仍与当前文章及 `src/lib/content/post-url.mjs` 一一对应（由 `tests/output.mjs` 的 sitemap `lastmod` 断言守卫）。
