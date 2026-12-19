# v4.1 验收记录（16:9 主片 + 两版封面 + 中文字幕稿；封面于 2026-12-19 17:00 精简为 v4.2；字幕于 17:10 追加）

> 版本：**v4.1-final（2026-12-19 15:19）**，task-18 首两屏改版后的终稿；v4 初稿（41.9 s，`A331BE…`）与返工废稿（`EA54318E…`）仅历史，不交付。
> 本文件与 `README.md`、`storyboard-v4.md`、`verify/v4/final-16x9/`、`checks/factcheck-v4.*` 为终稿口径。
> 中文字幕追加（2026-12-19 17:10，用户 m05426）：主成片未重编码，仍为下表 `75D6E6B1…8643`；新增 sidecar SRT/VTT、全稿与内嵌软字幕附加版，见 §8。

- 最终成片：`final/live-subscriber-promo-16x9-1080p.mp4` — **17,131,511 B · SHA-256 `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643`** · **44.300 s / 1329 帧 / 1920×1080 @ 30 fps** · H.264 High L4.2 yuv420p（2,877,745 bps，bt709/tv）+ AAC-LC 48 kHz stereo（207,370 bps，2078 帧）· 容器 3,093,726 bps · faststart · mtime 2026-12-19 15:19:06。
- 两版封面（**v4.2 精简版**；2026-12-19 17:00:16–17 重渲染，成片未改）：`final/cover.png` **1920×1080，636,864 B，`9343F7CCF208564B9851C7793B4864ED3A5225724BF787D9005970AE65D1408B`**；`final/cover-9x16.png` **1080×1920，728,155 B，`11BAC3EBE3AA8626B2EA2D1781A327CF2116EB24A566F4FFA6EEEC415D3BE236`**。旧封面 `43B1E028…9AFA`（689,257 B）/ `F56C1846…E585`（784,141 B）仅历史（见 §7）。
- 中文字幕与全稿（**2026-12-19 17:10 追加**；用户 m05426）：`final/live-subscriber-promo-16x9-1080p.zh.srt` 1,461 B `228D443E…5AD39`（19 条）；`.zh.vtt` 1,500 B `281FF949…142AC`；`.transcript.zh.md` 13,965 B `10758E36…7B4B`；`.zh-subtitled.mp4` 17,133,322 B `F24DE9F3…BBB28`（内嵌中文软字幕轨，default=0；视频/音频 packet 与主成片一致）。详见 §8 与 `checks/subtitles-v4.md`。
- 证据索引：`verify/v4/final-16x9/report.json`（`checks.overall_ok=true`）、`report.md`、`ffprobe.json`、`atoms.json`、`decode-full.log`、`frames/`（103 张）、`contact-sheet-1..7.jpg`、`recheck-v41-0-10s.jpg`（final 本体 16 帧复检）、`audio-tail-waveform.png`、`audio-tail-spectrum.png`；`checks/factcheck-v4.json/.md`；`checks/cover-v4-layout.json`。

## 1. 技术自检（verify/v4/final-16x9/report.json，对 final 副本运行，exit 0）

| 检查 | 结果 |
|---|---|
| probe | ✅ h264 High L4.2 · 1920×1080 · yuv420p · 30/1 fps · **1329 帧** · **44.3 s** · 2,877,745 bps · bt709 / tv；AAC-LC · 48 kHz · stereo · **2078 帧** · 44.3 s · 207,370 bps；容器 3,093,726 bps |
| faststart | ✅ `ftyp@0+32 > moov@32+47082 > free@47114+8 > mdat@47122+17084389`（moov 在 mdat 前） |
| 全片解码 | ✅ exit 0，stderr 0 字节（`decode-full.log`） |
| 音频整片（EBU R128） | ✅ **I −16.8 LUFS / LRA 6.2 LU / TP −1.0 dBFS** |
| 音频尾部（41.3–44.3 s） | mean −19.0 dB / max −2.8 dB；astats peak −2.785150 dB / RMS −19.043037 dB / DC −0.000078 / 144000 samples；EBU tail I −16.4 / LRA 20 / TP −2.8 dBFS |
| 静音检测（−50 dB / 0.15 s） | 全片仅 44.001 → 44.309（0.308 s，片尾自然收尾，配乐淡出）；尾部窗口 44.001 → 44.3（0.299 s） |
| 抽帧 | 请求 103 / 抽出 103；`contact-sheet-1..7`（16/16/16/16/16/16/7 格）；已全部目检（见 §3） |
| 总体 | **`overall_ok=true`**（probe / faststart / decode / audio / frames 全部 ok） |

