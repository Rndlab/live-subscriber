# v4 宣传片与 DSH 添加插件流程补记（2026-12-19 13:35–17:10；含 v4.1 首两屏修订、v4.2 精简封面与中文字幕稿）

> 本文是 `2026-12-19` 凌晨交付/发布快照的**追加记录**：记录用户对 v3 成片的 5 点反馈、v4 重制、DSH 添加插件流程的真实安装验证，以及 README 安装说明的更新。`2026-12-19-resume-checkpoint.md`、`2026-12-19-team-state-v3.json`、`2026-12-19-publication-addendum.md` 中关于 v3 成片、`link:` 安装、85 kB 打包数字的时点结论保留为历史；**当前成片/封面与安装事实以本文和 `docs/release-readiness.md` §12 为准**。
>
> **v4.1 追加（2026-12-19 15:19 生效，当前成片）**：按用户 15:12 补充要求（m04543），S1/S2 首两屏加入「DeepSeek Harness 插件 · live-subscriber」身份标识与「这是插件要解决的问题」说明句；S1 0–6.0 s、S2 6.0–10.2 s，S3–S8 整体后移 2.4 s，总长 **44.300 s / 1329 帧 / 17,131,511 B / `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643`**。旧 v4 41.9 s `A331BEA9…` 被取代，仅作历史；详见 §8。
>
> **v4.2 封面精简（2026-12-19 17:00，当前封面）**：用户 m05433「封面文字信息太多了 精简一下」→ 两版封面压缩为 4 组/5 行并重渲染（详见 §9）；成片仍为 v4.1 44.3 s 未改。§2 表格封面行已切 v4.2；旧封面 `43B1E028…9AFA` / `F56C1846…E585` 仅历史。
>
> **中文字幕稿（2026-12-19 17:10，当前字幕交付）**：用户 m05426「另外视频要附带中文字幕，使其他agent也能获取到字幕」→ 新增 SRT 19 条、VTT、供其他 agent 直接读取的中文全稿 `.transcript.zh.md`，以及带内嵌中文软字幕轨的附加版 `.zh-subtitled.mp4`（default=0）。**主成片未重编码**（仍 `75D6E6B1…8643` / 17,131,511 B / 44.300 s / 1329 帧）；详见 §10、`promo/checks/subtitles-v4.md` 与 `promo/final/README.md`。

## 1. 用户反馈（原文，2026-12-19 13:35–13:37）

1. 「需要强调用户痛点：b站关注越来越多，时间线淹没了真正关心的内容」
2. 「首要使用场景是对昨天直播内容的总结，其次是总结视频投稿，需要着重体现直播内容的总结，现在的订阅可以看的直播总结了。」
3. 「录制的界面太宽了 界面很长」
4. 「非官方非联名的说明去掉」
5. 「介绍安装方式 应该是介绍dsh的官方添加插件流程」

## 2. 结论（交付物）

| 文件（`promo/final/`） | 规格 | 大小 / SHA-256 |
|---|---|---|
| `live-subscriber-promo-16x9-1080p.mp4`（v4.1） | 44.300 s · 1329 帧 · 1920×1080@30 · H.264 High L4.2 yuv420p bt709/tv + AAC-LC 48k stereo | **17,131,511 B** · `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643` |
| `cover.png`（v4.2 精简版） | 1920×1080 | 636,864 B · `9343F7CCF208564B9851C7793B4864ED3A5225724BF787D9005970AE65D1408B` |
| `cover-9x16.png`（v4.2 精简版） | 1080×1920 | 728,155 B · `11BAC3EBE3AA8626B2EA2D1781A327CF2116EB24A566F4FFA6EEEC415D3BE236` |

- v4.1 成片自 2026-12-19 15:19:06（Asia/Shanghai）起生效；`promo/out/v4/v4-16x9-1080p.mp4` 与 final 同字节。成片未改动；封面自 14:10 起的旧版已于 17:00 精简为 v4.2（见 §9）；旧 v4 成片（41.900 s / 1257 帧 / 16,215,154 B / `A331BEA9…`）被取代，仅作历史。
- `9:16` 成片本轮未制作/未交付（竖版封面已交付，v4.2 精简版 728,155 B / `11BAC3EB…E236`）；`promo/final/` 仍仅 3 件。
- 权威自检：`promo/README.md`、`promo/storyboard-v4.md`（与 `storyboard.md` 同内容）、`promo/checks/v4-acceptance.md`、`promo/checks/factcheck-v4.{json,md}`、`promo/checks/cover-v4-layout.json`、`promo/verify/v4/README.md`、`promo/verify/v4/final-16x9/**`。旧 v3/4b 归档在 `promo/archive/v3/`；失效草稿在 `promo/archive/v4-draft/`。

