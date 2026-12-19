# v4 宣传片与 DSH 添加插件流程补记（2026-12-19 13:35–14:15）

> 本文是 `2026-12-19` 凌晨交付/发布快照的**追加记录**：记录用户对 v3 成片的 5 点反馈、v4 重制、DSH 添加插件流程的真实安装验证，以及 README 安装说明的更新。`2026-12-19-resume-checkpoint.md`、`2026-12-19-team-state-v3.json`、`2026-12-19-publication-addendum.md` 中关于 v3 成片、`link:` 安装、85 kB 打包数字的时点结论保留为历史；**当前成片/封面与安装事实以本文和 `docs/release-readiness.md` §12 为准**。

## 1. 用户反馈（原文，2026-12-19 13:35–13:37）

1. 「需要强调用户痛点：b站关注越来越多，时间线淹没了真正关心的内容」
2. 「首要使用场景是对昨天直播内容的总结，其次是总结视频投稿，需要着重体现直播内容的总结，现在的订阅可以看的直播总结了。」
3. 「录制的界面太宽了 界面很长」
4. 「非官方非联名的说明去掉」
5. 「介绍安装方式 应该是介绍dsh的官方添加插件流程」

## 2. 结论（交付物）

| 文件（`promo/final/`） | 规格 | 大小 / SHA-256 |
|---|---|---|
| `live-subscriber-promo-16x9-1080p.mp4` | 41.900 s · 1257 帧 · 1920×1080@30 · H.264 High L4.2 yuv420p bt709/tv + AAC-LC 48k stereo | **16,215,154 B** · `A331BEA966B22E15A25CE7B0E840947A2C86E500B7B222F9A48C44B25426497B` |
| `cover.png` | 1920×1080 | 689,257 B · `43B1E028C74CB45E0682BB9CC83302DD11C0686348C7163EE0CA96AA9DE29AFA` |
| `cover-9x16.png` | 1080×1920 | 784,141 B · `F56C1846F1AC021A2FB238F895C235C8715075CB7791A7DEC3D9E3A4E9DBE585` |

- 成片与封面自 2026-12-19 14:10（Asia/Shanghai）起生效；`promo/out/v4/v4-16x9-1080p.mp4` 与 final 同字节。
- `9:16` 成片本轮未制作/未交付（竖版封面已交付）；`promo/final/` 仍仅 3 件。
- 权威自检：`promo/README.md`、`promo/storyboard-v4.md`（与 `storyboard.md` 同内容）、`promo/checks/v4-acceptance.md`、`promo/checks/factcheck-v4.{json,md}`、`promo/checks/cover-v4-layout.json`、`promo/verify/v4/README.md`、`promo/verify/v4/final-16x9/**`。旧 v3/4b 归档在 `promo/archive/v3/`；失效草稿在 `promo/archive/v4-draft/`。

## 3. 五点反馈的事件级落点

