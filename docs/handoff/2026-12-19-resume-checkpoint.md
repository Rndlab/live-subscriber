# 2026-12-19 凌晨交接快照：新用户登录引导 + 真实录屏宣传片 v3

> 时间：2026-12-18 晚—2026-12-19 凌晨（Asia/Shanghai）。基线：2026-12-18 晚团队交接的本地提交 `76804b5`。本快照记录之后由用户追加的一轮工作；最终本地提交 SHA 见 §7，机器可读状态见 [2026-12-19-team-state-v3.json](2026-12-19-team-state-v3.json)。
>
> 本文只陈述本轮实际验证过的事实。历史快照（含宣传片 4a/4b、9:16 动画版、旧哈希与旧发布口径）保留在 [2026-12-18-resume-checkpoint.md](2026-12-18-resume-checkpoint.md) 等文件中；其中与 v3 成片冲突的素材规格/哈希一律以本文和 `promo/README.md` 为准。
>
> **发布后追注（2026-12-19 11:50）**：本文是 00:45 的凌晨快照；其中“未 push / npm 未发布 / private:true / NO-GO”为当时状态。其后用户授权并已完成 GitHub push（`origin/main` 9b3182c、feature 719a4e3）与 npm 发布 `live-subscriber@0.3.8-demo`（latest），`private` 已移除，账号已启用 passkey 2FA 且一次性 token 已撤销。最新事实以 [发布补记](2026-12-19-publication-addendum.md)、[交接索引](README.md) 与 `docs/release-readiness.md` §11 为准；GitHub Release/tag、CI、e2e 仍未做。

## 0. 本轮用户要求

用户在本轮先后提出（按时间）：

1. **先修新用户未登录引导**：新用户未登录时引导不足，需要明显提示去账号页登录；随后补充“扫码后请告诉我，以便录制真实界面”的演示需求，用户答复已扫码登录（“已扫码登录”）。
2. **宣传片 v3 反馈**（m00965）：一屏信息量太高，对人类不友好；功能演示全是动画，需要有实机界面录制演示；可以放一点“大肥鱼”形象贴图作为装饰（素材见 m00964 图片，用户提供立绘，1052×1870）；不用说明当前插件的开发状态，视频发布时插件一定会 npm 发布；不要讲内部实现原理、没字幕不硬编等，只讲功能场景。
3. **导出不演示**（m01102）：“导出功能不用演示”。
4. **演示 UP 主名单**：用户提供 `infinite灵感港、乃琳Queen、瓶子君152` 三人，明确不要用罗翔；随后指示“预先订阅两位，演示新订阅 infinite灵感港”。

## 1. 一句话结论

- **登录引导已实现并通过自动化测试**：未登录/登录失效时任一标签页首屏有提示卡与主 CTA，账号页自动获取二维码、过期自动换新，受保护操作禁用并提示，底部徽标显示登录状态；中英文文案补齐。**真实扫码登录链路已由用户手动走通**（升级前界面），当前 DSH 已登录并保存 4 个真实订阅；**新版未登录首屏未在真实 DSH 做退出登录/实拍回归**，仅由自动化测试、组件级验证与独立 UI/UX 评审佐证。
- **宣传片 v3 改为真实 DSH 界面录屏 + 低密度大字幕/配乐**，已按用户 5 点反馈和“不演示导出”重剪；16:9 成片与两版封面交付，9:16 只交付封面、v3 竖屏成片未做且如实标注。
- **真实环境数据**：插件以当前版本（`0.3.8-demo`，本地仓库 `76804b5` 之上的工作树）安装在当前 DSH 环境中；登录账号爪哇莫斯（UID 1223185756），4 个订阅、3 份真实日报（2026-12-16/17/18）与 1 份真实周报（2026-12-14～12-18）。凭据在 DSH 凭据库，仓库与本交接文档不含 Cookie/token/二维码。
- **发布状态仍为 NO-GO**：`private: true`、版本 `0.3.8-demo` 未改；未 npm publish、未 push 到 GitHub、未在任何平台发布或进行外部互动。片上“npm 搜索 live-subscriber / 安装到 DeepSeek Harness”是按用户“发布时一定会 npm 发布”的要求写的 CTA，**不表示现在已上架 npm**。

## 2. 插件安装与真实环境