## 3. 五点反馈的事件级落点

| 反馈 | v4 落点 |
|---|---|
| ① 痛点：关注越来越多、时间线淹没真正关心的 | **S1 0.0–6.0 s（v4.1 加长）**：0.04 s 起顶部身份标「DeepSeek Harness 插件 · live-subscriber」；拍 A「B 站关注越来越多，／时间线越刷越长。」+ 副句「刷了半天，想看的直播回放却没刷到。」（0.84–2.86 s）→ 拍 B「真正关心的，／反而被淹没了。」；2.45 s 淡入、2.91 s 全亮并停留至 6.0 的说明句「这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」；副句随拍 A 淡出（仅 0.2 s crossfade）。大肥鱼立绘仅作装饰。 |
| ② 首要场景=昨晚直播回放总结，其次投稿 | **S2 6.0–10.2 s（v4.1 加长）** 同位置身份标 + wordmark + 承诺「直播回放，／也能总结成图文日报。」+「昨晚的直播，今天看总结。」+ 说明句「没刷到的直播回放，／就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」；**S3 10.2–15.0 s** 乃琳Queen《【直播回放】…丝之歌…》真实点开+274 字摘要；**S4 15.0–19.8 s** 其 5 要点+3 亮点（09:48 / 1:47:28 / 1:58:29）；**S5 19.8–25.8 s** 灰泽满Hazel《【直播回放】人狼村…三周目…》真实点开+216 字摘要+5 要点+3 亮点（08:49 / 1:46:53 / 1:53:10）。**S6 25.8–30.0 s** 才用 4.2 s 展示普通投稿（乃琳Queen《你！好快的改嫁！》221 字摘要、5 要点、3 亮点）；直播回放合计 15.6 s，明显重于投稿。瓶子君152 无字幕回放未入镜，不声称“每场/所有直播都有摘要”。 |
| ③ 界面太宽/太长 | 新录 12-19 素材在真实 **1160×1460** 窄窗布局下采集（DSH 原生响应式隐藏左栏、日报卡重排为≈1050px 竖卡），成片只取单卡/摘要段/要点亮点段做**紧裁特写**（1080×900 / 1080×856 / 1080×520 / 1080×468），不再整幅宽面板或长页面横铺；每屏只讲一件事，强留白。被阅读正文原生约 28–30px（成片 1.0–1.07×）。 |
| ④ 去掉“非官方·非联名” | 按用户明确指示，v4 成片、两版封面、片尾与公开文案中**移除旧角标、旧“非官方 · 非联名”胶囊、旧免责小字及所有变体**；不出现“官方/非官方/联名/不代表/代言/授权/合作”等关系表述。用户提供立绘仅作装饰；素材来源只留 README/内部记录，不再放进公开物料。旧 v3 文件与历史文档保留原样（其中旧声明仅作历史）。 |
| ⑤ 安装=DSH 添加插件流程 | **S7 30.0–39.5 s（9.5 s）为真实 DSH 录屏**：插件页页头「刷新 / + 添加插件」→ 弹窗「添加插件」→ 真实输入 `live-subscriber` → 点「安装」→「插件安装中...」→「已安装」→ 点「立即启用」→ 底部出现 `Live Subscriber` 徽标。**不是字卡、不是仿 UI**。S8 39.5–44.3 s 片尾 CTA「插件 → 添加插件 → 输入 live-subscriber」「→ 点「安装」，再点「立即启用」」+「打开 DeepSeek Harness，在左侧「插件」里添加。」；全片不再用 `npm 搜索`/`npm install` 作安装介绍。 |

## 4. 官方添加插件流程真实安装验证