## 2. 文案/合规审计（checks/factcheck-v4.md / .json，17:00 封面精简后重跑）

- 扫描范围（v4.1 自有文案）：`src/v4/stage.html`（含 `#s1Badge`/`#s2Badge`/`#s1Explain`/`#s2Explain`）、`src/v4/timeline.json`（version/kicker/title/meta/submeta/tag/字幕）、`src/v4/cover-v4.html`、`README.md`、`storyboard-v4.md`、`storyboard.md`；真实录屏像素不在此扫描，遮罩/残留见 §4 与 README §5。
- 结果（原样，2026-12-19 17:00 重跑）：`[factcheck-v4] ok=true failed=0 overlayForbidden=0 docForbidden=0 req=116/116 absent=74/74 coverAuditOk=true mode=v4 S7 = real install recording`；`exit=0`。
- 禁用（成片/封面自有文案 0 命中，**无否定白名单**）：旧免责/关系词（含 `官方`/`联名`/`代言`/`授权`/`非官方`/`非联名` 及变体）；旧片名/旧 CTA/旧 `npm` 搜索；`导出`/`Markdown`/`下载`/`一键`；`自动`/`实时`/`定时`/`秒级`；`每场直播`/`所有直播`；`逐字稿`/`逐字摘要`；`免费`/`0 元`；`上架`/`已发布`/`应用商店`；版本号/`demo`；开发状态/`手动安装`；`模型`/`字幕来源`/`ASR`/`只读`/`默认模型`；`Cookie`/`账号`/`额度`/`轮询`/`重试`/`退避`；提醒承诺；`小红书`。
- 成片必现（`req 120/120`，节选）：S1「B 站关注越来越多，／时间线越刷越长。」→「真正关心的，／反而被淹没了。」+ 副句「刷了半天，想看的直播回放却没刷到。」；**S1/S2 身份标「DeepSeek Harness 插件 · live-subscriber」（各 2 处）**；**S1 说明句「这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」**；**S2 说明句「没刷到的直播回放，／就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」**；S2 片名/定位；S3–S5 直播回放/摘要/要点/亮点时间点与真实数字；S6 普通投稿；S7 真实五步字幕；S8 收尾 CTA + 字幕② + 开源 MIT + GitHub；**`timeline.version === "v4.1"`、s1 0–6.0、s2 6.0–10.2、duration 44.3**；封面 8 项；`coverAuditOk=true`。
- 旧 v3 必现词不再要求；旧声明词/旧 CTA 已作为禁用词；所有真实录屏中的旧词/版本/无关信息处理见 §4。

## 3. 逐段目检（v4.1 final 的 103 帧 + `recheck-v41-0-10s.jpg` 16 帧 + 关键帧）

- `recheck-v41-0-10s.jpg`（直接抽自 `final/`，0.3/0.5/0.8/1.6/2.4/2.8/3.2/3.6/4.6/5.6/6.0/6.4/7.6/9.6/10.0/10.3）：
  - 0.3 开场淡入（badge + 标题 A 已显影）；0.5 badge 全亮 + 标题 A；0.8/1.6/2.4 拍 A「B 站关注越来越多，／时间线越刷越长。」+ 副句（1.6/2.4 可见）；2.8 crossfade 过渡（拍 A 淡出、副句残影、说明句淡入）；3.2 拍 B 显影 + 说明句在场；3.6/4.6/5.6 拍 B「真正关心的，／反而被淹没了。」+ 说明句「这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」+ 字幕②，无副句；6.0 S1→S2 过渡；6.4 S2 全要素就位（badge + logo/「Live Subscriber」+ 两行主标 + tagline + 说明句 + 单句字幕）；7.6/9.6/10.0 同；10.3 S3 淡入。