- 安装方式：`plugin_manager(action="install_bundle", target="D:/project/live-subscriber", registries=[null])` —— 将本仓库按当前版本以本地 link 装入 `desktop` profile；`plugin_manager` 返回 `application: "applied"`、`changed: true`、插件列表已注册并启用；profile `package.json` 含 `"live-subscriber": "link:D:/project/live-subscriber"`，`node_modules/live-subscriber` 为指向仓库的 Junction。重启后仍生效；后续源码改动通过 profile 重载（`set_plugin(enabled:true)`）与 Client HMR 送达当前窗口，未重启 DSH。
- 运行环境：DSH `0.3.0-rc.2`（`engines.dsh: ^0.3.0-rc.1` 兼容）；仓库基线 `76804b5`；本轮运行时改动为 `client.js`、`lib/service.js`。
- 数据目录：`%USERPROFILE%\.dsh\live-subscriber\`（可由 `LIVE_SUBSCRIBER_HOME` 覆盖）；本轮真实写入 `state.json` 与 `reports/2026-12-16.json`、`2026-12-17.json`、`2026-12-18.json`。这些是本机运行数据，不进入仓库；不要把该目录复制进交付包。
- 真实账号状态（收尾时）：B 站账号 **爪哇莫斯（UID 1223185756）**；默认模型 `deepseek-account/deepseek-flash`；通知开启；已有日报 `2026-12-18`、`2026-12-17`、`2026-12-16`。
- 真实订阅（4 位，按添加顺序）：千问APP（UID 3546929323575369，关键词规则）、乃琳Queen（UID 672342685，收录全部投稿）、瓶子君152（UID 730732，收录全部投稿）、infinite灵感港（UID 3493082576193678，收录全部投稿；回填最近 3 天后 videos=3、dynamics=5）。
- 本机真实扫码：用户在旧界面的「账号」页扫码确认，首次真实登录成功；本轮**没有**为拍摄/测试退出登录、清 Cookie 或改动用户账号资料。`live_subscriber_status` 在收尾时仍返回已登录。

## 3. 新用户登录引导与徽标提示

### 3.1 行为

- **提示卡**：未登录/登录失效时，`日报` 与 `订阅` 标签页首屏显示 `AuthGateBanner`（标题、说明、唯一主按钮）。未登录主按钮「去账号页登录」，失效时「重新扫码登录」；按钮只切到 `账号` 标签页，不重复请求二维码。
- **自动出码**：进入或切到 `账号` 标签页即自动 `login.start({})` 一次（无需先点“获取登录二维码”），加载时显示“正在获取二维码…”，随后显示二维码；用 ref 防止重渲染/StrictMode 重复触发。
- **过期换新**：轮询返回 `expired` 时自动重新 `login.start` 并继续等待；自动换码失败时保留过期状态、显示错误，并允许点「重新获取二维码」手动重试。
- **受保护操作门控**：未登录/失效时，添加/搜索订阅、立即追新、回填、生成日报、周报/月报聚合均禁用并提示先登录；处理函数本身亦拦截，不发送受保护请求。已有订阅与历史日报仍可查看/切换日期/导出已有日报；登录恢复后按钮自动恢复。
- **底部徽标**：未登录显示 `Live Subscriber · 未登录` + 红点，失效显示 `Live Subscriber · 登录已失效` + 红点，已登录保持普通 `Live Subscriber`；登录提示不覆盖正在滚动的通知。为不新增轮询/ RPC，`notifications.next` 响应附带 `auth: {hasCredential, needsRelogin, signedIn}` 三个布尔值；`nextNotification()` 自身返回形状保持 `{enabled, notification}`。
- **实现位置**：`client.js`（AuthGateBanner、AccountTab 自动出码/过期换新、DockBadge 三态与红点、受保护按钮门控及样式）、`lib/service.js`（`getAuthSummary()` 与 `notifications.next` 透传 `auth`）、`test/client.test.mjs`、`test/host.test.mjs`、`README.md`、`docs/qa/login-guidance-performance.md`。

### 3.2 验证与边界

- Node 22 `npm test`：**76/76 通过**（五个测试文件；较上一轮 62 个增加 14 个登录相关/兼容测试）；`npm run check:package` 通过（发布检查仅证明 tarball 内容合规，不代表已发布）。
- 组件级交互测试（VM + fake timers + `interactiveReact` 替身）覆盖：未登录/失效首屏 hero、CTA 切 tab、账号 tab 自动出码一次、重渲染不重开、过期自动换新、自动换码失败后手动重试、扫码确认、三态徽标、受保护动作禁用、`AUTH_REQUIRED` 后刷新状态。
- **真实 DSH 只读核验（已登录态）**：重载后徽标为普通 `Live Subscriber`（无红点/警告），面板标题、账号名、三个标签页、生成日报按钮正常；无登录 hero 或错误。证据见 `docs/qa/login-guidance-performance.md` §4 及本轮截图/录屏 `promo/recordings/raw/R0_open_panel.mp4`（R0 为已登录真实录入）。
- **未做**：新版未登录/失效首屏的真实 DSH 退出登录实拍与完整手工 UI 回归；真实凭据存储的读取延迟/长时轮询压测；多窗口状态同步。`docs/qa/login-guidance-performance.md` 已逐条记录，不应把单测/录屏当作真实未登录首屏证据。
- 性能边界（内存 harness 400 次/场景）：`notifications.next` 原 payload 36 B，新响应 103–105 B；增量 67–69 B（约 +186%～+192%）；每轮恰好新增 1 次 `readRecord(CREDENTIAL_KEY)`；无额外网络/模型调用。内存 harness 亚毫秒数字不代表 DSH 端到端时延；真实凭据读取耗时未测。

## 4. 真实录屏宣传片 v3（16:9）

### 4.1 方向与用户反馈落位

| 用户反馈 | v3 做法 |
| --- | --- |
| 一屏信息太高，不友好 | 每屏只说一件事：L1 大标题 1–2 行 + 最多 1 句短副文案；实际界面以一张大卡片呈现，字幕条每次最多一句；取消参数墙/chips 墙；全片 49.6s、8 个段落。 |
| 功能演示要实机 | S3–S6 全部为真实 DSH 窗口 + Live Subscriber 实录（R0/R1/R3/R6），只做裁切/放大/轻量点击脉冲；无 HTML 假界面、假光标、假加载、假数据；S1/S2/S7/S8 为动效/立绘/片尾。 |
| 可放一点大肥鱼贴图 | 仅用用户提供立绘（m00964）：S1 片头全身、S2 小号淡出、S7 金句角落、S8 片尾；去白底、等比缩放、描边/光晕/上浮，不改画不换装；不遮字。 |
| 不说开发状态，发布时会 npm 发布 | 成片/封面不出现 `0.3.8-demo`、`demo`、`未发布`、`手动安装`、`内测` 等；CTA 为「npm 搜索 live-subscriber」+「安装到 DeepSeek Harness」；**没有声称已发布/已上架**。 |
| 不讲内部实现，只讲功能场景 | 动画/字幕/封面不讲解字幕来源、模型/ASR、不下载音视频、标题速览、工具数、Cookie、轮询等；真实界面中露出的模型行/导出入口做白块遮盖（见 §4.4 最终验收）；不演示导出/下载。 |
| 不演示导出（补充） | 剪辑删掉 S6a 导出镜头；R3 真实画面的「导出 Markdown」按钮、R6 的「下载 Markdown」「查看 Markdown 源文」以白块遮盖；只演示生成日报、展开/阅读、聚合周报。 |
| 非官方·非联名（延续） | 全片角标 `非官方 · 非联名`；片尾注记「大肥鱼贴图由用户提供，仅作装饰；不代表官方、联名或代言。」；不写官方/联名/合作/代言；不把产品叫大肥鱼。 |

### 4.2 成片与交付物

成片（`promo/final/live-subscriber-promo-16x9-1080p.mp4`）：

- 大小 **14,779,952 B**；SHA-256 `d8b90f7333b0fcd69ef1bcb69291130e2aa68b09ca698f711885237e6b77c08b`；1920×1080、30fps、H.264 High yuv420p、1488 帧、**49.600s**；AAC 48 kHz stereo；完整解码通过（lead 独立执行 `ffmpeg -v error -i … -f null - ` 退出码 0，ffprobe 元数据一致）；faststart（moov 在 mdat 前）。
- 结构（8 段，1920×1080）：S1 钩子动效 0.0–3.5｜S2 片名 3.5–6.4｜S3 真实 R0 打开面板 6.4–10.6｜S4 真实 R1 搜名订阅 10.6–20.6｜S5 真实 R3 生成日报→展开→阅读平移→切至 PageDown 稳定视图 20.6–33.2｜S6 真实 R6 生成周报 33.2–41.5｜S7 金句 41.5–44.9｜S8 npm CTA 44.9–49.6。
- 封面：`promo/final/cover.png`（1920×1080，1,403,523 B，SHA-256 `1e3076ec18f3ba3a30ba38ed477119e77f2b92a0b375af1671da6d0ec3385a01`）；`promo/final/cover-9x16.png`（1080×1920，1,374,601 B，SHA-256 `523855ed91d368c0b9bde388a6bc77741c252e6d93eab05892347ea631d582fc`）。封面均为 v3 低密度版：大标题、npm 搜索 CTA、用户立绘、`非官方 · 非联名`、用户提供贴图注记；无 demo/未发布/导出/内部实现文案。
- **9:16**：仅交付竖版封面；**v3 竖屏成片未做**。旧 4b 竖屏成片已移至 `promo/out/archive-4b/`（gitignored 历史），不计入本轮交付；`promo/README.md` 已如实标注。
- **旧 4a/4b 成片、旧封面、旧哈希均为历史**：`promo/out/archive-4b/` 仅作归档；`promo/README.md`、`promo/storyboard-v3.md`、`promo/checks/v3-*`、`docs/growth/**` 的 v3 回执以最终成片为准。

### 4.3 真实录制素材

- 素材目录：`promo/recordings/`；`README.md`、`shot-list.md`、`AUDIT.md` 记录逐镜时间线、点击坐标、脱敏与隐私扫描。
- 5 段 masked clip（`promo/recordings/clips/`，均 3350×2076@60fps H.264 Main yuv420p，无音轨；左栏已切、右上真实昵称已白遮）：
  - `R0_open_panel_main_masked.mp4` 13.13s / 1,776,480 B
  - `R1_subscribe_infinite_main_masked.mp4` 34.00s / 5,351,954 B
  - `R2b_backfill_infinite_main_masked.mp4` 38.60s / 6,152,414 B
  - `R3_generate_report_main_masked.mp4` 84.20s / 31,874,473 B
  - `R6_aggregate_weekly_main_masked.mp4` 44.20s / 17,441,871 B
- **隐私/脱敏**：录屏用真实 DSH 窗口，裁掉左侧会话栏；右上真实账号昵称白块遮罩，整段 1fps 扫描遮罩区灰度 min=mean=max=255，左缘 x0..4 全高列 5 段 min=255；未出现账号页/二维码/凭据；未点击导出/下载/原视频/取消订阅；临时探针与 `_probe/_clean/_conv/_panel/_bench/R0_f/R0_sheet` 等已清理。
- **罗翔素材**：R1 首录误用罗翔（用户明确不要用），该 take 与隔离目录已全部删除、不进回收站、不提交、未用于任何成片/封面/文档引用；`promo/recordings/README.md`/`AUDIT.md` 仅如实记录曾作废并已删除。最终使用名单：乃琳Queen、瓶子君152（预订阅），infinite灵感港（演示新订阅）。
- **raw/录屏与隐私边界**：整个 `promo/recordings/`（raw 未遮原片、masked clips、审计帧、日志、采集工具等，约 130 MiB）**仅保留在本机，全部被 `.gitignore` 忽略、不提交、不对外分发、不进入 tarball**；raw 含真实窗口侧栏/昵称等。最终仓库只跟踪 `promo/README.md`、`promo/verify/v3/`、`promo/checks/` 等脱敏证据与成片；若转交工作区，录屏素材需另行按 `promo/recordings/AUDIT.md` 评审，raw 永不外传。
- 录制局限（如实）：未录到真实 OS 鼠标光标，成片点击处用轻量脉冲提示；无平滑滚轮（用真实 PageDown 跳转）；R5 底部提醒滚动未复现，未录、不伪造（S7 用金句「慢慢看，也不错过。」）；R3 实录为 12-17 日报（生成于 12-18 23:27），S3 为回填前的 12-17 较早状态（0 视频/1 动态），S5 为回填后更新状态（1 视频/2 动态），均为真实不同时刻画面；R6 真周报为 2026-12-14～12-18（3 视频/5 动态/2 UP/3/5 日报），未切月报。
- 素材来源合规：公开 UP 主信息与公开视频/动态内容仅作真实界面演示；用户提供立绘仅装饰使用，不代表官方/联名/代言；未下载或保存 B 站视频/音频到素材库（录屏为界面画面；原始界面中的头像/封面为公开页面显示）。

### 4.4 最终成片验收

- **lead 独立验收**：核对文件大小/SHA-256/ffprobe/完整解码；从成片抽帧并目检封面、片头/片尾、真实 R1/R3/R6 画面、隐私遮罩与禁用词。
- **三次返修历史**：① 23:54:18 首版（13,926,753 B，SHA `ebfd12b0…`）经 lead 抽帧发现 R1 候选简介 `|vx：…` 在 15.2–16.5s 未遮、R3/R6 滚动后模型行仍露、R6 导出入口遮罩残字、R1 成功镜头未见 infinite 卡片 → 打回；② 00:15:55 出 49.0s 版（14,100,513 B，SHA `b22d93c6…`），R1/R3/R6 上述问题修好，但 video 自检发现 S5 在 25.1–27.7s 字幕称「展开总结，摘要和要点一眼看清」时画面仍停在折叠态、摘要/要点在视口下；lead 要求修复；③ 返修中 lead 又发现末尾 29.5–32.8s 模型行/字幕来源/原视频链接复现，要求延长遮罩覆盖静止段并修正视图切点；最终 r2（14,779,952 B，SHA `d8b90f73…`，49.6s，1488 帧）于 00:34:32 落盘。**前两版哈希均作废、不交付，仅作历史。**
- **最终 r2 验收记录**：lead 独立实测最终文件 14,779,952 B / SHA-256 `d8b90f7333b0fcd69ef1bcb69291130e2aa68b09ca698f711885237e6b77c08b` / ffprobe 49.600s、h264 High yuv420p 1920×1080 30fps、1488 帧、AAC LC 48k stereo、完整解码退出码 0；逐帧目检 15.2s/16.5s（候选整行简介+vx 与下一行 helper 均被遮，UID 行保留）、17.0s（过场）、19.8s/20.2s（四张卡含 infinite 灵感港 + 字幕）、24.8s（S5 折叠态、字幕「日报已生成…」）、25.2s/25.6s（滚动中）、26.0s 起（摘要已展开进入视口，字幕「展开总结，摘要和要点一眼看清」与画面匹配）、28.0s/29.5s/30.5s/32.0s/32.2s/32.8s/32.9s（摘要 264 字/5 要点/3 静态亮点完整，顶部/底部模型行、字幕来源、原视频链接全程已清）、33.5s/35.0s/36.5s/39.0s/40.5s（R6 模型行/源文/下载已清，底部只剩来源日报；帮助小字残留见下）、0.8s/5.0s/9.8s/43.3s/46.5s/47.9s（S1/S2/S3/S7/S8 正常，角标与贴图注记可见）。最终结论：**验收通过，r2 作为 v3 16:9 主片交付**。
- **音轨**：AAC LC 48k stereo / 49.6s / 2326 帧，原创程序化配乐（`promo/scripts/make-audio-v3.mjs`），无口播、无第三方音乐/音效；video 用 ebur128/volumedetect/silencedetect 实测整片 I −16.4 LUFS、LRA 2.6、TP −1.1 dBFS，尾部 46.0–49.6s mean −19.5 dB / max −5.5 dB，静音仅 49.30–49.6s 淡出；lead 以 ffprobe/完整解码核验存在与可解码，**未做人耳听审**。
- **禁用词/事实核对**：字幕/动画文案/封面/片尾按 V5/V6/V8 清单核对（动画侧无 demo/未发布/手动安装、无模型/ASR/字幕来源/工具数等内部词、无官方/联名/代言正面表述；`npm 搜索` 为引导词而非“已发布”声明）；真实界面中的模型行/字幕来源/导出入口由画面遮盖；video-finisher 的最终 `v3-factcheck` 结果见 `promo/README.md`、`promo/checks/`，lead 抽帧结论见上；R6 原生帮助句残留如实记录，不宣称“模型字样 0 处”。
- **真实界面的客观残留（非字幕/非声明，公开真实内容）**：R3/R6 真实正文/摘要中出现新闻内容与 `DeepSeek`、`Meta`、`Gemini` 等词，是真实 UP 主动态/日报内容，不是本产品内部说明；R3 顶部/底部模型行已遮，但 R6 聚合区下方的小字帮助句「…需要调用 DSH 默认模型撰写周期摘要。」在 36.5s/39.4s 仍可见（非模型行、未遮；真实 UI 文案），片中不口播、不强调；R6 还有「周报 / 月报聚合」等真实 UI 帮助文字。以上如实记录，不宣称成片「模型字样 0 处」。

## 5. 真实验证与数据

- `npm test`：76/76（Node 22.20.0，lead 00:25 复跑：76 pass / 0 fail，约 21.7s，exit 0）；`npm run check:package`：通过（13 files, 85 kB tarball, `live-subscriber-0.3.8-demo.tgz`, version 0.3.8-demo, private=true）；`npm pack --dry-run --json`：`size=87,375 B`、`unpackedSize=302,354 B`、`entryCount=13`；`git diff --check`：无空白错误。
- 真实 B 站/真实模型端到端（本轮用户授权扫码后）：
  - `R1`：搜索 `infinite灵感港` → 1 位候选 → 订阅成功（绿色提示「已添加订阅…」）→ 4 张订阅卡；回填前 `videos=0`、`dynamics` 为原有 2 条公开动态。
  - `R2b`：`infinite灵感港` 回填最近 3 天 → 「新收录 3 条视频、3 条动态」→ 自动生成/更新 `2026-12-16`、`2026-12-17`、`2026-12-18` 日报，`videos=3`、`dynamics=5`。
  - `R3`：生成 2026-12-17 日报（用了 1 条真实字幕视频 + 真实动态；日报头部显示 1 新视频/2 UP 动态/2 UP；摘要 264 字 + 5 条要点 + 3 个静态时间戳亮点（00:02、01:50、03:41，非可点链接）；页内真实模型署名为 `deepseek-account/deepseek-flash`（成片中已遮）。
  - `R6`：真实聚合周报（2026-12-14～2026-12-18）：3 视频 / 5 动态 / 2 UP / 3/5 日报 + 周期摘要 + 要点 5 条 + 来源日报；未录制月报。
  - 以上为真实 B 站/真实 DSH 默认模型运行；**仍存在模型摘要可能不准确、B 站接口/风控变化、动态与字幕以原平台为准**等产品限制。
- `promo/check` 结果、视频/封面哈希、抽帧目录、隐私扫描数字见 `promo/README.md`、`promo/checks/`、`promo/verify/v3/`、`promo/recordings/AUDIT.md`。
- 未执行：npm publish、GitHub push、GitHub Release、e2e（整条线仍停止）、真实未登录新版 DSH 首屏实拍、人工听感/响度计。

## 6. 本机数据快照

- 数据目录：`C:\Users\Administrator\.dsh\live-subscriber\`（本机；不入库）
- `state.json` 关键值：账号 爪哇莫斯 / UID 1223185756；4 个订阅；`videos=3`、`dynamics=5`；通知开启；日报索引 2026-12-16/17/18；周报 2026-12-14～12-18（2026-12-18 23:29 生成）。
- 真实日报文件：`reports/2026-12-16.json`、`2026-12-17.json`、`2026-12-18.json`（具体内容为用户真实日报，可能随时间/重生成变化；交接时以文件为准）。
- 插件凭据：只在 DSH 凭据库；`live_subscriber_status` 只返回账号昵称/UID，不返回 Cookie/token；本交接文件、仓库、成片均不含凭据或二维码。

## 7. Git 与本地提交

- 基线：`76804b5`（`chore: complete team handoff for 0.3.8-demo`）。
- 本轮主交付提交 C1：`719a4e36fa92b46244e38bd02f64f8740de0e626`（`chore: ship login guidance and v3 screen-recorded promo for 0.3.8-demo`，父 `76804b5`）；本地分支 `feature/login-guidance-promo-v3` 与 `main` 指向 C1。随后仅回填 C1 SHA/最终时间戳的交接文档收尾提交 C2 为当前 HEAD（`git log -1` 核对；不在文件内自引用）。**仅本地 commit，未 push**；`origin/main` 仍为 `369e37a`。
- 提交范围：运行时（`client.js`、`lib/service.js`）、测试（`test/client.test.mjs`、`test/host.test.mjs`）、README、`docs/qa/`、`docs/growth/**` v3 增补、`docs/handoff/**` 本轮交接文件、`docs/release-readiness.md` §10、`.gitignore`、`promo/**` 的 v3 源文件/脚本/成片/两版封面/检查/verify 证据与 README/storyboard；**排除** `promo/recordings/**`（全部仅本地）、`promo/out/**`（本地中间产物/审片帧/旧 4b）、`promo/.tools/`、`node_modules`。
- 未提交/未发布/未对外：无 npm publish、无 GitHub Release、无 GitHub push、无平台发布、无外部互动（点赞/评论/关注/私信均无）；e2e 未重跑。

## 8. 复现与继续工作

- 环境：Node 22：`D:\project\.tools\node-v22.20.0-win-x64`（或等效 Node 22）；仓库 `D:\project\live-subscriber`。
- 验证：`npm test`；`npm run check:package`；宣传片：`cd promo; node scripts/prep-screens-v3.mjs; node scripts/make-audio-v3.mjs; node scripts/render-v3.mjs`（需本机 Chrome + `promo/.tools` 的 ffmpeg/ffprobe；重渲染耗时约 2–3 分钟）。录屏复现：`promo/recordings/README.md` 与 `shot-list.md`（脚本在 `promo/recordings/tools/`，依赖 CUA 窗口操作与真实登录态）。
- 插件重载：`plugin_manager(action="set_plugin", target="live-subscriber", enabled=True)`（已完成安装）；若需重新安装：`install_bundle(target="D:/project/live-subscriber")`。
- 真实数据恢复：用户凭据在 DSH 凭据库；不要手动复制 Cookie。日报真实文件在数据目录；成片/手册不依赖数据目录内容即可播放。

## 9. 仍待用户决定 / 后续

1. **npm 发布**：当前 `private: true`、版本仍 `0.3.8-demo`；发布前需解除 private、版本号/发布渠道/包名授权、npm 凭据登录；发布后把片尾 CTA 由“npm 搜索”与真实状态对齐。本轮未执行任何发布。
2. **GitHub push / PR / Release**：本环境无可用 GitHub 凭据，未 push；需要授权与登录。
3. **v3 竖屏成片**：未做；仅 9:16 封面。若需要，按 `promo/storyboard-v3.md` 的竖屏说明另做。
4. **真实未登录首屏实拍 / 完整手工 UI 回归 / e2e**：未做；e2e 线仍停止，恢复需用户明确同意、补套件并稳定通过。
5. **音轨听感/响度**：待人工确认；当前仅程序化配乐+可解码性/波形/响度自检。
6. **平台当期规则与授权**：growth 文档 A1–A14 仍需用户逐条确认；本片未发布、未做任何外部互动。B 站/DSH 规则与素材授权以发布时复核为准。

## 10. 文件索引

- 代码：`client.js`、`lib/service.js`、`test/client.test.mjs`、`test/host.test.mjs`、`README.md`
- 登录验证：`docs/qa/login-guidance-performance.md`
- 宣传片成片/封面：`promo/final/live-subscriber-promo-16x9-1080p.mp4`、`promo/final/cover.png`、`promo/final/cover-9x16.png`
- 宣传片源与手册：`promo/README.md`、`promo/storyboard-v3.md`、`promo/storyboard.md`（历史）、`promo/src/v3/**`、`promo/scripts/*-v3.mjs`、`promo/checks/`、`promo/verify/v3/`
- 真实录屏：`promo/recordings/README.md`、`shot-list.md`、`AUDIT.md`、`clips/*.mp4`、`stills/_chk_*.jpg`、`tools/`（raw 仅本机保留）
- 增长/发布规范：`docs/growth/video-brief-v3.md`、`docs/growth/dafeiyu-*.md`、`docs/growth/launch-plan.md`、`docs/growth/copy-pack.md`、`docs/growth/market-research.md`
- 历史交接：`docs/handoff/2026-12-18-resume-checkpoint.md`、`2026-12-18-team-checkpoint.md`、`2026-12-18-team-state*.json`、`README.md`；本轮机器状态：`2026-12-19-team-state-v3.json`