- 起点：`live-subscriber` 原以 `link:D:/project/live-subscriber` 装入 DSH `desktop` profile。Lead 先 `plugin_manager remove_bundle target=live-subscriber`（`application: applied, changed: true`, pnpm exit 0），profile 的 `dependencies`/`dsh.profile.bundles` 均移除，手工清理残留 junction（`cmd /c rmdir`，仅删链接、仓库与 `~/.dsh/live-subscriber` 数据未动）。
- 实录：ui-recorder 2026-12-19 13:57 在 DSH 3.0-rc.2、2675×1480 窗口、干净会话「问候确认测试」中，用真实 CUA 窗口操作走完：**插件页 → 添加插件 → 输入 `live-subscriber` → 安装 → 插件安装中… → 已安装 → 立即启用 → 已安装列表 Live Subscriber 开关开 → 回会话底部出现 Live Subscriber 徽标**。原始 `R7_add_plugin.mp4` 48.10 s（仅内部 raw，含左栏）；交付 clips 与时间码见 `promo/recordings/v4/shot-list-v4.md` §6（recordings 不进 git）。
- 安装结果（真实 profile）：`C:\Users\Administrator\.dsh\profiles\desktop\package.json` dependencies 由 `"link:D:/project/live-subscriber"` 变为 **`"live-subscriber": "0.3.8-demo"`**；bundles 末尾重新含 `live-subscriber`；`node_modules/live-subscriber` **不再是 junction**、version `0.3.8-demo`、无 `promo/` 目录（确认来自 npm registry tarball 而非本地链接）；`live_subscriber_status` 返回账号 爪哇莫斯（UID 1223185756）、5 位订阅（千问APP、乃琳Queen、瓶子君152、infinite灵感港、灰泽满Hazel）、通知开、已有日报 12-19/12-18/12-17/12-16；**数据未丢、插件恢复可用**。
- 这意味着本机 DSH 当前安装来源已从 link 改为 registry `0.3.8-demo`；后续若改本地源码，需要重新以本地源码安装/链接（见 README 安装段）。
- S7 成片遮罩（避免真实 UI 的旧口径/无关信息进入公开片）：弹窗橙色警告框（原文含“官方插件”等）整块白遮；安装中/已安装的内层插件卡（英文简介含 exportable/AI-summarized、`版本 0.3.8-demo`）白遮并紧裁；启用列表其它第三方插件名不展示，仅取底部徽标特写；成片抽帧确认无警告文字、无英文简介、无版本/demo、无其它插件名。

## 5. 验收记录