- `contact-sheet-1`（0.40–6.40）：S1 全程（badge 0.4 起；拍 A/副句；说明句 2.8 淡入；拍 B 3.6 起）；S2 6.0 淡入、6.4 就位；S3 10.3 淡入。
- `contact-sheet-2`（6.80–13.40）：S2 6.8–10.0 完整（无压立绘）；S3 10.30 淡入 → 10.60/11.00 折叠态（无「打开 B 站原视频」）→ 11.60 点开后（收起总结 + 摘要前两行）→ 12.00/12.50/12.90/13.40 摘要 7 行完整、无模型/字幕来源行。
- `contact-sheet-3`（14.00–19.20）：S3 摘要 14.0–14.9；S4 15.10 淡入 → 15.40–19.20 要点 1–5 + 亮点框 09:48 / 1:47:28 / 1:58:29，底部干净无模型行。
- `contact-sheet-4`（19.90–26.60）：S5 19.90 淡入 → 20.30/20.80 灰泽满卡折叠/点开 → 21.40 起摘要 6 行（216 字）→ 22.40–23.40 要点 + 亮点 08:49 / 1:46:53 / 1:53:10 → 24.00–25.70 要点+亮点保持；S6 25.90 淡入 → 26.30/26.60 投稿摘要 7 行。
- `contact-sheet-5`（27.00–33.60）：S6 27.00/27.60 投稿摘要 → 28.40 起要点 1–5 + 亮点 00:44 / 01:08 / 01:49 → 29.20/29.60/29.90；S7 30.30/30.60/31.00 真实页头「刷新 / + 添加插件」（已去掉旧四步字卡）→ 31.60 弹窗「添加插件」→ 32.00–33.60 输入 `live-subscriber`。
- `contact-sheet-6`（35.20–39.30）：35.20–36.40「插件安装中...」（无内层卡/无版本）；36.60 已安装（✓「已安装」+「查看安装详情」+「立即启用」，**无英文简介、无版本行、无警告文字**）；37.00–38.00「立即启用」点击前后；38.60/39.00/39.30 底部「Live Subscriber」徽标特写。
- `contact-sheet-7`（41.00–44.10）：S8 41.0–43.8 片尾（标题「昨晚的直播，／帮你总结好了。」+ 五步 CTA +「开源 MIT · GitHub: Rndlab/live-subscriber」+ 立绘 + 字幕①②），44.10 收黑中。
- 逐帧重点核对：S3/S5 点击前后无「打开 B 站原视频」；S7 三态无警告文字（原件含旧关系词）、无英文简介、无版本号/`demo`、无其他插件名；S1/S2/S8 无旧角标/旧免责小字；S1 说明句「这些」= 上一拍两条痛点；S2 说明句先行词为「没刷到的直播回放」，不指代 tagline；全片引号统一「」。
- 首两屏版式实测（`out/v4/dev/measure-v41.mjs`，headless `getBoundingClientRect`）：S1 badge 100–1018 × 62–131；S1 标题 112px；S1 说明块 100–998 × 738–913（46px 两行）；字幕胶囊 964–1048 → 说明底→胶囊 51px。S2 badge 同位置；tagline 底 736 → 说明块顶 762（**26px**）；说明块 104–1529 × 762–920（44px 两行）；立绘盒 1592–1850（**说明右→立绘 63px**）；说明底→字幕 44px；S2 字幕仅 1 句。

## 4. 遮罩 / 紧裁 / 残留核对（成片实测，v4.1 时间）

| 项 | 处理 | 抽帧核对 |
|---|---|---|
| S3 折叠态「打开 B 站原视频」 | 白遮 [28,220,205,42]，场景内 0–0.885 s | 10.60/11.00：折叠态仅标题/已总结/展开总结，无链接 ✓ |
| S5 折叠态「打开 B 站原视频」 | 白遮 [28,186,190,38]，场景内 0–0.79 s | 20.30/20.80：同上 ✓ |
| S7 弹窗橙框警告（原件含旧关系词） | 白遮 [398,756,912,180]，全程 | 31.60–34.80：输入框与「安装」之间纯白，无黄框/文字 ✓ |
| S7 安装中内层卡（英文简介 + 版本行 `0.3.8-demo`） | 白遮 [390,658,924,312]，全程 | 35.20/35.70/36.40：仅「取消安装并返回编辑」「插件安装中...」「查看安装详情」「取消安装」✓ |
| S7 已安装内层卡（英文简介 + 版本行） | 白遮 [390,638,924,300]，全程 | 36.60/37.00/37.60/38.00：仅 ✓「已安装」「查看安装详情」「立即启用」✓ |
| S7 对话框圆角/背景残字 | 紧裁 976→1140（1.168×）+ 卡片圆角；经 4× 放大复核 | 33.90/34.40/35.20 等无残字 ✓ |
| 左侧栏/私有会话/环境卡 | 不取景 | S3–S7 全部镜头无 ✓ |
| 昵称/导出/日期/今日速览/聚合/模型/字幕来源 | 不取景 | 全部无 ✓（S3–S6 紧裁卡片；S7 仅弹窗/按钮/徽标） |
| S7 其他插件（Better Sidebar 等） | 不使用 enabled_1760 整页；启用结果用 `add_badge` 底部徽标条 | 38.60–39.30 仅「Live Subscriber」徽标 ✓ |

