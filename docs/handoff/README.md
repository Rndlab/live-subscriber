# Live Subscriber 团队交接索引（2026-12-19 最新 · 1.0.0 正式版发布 + 登录引导 + v4.1 宣传片 + v4.2 精简封面 + 中文字幕稿 + DSH 添加插件流程 + B 站已投稿）

> 生成时间：2026-12-19 00:47；最近更新：2026-12-19 17:59（Asia/Shanghai，下同）｜ 环境：`D:\project\live-subscriber`（Windows）
> **截至 2026-12-19 17:12 的状态：`live-subscriber@1.0.0` 正式版已发布。** 用户 m04901 要求的 npm/GitHub 更新已完成：npm [`live-subscriber@1.0.0`](https://www.npmjs.com/package/live-subscriber)（`latest`，发布 `2026-12-19T07:46:36.707Z`，13 files / 88,022 B / shasum `2c57271b…`）；`main` 已推送 `e565e69`（`chore: release live-subscriber 1.0.0`），annotated tag `v1.0.0` 与 GitHub Release [`live-subscriber 1.0.0`](https://github.com/Rndlab/live-subscriber/releases/tag/v1.0.0)（**Latest**，published `2026-12-19T07:47:37Z`）已创建；临时发布 token 已撤销并删除。Node 22.23.5 下 `npm test` **76/76**、`check:package` 通过（13 files / 86 kB / 1.0.0 / publishable）；干净安装 1.0.0 通过。DSH desktop profile 已由「添加插件」真机安装的 `0.3.8-demo` 经插件详情「更新到 1.0.0」升级为 **1.0.0**（5 订阅/12 视频/23 动态/4 日报数据完好）；用户 m04827 的卸载→npm 官方源重装已实测通过。v4.1 成片（**44.3 s / 17,131,511 B / `75D6E6B1…`**）与两版 **v4.2 精简封面**（`9343F7CC…408B` 636,864 B / `11BAC3EB…E236` 728,155 B）为当前宣传物料（封面于 17:00 精简，成片未改，见 §9）；**中文字幕稿 17:10 追加**：`promo/final/` 新增 19 条 `zh.srt`/`zh.vtt`、供其他 agent 直接读取的全稿 `.transcript.zh.md`、内嵌中文软字幕附加版 `.zh-subtitled.mp4`（default=0），入口 `promo/final/README.md`，主成片未重编码（见 §10）。用户 m04937→m05165 的标题/简介/tag 调研已由 task-22 交付 **v2**（`docs/growth/title-desc-tags-research.md` 736 行 / 105,438 B + `title-desc-tags-research-samples.csv` 123 行 / 68,257 B；123 条公开样本、916 条评论；首推 P2/P4/P9；首发 tag A 组不含 `直播回放`/`live-subscriber`；11 样本的 v1 结论已作废）。截至该时点仍未做：CI 启用/首跑、e2e 重跑、9:16 成片、增长渠道外部发布（B 站发布见下一段）。详见 **[1.0.0 发布补记](2026-12-19-v1.0.0-release-addendum.md)**、[v4 补记](2026-12-19-v4-promo-addendum.md)、[首发补记](2026-12-19-publication-addendum.md) 与 `docs/release-readiness.md` §11–§14。

> **B 站发布状态（2026-12-19 17:59 更新，最新）：已公开投稿成功。** 按用户 m05909「目前没问题 你来决定后投稿」授权，lead 用当前已登录 B 站账号「爪哇莫斯」UID 1223185756 在网页上传 v4.1 成片并发布：**`BV11jULz4Edy`**，公开链接 **<https://www.bilibili.com/video/BV11jULz4Edy>**，`2026-12-19 17:53:47 +08`，公开可播；创作者中心显示「已发布」。最终标题由用户 m06106 手动定为 **47 字**：`关注越多越漏看？订阅 UP 主，把更新读成图文日报｜DSH插件 | 直播回放、投稿、动态都能读`；创作声明由用户改为 **`含AI生成内容`**；分区 人工智能；8 个 tag 为 `deepseek harness 插件`、`图文日报`、`插件`、`开源项目`、`DSH`、`直播总结`、`AI工具`、`DeepSeek`（`DeepSeek Harness` 被 B 站判为话题专用，按调研备选改用 `DeepSeek`；无 `直播回放`、无 `live-subscriber`）；简介 764 字模板 A；封面 4:3 用 Lead 派生的 1440×1080 适配版、16:9 用 v4.2 原封面（`promo/final` 两版原图未改）；成片仍为 v4.1 `75D6E6B1…8643` / 17,131,511 B / 44.300 s。用户随后在「视频字幕管理」上传中文字幕，列表显示 `中文 / 已发布 / 26-12-19 17:54:59`，视频管理显示「当前字幕: 1」（匿名 player API 暂未返回 subtitle，未独立验证观众端 CC）。公开发布页已发布并**置顶** 1 条 231 字安装/反馈评论（页面「置顶」徽标已确认；`stat.reply=1`）。完整事实、差异与限制见 **[B 站发布记录](2026-12-19-bilibili-publication.md)** 与 `docs/release-readiness.md` §14。仍未做：CI 启用/首跑、e2e 重跑、9:16 成片；增长渠道外部发布以 B 站本次为唯一外部发布平台。相关文档：**[1.0.0 发布补记](2026-12-19-v1.0.0-release-addendum.md)**、[v4 补记](2026-12-19-v4-promo-addendum.md)、[首发补记](2026-12-19-publication-addendum.md)。

## 0. 先读这几份（权威顺序）

| 顺序 | 文档 | 用途 |
|---|---|---|
| 0 | [`2026-12-19-bilibili-publication.md`](2026-12-19-bilibili-publication.md)（**最新追加，B 站发布权威**） | 用户 m05909 授权后的 B 站公开投稿事实：`BV11jULz4Edy`、最终标题/声明/8 tag/简介/4:3+16:9 封面、成片、用户上传 CC 字幕、已置顶评论、与调研默认方案的差异、验证与限制；覆盖“B 站投稿待确认/未执行”的历史状态 |
| 1 | [`2026-12-19-v1.0.0-release-addendum.md`](2026-12-19-v1.0.0-release-addendum.md)（1.0.0 权威） | 1.0.0 版本变更与提交、Node 22 验证、npm 发布、tag/GitHub Release、临时 token 撤销、DSH 升级/卸载重装实测、标题调研要点、仍未做；覆盖旧发布记录冲突处 |
| 2 | [`2026-12-19-v4-promo-addendum.md`](2026-12-19-v4-promo-addendum.md)（v4/v4.1 权威） | 用户 5 点反馈→v4 成片/封面、真实 DSH 添加插件流程安装验证、README 安装段更新、验收与返工史；**§8 记录用户 15:12 追加的首两屏插件说明（v4.1）、§9 封面精简（v4.2）、§10 中文字幕与全稿（17:10）**；覆盖下文 v3/`link:`/85 kB 等旧结论 |
| 3 | **本文件** `docs/handoff/README.md` | 最新交接入口：本轮变动、最终交付、验证、限制、Git/未完成项、红线 |
| 4 | [`2026-12-19-resume-checkpoint.md`](2026-12-19-resume-checkpoint.md) | 本轮续作快照：需求、团队、开发/录屏/视频/增长/lead 全过程、最终证据与恢复顺序（00:42 时点） |
| 5 | [`2026-12-19-team-state-v3.json`](2026-12-19-team-state-v3.json) | 机器可读状态（schema `live-subscriber.team-handoff.v3`，00:47 时点；1.0.0/B 站发布事实以顺序 0–1 为准） |
| 6 | [`2026-12-19-publication-addendum.md`](2026-12-19-publication-addendum.md)（0.3.8-demo 首发权威历史） | GitHub 首次推送、npm 首发 `0.3.8-demo`、`0.0.0-stage` 占位、2FA/passkey、临时 token 撤销、当时仍待办；1.0.0 已取代其 npm latest/Release 待办结论 |
| 7 | [`docs/qa/login-guidance-performance.md`](../qa/login-guidance-performance.md) | 登录引导/徽标轮询的性能、边界、实测与未覆盖项 |
| 8 | [`docs/release-readiness.md`](../release-readiness.md)（§9–§10 历史 + **§11–§14 发布记录**） | 发布就绪审计：本轮复验、限制、npm/GitHub/宣传片/B 站发布事实与遗留项 |
| 9 | `promo/README.md`、`promo/final/README.md`、`promo/storyboard.md` / `promo/storyboard-v4.md`、`promo/checks/**`、`promo/verify/v4/**`、`promo/archive/v3/**` | **v4.1 成片 + v4.2 精简封面 + 中文字幕稿**规格、哈希、分镜、重建、禁用词/抽帧/字幕证据；`final/README.md` 是交付物索引，字幕自检 `checks/subtitles-v4.md/.json`；v3/4b 已归档 `promo/archive/v3/`、失效草稿 `promo/archive/v4-draft/` 只作历史 |
| 10 | `docs/growth/**`（含 `video-brief-v4.md`、**`title-desc-tags-research.md`**、`title-desc-tags-research-samples.csv`）、`promo/recordings/v4/**`（本地保留） | v4 增长口径与最终回执、12-19 直播回放/DSH 添加流程录屏时间码与隐私审计、1.0.0 标题/简介/tag 调研 v2（recordings 不进 git） |
| 11 | 历史：`2026-12-18-handoff-index.md`、`2026-12-18-resume-checkpoint.md`、`2026-12-18-team-state-v2.json`、`2026-12-18-team-checkpoint.md`、`2026-12-18-team-state.json` | 12-18 首轮/交接轮归档；其中的成片哈希、任务号、成员状态均为历史，不代表当前 |

> 如果只记一件事：**`live-subscriber@1.0.0` 正式版已发布 —— npm `latest`=1.0.0（15:46:36 +08，13 files / 88,022 B）、GitHub `main`=`e565e69`、annotated tag `v1.0.0`、Release [`live-subscriber 1.0.0`](https://github.com/Rndlab/live-subscriber/releases/tag/v1.0.0)（Latest）；临时发布 token 已撤销，干净安装 1.0.0 与 DSH 内「更新到 1.0.0」均已实测通过，5 订阅/12 视频/23 动态/4 日报数据完好。当前宣传物料仍为 v4.1 `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643`（17,131,511 B / 44.300 s / 1329 帧）与两版 v4.2 精简封面（636,864 B / 728,155 B），并已附带 19 条中文字幕 SRT/VTT、全稿 `transcript.zh.md` 与内嵌软字幕附加版；封面/字幕与文档随本轮提交推送。尚未做：CI 启用/首跑、e2e 重跑、9:16 成片。** `promo/recordings/`（含 raw/真实录屏）、`promo/out/` 与 `promo/.tools/` 被 `.gitignore` 忽略，只在本机；不要外传 raw。

## 1. 本轮（2026-12-18 22:24–12-19 00:42）结论速览

- **产品：新用户登录引导（task-7，plugin-dev）**：
  - 未登录/登录失效时，**任意标签页首屏**显示醒目的登录提示卡（`AuthGateBanner`）与唯一主 CTA「去账号页登录 / 重新扫码登录」；点击直达账号页并自动获取二维码；二维码过期后自动换新码并继续轮询，自动换码失败保留错误与手动重试；添加/搜索并订阅、立即追新、回填、生成日报、周报/月报聚合等受保护操作禁用并就地提示；已有日报/订阅仍可读/导出；底部徽标显示 `未登录` / `登录已失效` 而不遮挡通知滚动；中英文文案齐全。
  - `lib/service.js` 仅在既有 2 秒 `notifications.next` 轮询附带 `auth` 布尔摘要（`hasCredential`/`needsRelogin`/`signedIn`），`nextNotification()` 返回结构不变、无新增轮询/RPC。
  - 改动文件：`client.js`、`lib/service.js`、`test/client.test.mjs`、`test/host.test.mjs`、`README.md`；新增 `docs/qa/login-guidance-performance.md`。**最终测试 76/76、打包门通过（85 kB）**。
- **本环境安装与真实联调（lead + ui-recorder）**：当前工作树 `0.3.8-demo` 通过 `plugin_manager install_bundle` 以 `link:D:/project/live-subscriber` 装入当前 DSH `desktop` profile（DSH `0.3.0-rc.2`），客户端 HMR 生效；用户真实扫码登录账号 UID `1223185756`；真实订阅 4 位（千问APP、乃琳Queen、瓶子君152、infinite灵感港）；真实回填 3 天、生成 3 份日报与 1 份周报（`week:2026-12-14`，3 视频/5 动态/2 UP/3/5 日报）；真实数据只在本机 `~/.dsh/live-subscriber/`，仓库/profile 无 Cookie/账号数据。**装机验证发生在最终工作树打包前**；最终代码以 `npm test`/`check:package` 复验为准。
- **v3 宣传片（task-9 video-finisher，素材 task-11 ui-recorder，口径 task-8/12/13 growth-ops）**：
  - 按用户 5 点反馈重制：低信息密度（8 屏/约 49.6s/无口播/轻量字幕/原创程序化配乐）、**真实 DSH + Live Subscriber 实机操作录屏**（R0 打开面板→R1 搜索订阅 infinite灵感港→R3 生成并展开日报→R6 生成真实周报）、用户提供大肥鱼立绘仅作 S1/S2/S7/S8 与封面装饰并标「非官方 · 非联名」「大肥鱼贴图由用户提供，仅作装饰；不代表官方、联名或代言。」、不说 demo/开发状态/内部实现、片尾 CTA「npm 搜索 live-subscriber → 安装到 DeepSeek Harness」。
  - 用户追加「**导出功能不用演示**」：全片无导出镜头、无导出按钮展示/点击、无导出相关字幕或文字；S6 只保留真实周报聚合（R6），不点导出/下载/原视频。
  - 用户指定演示 UP 名单：`infinite灵感港、乃琳Queen、瓶子君152`；**未使用罗翔**（已取消订阅、相关录制隔离删除并审计）。R5 真实提醒未复现 → S7 用金句版，不伪造。
  - **最终交付（`promo/final/` 3 件）**：
    - `live-subscriber-promo-16x9-1080p.mp4`：14,779,952 B；SHA-256 `d8b90f7333b0fcd69ef1bcb69291130e2aa68b09ca698f711885237e6b77c08b`；49.600 s；1488 帧；1920×1080 / 30fps / H.264 High yuv420p / AAC LC 48k stereo；完整解码 0 错。
    - `cover.png`：1,403,523 B；SHA-256 `1E3076EC18F3BA3A30BA38ED477119E77F2B92A0B375AF1671DA6D0EC3385A01`（1920×1080）。
    - `cover-9x16.png`：1,374,601 B；SHA-256 `523855ED91D368C0B9BDE388A6BC77741C252E6D93EAB05892347EA631D582FC`（1080×1920）。
  - **v3 9:16 本轮不做/不交付**；旧 4b 9:16 仅归档在 `promo/out/archive-4b/`（本地忽略），不得当 v3。旧 4b 两版 mp4 与旧封面哈希全部失效。
  - 录屏证据：`promo/recordings/` 仅本地保留（raw 含私有侧栏/未遮昵称，绝不外传）；`promo/verify/v3/`、`promo/checks/`、`promo/src/v3/`、`promo/scripts/*v3*` 随提交留证。
- **增长文档（growth-ops）**：`docs/growth/**` 6 份补入 v3 最终回执与实录事实；新增 `video-brief-v3.md`；所有对外动作/渠道/标题/发布仍为**待用户逐项授权的建议**，本轮未执行任何外部动作（无小红书渠道/文案）。
- **Git / 发布（2026-12-19 11:50 更新）**：交付提交 C1 `719a4e36fa92b46244e38bd02f64f8740de0e626`、C2 `9b3182cb110b76277231600c175e55f7c01a93cb` 已推送到 `origin/main` 与 `origin/feature/login-guidance-promo-v3`；npm 已发布 `live-subscriber@0.3.8-demo`（`latest`，`private` 已移除，13 文件/87.5 kB tarball，shasum `d07af06b…`，`gitHead=9b3182c`）。npm 账号 `banyoutai` 已启用 passkey 2FA（`Rndlab Windows Hello`）；一次性 granular token 发布后已撤销。详见 [发布补记](2026-12-19-publication-addendum.md) 与 release-readiness §11。**未做 GitHub Release/tag、CI 启用、e2e 重跑或任何平台发布/互动。**

## 2. 各工作线最终状态

| 工作线 | 负责人 | 最终状态 | 主要产出/证据 |
|---|---|---|---|
| 改版·开发（登录引导） | plugin-dev | **完成**（task-7） | `client.js`、`lib/service.js`、`test/client.test.mjs`、`test/host.test.mjs`、`docs/qa/login-guidance-performance.md`、`README.md`；76/76 测试、打包门通过 |
| 改版·增长/口径 | growth-ops | **完成**（task-8/12/13） | `docs/growth/` 7 份（新增 `video-brief-v3.md`；6 份增补/回执）；无对外动作 |
| 改版·录屏 | ui-recorder | **完成**（task-11） | 真实 DSH 桌面 R0/R1/R2b/R3/R6 raw + masked clips + `promo/recordings/{README,shot-list,AUDIT}.md`；仅本地，不进 git；已清理探针/罗翔隔离目录 |
| 改版·视频 v3 | video-finisher | **完成**（task-9） | `promo/final/` 3 件；`promo/src/v3/`、`promo/scripts/*v3*`、`promo/checks/`、`promo/verify/v3/`、`promo/README.md`、`promo/storyboard*.md` |
| 改版·整合/终验 | lead | **完成**（task-10） | 抽帧/隐私/哈希/解码复验、打回返修 S4 遮罩 + S5 证据缺口、文档/交接、本地提交 |
| 发布/推送/CI/e2e | lead + 用户 | **部分完成** | **已做**：GitHub push（main/feature）、npm 发布 `0.3.8-demo@latest`、npm 2FA passkey、临时 token 撤销、registry 干净安装验证；**未做**：GitHub Release/tag、CI 启用/首跑（仍仅归档草案）、e2e 重跑 |

## 3. 共享任务板（本轮新增，持久化镜像见 state-v3 `tasks`）

| task | 摘要 | owner | 状态 |
|---|---|---|---|
| task-1～task-6 | 12-18 交接轮任务（开发/增长/视频 4a/整合/视频 4b/README 同步） | plugin-dev / growth-ops / video-finisher / lead | 全部 completed（历史，见 state-v2） |
| task-7 | 新用户未登录/失效全局引导 + 门禁 + 徽标 + 自动换码 + 测试/文档 | plugin-dev | completed |
| task-8 | 第二轮用户反馈口径：低密度/真实录屏/贴图边界/去开发状态/导出不演示 | growth-ops | completed |
| task-9 | v3 宣传片：分镜、真实录屏剪辑、16:9 成片、两版封面、证据/文档 | video-finisher | completed |
| task-10 | 本轮环境验收、真实登录/数据、整合终验、交接与本地提交 | lead | completed |
| task-11 | 真实 DSH 界面录屏 R0/R1/R2b/R3/R6 + 隐私遮罩/审计 | ui-recorder | completed |
| task-12 | 封面/文案终审与增长文档同步（v3 中期） | growth-ops | completed |
| task-13 | docs/growth 最终回执（新成片 hash、实录事实、导出不演示、残留） | growth-ops | completed |
| task-14 | v4 增长口径/brief 与 docs/growth 6 份增补 | growth-ops | completed |
| task-15 | v4 真实录屏 A（12-19 日报窄窗）+ B（DSH 添加插件流程）+ 隐私审计 | ui-recorder | completed |
| task-16 | v4 分镜/剪辑/封面/成片与自检文档 | video-finisher | completed |
| task-17 | v4 交付提交/推送、交接与发布 README 更新、终验 | lead | completed |
| task-18 | v4.1 首两屏插件说明修订、S3–S8 顺延、重渲染与自检 | video-finisher | completed |
| task-19 | v4.1 首两屏文案复核、禁词复核与 docs/growth 7 份终稿 | growth-ops | completed |
| task-20 | v4.1 终验、lead 文档、复验、提交推送与最终汇报 | lead | completed |

> 任务板实际操作：task-8/12 等曾多次 reopen/complete 以吸收用户后续指示；最终均 completed。旧 12-18 task 编号语义与新 task 不同，勿混用。

## 4. 已知限制 / 未验证 / 客观残留（不得过度宣称）

- **未做真实 DSH 退出登录/登录失效首屏实拍或完整手工 UI 回归**：登录引导/失效/自动换码/门禁/徽标由自动化测试+组件级验证+独立 UI/UX 评审覆盖；真实扫码登录由用户手动走通，但不是新版未登录首屏的实拍证据。
- **v3 9:16 未交付**；旧 4b 9:16 只作历史。R5 真实提醒未复现（S7 金句版）。R3 三个时间点为**静态文本不可点击**（文案只说「回看更方便」）。录屏用 PageDown 跳跃、无平滑滚轮；无 OS 光标（后期叠轻量点击脉冲）；无口播/人耳听审（配乐程序化合成，做响度/峰值/波形/频谱核验）。
- **真实界面客观残留（不遮/不删）**：R3 摘要 264 字/5 要点/3 静态亮点（00:02、01:50、03:41）；R6 帮助小字「…需要调用 DSH 默认模型撰写周期摘要。」仍可见（非模型行，未遮）；R6 聚合说明含「DSH 默认模型」；R3/R6 真实正文含 DeepSeek/Meta/Gemini 等公开新闻词——均为真实 UI/真实新闻内容，不宣称「模型字样 0 处」。
- **S5 证据修复（本轮三次返修）**：23:54 首版（13,926,753 B / `ebfd12b0…`）在 R1 候选行 vx/简介、R3/R6 模型行/导出遮罩有残留且 R1 成功镜头缺第 4 张卡，lead 打回；00:16 出 49.0s 版（14,100,513 B / `b22d93c6…` / 1470 帧），video 自检又发现 25.1–27.7s 字幕称「展开总结，摘要和要点一眼看清」时画面仍停在折叠态、摘要/要点在视口下；lead 要求修复；返修中 lead 再发现末尾 29.5–32.8s 模型行/字幕来源/原视频链接复现，要求延长遮罩覆盖静止段并修正视图切点。最终 r2（14,779,952 B / `d8b90f73…` / 49.6s / 1488 帧）于 00:34:32 落盘；lead 独立抽帧确认 25.2/25.6 滚动中、26.0 起摘要已展开并与字幕匹配、29.5–32.9 摘要/5 要点/3 亮点完整且无模型/来源残留后才签收。旧 49.0s 版作废仅历史。
- **S3 与 S5 数字不同但均为真实**：S3 是 R0 在回填前 22:20 记录的真实 12-17 日报（0 视频/1 动态/1 UP，千问APP）；S5 是 R2b 真实回填 3 天并重生成后的 12-17（1 视频/2 动态/2 UP，23:27）。均未加「演示数据」，非种子数据。
- **npm 已发布（2026-12-19 更新）**：`live-subscriber@0.3.8-demo` 已发布于 npm 公共 registry，`latest` 指向它；`package.json` 已移除 `private`，打包门禁改为防止误标 private；已做干净安装验证（仓库外空目录 `npm install live-subscriber@0.3.8-demo`）。npm 为新包自动创建的 `0.0.0-stage` 占位版本仍可见，非源码替换。片尾 CTA「npm 搜索 live-subscriber / 安装到 DeepSeek Harness」现与实际一致，但 `npm search` 索引截至 11:48 尚未收录（新包索引延迟），以包页/registry 为准。`docs/growth/` 中的对外文案/计划仍待用户逐项授权。
- **已推送/未启用 CI/未做 e2e**：`origin/main` 已推送（含 `9b3182c`，发布记录提交为 C3）；e2e 线仍处用户停止状态，未在最终代码重跑；CI 仍仅 `docs/handoff/assets/ci-workflow.draft.yml` 归档草案，仓库无 `.github/`；GitHub Release/tag 未创建。真实 DSH 安装/重载已验证，但未跑 `npm ci` 全新装入、Linux、GitHub Actions。
- **录屏与真实账号数据**：`promo/recordings/`、`promo/out/` 不进 git；raw 含私有侧栏/未遮昵称，绝不外传；clips 中账号昵称已白遮、左栏已裁，仅含公开 UP 信息与自有操作；如未来对外分发 clip，须再次按 `promo/recordings/AUDIT.md` 复核。

## 5. Git / 推送 / 恢复

- **基线**：`76804b5`（12-18 第二轮交接完成，父 `369e37a`）。**本轮主交付提交 C1**：`719a4e36fa92b46244e38bd02f64f8740de0e626`（`chore: ship login guidance and v3 screen-recorded promo for 0.3.8-demo`）；**C2**：`9b3182cb110b76277231600c175e55f7c01a93cb`（`docs: record final handoff commit for 0.3.8-demo`，npm `gitHead`），两者均已推送到 `origin/main` 与 `origin/feature/login-guidance-promo-v3`。**C3** 为发布记录/`private` 移除/README 与交接补记提交（`chore: publish 0.3.8-demo to npm and record release`），在 C2 之后推送；最终 HEAD/远端以 `git log -1`、`git ls-remote origin` 为准。`promo/recordings`、`promo/out`、`promo/.tools` 仍被忽略。
- **已推送（2026-12-19 11:15–11:20 / C3 随后）**：通过 Edge 已登录 GitHub 的 GCM OAuth 完成；旧 `origin/main=369e37a` 已快进至 `9b3182c`；新分支 `feature/login-guidance-promo-v3` 已推送 `719a4e3`。详见 [发布补记](2026-12-19-publication-addendum.md)。
- **v4 交付提交（2026-12-19 14:16–14:18）**：`42cccfc85bf5f9a9fdc3d30ca5a48a8dc5301570`（`feat: ship v4 live-replay promo and DSH add-plugin flow`，父 `55167b3`，478 files changed, +5846/−287）已推送 `origin/main`；`git ls-remote origin refs/heads/main` 核对为同一 SHA。首次 push 遇 GitHub HTTP 408 / 连接重置，重试成功。v4 内容见 [v4 补记](2026-12-19-v4-promo-addendum.md)、`promo/README.md` 与 `docs/release-readiness.md` §12。
- **忽略物（仅本机）**：`promo/recordings/`（含 v4 raw/clips/stills/logs，raw 含私有侧栏/真实信息）、`promo/out/`（中间产物/旧 4b 归档/lead 审片帧）、`promo/.tools/`（ffmpeg/ffprobe/node 工具）、`node_modules/`。`.gitignore` 已包含这些项。v4 提交包含 `promo/verify/v4/`、`promo/src/v4/`、`promo/scripts/*v4*`、两版新封面与 16:9 成片、`promo/README.md`、`promo/storyboard-v4.md`/`storyboard.md`、`promo/checks/`、`promo/archive/v3/`（旧证据归档）；`promo/recordings/v4/` 为本地证据不进 git。
- **账号状态**：真实登录与数据在本机 `~/.dsh/live-subscriber/`；如后续演示/他人使用，勿把该目录或 raw/未遮素材提交或外发。B 站登录 Cookie 在 DSH 凭据库，不在仓库/业务数据。

## 6. 新环境最短路径

1. 本机：`cd D:\project\live-subscriber; git status --short; git log -1`；读本文件、1.0.0 发布补记、resume checkpoint、state-v3。另一机器：有凭据方先 pull，或携带整机仓库（含未跟踪但本机忽略的素材时另行评估）。Node 22 可用本机 `C:\Users\Administrator\AppData\Local\JianyingPro\Apps\12.0.0.15020\Resources\agent_runtime_env\cli\node\bin\node.exe`（v22.23.5，配套 npm 10.9.9）；系统默认 `node` 为 v20.10.0，不满足 engines。
2. 复验：`npm test`（预期 76/76）、`npm run check:package`（预期 13 files/86 kB/`live-subscriber-1.0.0.tgz`/1.0.0/publishable，private 未设置；pack dry-run 88,022 B / unpacked 304,077 B）；视频重建/验收看 `promo/README.md` 与 `promo/verify/v4/final-16x9/report.md`；promo 的 ffmpeg/ffprobe 在 `promo/.tools/bin/`（本机可用；不进 git）。
3. 当前 DSH 的 `live-subscriber` 为 **1.0.0**（plugin 详情「更新到 1.0.0」升级成功；代码来源 `live-subscriber@1.0.0`，profile 依赖与 node_modules 版本 1.0.0）；真实账号已登录（爪哇莫斯 UID 1223185756）、5 订阅、12 视频、23 动态、4 日报数据完好；要重演登录/录制流程见 `promo/recordings/v4/README.md` + `AUDIT.md`（本地）。
4. 下一步需用户逐项决定：是否启用 CI（需 workflow scope/网页端 + 批准 + 首跑）；是否恢复 e2e；是否补做 9:16 成片；标题/简介/tag 调研已交付，是否按建议在内容渠道发布/测试由用户决定并另行执行。**npm 1.0.0 发布、GitHub push/tag/Release 均已由用户 m04901 授权并完成；不要默认恢复 e2e、不要外传 raw/账号数据、不要再把 `docs/growth/title-desc-tags-research.md` 的候选当作已发布。**

## 7. v4.1 追加：首两屏插件说明（2026-12-19 15:12–15:30，当前）

- **用户追加要求（m04543）**：视频第一屏和第二屏都要加上说明——这些是 DeepSeek Harness 插件【live-subscriber】要解决的问题；要让观众立马明白这是插件的宣传视频。
- **改动**：S1 0.0–6.0 s 顶部加身份标「DeepSeek Harness 插件 · live-subscriber」（0.04 s 起）；拍 B 后说明句「这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」（2.45 s 淡入、2.91 s 全亮至 6.0）；副句随拍 A 淡出。S2 6.0–10.2 s 同位置身份标 + 说明句「没刷到的直播回放，／就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」+ 底部字幕压为单句。S3–S8 整体后移 2.4 s（S3 10.2–15.0 / S4 15.0–19.8 / S5 19.8–25.8 / S6 25.8–30.0 / S7 30.0–39.5 / S8 39.5–44.3），画面/字幕/遮罩/真机 S7 无回归；两版封面未改。
- **当前成片**：`promo/final/live-subscriber-promo-16x9-1080p.mp4` = **17,131,511 B · SHA-256 `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643` · 44.300 s · 1329 帧**（15:19:06；`promo/out/v4/v4-16x9-1080p.mp4` 同字节）；两版封面已精简为 **v4.2**（17:00 重渲染）：`cover.png` **636,864 B `9343F7CC…408B`**、`cover-9x16.png` **728,155 B `11BAC3EB…E236`**（旧 `43B1E028…`/`F56C1846…` 仅历史，详见 §9）。旧 v4 `A331BEA9…`（41.9 s / 1257 帧 / 16,215,154 B）与废稿 `EA54318E…` 仅历史，不交付。
- **验收**：Lead 独立 ffprobe/全片解码/EBU R128（−16.8 LUFS / TP −1.0 dBFS）/静音（仅 44.001→44.309 s）/51 帧 final3 目检；video `verify/v4/final-16x9` overall_ok=true（103 帧、contact-sheet 1–7）、`checks/factcheck-v4` ok=true failed=0（v4.1 当时 req=120/120；17:00 封面精简后重跑为 116/116，见 §9）absent=74/74；growth 首两屏预审 + 7 份 `docs/growth/**` 终稿回执；详见 `promo/checks/v4-acceptance.md` 与 `docs/release-readiness.md` §12.6。
- **提交与状态**：v4.1 交付提交 **`ad0e64f1c36578d26609cb5a8a32266c0cf41ed7`**（`chore: ship v4.1 promo with plugin intro in first two scenes`，父 `1714722`，211 files changed, +1217/−512；15:26 提交、15:27 推送 `origin/main` `1714722..ad0e64f`），仅改 `docs/**`、`promo/**`，未改产品代码。Lead 复验：`npm test` **76/76 pass**、`npm run check:package` 通过（13 files, 86 kB tarball, `live-subscriber-0.3.8-demo.tgz`, 0.3.8-demo, publishable/private not set）、`git diff --check` exit 0。SHA 回填随后的纯文档提交，HEAD 以 `git log -1` / `git ls-remote` 为准。未重发 npm、未做 GitHub Release/tag/CI/e2e/9:16。

## 8. 1.0.0 正式版发布（2026-12-19 15:38–16:00，最新；覆盖 §4–§7 的发布状态）

- **用户指令**：m04901「现在往npm和github源更新1.0.0正式版」；追加 m04937 要求网络运营调研同类视频的标题、简介、tag。
- **提交**：`e565e69df67a01634f0790b9a66421ce6bc1381b` `chore: release live-subscriber 1.0.0`（父 `a26035d`；5 files +17/−16）已推送 `origin/main`；annotated tag `v1.0.0` 已推送。
- **npm**：`live-subscriber@1.0.0` 已发布于 `2026-12-19T07:46:36.707Z`（latest；0.3.8-demo 保留为历史）；13 files / pack 88,022 B / unpacked 304,077 B；tarball shasum `2c57271b87f1df4ab591c2b267e97b7a134b191a`；integrity `sha512-Uy3ZWNWehOSyFbp3Ny2DeL5EaQz6bdixpNqd3IDIvOjBprWxMiwiTPZN08no3u8chzoHSWHd+dhzxxoLjP0uwg==`；gitHead `e565e69`。一次性 bypass token 发布后立即撤销删除，2FA 保持开启，token 值未入库。
- **GitHub Release**：https://github.com/Rndlab/live-subscriber/releases/tag/v1.0.0（标题 `live-subscriber 1.0.0`，Latest，published `2026-12-19T07:47:37Z`；仅自动源码归档 2 个，无自定义附件）。
- **验证**：Node 22.23.5 / npm 10.9.9：`npm test` 76/76、`check:package` 通过、`git diff --check` exit 0；干净安装 `npm install live-subscriber@1.0.0 --no-audit --no-fund` 成功（30 packages，version 1.0.0）。DSH：卸载→从 npm 官方源安装 `live-subscriber`→「更新到 1.0.0」全部成功；当前 profile 为 `live-subscriber@1.0.0`，运行中；state 5 订阅/12 视频/23 动态/4 日报/通知开/账号爪哇莫斯数据完好。
- **标题/简介/tag 调研 v2（task-21→task-22 完成，取代 11 样本 v1）**：用户 m05165 要求扩大样本、考虑播放量/评论量高的视频特点，并规定 **tag 不加 `直播回放` 与 `live-subscriber`**、**标题不只说直播回放而概括功能**。交付 [`docs/growth/title-desc-tags-research.md`](../growth/title-desc-tags-research.md)（736 行 / 105,438 B）与 [`title-desc-tags-research-samples.csv`](../growth/title-desc-tags-research-samples.csv)（123 行 × 27 列 / 68,257 B）。样本 123 条（28 查询/33 页，10 分段）；播放分层 high≥10万 45 / mid 47 / low 24 / micro 7；高评论 Top 20（回复中位 9,139/播放中位 856,531/RP 0.80%）对比其余 103 条（171/22,610/0.65%）——高回复主要随播放体量与大 UP/活动/热点，不是更高评论率；评论 13 样本 916 条（另 6 条高互动样本遇 412 未取、未绕过）。主推 **P2（75 字）**：`关注越多越漏看？订阅 UP 主，把更新读成图文日报｜直播回放、投稿、动态都能读｜DeepSeek Harness 插件 live-subscriber`；低密度备选 P4（55 字）、版本向 P9（65 字）；简介 A 764 字/B 347 字/C 636 字/D 英文 151 词 + 置顶 231 字；**首发 tag A 组 8 个**：`DeepSeek Harness`、`deepseek harness 插件`、`DSH`、`插件`、`直播总结`、`图文日报`、`开源项目`、`AI工具`；B/C 组各 8 个见 v2 §7.2；三组均无 `直播回放`/`live-subscriber`/`大肥鱼`。洁净区禁词 0、占位符 0；限制/未核实项见 v2 §2.4、§8–§9（相关≠因果、头部混杂；tag 是否被收录需投稿页实测）。**v1 的 11 样本结论及 `直播回放`/`live-subscriber` tag 方案已作废**（保留于 git 与 v2 §9.4）。未改封面/成片与 copy-pack，未对外发布、未做互动；调研文件随本轮文档提交入库。
- **未做**：CI 启用/首跑、e2e 重跑、9:16 成片、增长渠道外部发布、Release 自定义附件。详见 [1.0.0 发布补记](2026-12-19-v1.0.0-release-addendum.md) 与 `docs/release-readiness.md` §13。

## 9. 封面精简（v4.2，2026-12-19 17:00，当前）

- 用户 m05433「封面文字信息太多了 精简一下」→ 两版封面压缩为 4 组/5 行，删去 kicker、四步安装说明、页脚；新文案：品牌 `Live Subscriber` + `开源 MIT`；主标题两行「关注 UP 主的更新，／读成图文日报。」；副文案「直播回放、投稿、动态都能读。」；CTA「DSH 添加插件：live-subscriber」；立绘完整置右。详见 [`2026-12-19-v4-promo-addendum.md`](2026-12-19-v4-promo-addendum.md) §9。
- 新文件/哈希：`promo/final/cover.png` **636,864 B · `9343F7CC…408B`**（1920×1080，17:00:16）；`promo/final/cover-9x16.png` **728,155 B · `11BAC3EB…E236`**（1080×1920，17:00:17）；旧 `43B1E028…9AFA`（689,257 B）/ `F56C1846…E585`（784,141 B）仅历史。
- 审计：`checks/cover-v4-layout.json` ok=true / issues 0（16:9 art 59.26%/11.11%；9:16 41.82%/17.5%）；Lead read_image 目检通过；`factcheck-v4` req 116/116、absent 74/74、failed 0、overlay/doc forbidden 0、coverAuditOk=true；`verify` 103/103、overall_ok=true。成片未重渲染，仍为 v4.1 `75D6E6B1…8643` / 17,131,511 B / 44.300 s / 1329 帧。
- 提交与状态：`12884a4a96f72eb08eac2d409e193d724b531b82`（`chore: simplify promo covers and sync acceptance docs`，25 files；已推送 `origin/main`；本行 SHA 回填以随后纯文档提交记录）；未重发 npm、未改 1.0.0 包；B 站投稿/封面替换待用户确认，未执行。

## 10. 中文字幕与全稿（2026-12-19 17:10 追加；用户 m05426）

- **用户 m05426**：「另外视频要附带中文字幕，使其他agent也能获取到字幕」。
- **交付**（`promo/final/`；入口 [`promo/final/README.md`](../../promo/final/README.md)）：`live-subscriber-promo-16x9-1080p.zh.srt`（1,461 B / `228D443E…5AD39` / 19 条）；`.zh.vtt`（1,500 B / `281FF949…142AC`）；`.transcript.zh.md`（13,965 B / `10758E36…7B4B`；速览 + 19 条逐句字幕 + 8 场景全部画面文字）；`.zh-subtitled.mp4`（17,133,322 B / `F24DE9F3…BBB28`；与主成片同视频/音频流 + 中文 `mov_text` 软字幕轨 default=0）。主成片未重编码：仍 `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643` / 17,131,511 B / 44.300 s / 1329 帧。
- **事实**：成片无旁白（音轨为原创配乐），底部字幕共 19 条并已烧录；画面身份标/S1–S2 说明句/栏目标题/真实界面标签/片尾 CTA 未逐字进底部字幕，已收进全稿 §2（锚点 23/23）。字幕 #1 结束从 2.940 调为 2.880 s 以消除 S1 两拍 0.06 s 的交叉淡出重叠；其余与成片一致。
- **实现/自检**：新增 `promo/src/v4/transcript.zh.json`、`promo/scripts/subtitles-v4.mjs`；`checks/subtitles-v4.json` → `overall_ok=true`（19 cue、23/23 锚点、SRT/VTT 回读一致、公开文稿禁词 0；内嵌版 9 项全 true：packet md5 与主成片一致、回读字幕与 sidecar 一致、全解码 0 错误、faststart）。`factcheck-v4` 在 README 更新后重跑 `ok=true / failed 0 / req 116/116 / absent 74/74 / coverAuditOk=true`。详见 [`2026-12-19-v4-promo-addendum.md`](2026-12-19-v4-promo-addendum.md) §10 与 `docs/release-readiness.md` §12.8。
- **状态**：未改产品代码/版本，未重发 npm，未改 GitHub Release/封面/成片；B 站投稿/封面替换仍待用户确认（m05429），未执行。
- **提交**：`9a22fa44ccbdded1f79d160714d90a9b7dbe36f2`（`feat: add Chinese subtitles and full transcript for promo`，17:12，17 files，已推送 `origin/main`）；回填提交以 `git log -1` 为准。

---

历史关系：`2026-12-18-handoff-index.md` 是 12-18 晚交接索引原稿；`2026-12-18-resume-checkpoint.md`/`team-state-v2.json` 是上一轮快照；11:50 快照 `2026-12-19-resume-checkpoint.md`、`2026-12-19-team-state-v3.json` 与 `2026-12-19-publication-addendum.md` 保留发布时点；**v4 成片/安装/README 口径以 `2026-12-19-v4-promo-addendum.md` 为准**，**npm/GitHub 最新状态以 `2026-12-19-v1.0.0-release-addendum.md` 与 §8 为准**；本文件 §1–§7 中 v3、link 安装、85 kB、`0.3.8-demo` 为 latest、未做 Release 等表述均为当时历史。