- **Lead 独立验证（对 v4.1 final mp4 本身）**：`ffprobe` **44.300 s / 1329 帧** / 1920×1080 / 30 fps / H.264 High L4.2 / yuv420p bt709 tv / 视频 2,877,745 bps + AAC LC 48 kHz stereo 207,370 bps（2078 帧）/ 容器 3,093,726 bps；全片解码 exit 0、stderr 0 B；EBU R128 整片 **I −16.8 LUFS / LRA 6.2 LU / TP −1.0 dBFS**；尾部 41.3–44.3 s mean −19.0 dB / max −2.8 dB（非静音）；静音仅 44.001→44.309 s；SHA/大小见上表。
- **Lead 独立抽帧**（`promo/out/lead-review-v4/final3/`，gitignored，51 帧）：0.3/0.8 S1 身份标+拍 A→2.8 crossfade→3.6/5.6 拍 B+说明句（副句已退）→6.4/7.6/9.6 S2 身份标+说明句+tagline+字幕（说明框↔立绘间隙已拉开）→10.1 过渡→10.4/10.8 S3 折叠→11.2/13.5 摘要→15.5/17.0/19.0 S4 要点+亮点时间点→20.5 S5 灰泽满折叠→21.5/23.0 摘要→25.0 要点+亮点→26.5/28.0/28.5/29.1 S6 投稿摘要/要点+亮点→30.3/32.0/33.8/35.2/36.0/37.0/38.8 S7 真机（弹窗输入→安装中→已安装→立即启用→底部徽标，遮罩无回归）→39.7/41.3/43.0/44.0/44.2 S8 片尾收黑；**S1–S8 顺序/新说明句/字幕/紧裁/无旧声明均通过**。
- **video-finisher 自检（v4.1）**：`verify/v4/final-16x9/report.json` → `overall_ok=true`（probe/faststart/decode/audio/frames 全 ok；faststart `ftyp@0 → moov@32+47,082 → free@47,114 → mdat@47,122`；103 帧 + contact-sheet-1..7 + `recheck-v41-0-10s.jpg` 逐张目检）；`checks/factcheck-v4.json` → `ok=true, failed=0, overlayForbidden=0, docForbidden=0, required 120/120, absentInOverlay 74/74, coverAuditOk=true`。两版封面已在 17:00 精简后重跑 `cover-v4-layout.json`（ok，issues 0），Lead read_image 目检通过：主标「关注 UP 主的更新，／读成图文日报。」、副文案「直播回放、投稿、动态都能读。」、CTA、立绘完整，kicker/steps/footer 已删，无旧声明/npm/免费/版本（详见 §9）。
- **Growth 独立复核（v4.1）**：完成首两屏预览预审（S1 说明出现时副句退场、S2 明确先行词，均通过）；终稿对 S1/S2 文案、时长、禁词与 7 份 growth 文档另行回执（见 `docs/growth/video-brief-v4.md` 与 task-19 终稿）。旧声明/官方/联名/授权/代言/npm/免费/demo/0.3.8-demo/导出/只读/模型/ASR/Cookie/小红书 0 命中。
- **返工记录（如实）**：
  - 初版 draft-2 39.0 s `8FE63FD4…`（16,789,396 B）为纯排版 S7 字卡，不满足“介绍官方添加流程”，未交付；已移至 `promo/archive/v4-draft/`。
  - 首版 41.9 s `EA54318E…`（13,908,383 B）因旧 S7 字卡 DOM 残留盖住 S1–S6，**已作废**；删除旧 `#s7`/`animS7` 后重渲染为 v4 `A331BEA9…`（16,215,154 B / 41.900 s / 1257 帧），该版已被 v4.1 取代，仅作历史。EA54318E 仅作返工历史，不交付。
  - v4.1（当前）：用户 15:12 要求首两屏加入 DSH 插件 live-subscriber 的说明；S1 0–6.0、S2 6.0–10.2，S3–S8 后移 2.4 s，总长 44.300 s / 1329 帧，重渲染为 `75D6E6B1…`（17,131,511 B）；S3–S8 画面/字幕/遮罩/真机 S7 无回归；旧 41.9 s `A331BEA9…` 自此仅作被取代历史。
  - 对 growth brief 的偏差已由 lead 裁定接受（不重渲染）：S8 片尾 4.8 s（brief 建议 ≥6 s，CTA 完整可读）；功能演示 15.6 s/29.3 s=53.2%（S3–S6 核心功能占 78.8%；差异来自把 9.5 s 真实安装 S7 计入功能分母；直播绝对时长 15.6 s 已满足 ≥12 s）；真实界面镜头 13 个（>建议 ≤8，原因是 S7 拆为页头/输入/安装中/已安装/徽标等短切步骤，均紧裁，不构成宽界面长扫）。

## 6. README 与仓库/发布口径