- 成片无系统光标（`drawMouse=0`）；点击脉冲为真实坐标后期标注（S3 点开总结、S5 点开总结、S7 添加插件/安装/立即启用），无假光标/轨迹；S7 输入框内真实文本光标闪烁保留。
- 保留的真实 UI 文字见 README §5.3；**未宣称「模型字样 0 处」**：模型行/字幕来源行靠取景避开，S7 保留「安装源 中国大陆镜像源」「插件安装引导和示例」等真实设置文字。

## 5. V4-1 – V4-10 逐条（v4.1）

| 条目 | 状态 | 依据 |
|---|---|---|
| V4-1 痛点开场 | ✅（v4.1 加强） | S1 0–6.0 s：badge（0.04 起）+ 拍 A + 副句（0.84–2.86）+ 拍 B（3.10 起）+ 说明句「这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」（2.45–6.0，有效可读约 3.1–3.3 s）；必现词在标题/字幕/副句/说明句；抽帧见 §3。 |
| V4-2 低密度/停留 | ⚠️ 部分（可论证） | 每屏一焦点、无多列/长滚；S1 6.0 s（≥4 s ✓；四层不同屏：A+副句 → B+说明）；S2 4.2 s（六层不挤：tagline↔说明 26px、说明↔立绘 63px、说明底↔字幕 44px、单句字幕）；S3/S4 各 4.8 s、S5 6.0 s、S6 4.2 s、S7 9.5 s；**S8 片尾 4.8 s 低于 brief 建议 ≥6 s**（已记明）。 |
| V4-3 直播优先/投稿其次 | ✅（含偏差说明） | 直播 15.6 s（S3 4.8 + S4 4.8 + S5 6.0）≥12 s ✓；投稿 4.2 s ≤5 s ✓ 且 <15.6/2 ✓；顺序 S3–S5 直播 → S6 投稿。直播/功能演示（S3–S7 = 29.3 s）= **53.2%**（brief ≥55%，低 1.8 个百分点，因真实 S7 9.5 s 计入分母；v4.1 仅首两屏延长，比例不变）。 |
| V4-4 真实数据与措辞 | ✅ | 274/216/221 字、5 要点、3 亮点时间点（09:48/1:47:28/1:58:29；08:49/1:46:53/1:53:10；00:44/01:08/01:49）与 12-19 日报逐项一致；无「自动/实时/每场直播都有/所有直播/逐字稿」；亮点为静态文本不可点；字幕未说可点击。 |
| V4-5 投稿次镜 | ✅ | S6 4.2 s；「普通投稿，也能总结成图文日报。」「摘要、要点，一眼看清。」；左栏「乃琳Queen · 普通投稿」；未用回放口径。 |
| V4-6 真实界面录屏 | ✅ | S3–S7 全部来自真实 clips（13 shots，见 README §4.2）；无 HTML 假 UI/生成式画面；S7 真实成功链（页头→弹窗→输入→安装中→已安装→立即启用→底部徽标）。 |
| V4-7 窄而聚焦 | ⚠️ 部分 | 卡宽 1080–1140（56.25–59.4%）；无整幅宽面板/长滚；S3–S7 单镜 ≤4.8 s（S7 内节拍 1.15–3.7 s）；正文 30–32 px（S3–S6）、S7 弹窗正文约 29 px；**真实界面镜头 13 个 > brief 建议 ≤8**；360 px 手机预览前 6 段与字幕可读、S7 细节偏小；首两屏身份标 36/37 px、说明句 46/44 px 可辨。 |
| V4-8 真实性与标注 | ✅ | 真实数据不加「演示数据」；无凭证/二维码/账号；导出、模型行、字幕来源、原视频链接均未出现（§4）；点击为真实操作、脉冲仅事后标注；未宣称「模型字样 0 处」；来源仅记 README §4。 |
| V4-9 去公开声明 | ✅ | 成片/封面/字幕/片尾/元数据自有文案旧免责/关系词 0（factcheck 0 命中，无白名单）；无角标、无旧小字；立绘完整仅装饰；旧角标 DOM 已删；v4.1 身份标只写「DeepSeek Harness 插件 · live-subscriber」。 |
| V4-10 安装 CTA/封面/交付 | ✅（9:16 成片除外） | S7 真机含「添加插件」「live-subscriber」「安装」「已安装」「立即启用」+ 徽标；S8 同 CTA + 字幕②；封面 16:9/9:16 同骨架同文案、审计通过、目检通过；ffprobe/解码/音频/verify 通过；**9:16 成片本轮未交付**（如实标注）。 |