| 反馈 | v4 落点 |
|---|---|
| ① 痛点：关注越来越多、时间线淹没真正关心的 | **S1 0.0–4.6 s**：拍 A「B 站关注越来越多，／时间线越刷越长。」→ 拍 B「真正关心的，／反而被淹没了。」+「刷了半天，想看的直播回放却没刷到。」；大肥鱼立绘仅作装饰。 |
| ② 首要场景=昨晚直播回放总结，其次投稿 | **S2 4.6–7.8 s** 承诺「直播回放，／也能总结成图文日报。」；**S3 7.8–12.6 s** 乃琳Queen《【直播回放】…丝之歌…》真实点开+274 字摘要；**S4 12.6–17.4 s** 其 5 要点+3 亮点（09:48 / 1:47:28 / 1:58:29）；**S5 17.4–23.4 s** 灰泽满Hazel《【直播回放】人狼村…三周目…》真实点开+216 字摘要+5 要点+3 亮点（08:49 / 1:46:53 / 1:53:10）。**S6 23.4–27.6 s** 才用 4.2 s 展示普通投稿（乃琳Queen《你！好快的改嫁！》221 字摘要、5 要点、3 亮点）；直播回放合计 15.6 s，明显重于投稿。瓶子君152 无字幕回放未入镜，不声称“每场/所有直播都有摘要”。 |
| ③ 界面太宽/太长 | 新录 12-19 素材在真实 **1160×1460** 窄窗布局下采集（DSH 原生响应式隐藏左栏、日报卡重排为≈1050px 竖卡），成片只取单卡/摘要段/要点亮点段做**紧裁特写**（1080×900 / 1080×856 / 1080×520 / 1080×468），不再整幅宽面板或长页面横铺；每屏只讲一件事，强留白。被阅读正文原生约 28–30px（成片 1.0–1.07×）。 |
| ④ 去掉“非官方·非联名” | 按用户明确指示，v4 成片、两版封面、片尾与公开文案中**移除旧角标、旧“非官方 · 非联名”胶囊、旧免责小字及所有变体**；不出现“官方/非官方/联名/不代表/代言/授权/合作”等关系表述。用户提供立绘仅作装饰；素材来源只留 README/内部记录，不再放进公开物料。旧 v3 文件与历史文档保留原样（其中旧声明仅作历史）。 |
| ⑤ 安装=DSH 添加插件流程 | **S7 27.6–37.1 s（9.5 s）为真实 DSH 录屏**：插件页页头「刷新 / + 添加插件」→ 弹窗「添加插件」→ 真实输入 `live-subscriber` → 点「安装」→「插件安装中...」→「已安装」→ 点「立即启用」→ 底部出现 `Live Subscriber` 徽标。**不是字卡、不是仿 UI**。S8 37.1–41.9 s 片尾 CTA「插件 → 添加插件 → 输入 live-subscriber」「→ 点「安装」，再点「立即启用」」+「打开 DeepSeek Harness，在左侧「插件」里添加。」；全片不再用 `npm 搜索`/`npm install` 作安装介绍。 |

## 4. 官方添加插件流程真实安装验证

- 起点：`live-subscriber` 原以 `link:D:/project/live-subscriber` 装入 DSH `desktop` profile。Lead 先 `plugin_manager remove_bundle target=live-subscriber`（`application: applied, changed: true`, pnpm exit 0），profile 的 `dependencies`/`dsh.profile.bundles` 均移除，手工清理残留 junction（`cmd /c rmdir`，仅删链接、仓库与 `~/.dsh/live-subscriber` 数据未动）。
- 实录：ui-recorder 2026-12-19 13:57 在 DSH 3.0-rc.2、2675×1480 窗口、干净会话「问候确认测试」中，用真实 CUA 窗口操作走完：**插件页 → 添加插件 → 输入 `live-subscriber` → 安装 → 插件安装中… → 已安装 → 立即启用 → 已安装列表 Live Subscriber 开关开 → 回会话底部出现 Live Subscriber 徽标**。原始 `R7_add_plugin.mp4` 48.10 s（仅内部 raw，含左栏）；交付 clips 与时间码见 `promo/recordings/v4/shot-list-v4.md` §6（recordings 不进 git）。
- 安装结果（真实 profile）：`C:\Users\Administrator\.dsh\profiles\desktop\package.json` dependencies 由 `"link:D:/project/live-subscriber"` 变为 **`"live-subscriber": "0.3.8-demo"`**；bundles 末尾重新含 `live-subscriber`；`node_modules/live-subscriber` **不再是 junction**、version `0.3.8-demo`、无 `promo/` 目录（确认来自 npm registry tarball 而非本地链接）；`live_subscriber_status` 返回账号 爪哇莫斯（UID 1223185756）、5 位订阅（千问APP、乃琳Queen、瓶子君152、infinite灵感港、灰泽满Hazel）、通知开、已有日报 12-19/12-18/12-17/12-16；**数据未丢、插件恢复可用**。
- 这意味着本机 DSH 当前安装来源已从 link 改为 registry `0.3.8-demo`；后续若改本地源码，需要重新以本地源码安装/链接（见 README 安装段）。
- S7 成片遮罩（避免真实 UI 的旧口径/无关信息进入公开片）：弹窗橙色警告框（原文含“官方插件”等）整块白遮；安装中/已安装的内层插件卡（英文简介含 exportable/AI-summarized、`版本 0.3.8-demo`）白遮并紧裁；启用列表其它第三方插件名不展示，仅取底部徽标特写；成片抽帧确认无警告文字、无英文简介、无版本/demo、无其它插件名。