- 根 `README.md` 的「安装」段已改为 **DSH 添加插件流程为主**：侧栏「插件」→ 页头「添加插件」→ 输入包名 `live-subscriber`（可写 `live-subscriber@0.3.8-demo`）→ 安装 → 完成页「立即启用」；说明安装源可选 npm 官方/中国大陆镜像源；保留“开发时本地源码目录安装（`npm install --omit=dev` 后在添加插件输入绝对路径）”。旧的以 `npm install live-subscriber` 作为主安装指引的写法已移除。
- 本地复核（Node v22.20.0 / npm 10.9.3，README 更新后）：`npm test` **76 pass / 0 fail / 0 skipped**；`npm run check:package` 通过：**13 files, 86 kB tarball (**`npm pack --dry-run --json`: 87,818 B / unpacked 303,630 B / 13 entries**), `live-subscriber-0.3.8-demo.tgz`, `0.3.8-demo`, publishable (private not set)**；`git diff --check` clean。
- **npm registry 上的 `0.3.8-demo` 未重新发布**：11:46 发布的 tarball（87.5 kB、shasum `d07af06b…`、`gitHead 9b3182c`、13 files）保持不变；其包内 README 仍是发布前版本（安装段为旧 npm 说明）。本次 README 更新只进入 GitHub 仓库；如要让 npm 包页同步，需要下一次版本发布（同版本不可覆盖）。
- `promo/recordings/`、`promo/out/`、`promo/.tools/` 仍被 `.gitignore` 忽略；`promo/recordings/v4/raw/` 含私有侧栏/真实信息，仅本机内部保存，不外发、不提交；交付 clips/stills/shot-list 位于被忽略的 `promo/recordings/v4/`（本机证据）。
- 旧 v3 交付（14,779,952 B、`D8B90F73…`、49.6 s、旧封面）与 draft-2（8FE6…）均已被取代；Git 历史中仍有旧提交记录。`promo/archive/v3/` 保留旧文档/验证/旧 4b 历史，供追溯。
- **提交与推送**：v4 交付提交为 `42cccfc85bf5f9a9fdc3d30ca5a48a8dc5301570`（`feat: ship v4 live-replay promo and DSH add-plugin flow`，父 `55167b3`，478 files changed, +5846/−287），已进入 `main` 并推送到 `origin/main`；2026-12-19 14:18 以 `git ls-remote origin refs/heads/main` 核对为同一 SHA，后续文档回填提交 `171472293679b5f13b5f27d78d8a382aed9b5474`。首次推送遇 GitHub HTTP 408 / 连接重置，重试成功。**v4.1 交付提交为 `ad0e64f1c36578d26609cb5a8a32266c0cf41ed7`**（`chore: ship v4.1 promo with plugin intro in first two scenes`，父 `1714722`，211 files changed, +1217/−512），2026-12-19 15:26 提交、15:27 推送 `origin/main`（`1714722..ad0e64f`）；本文件/README/release-readiness 的 SHA 回填为随后的纯文档提交（HEAD 以 `git log -1` / `git ls-remote` 为准）。v4 交付提交始终是 `42cccfc…`。

## 7. 仍未做 / 开放项

- 9:16 v4 成片未交付（仅更新竖版封面）。
- GitHub Release/tag、CI 启用/首跑、e2e 重跑仍按此前决定未做。
- `docs/growth/**` 的 v4 对外文案/发布计划仍待用户逐项授权；本轮未在任何平台发布、未登录外部账号、未联系/@ 任何 UP 主或第三方。
- npm 包内 README 为 0.3.8-demo 发布前快照（见 §6）；未重发、未改 dist-tag。
- 本轮只改动了 `README.md`、`docs/**`、`promo/**`；未改动产品代码（`client.js`、`lib/**`、`index.js`、`scripts/check-package.mjs`、`package.json` 与上一提交一致）。

## 8. v4.1 首两屏插件说明修订（用户 m04543，2026-12-19 15:12–15:23）

- **用户追加要求**：视频第一屏和第二屏都要加上说明——这些是 DeepSeek Harness 插件【live-subscriber】要解决的问题；要让观众立马明白这是插件的宣传视频。
- **S1（0.0–6.0 s）**：顶部身份标「DeepSeek Harness 插件 · live-subscriber」（0.04 s 淡入，插件 mark+金边深色胶囊）；拍 A「B 站关注越来越多，／时间线越刷越长。」+ 副句（0.84–2.86 s）；拍 B「真正关心的，／反而被淹没了。」；说明句 2.45 s 淡入、2.91 s 全亮停留至 6.0：**「这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」**（两行大字、金框强调；副句随拍 A 淡出，稳定态不拥挤）。
- **S2（6.0–10.2 s）**：同位置身份标；Logo+「Live Subscriber」+主标「直播回放，／也能总结成图文日报。」+ tagline「昨晚的直播，今天看总结。」；说明句**「没刷到的直播回放，／就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」**（Lead 15:16 裁定采用 growth 方案 A：有明确先行词，避免「这些」就近指代 tagline；与 tagline 间距约 26 px、与立绘约 63 px、与字幕约 44 px；底部字幕压为单句「把昨晚的直播，整理成图文总结。」）。
- **顺延**：S3–S8 整体 +2.4 s（S3 10.2–15.0、S4 15.0–19.8、S5 19.8–25.8、S6 25.8–30.0、S7 30.0–39.5、S8 39.5–44.3）；直播 15.6 s / 投稿 4.2 s / 真实安装 9.5 s 与全部画面/遮罩/字幕内容不变。两版封面当时未改、未重渲染（后于 17:00 精简为 v4.2，见 §9）。
- **最终产物**：`promo/final/live-subscriber-promo-16x9-1080p.mp4` = **17,131,511 B / SHA-256 `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643` / 44.300 s / 1329 帧**（15:19:06）；`promo/out/v4/v4-16x9-1080p.mp4` 同字节。`promo/final/` 仍仅 3 件；9:16 成片未交付。
- **验收证据**：Lead 独立 ffprobe/全片解码/EBU R128/静音检测 + 51 帧 final3 抽帧目检；video-finisher `verify/v4/final-16x9`（overall_ok=true、103 帧、contact-sheet-1..7、recheck-v41-0-10s）与 `checks/factcheck-v4`（120/120、absent 74/74、failed 0）；growth-ops 预览预审 + task-19 终稿回执。文档：`promo/README.md`、`promo/storyboard-v4.md`（与 `storyboard.md` 同内容）、`promo/checks/v4-acceptance.md`、`promo/verify/v4/README.md`、`docs/growth/**` 均已切 v4.1；旧 `A331BEA9…`/41.900 s/1257 帧仅作被取代历史。