**追加（task-18 / v4.1）**：S1 6.0 s、S2 4.2 s；首两屏顶部身份标同位置同规格（left 100 / top 62；36/37 px、图标 46）；S1 说明句 46 px 两行、S2 说明句 44 px 两行（`live-subscriber` 40 px 等宽）；副句随拍 A 淡出（2.62–2.86）；S1 说明 2.45 淡入、2.91 全亮；S2 加速入场（6.4 s 基本就位）；S2 字幕压为单句；S2 说明句按 growth-ops 方案 A 改为明确先行词（lead 15:16 裁定）。lead 15:18 目检预览放行；growth-ops 15:17/15:18 复核通过。

**结论**：V4-1、V4-3（含偏差说明）、V4-4、V4-5、V4-6、V4-8、V4-9、V4-10 通过；V4-2、V4-3、V4-7 有已量化偏差（片尾 4.8 s、直播占比 53.2%、界面镜头 13 个），如实记录，是否接受由 lead/用户裁定。

## 6. 返工历史（透明）

1. `archive/v4-draft/live-subscriber-promo-16x9-1080p-39s-draft.mp4`（39.0 s / 1170 帧 / 16,789,396 B / `8FE63FD4C32382AF7F2DC7BFE539CCE89D066239A96A5AA822EEEC6CCC5C4EE1`）：S7 为四步字卡草稿，已被真实录屏版取代，仅历史。
2. 首轮 41.9 s 渲染 `EA54318E3281C95963EF7D97ABA80084EE59971BC48AAAE17D64913A9E4E6B12`（13,908,383 B）：S7 改真实录屏后旧 `#s7` 四步字卡 DOM 未移除，默认 `opacity:1` 盖住 S1–S6 → 抽帧（contact-sheet-1）发现。修复：从 `src/v4/stage.html` 删除旧 `#s7` 节、`stage.js` 删除 `animS7`，重渲染。
3. v4 终稿 `A331BEA966B22E15A25CE7B0E840947A2C86E500B7B222F9A48C44B25426497B`（41.9 s / 1257 帧 / 16,215,154 B，mtime 14:10:02）：S1 4.6 s、S2 3.2 s，无身份标/说明句；`verify/v4/final-16x9/recheck-0-9s.jpg` 复核顺序正确；已完整通过 v4 验收。**被 v4.1 取代，仅历史**。
4. v4.1 终稿 `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643`（44.3 s / 1329 帧 / 17,131,511 B，mtime 15:19:06）：task-18 首两屏改版；`out/v4/v4-16x9-1080p.mp4` 与 `final/` 同字节；`verify`、`factcheck-v4`、`contact-sheet-1..7`、`recheck-v41-0-10s.jpg` 全部按新片重算。
5. 教训：①改 timeline 场景类型后必须删除/隐藏旧 DOM；②验收抽帧与 contact sheet 必须从**当前 final mp4 本体**重抽并覆盖 0–10 s 片头；③预览通过后若再改文案/间距，必须重新测量（getBoundingClientRect）并重渲染。

## 7. 封面精简（v4.2，2026-12-19 17:00）

- 用户 m05433 反馈「封面文字信息太多了 精简一下」。两版封面由 7 组/8 行压到 4 组/5 行：品牌 `Live Subscriber` + `开源 MIT` pill；主标题两行「关注 UP 主的更新，／读成图文日报。」；副文案「直播回放、投稿、动态都能读。」；CTA「DSH 添加插件：live-subscriber」；立绘完整置右。删去 kicker、四步安装说明、页脚。
- 重渲染：`cd promo; node scripts/cover-v4.mjs`（Lead 实跑 exit 0）。`final/cover.png` 1920×1080 **636,864 B · `9343F7CC…408B`**（17:00:16）；`final/cover-9x16.png` 1080×1920 **728,155 B · `11BAC3EB…E236`**（17:00:17）。旧 `43B1E028…9AFA`（689,257 B）/ `F56C1846…E585`（784,141 B）仅历史。
- `checks/cover-v4-layout.json` ok=true（16:9 art 高 59.26%/面积 11.11%，fonts 54/122/46/60；9:16 高 41.82%/面积 17.50%，fonts 50/92/44/52；issues 0）；Lead read_image 目检两版通过（标题/副文案/CTA 清晰，立绘完整，低密度）。
- `checks/factcheck-v4.json` 重跑（generatedAt `2026-12-19T09:00:26.673Z`）：`ok=true failed=0 overlayForbidden=0 docForbidden=0 req=116/116 absent=74/74 coverAuditOk=true`；`verify/v4/final-16x9/report.json` 重跑（`2026-12-19T09:01:19.999Z`）：`overall_ok=true`、103/103 帧；成片仍 `17,131,511 B / 75D6E6B1…8643 / 44.300 s / 1329 帧`，未重渲染。