## 5. 验收记录

- **Lead 独立验证（对 final mp4 本身）**：`ffprobe` 41.900 s / 1257 帧 / 1920×1080 / 30 fps / H.264 High / yuv420p / AAC LC 48 kHz stereo；全片解码 exit 0、stderr 0 B；EBU R128 整片 **I −16.2 LUFS / LRA 3.9 LU / TP −1.3 dBFS**；尾部 38.9–41.9 s RMS −18.63 dB、peak −2.29 dB（非静音）；SHA/大小见上表。
- **Lead 独立抽帧**（`promo/out/lead-review-v4/final2/`，gitignored）：0.3 淡入 S1→0.8/1.6 S1 拍 A→2.4/3.2/4.0 拍 B→4.8 转场→6.8 S2→8.2 S3 折叠态→8.8 点开涟漪→9.6 摘要完整→14.6 S4 要点+亮点整卡→18.0 S5 灰泽满折叠→19.8 摘要→22.1 要点+亮点→24.1 S6 投稿摘要→26.0 要点+亮点→28.6/30.6/32.3/33.4/35.2/36.2 S7 真机各态→37.8/39.2/41.5 S8 片尾；**S1–S8 顺序/内容/字幕/紧裁/无旧声明均通过**。
- **video-finisher 自检**：`verify/v4/final-16x9/report.json` → `overall_ok=true`（probe/faststart/decode/audio/frames 全 ok；faststart `ftyp@0 → moov@32+44,662 → mdat@44,702`；65 帧 + contact-sheet-1..5 逐张目检）；`checks/factcheck-v4.json` → `ok=true, failed=0, overlayForbidden=0, docForbidden=0, required 109/109, absentInOverlay 74/74, coverAuditOk=true`。两版封面 `cover-v4-layout.json` ok，Lead/growth 目检：痛点 kicker、直播回放主标、DSH 添加流程 CTA、立绘完整、无旧声明/npm/免费/版本。
- **Growth 独立复核**：从新 final 抽 39 帧覆盖 0–41.4 s，确认 S1–S6 无旧 DOM 残留、S7 真机、S8 完整；对 `timeline.js/stage.html/stage.js/screens.js` 与字幕禁词扫描 CLEAN；旧声明/官方/联名/授权/代言/npm/免费/demo/0.3.8-demo/导出/只读/模型/ASR/Cookie/小红书 0 命中；**全片通过**（详见 `docs/growth/video-brief-v4.md` §9 最终回执）。
- **返工记录（如实）**：
  - 初版 draft-2 39.0 s `8FE63FD4…`（16,789,396 B）为纯排版 S7 字卡，不满足“介绍官方添加流程”，未交付；已移至 `promo/archive/v4-draft/`。
  - 首版 41.9 s `EA54318E…`（13,908,383 B）因旧 S7 字卡 DOM 残留盖住 S1–S6，**已作废**；删除旧 `#s7`/`animS7` 后重渲染为当前 `A331BEA9…`。EA54318E 仅作返工历史，不交付。
  - 对 growth brief 的偏差已由 lead 裁定接受（不重渲染）：S8 片尾 4.8 s（brief 建议 ≥6 s，CTA 完整可读）；功能演示 15.6 s/29.3 s=53.2%（S3–S6 核心功能占 78.8%；差异来自把 9.5 s 真实安装 S7 计入功能分母；直播绝对时长 15.6 s 已满足 ≥12 s）；真实界面镜头 13 个（>建议 ≤8，原因是 S7 拆为页头/输入/安装中/已安装/徽标等短切步骤，均紧裁，不构成宽界面长扫）。