## 9. 封面精简（v4.2，2026-12-19 17:00；用户 m05433）

- **反馈**：「封面文字信息太多了 精简一下」。
- **精简前后**：原 7 组/8 行（品牌、kicker、主标两行、副文案、CTA、四步安装、页脚）→ **4 组/5 行**：品牌 `Live Subscriber` + `开源 MIT` pill；主标题「关注 UP 主的更新，／读成图文日报。」；副文案「直播回放、投稿、动态都能读。」；CTA「DSH 添加插件：live-subscriber」；立绘完整置右。删去 kicker、steps、页脚；主标题改为概括功能，不再以“直播回放”为唯一中心。
- **修改**：`promo/src/v4/cover-v4.html`、`promo/src/v4/cover.css`、`promo/scripts/cover-v4.mjs`、`promo/scripts/factcheck-v4.mjs`；重渲染 `cd promo; node scripts/cover-v4.mjs` → exit 0。
- **当前值**：`promo/final/cover.png` **1920×1080，636,864 B，`9343F7CCF208564B9851C7793B4864ED3A5225724BF787D9005970AE65D1408B`**（17:00:16）；`promo/final/cover-9x16.png` **1080×1920，728,155 B，`11BAC3EBE3AA8626B2EA2D1781A327CF2116EB24A566F4FFA6EEEC415D3BE236`**（17:00:17）。旧 `43B1E028…9AFA`（689,257 B）/ `F56C1846…E585`（784,141 B）仅历史。
- **审计**：`checks/cover-v4-layout.json` ok=true（16:9 art 高 59.26%/面积 11.11%，字号 54/122/46/60；9:16 art 高 41.82%/面积 17.50%，字号 50/92/44/52；banned 0，无重叠/溢出/截断）；Lead read_image 目检两版通过；`factcheck-v4` 重跑 `ok=true failed=0 overlayForbidden=0 docForbidden=0 req=116/116 absent=74/74 coverAuditOk=true`；`verify/v4/final-16x9/report.json` 重跑 `overall_ok=true`、103/103 帧（封面值已更新），成片仍 **17,131,511 B / `75D6E6B1…8643` / 44.300 s / 1329 帧**，未重渲染。
- **说明**：早期 v4.1 文档中“封面未改/未重渲染”是 15:20 时点事实；自 17:00 起当前封面以 §9 为准。B 站投稿/封面替换仍待用户确认，未执行。
- **提交**：`12884a4a96f72eb08eac2d409e193d724b531b82`（`chore: simplify promo covers and sync acceptance docs`，25 files，已推送 `origin/main`）；本行 SHA 回填随后以纯文档提交记录。

## 10. 中文字幕与全稿（2026-12-19 17:10 追加；用户 m05426）