## 8. 中文字幕与全稿（2026-12-19 17:10 追加；用户 m05426）

- **需求**：用户 m05426「另外视频要附带中文字幕，使其他agent也能获取到字幕」。
- **交付**（全部在 `final/`，入口 `final/README.md`）：
  - `live-subscriber-promo-16x9-1080p.zh.srt` — 1,461 B，`228d443e1bf5d4462fa8c6ba0585dbd12dc49827133177ee780ce12033c5ad39`；UTF-8，19 条，成片绝对时间；`00:00:00,340` 起、`00:00:44,120` 止。
  - `live-subscriber-promo-16x9-1080p.zh.vtt` — 1,500 B，`281ff9499eb43da0f4b816d764ba9d53cdd8e08350a9c73fbe508d1bce9142ac`；WebVTT，与 SRT 同 19 条。
  - `live-subscriber-promo-16x9-1080p.transcript.zh.md` — 13,965 B，`10758e3605c3019a7874998b1ac9bf6102bb03896e529bc26f30123c58f07b4b`；§0 速览、§1 19 条逐句字幕、§2 8 场景全部画面文字（身份标/S1–S2 说明句/栏目标题/meta/真实界面标签/S8 CTA/页脚）、§3 其他 agent 读取说明。
  - `live-subscriber-promo-16x9-1080p.zh-subtitled.mp4` — 17,133,322 B，`f24de9f3e43b5e9b520502ab8bc754038d9e74eec6bb7d168257110efb6bbb28`；与主成片同视频/音频流（stream copy）+ 中文 `mov_text` 软字幕轨（language=`zho`、handler=`简体中文`、default=0、forced=0、38 帧/19 条）。
- **来源与一致性**：字幕由 `src/v4/timeline.json` 底部字幕换算绝对时间（场景 start + 相对 at）；全稿文字来自 `src/v4/transcript.zh.json`。字幕 19 条非 20：S2 已压为单句；仅 #1 结束时间 2.940 → 2.880 s（消除 S1 两拍 0.06 s 交叉淡出重叠），其余时间与字句与成片一致；成片无旁白配音，音轨为原创配乐。
- **脚本**：`promo/scripts/subtitles-v4.mjs`（先生成文字稿与 SRT/VTT；再加软轨生成内嵌版；校验后写 `checks/subtitles-v4.json/.md` 与 `checks/subtitles-v4-extracted.srt`）。Lead 实跑 exit 0；只读主成片，不覆盖主成片。
- **自检结果**（`checks/subtitles-v4.json`，generatedAt `2026-12-19T09:09:51.842Z` → 以 JSON 为准；`checks/subtitles-v4.md` 可读版）：`overall_ok=true`；19 条字幕；SRT/VTT 回读逐条一致；必现画面锚点 23/23；公开文稿禁词 0；内嵌版 9 项检查全 true（duration / videoFieldsEqual / audioFieldsEqual / subtitleStream / packetMd5Equal / extractedMatchesSrt / subtitleExtractClean / decodeClean / faststart）。视频 packet md5 `582358e5e10735b204ddb2ba20cee4d4`、音频 `c25227be1458e75a824f24d962efef7c` 与主成片一致；回读字幕与 sidecar SRT 逐字节一致；全解码 exit 0 / stderr 0 B。
- **未回归**：主成片字节未改（17,131,511 B / `75D6E6B1…8643` / 44.300 s / 1329 帧）；两版封面未改；`factcheck-v4` 扫描的 `README.md`/`storyboard-v4.md` 未改声明词；`final/README.md` 为新增交付索引（不含禁用承诺词）。
- **范围**：未改产品代码/包版本/成片画面与配乐；未重发 npm；未做 9:16 成片；B 站投稿/封面替换仍待用户确认。提交 `9a22fa44ccbdded1f79d160714d90a9b7dbe36f2`（`feat: add Chinese subtitles and full transcript for promo`，17:12，17 files，已推送 `origin/main`）。