## 6. README 与仓库/发布口径

- 根 `README.md` 的「安装」段已改为 **DSH 添加插件流程为主**：侧栏「插件」→ 页头「添加插件」→ 输入包名 `live-subscriber`（可写 `live-subscriber@0.3.8-demo`）→ 安装 → 完成页「立即启用」；说明安装源可选 npm 官方/中国大陆镜像源；保留“开发时本地源码目录安装（`npm install --omit=dev` 后在添加插件输入绝对路径）”。旧的以 `npm install live-subscriber` 作为主安装指引的写法已移除。
- 本地复核（Node v22.20.0 / npm 10.9.3，README 更新后）：`npm test` **76 pass / 0 fail / 0 skipped**；`npm run check:package` 通过：**13 files, 86 kB tarball (**`npm pack --dry-run --json`: 87,818 B / unpacked 303,630 B / 13 entries**), `live-subscriber-0.3.8-demo.tgz`, `0.3.8-demo`, publishable (private not set)**；`git diff --check` clean。
- **npm registry 上的 `0.3.8-demo` 未重新发布**：11:46 发布的 tarball（87.5 kB、shasum `d07af06b…`、`gitHead 9b3182c`、13 files）保持不变；其包内 README 仍是发布前版本（安装段为旧 npm 说明）。本次 README 更新只进入 GitHub 仓库；如要让 npm 包页同步，需要下一次版本发布（同版本不可覆盖）。
- `promo/recordings/`、`promo/out/`、`promo/.tools/` 仍被 `.gitignore` 忽略；`promo/recordings/v4/raw/` 含私有侧栏/真实信息，仅本机内部保存，不外发、不提交；交付 clips/stills/shot-list 位于被忽略的 `promo/recordings/v4/`（本机证据）。
- 旧 v3 交付（14,779,952 B、`D8B90F73…`、49.6 s、旧封面）与 draft-2（8FE6…）均已被取代；Git 历史中仍有旧提交记录。`promo/archive/v3/` 保留旧文档/验证/旧 4b 历史，供追溯。
- **提交与推送**：v4 交付提交为 `42cccfc85bf5f9a9fdc3d30ca5a48a8dc5301570`（`feat: ship v4 live-replay promo and DSH add-plugin flow`，父 `55167b3`，478 files changed, +5846/−287），已进入 `main` 并推送到 `origin/main`；2026-12-19 14:18 以 `git ls-remote origin refs/heads/main` 核对为同一 SHA。首次推送遇 GitHub HTTP 408 / 连接重置，重试成功；如后续再有仅回填 SHA 的文档提交，HEAD 可前移，v4 交付提交始终是 `42cccfc…`。

## 7. 仍未做 / 开放项

- 9:16 v4 成片未交付（仅更新竖版封面）。
- GitHub Release/tag、CI 启用/首跑、e2e 重跑仍按此前决定未做。
- `docs/growth/**` 的 v4 对外文案/发布计划仍待用户逐项授权；本轮未在任何平台发布、未登录外部账号、未联系/@ 任何 UP 主或第三方。
- npm 包内 README 为 0.3.8-demo 发布前快照（见 §6）；未重发、未改 dist-tag。
- 本轮只改动了 `README.md`、`docs/**`、`promo/**`；未改动产品代码（`client.js`、`lib/**`、`index.js`、`scripts/check-package.mjs`、`package.json` 与上一提交一致）。