- **反馈原文**：「另外视频要附带中文字幕，使其他agent也能获取到字幕」。目标：让其他 agent 不依赖视频画面/音频也能准确获取片中全部文字，同时给视频补齐可机读中文字幕。
- **成片事实**：v4.1 音轨为原创程序化配乐，**无旁白配音**；画面底部字幕共 **19 条**（不是 20 条：S2 已压为单句），已烧录进主成片。另有一些文字只在画面上：S1/S2 顶部身份标与说明句、S2 品牌/tagline、S3–S7 栏目标题/meta/真实界面标签、S8 CTA/页脚等。
- **交付**（全部在 `promo/final/`，入口 `promo/final/README.md`）：
  - `live-subscriber-promo-16x9-1080p.zh.srt` — 1,461 B，`228D443E1BF5D4462FA8C6BA0585DBD12DC49827133177EE780CE12033C5AD39`；UTF-8，19 条，成片绝对时间（0.340 s 起）。
  - `live-subscriber-promo-16x9-1080p.zh.vtt` — 1,500 B，`281FF9499EB43DA0F4B816D764BA9D53CDD8E08350A9C73FBE508D1BCE9142AC`。
  - `live-subscriber-promo-16x9-1080p.transcript.zh.md` — 13,965 B，`10758E3605C3019A7874998B1AC9BF6102BB03896E529BC26F30123C58F07B4B`；§0 速览、§1 19 条逐句字幕、§2 8 个场景全部画面文字、§3 给其他 agent 的读取说明。
  - `live-subscriber-promo-16x9-1080p.zh-subtitled.mp4` — 17,133,322 B，`F24DE9F3E43B5E9B520502AB8BC754038D9E74EEC6BB7D168257110EFB6BBB28`；与主成片同视频/音频流（`-c copy`）+ 一条 `mov_text` 中文软字幕轨（`zho`，handler「简体中文」，default=0，forced=0，38 帧/19 条）。**附加文件**，主成片仍为日常发布版本。
- **实现**：新增 `promo/src/v4/transcript.zh.json`（全稿数据源）与 `promo/scripts/subtitles-v4.mjs`（`node scripts/subtitles-v4.mjs`；`--no-embed` 只出文字稿）。SRT/VTT 由 `timeline.json` 的 19 条底部字幕换算成片绝对时间；只把 #1 结束时间 2.940 → 2.880 s，消除 S1 两拍 0.06 s 的交叉淡出重叠；其余 18 条字句/时间与成片一致。软字幕版用 `-c:v copy -c:a copy -c:s mov_text` 追加字幕轨；ffmpeg ticket #9056（`-disposition:s:0 0` 不生效）故仅清字幕 `trak` 的 `tkhd` enabled 位（trackId 3，0x000003 → 0x000002）让 default=0，媒体数据未动。未改 stage/timeline/成片/封面。
- **验证**：`promo/checks/subtitles-v4.json`（generatedAt `2026-12-19T09:09:51.842Z`）`overall_ok=true`；`cueCount=19`、画面锚点 23/23、SRT/VTT 回读一致、公开文稿禁词 0；内嵌版 9/9 全 true（duration、videoFieldsEqual、audioFieldsEqual、subtitleStream、packetMd5Equal、extractedMatchesSrt、subtitleExtractClean、decodeClean、faststart）。视频 packet md5 `582358e5e10735b204ddb2ba20cee4d4`、音频 `c25227be1458e75a824f24d962efef7c` 与主成片一致；回读字幕与 sidecar 逐字节一致；全解码 exit 0 / stderr 0 B。可读版 `promo/checks/subtitles-v4.md`、回读 SRT `promo/checks/subtitles-v4-extracted.srt`。
- **Lead 复核**：核对 `final/README.md`、`transcript.zh.md`、`checks/subtitles-v4.md` 与 JSON；`factcheck-v4` 在 README 更新后重跑 `ok=true failed=0 overlayForbidden=0 docForbidden=0 req=116/116 absent=74/74 coverAuditOk=true`（`promo/README.md` 已补字幕说明；grep 禁词扫描 `final/README.md` 与 transcript 均 0 命中）；成片/封面 SHA 与大小未变；调试生成的临时 mp4/脚本已从忽略目录 `promo/out/v4/` 清理。
- **范围**：仅 `promo/**`（新增字幕源/脚本/成品/自检与 README/验收说明）与 `docs/**`（本补记、handoff README、release-readiness §12.8）；未改产品代码/包版本，未重发 npm，未改 GitHub Release，未动封面/成片；B 站投稿/封面替换仍待用户确认（m05429）。
- **提交**：`9a22fa44ccbdded1f79d160714d90a9b7dbe36f2`（`feat: add Chinese subtitles and full transcript for promo`，17:12，17 files，已推送 `origin/main`；本行 SHA 回填随后以纯文档提交记录）。
