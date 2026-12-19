# Live Subscriber 宣传片 v3 · 交付与验收说明

> 版本：**v3 终稿（v3-final-r2，2026-12-19）** · 负责人：video-finisher（task-9）
> 口径来源：用户 2026-12-18 晚 5 点反馈（m00965）+ 用户 22:43 追加（不演示导出）+ `docs/growth/video-brief-v3.md`（V1–V10）+ lead 裁决（m03028）。
> 旧 4a/4b 成片（59.5s 动画示意片、旧 9:16、旧封面）与旧 `live-subscriber-promo-16x9-1080p.mp4`、旧哈希**全部为历史版本，已失效、已被 v3 取代**。旧 9:16 仅留档于 `promo/out/archive-4b/`（不提交 git、不在 final）。

## 1. 交付清单（`promo/final/`）

| 文件 | 大小 (B) | SHA-256 | 规格 |
|---|---:|---|---|
| `final/live-subscriber-promo-16x9-1080p.mp4` | 14,779,952 | `D8B90F7333B0FCD69EF1BCB69291130E2AA68B09CA698F711885237E6B77C08B` | 49.6 s · 1920×1080 · 30 fps · 1488 帧 · H.264 High@4.2 yuv420p bt709/tv · AAC-LC 48 kHz stereo |
| `final/cover.png` | 1,403,523 | `1E3076EC18F3BA3A30BA38ED477119E77F2B92A0B375AF1671DA6D0EC3385A01` | 1920×1080 16:9 封面 |
| `final/cover-9x16.png` | 1,374,601 | `523855ED91D368C0B9BDE388A6BC77741C252E6D93EAB05892347EA631D582FC` | 1080×1920 9:16 封面（竖版封面；**不是**竖版成片） |

- **9:16 成片：v3 未交付**（best-effort 未做；旧 4b 的 9:16 为历史动画片，已移出 final）。两版新封面均已交付；`cover-9x16.png` 可作竖版物料用。
- `promo/final/` 最终只含上述 3 个文件（v3 16:9 mp4 + 两版 v3 封面）；旧 4b 的 9:16 已移至 `promo/out/archive-4b/`（本地、不提交），不在 final。**v3 仅交付 16:9 + 两版新封面；9:16 未交付。**
- 旧 v3 第一版（已被取代，仅历史）：14,100,513 B / `B22D93C6714BB0FDC8D62E67FBC3713DD6DAF164AAB19E70FD0BAA15911319C0` / 49.0 s / 1470 帧。因 S5「展开总结」可见性问题（见 §6.5）按 lead 裁决重出，**不得再引用该 SHA 作为交付**。
- 旧 4b（历史失效）：16:9 24,590,381 B / `8d6f7aac…`；9:16 11,158,423 B / `826df6d1…`；旧 `cover.png` 95d9d25f…、旧 `cover-9x16.png` d7919608…。旧 4a（更早）：16:9 23,858,726 B / `E65C6D35…` 等。

## 2. 本轮改版：用户 5 点反馈 → 做法

| 用户反馈 | v3 做法 |
|---|---|
| ①一屏信息量太高、对人类不友好 | 每屏一件事：L1 大标题（约 88–132 px、1–2 行）+ 至多 1 句短副文案/字幕；删掉 chips 功能清单、参数/版本/模型/工具数量等；动画屏只有大标题+一句短文案；真实录屏用「大字幕 + 真实界面」承担信息，标题/字幕字数与安全区受 `factcheck-v3` 约束。 |
| ②功能演示全是动画，要实机录屏 | S3–S6 四段功能演示**全部为真实 DSH + Live Subscriber 实机录屏**（`recordings/clips/*_main_masked.mp4`，由 lead / ui-recorder 采集并遮盖）；动画只用于 S1 片头、S2 片名、S7 金句、S8 片尾 CTA 与贴图/动效；无 HTML 假界面、无假光标/假加载/假数据；本片不点击导出/下载。 |
| ③可放一点大肥鱼贴图装饰 | 使用用户提供的立绘（m00964，见 §4），仅装饰：S1 片头全身、S2 片名右侧缩小、S7 金句右侧、S8 片尾右侧、两版封面右侧/右侧；等比、不裁关键部位、去白底+白描边/柔光；不做官方/联名/代言暗示。 |
| ④不用说明开发状态 | 全片/字幕/标题/封面/片尾**无** `0.3.8-demo`、`demo`、`开源 demo`、`尚未发布 npm`、`按 README 手动安装`、未发布/内测/早期版本/官方市场已上架等字样；CTA 改为 `$ npm 搜索 live-subscriber` + `→ 安装到 DeepSeek Harness`；不声称已经发布/已上架。 |
| ⑤不讲内部原理 | 不做口播/字幕/标题/卖点：仅 B 站字幕、字幕来源、DSH 默认模型、ASR、不下载音视频、标题速览、4 个工具、Cookie/本地存储/单账号/轮询/重试/模型额度/非官方接口等；只讲看得见的结果：搜名字订阅、图文日报、摘要/要点/时间点、周报、npm 安装。真实 UI 无法清除的少量原生小字见 §5.4 客观残留清单（未强调、未被字幕/标题引用）。 |

**不演示导出**（用户 22:43 追加）：无导出成功/下载画面、无导出成功提示；R0/R3 顶部「导出 Markdown」与 R6「下载 Markdown」「查看 Markdown 源文」均以白块遮盖、未点击（见 §5.3）；成片/片尾/字幕/封面 0 处「导出 / Markdown / 一键导出」，也不声称没有导出。

## 3. 成片结构（49.6 s，30 fps，1488 帧；无口播，原创程序化配乐 + 烧录字幕）

| # | 时间 | 类型 | 画面 / 文案（L1 标题 · 字幕） | 素材 / 真实来源 |
|---|---|---|---|---|
| S1 | 0.0–3.5 | 动画（片头） | 大标题「关注的 UP 主，／又更新了。」+「可你还没时间看。」；右侧用户立绘全身（去白底+白描边），上方角标 `非官方 · 非联名` | 原创 HTML/动效 + `src/v3/dafeiyu-art.png` |
| S2 | 3.5–6.4 | 动画（片名） | 图标 + `Live Subscriber` + 「把关注的 UP 主，变成每日图文日报。」；立绘缩小右侧 | 同上 |
| S3 | 6.4–10.6 | **真实录屏** | 「打开，就是日报。」「点底部 Live Subscriber 徽标，打开面板。」：底部徽标点击高亮 → 面板打开（日报页） | R0 clip `0.40–4.60 s`（`R0_open_panel_main_masked.mp4`） |
| S4 | 10.6–20.6 | **真实录屏** | 「搜名字，订阅 UP 主。」：输入 `infinite 灵感港` → 搜索 → 候选（头像/UID/粉丝/投稿）→ 点「订阅」→ 绿条「已添加订阅…」→ 下移露出 4 张订阅卡（含 infinite 灵感港） | R1 clip 三段：`2.20–5.00`（输入+搜索）、`8.10–10.70`（候选出现+停留）、`24.10–28.70`（点订阅→绿条→4 卡） |
| S5 | 20.6–33.2 | **真实录屏** | 「每天一份图文日报。」：点「生成日报」→ 真实加载「正在追新并总结…」→ 绿条「日报已生成。」→ 点「展开总结」→ 平滑下移到摘要/要点/亮点（00:02 / 01:50 / 03:41）→ 切到 PageDown 后视图（收起总结+摘要+5 要点+3 亮点+动态卡+聚合区） | R3 clip 四段：`16.40–18.20`（点生成+加载）、`20.00–22.60`（结果+绿条）、`30.80–34.40`（点展开→展开态；本地 4.85→5.45 s 做 0→−252px 的阅读平移动效）、`78.20–82.80`（PageDown 后稳定视图） |
| S6 | 33.2–41.5 | **真实录屏** | 「一周的日报，汇总成周报。」：点「生成周报/月报」→「正在生成聚合…」→ 周报 `2026-12-14 ~ 2026-12-18`（3/5/2/3/5、周期摘要、周期要点 5 条、来源日报） | R6 clip 两段：`0.20–3.10`（聚合区→点生成→加载）、`31.20–36.60`（PageDown 后完整周报） |
| S7 | 41.5–44.9 | 动画（金句） | 「慢慢看，／也不错过。」+「关注的更新，都会整理好。」；右侧立绘 | 金句版：**R5 真实提醒未复现，因此不声称「DSH 里提醒你」**；不伪造通知/红点/弹窗 |
| S8 | 44.9–49.6 | 动画（片尾 CTA） | 品牌 + `$ npm 搜索 live-subscriber` + `→ 安装到 DeepSeek Harness` + 「把关注的 UP 主，变成每日图文日报。」+ `非官方 · 非联名` + 小字「大肥鱼贴图由用户提供，仅作装饰；不代表官方、联名或代言。」+ `GitHub: Rndlab/live-subscriber · 开源 MIT`；立绘右侧完整 | 原创动效 + 立绘 |

- 字幕时间轴与全文见 `promo/storyboard.md` §3（由 `src/v3/timeline.json` 生成/驱动）；S5 的四条字幕：`点一下「生成日报」，等它整理。`（20.82–22.55）→`日报已生成，更新的内容都在这里。`（22.70–24.95）→`展开总结，摘要和要点一眼看清。`（25.15–27.75）→`亮点还标了时间点，回看更方便。`（27.95–32.45）。S6 两条：`再点「生成周报/月报」，把一周的日报汇总。`（33.45–35.90）→`周期摘要、要点、来源都在一页。`（36.15–41.30）。
- S3–S6 画面中的真实数据为录制当时（2026-12-18 晚）本地 DSH + Live Subscriber 0.3.8-demo 账号的真实状态，**不是演示数据、不重绘、不补数据**：
  - S3（R0，22:20 视图）：回填之前的 12-17 日报，统计为 `0 新增已收录视频 / 1 新增 UP 主动态 / 1 涉及 UP 主`，生成时间 `12/18 22:20`。
  - S4（R1）：搜索 `infinite 灵感港`，候选 `UID 3493082576193678 · 29832 粉丝 · 625 投稿`；订阅成功绿条「已添加订阅。检查 30 条投稿、12 条动态，新收录 0 条视频、0 条动态。」；列表含 千问APP、乃琳Queen、瓶子君152、infinite 灵感港（新卡，黄冠头像，UID 同上，收录全部投稿·含动态）。
  - S5（R3）：回填/重新生成后的 **12-17 日报**，生成时间 `12/18 23:27`，统计 `1 新增已收录视频 / 2 新增 UP 主动态 / 2 涉及 UP 主`；视频摘要展开：**摘要 264 字、要点 5 条（圆点）、亮点 3 条且为静态文本（不可点击）**：`00:02 四州总检察长联合起诉九家AI公司，要求暂停高风险模型训练与发布` / `01:50 谷歌发布Gemini Live Duplex1与Gemini Live1` / `03:41 网传智谱访谈纪要：新模型已基本完成但发布节奏未定`。R3/R6 正文为真实抓取的新闻/动态文字（含 DeepSeek、Meta、Gemini 等词），非本片文案。
  - S6（R6）：周报 `2026-12-14 ~ 2026-12-18`（生成时间 `12/18 23:29`）：3 新增已收录视频 / 5 新增 UP 主动态 / 2 涉及 UP 主 / 3/5 已生成日报；周期摘要整段；周期要点 5 条；来源日报 `2026-12-16`、`2026-12-17`、`2026-12-18`。
  - R2b（回填最近 3 天）**不直接出镜**：其真实运行使 12-16/17/18 日报更新（S5/S6 使用的数据即源于此）；主片按 lead 22:43 裁决砍掉独立「追新/回填」镜，回填不占镜头。

## 4. 素材来源与许可

- **大肥鱼贴图**：唯一来源为**用户提供**的立绘（m00964，原文件 PNG 1052×1870，SHA-256 `9a99dc7a8e474084e442869f7a4a74b722e2cf7431a80bab3f83db1eafd8eb4f`）。副本 `promo/.tools/art/dafeiyu-source.png`（本地、不提交）；`scripts/prep-dafeiyu.py` 只做：保留原透明通道（源文件本身已带 alpha）→ 沿 alpha 加白色描边（MaxFilter 7）+ 暖白柔光晕 → 内容 bbox 裁剪 → `src/v3/dafeiyu-art.png`（1052×1869，1,565,713 B）。**不改画、不重绘、不换装、不裁脸部/鲸尾/画笔/颜料桶/贝雷帽/脚**；非 AI 生成、非第三方素材库。
- **版权/授权**：立绘由用户提供并指定用于本轮宣传物料装饰；版权与授权由用户确认。本片仅作装饰，不代表官方、联名、合作或代言；与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目方无隶属、授权或联名关系。
- **未使用其他第三方角色美术**；旧 4b 的原创通用小鱼 `src/generic-fish.svg` **不用于 v3 任何画面/封面**（仅历史文件保留）。v3 的图标、版式、动效、光晕/圆环/星点均为自制代码/HTML/CSS。
- **配乐**：`scripts/make-audio-v3.mjs` 原创程序化合成（纯数学正弦/噪声/包络，无采样、无第三方音乐/音效库），48 kHz/16-bit stereo WAV，时长随 `timeline.json`（49.6 s），D 调、约 100 BPM、21 小节（D D G D Bm G A D Bm G A D Bm G A D Bm G Bm D D），峰值归一约 0.625，结尾自然收束。无口播。
- **字体**：系统字体（Microsoft YaHei UI / Bahnschrift / Segoe UI / Consolas），未打包/分发第三方字体文件。
- **录制素材**：`promo/recordings/**`（raw + clips + stills + logs）由 lead / ui-recorder 采集，属**本地制作素材**：**不提交 git；raw 不对外**（含左侧私有会话标题/未遮昵称等）；`clips/*_main_masked.mp4` 为交付下游剪辑的 3350×2076@60 主内容区裁切+昵称白块遮罩版本（不含私有会话/账号页/二维码/个人资料；含第三账号 `infinite 灵感港` 真实订阅与公开 vx、公开 UP 主数据）。`final/`、`promo/src/v3/**`、`scripts/**`、`checks/**`、`verify/**` 可重建动画/标题/字幕/配乐；**真实镜头段（S3–S6）必须使用本地 `recordings/clips/` 的 masked clips 才能重渲染**（仓库不提交）。

## 5. 真实录屏剪辑与遮盖

### 5.1 素材清单（全部 `recordings/clips/`，本地）
`R0_open_panel_main_masked.mp4`（13.13 s，点击底部徽标→打开日报面板）；`R1_subscribe_infinite_main_masked.mp4`（34.0 s，订阅页搜索并订阅 infinite 灵感港）；`R2b_backfill_infinite_main_masked.mp4`（38.6 s，回填最近 3 天；不进主片，仅数据来源）；`R3_generate_report_main_masked.mp4`（84.2 s，生成 12-17 日报、展开总结、PageDown）；`R6_aggregate_weekly_main_masked.mp4`（44.2 s，生成周报、PageDown；与 R3 同一次连续 take）。均为 3350×2076@60、H.264 yuv420p、无音轨、+faststart；`recordings/raw/` 不对外。

### 5.2 逐镜对照（文案承诺 ↔ 画面证据）
| 镜 | 字幕/标题承诺 | 真实画面证据（片段） | 结论 |
|---|---|---|---|
| S3 | 点底部徽标打开面板 | R0 `0.40–4.60`：底部「Live Subscriber」徽标、点击高亮、面板打开、12-17 日报出现 | ✅ |
| S4 | 输入名字搜一搜 / 认准头像和 UID 点订阅 / 订阅成功出现在管理列表 | R1 `2.20–5.00` 输入+搜索；`8.10–10.70` 候选出现（头像、infinite 灵感港、UID 3493082576193678、29832 粉丝、625 投稿、订阅按钮）；`24.10–28.70` 点击订阅→「正在添加…」→绿条「已添加订阅…」→ 本地 8.4 s 起下移露出 4 张卡（含 infinite 灵感港卡） | ✅ |
| S5 | 点生成日报等它整理 / 日报已生成，更新内容都在这里 | R3 `16.40–18.20`（按钮变「正在追新并总结…」）→ `20.00–22.60`（绿条「日报已生成。」+ 12-17 日报 1/2/2；真实加载被剪短后跳切） | ✅ |
| S5 | 展开总结，摘要和要点一眼看清 | R3 `30.80–34.40`：点「展开总结」→ 摘要 264 字 + 要点（圆点）可见；本地 4.85→5.45 s **阅读平移动效**（0→−252 px）将摘要/要点/亮点滚入卡片视口；25.2–25.5 s 为滚动过渡，25.6 s 起进入展开可视区、26.0 s 清晰可见并持续至 27.95 s | ✅（见 §6.5 返工记录） |
| S5 | 亮点还标了时间点，回看更方便 | R3 `78.20–82.80`（PageDown 后稳定视图）：三条带时间点的亮点文字（00:02 / 01:50 / 03:41）清晰可见，静态文本、无点击 | ✅（不称「可点开/可跳转」） |
| S6 | 再点生成周报/月报，把一周的日报汇总 | R6 `0.20–3.10`：聚合区「生成周报/月报」→ 按钮变「正在生成聚合…」（加载被剪短后跳切） | ✅ |
| S6 | 周期摘要、要点、来源都在一页 | R6 `31.20–36.60`：周报标题/统计 3/5/2/3/5、周期摘要、周期要点 5 条、来源日报三枚、模型行已遮；一屏可见 | ✅ |
| S7 | 「慢慢看，也不错过。」「关注的更新，都会整理好。」 | 纯动效金句屏；**未声称提醒功能**（R5 未录到真实提醒，不伪造） | ✅ |
| S8 | npm 搜索 live-subscriber / 安装到 DeepSeek Harness | 动效 CTA；`非官方 · 非联名` + 用户贴图声明；无版本号/发布状态/官方市场文案 | ✅（发布前须确认 npm 可搜到可安装，见 §10） |

### 5.3 遮盖与隐私清单（`src/v3/timeline.json` 的 `masks`，单位=各 clip crop 后的 native 像素；白块覆盖，不修改原始 clips）
- **R0（S3）**：顶部栏副标题说明；「图文日报」下说明行；「模型: deepseek-account/deepseek-flash」行；「导出 Markdown」按钮（本轮不演示导出）。
- **R1（S4）**：顶部说明行；候选行的简介/vx 行（`见证 AI 每一次突破 | vx: c76090947`）及其下方长说明（2.92–6.35 s，覆盖候选停留与点击后「正在添加…」的移位帧；**UID/粉丝/投稿行保留**，因属公开 UP 主信息且字幕让用户「认准头像和 UID」）。
- **R3（S5）**：顶部说明行、导出按钮、模型行（含绿条出现后的位移版本）；展开/平移段：模型行等随内容坐标平移遮盖；PageDown 后稳定视图：顶部模型行、底部「字幕来源：中文 · 模型：deepseek-account/deepseek-flash」、「打开 B 站原视频 ↗」、导出入口（不在视口）。
- **R6（S6）**：「下载 Markdown」按钮（右上）；「模型: …」行；「查看 Markdown 源文」链接；生成前/加载段顶部说明中「字幕来源…模型」与「打开 B 站原视频」。**R6 正文帮助句「…需要调用 DSH 默认模型撰写周期摘要。」保留可见**（见 §5.4）。
- 全部遮盖均为**纯白矩形状遮罩**（非伪造 UI、不替换文字）；被遮控件从未点击，无导出/下载/成功提示；R3/R6 的真实点击只有「生成日报」「展开总结」「生成周报/月报」与 R0/R1 的徽标/页签/搜索/订阅。
- 昵称/隐私：全部成片镜头来自 masked clips（已裁掉 x<490 的左栏私有会话、右上真实昵称白块遮盖）；S4 另有候选行 vx 遮盖；成片/预览/verify 帧**不含**未遮昵称、UID 账号、二维码、Cookie、个人资料；公开 UP 主（infinite 灵感港/千问APP/乃琳Queen/瓶子君152）的公开昵称、UID、头像、公开数据为公开内容。`verify/v3/**` 均为最终成片/舞台帧，不含 raw。

### 5.4 真实界面客观残留（如实记录；不写「模型字样 0 处」）
因 S3–S6 是未重绘的真实 UI，以下原生内容仍可见，**未出现在任何标题/字幕/封面/片尾文案中，也未作为卖点**：
1. R6 周报聚合区小字帮助句「需要调用 DSH 默认模型撰写周期摘要。」（S6 33.5–41.5 s，约 y≈290 一带；lead 裁切确认）；R6 还可见「周报/月报聚合」「将所选自然周（周一起）或自然月内已有的日报聚合成一份周期报告…」等原生说明。
2. S4 订阅页原生表单说明：「动态原文（含配图、转发引用）进入日报与今日速览，不逐条调用模型总结；关闭后只收录视频。」「添加后从此刻开始只追新内容…请手动点某个订阅的“回填最近 3 天”…」以及「收录规则」下拉「收录全部投稿」等原生文案。
3. R1/R3/R6 真实正文与界面文字：新闻/动态原文含 DeepSeek、OpenAI、Meta、Gemini、Anthropic 等词；R3 标题「2026-12-17 图文日报」「今日速览」；R6「周报 / 月报聚合」「周期摘要」「周期要点」「来源日报」「已生成日报 3/5」；S4「订阅管理」「立即追新」「回填最近 3 天」「编辑规则」「取消订阅」按钮旁注；**S5 实际保留的原生 UI 为「收起总结」按钮、原生标题、动态卡、摘要/要点/亮点正文、聚合区标题等；S5 的模型行、字幕来源/模型行、「打开 B 站原视频 ↗」链接已全程遮盖，未见露出、未点击（lead 逐帧确认 24.8/25.2/25.6/26.0/28.0/29.5/30.5/32.0/32.2/32.8/33.5）**；R0/R3/R6 录制环境的真实日期/时间（12/18 22:20、23:27、23:29）。
4. 以上均为录制当时的真实产品界面；本片未口播、未字幕、未在封面/片尾引用这些实现细节；v3 文案与字幕按 §2 去内部原理处理。

## 6. 自检与验收

### 6.1 技术实测（`node scripts/verify.mjs --video=out/v3/v3-16x9-1080p.mp4 --out=verify/v3/final-16x9 --label=v3-16x9-final --covers=final/cover.png,final/cover-9x16.png --times=<85 个时间点，见 report.json 的 frames> --tail-start=46.0 --tail-end=49.6`；`out/v3/v3-16x9-1080p.mp4` 与 `final/…mp4` 字节相同）
| 项目 | 实测 | 判定 |
|---|---|---|
| 容器 | `mov,mp4,m4a…`，major_brand `isom`；duration **49.600 s**；size **14,779,952 B**；overall bit_rate 2,383,863 bps | ✅ |
| 视频流 | H.264 High **L4.2**，1920×1080，yuv420p，bt709/tv，**30/1 fps**，**nb_frames=1488，nb_read_frames=1488**，duration 49.600 s，bit_rate 2,169,175 bps，start 0.000000 | ✅ |
| 音频流 | AAC **LC**，48,000 Hz，stereo，bit_rate 206,126 bps，duration 49.600 s，nb_frames 2326，start 0.000000 | ✅ |
| faststart | `ftyp@0+32 > moov@32+52486 > free@52518+8 > mdat@52526+14727426`（moov 在 mdat 前） | ✅ |
| 全片解码 | `ffmpeg -v error -i … -f null -`：exit 0、stderr 0 字节（`decode-full.log` 0 B） | ✅ |
| 尾部音频（46.0–49.6 s） | volumedetect mean **−19.5 dB** / max **−5.5 dB**；silencedetect(−50 dB/0.05 s)：仅 `49.302→49.6` | ✅ |
| 整片归一/响度 | ebur128：I **−16.4 LUFS**，LRA 2.6 LU，TP **−1.1 dBFS**；尾部：I −16.8，LRA 0.9，TP −5.5；astats 尾部 peak −5.500553 dB / RMS −19.491753 dB / DC −0.000141 / samples 172800 | ✅ |
| 整片静音 | silencedetect(−50 dB/0.15 s)：仅 `49.3019→49.6`（0.298 s 自然收尾），无中途静音/截断 | ✅ |
| 抽帧 | 85 个时间点全部成功（0.60–49.40 s；`verify/v3/final-16x9/frames/`） | ✅ |
| `overall_ok` | **true**（verify exit 0；`report.json` `checks.overall_ok=true`，`checks.*.ok` 全 true） | ✅ |

### 6.2 全片解码 / 音频
- 全片解码 `ffmpeg -v error -i final/… -f null -`：exit 0，stderr 空（`verify/v3/final-16x9/decode-full.log` 0 字节）。
- 音频：AAC-LC 48 kHz stereo；尾部 46.0–49.6 s 有信号（mean −19.5 dB / max −5.5 dB），全片 silence 仅末尾 0.298 s 自然收尾；无爆音（astats peak −5.50 dBFS；整片 true peak −1.1 dBFS）；无截断（音频流时长 = 容器时长 = 视频时长 = 49.600 s）。

### 6.3 事实 / 禁用词 / 必现词扫描
`node scripts/factcheck-v3.mjs` → `checks/factcheck-v3.json` + `checks/factcheck-v3.md`。扫描对象：`src/v3/stage.html`、`src/v3/timeline.json`、`src/v3/cover-v3.html`、`README.md`、`storyboard.md`、`storyboard-v3.md`、`checks/v3-acceptance.md`。结果：**ok=true，failed=0，overlayForbidden=0**；required **46/51**（must 40 项全过；5 项 `docs,info` 为可选信息项未全含，不计失败）；absent-in-overlay **36/36**；cover layout audit **ok=true**（详见 `checks/factcheck-v3.md`；脚本退出码 0）。
- 必现（通过）：`非官方 · 非联名`（全片角标 + 片尾 + 两版封面）；`npm 搜索 live-subscriber`（片尾 + 两版封面）；`大肥鱼贴图由用户提供，仅作装饰`（片尾，≥24px，与 CTA 同屏）；`安装到 DeepSeek Harness`；S1–S8 各屏标题/字幕。
- 禁用（通过/0 命中，按否定语境豁免）：旧开发状态（`0.3.8-demo`/`demo`/`尚未发布`/`按 README 手动安装`/`未发布`/`官方市场已上架` 等）、内部原理（`字幕来源`/`DSH 默认模型`/`ASR`/`不下载`/`标题速览`/`4 个工具`/`Cookie`/`本机存储`/`单账号`/`重试`/`轮询`/`额度` 等）出现在**新增文案/字幕/标题/封面** → 0；正向「官方/联名/合作/推荐/同款/代言/授权」→ 0（否定句 `非官方 · 非联名`、`不代表官方、联名或代言`、`无隶属、授权或联名关系` 除外）；`自动/实时/秒级/一键/都能` 等未经画面证明词 → 0；`小红书`、刷量/控评/抽奖/诱导、`大肥鱼官方/联名/推荐`、`鱼灾/鱼害/清除/反鱼/替代/比大肥鱼强/不会被封/更安全/省钱/准确率` → 0；`原创通用鱼`/`未使用第三方角色美术`（v3 不再使用）→ 0。
- 说明：`factcheck-v3` 扫描的是本片**文案/字幕/封面/文档**，不把真实录屏界面里的原生正文（新闻词、帮助句）当作本片文案；原生残留见 §5.4。

### 6.4 画面抽帧与人工复核
`verify.mjs` 按 **85 个时间点**抽帧（含各段首/中/尾、S4 候选与订阅关键帧 12.3/13.8/15.2/16.5/19.8、S5 过渡/平移/静止段 25.1/25.3/25.6/26.0/26.5/27.0/27.4/27.6/27.9/28.2/28.7/29.0/29.5/30.2/30.6/31.2/31.8/32.4、S6 33.0–40.8、S7/S8 42.0–49.4）→ `verify/v3/final-16x9/frames/f_XX.XX.jpg`；`scripts/contact_sheet.py` 生成 `contact-sheet-1..6.jpg`（16/16/16/16/16/5）与 `contact-sheets-index.txt`。
video-finisher 逐张 read_image 目检 contact-sheet 1–6 + 关键单帧（`f_26.50.jpg`、`f_27.40.jpg`、`f_29.50.jpg`、`f_33.00.jpg`、`f_36.00.jpg` 等）：S1–S8 无裁切/溢出/乱码/错字/低对比；标题、副文案、字幕、角标、贴图均不互相遮挡；S4 候选隐私行（简介/vx）已遮且 UID 保留、19.8/20.4 四卡含 infinite 灵感港；S5 25.6/26.5 展开态摘要+要点可见且字幕匹配、27.4–27.6 摘要/要点/亮点行入画、27.9–32.4 稳定视图含摘要+5 要点+3 亮点且无模型行/字幕来源/原视频链接/导出按钮/文字残片；S6 完整周报干净、仅 R6 原生帮助句残留已记录；S8 CTA/声明/贴图完整。lead 独立抽帧复核 r2 并通过（25.2/25.6 过渡、26.0 摘要展开且字幕匹配、28.0–32.9 干净、33.5/36.5/40.5 S6 干净、16.5 R1 遮罩有效），接受为最终版。
- `verify/v3/final-16x9/report.json|md` 为机器报告；`checks/cover-v3-layout.json` 为封面布局审计；`checks/v3-acceptance.md` 为 V1–V10 逐条落点；`checks/toolchain-sha256.txt` 为工具链哈希。

### 6.5 S5 返工记录（必须保留的验收事实）
- 第一版 v3（49.0 s，`B22D93C6…`）lead 初检通过后，video-finisher 逐帧复核发现：S5 本地 4.55–7.15 s 字幕「展开总结，摘要和要点一眼看清。」期间，卡片视口只显示 682 px 高，展开后的摘要/要点落在折线以下，画面仍似折叠态 → **字幕承诺与可见证据不匹配（V4 风险）**；到 28.2 s 起 PageDown 视图才见展开内容，但字幕已换成「亮点还标了时间点…」。screens 源帧本身正确（clip 30.8–33.8 为展开态），属视口/剪辑问题。
- 按 lead 裁决（m03028，允许替换并重出）：S5 第 3 段由 30.8–33.8 延至 **30.8–34.4**；展开后加本地 4.85→5.45 s 的 **0→−252 px 阅读平移动效**；25.2–25.5 s 为滚动过渡、25.6 s 起摘要/要点进入视口、26.0 s 清晰可见（约 25.6–27.9 s 可见展开内容）；第 4 段保持 PageDown 后稳定视图 **78.2–82.8**；总时长 49.0→**49.6 s**、1470→**1488 帧**。**修复过程的中间问题（如实记录）**：① 平移段与 PageDown 段之间 pan 未复位，曾导致末段视口整体上移 252 px、顶部视频标题被切半且「字幕来源/模型」「打开原视频」行漂到 y≈550 可见 → 改为在本地 7.93→7.99 s 先复位 pan=0 再切入稳定视图，并重测 PageDown 视图行位，最终遮罩为 native `[50,252,500,40]`（顶部模型行）、`[65,1332,700,40]`（字幕来源/模型行）、`[65,1388,330,36]`（打开 B 站原视频），**active 8.0–12.6 s**（覆盖整段静止视图，不随画面平移）；第 3 段遮罩 `[70,414,2230,40]`、`[55,1226,480,34]`、`[694,512,222,68]` 随 pan 平移遮住对应行。② 一次试改 seg4 抽取起点（79.0）造成 `-ss` 落点异常，中间预览曾再现模型行/字幕来源 → 回退 78.2 并重抽，最终 r2 的成片抽帧 `f_27.60/27.90/28.20/28.70/29.00/29.50/30.20/30.60/31.20/31.80/32.40` 经 lead 与 video-finisher 逐张确认无模型行/字幕来源/原视频链接/文字残片（`f_29.50.jpg` 可见三条亮点 00:02/01:50/03:41 与全 5 条要点）。③ R1 候选行遮罩 `[55,1005,2200,150]` 曾偏窄/偏短，残留简介与 vx 行及右侧说明尾 → 最终 `[55,1005,2200,150,2.92,6.35]`，15.2/16.5/17.0 预览与成片帧确认整行及说明尾消失、UID 行保留。
- 最终 `promo/final/…mp4` 为修复后的 **v3-final-r2（49.6 s / 1488 帧 / `D8B90F7333B0FCD69EF1BCB69291130E2AA68B09CA698F711885237E6B77C08B`）**；第一版 `B22D93C6…` 仅作被取代历史，不得再交付。
- 同类平移/裁切说明：S5 平移段卡片上缘自然裁切视频标题行上半（真实滚动视图的裁切，非文字残缺/乱码），PageDown 视图为真实跳转后视图；S6 的加载后为剪短等待后的跳切；均不伪造界面。

## 7. 封面（由 `scripts/cover-v3.mjs` 渲染 `src/v3/cover-v3.html`）

| 项 | 16:9 `final/cover.png` | 9:16 `final/cover-9x16.png` |
|---|---|---|
| 尺寸 | 1920×1080 | 1080×1920 |
| 大小 / SHA-256 | 1,403,523 B / `1E3076EC…5A01` | 1,374,601 B / `523855ED…2FC` |
| 主标题 | 「把关注的 UP 主，／变成每日图文日报。」132 px（第二行渐变） | 同文案 106 px |
| 副文案 | 「搜名字订阅 · 每天一份图文日报」52 px | 45 px |
| CTA / 次行 | `$ npm 搜索 live-subscriber`（50 px）+ `→ 安装到 DeepSeek Harness`（37 px） | 48 px + 37 px |
| 注记 | `非官方 · 非联名` 胶囊（34 px）+「大肥鱼贴图由用户提供，仅作装饰；不代表官方、联名或代言。」（29 px） | 胶囊 33 px + 小字 28 px |
| 贴图 | 用户立绘 360×640，右缘 86、顶 176 → 高 **59.26%**、面积 **11.11%**（≤60% / ≤20%） | 405×720，右 42、顶 664 → 高 **37.50%**、面积 **14.06%**（≤45% / ≤18%） |
| 脚注 | `GitHub: Rndlab/live-subscriber · 开源 MIT` 28 px（右下） | 同 27 px（左下） |
| 其他 | 品牌 `Live Subscriber` + `开源 · MIT`；底边安全距 ≥60 px；无版本号/发布状态/旧密集卡片/旧 UI 长截图 | 同口径；不挤掉主标题/贴图/CTA/注记/脚注 |

- 布局审计：`checks/cover-v3-layout.json`（`scripts/cover-v3.mjs` 输出）：两版 **issues=0**；检查安全区、文字/贴图互不重叠、贴图高度/面积比、字号下限、必含词与禁用词、图片加载。`node scripts/cover-v3.mjs` 重渲染即写 `final/cover.png`、`final/cover-9x16.png`、`checks/cover-v3-layout.json`。
- 封面历史（失效）：22:34 首版（重叠，`46691707…`/`89e3a3da…`）→ 22:35 版（`f85d5d57…`/`aec39f6c…`，底距不足 60 px）→ 22:36 版（`1E3076EC…`/`523855ED…`，底距 64/68 px、art 右缘安全区修正，即当前版，最终哈希以 §1 为准）。

## 8. 重建与工具链

```powershell
# 在 promo/ 下；Node v22.20.0 加入 PATH：D:\project\.tools\node-v22.20.0-win-x64
# 0) 前置：promo/.tools/bin/{ffmpeg,ffprobe}.exe + 全部 DLL；promo/.tools/node_modules（puppeteer-core 26.3.0）；Chrome 159；Python 3.10 + Pillow
python scripts/prep-dafeiyu.py                 # 用户立绘 -> src/v3/dafeiyu-art.png（本地 .tools/art/dafeiyu-source.png）
node scripts/prep-screens-v3.mjs               # recordings/clips/*_masked.mp4 -> out/v3/screens/<shot>/（需要本地 clips；不提交）
node scripts/make-audio-v3.mjs                 # out/v3/audio.wav（49.6 s 原创合成配乐）
node scripts/build-timeline-v3.mjs             # src/v3/timeline.json -> src/v3/timeline.js
node scripts/render-v3.mjs --workers=3         # 逐帧舞台截图 -> out/v3/frames/ -> out/v3/v3-16x9-1080p.mp4（libx264 crf16 preset slow + AAC 192k + faststart）
node scripts/cover-v3.mjs                      # final/cover.png、final/cover-9x16.png、checks/cover-v3-layout.json
node scripts/verify.mjs --video=final/live-subscriber-promo-16x9-1080p.mp4 --out=verify/v3/final-16x9 --label=v3-16x9-final --covers=final/cover.png,final/cover-9x16.png --times=<见 scripts/verify.mjs 或 verify report 的 frames 即可> --tail-start=46.0 --tail-end=49.6
python scripts/contact_sheet.py verify/v3/final-16x9/frames verify/v3/final-16x9/contact-sheet --cols=4 --per-sheet=16 --thumb-h=270
node scripts/factcheck-v3.mjs                  # checks/factcheck-v3.json|md
node scripts/shot-v3.mjs 25.5 27.4 29.5 ...    # 单帧舞台预览 -> out/v3/preview/（含遮罩/平移，不依赖成片）
```
- 工具链：Node v22.20.0（`D:\project\.tools\node-v22.20.0-win-x64`）；Chrome `C:/Program Files/Google/Chrome/Application/chrome.exe` 159.0.8154.59；puppeteer-core 26.3.0（`promo/.tools/node_modules`，被 `.gitignore` 的 `promo/.tools/` 覆盖）；Python 3.10.10 + Pillow（contact_sheet / prep-dafeiyu / 像素测量）。render-v3 每 worker 独立 headless Chrome（protocolTimeout 300000），1920×1080 dsf=1，逐帧 `window.__seek(t)` + 稳定等待后截图 JPEG q97，再以 ffmpeg 编码。
- ffmpeg/ffprobe：`N-113568-gcd31eac999-20240208`（gcc 13.2.0，GPL build，含 libx264/aac 等）。来源：本机 `D:\mp42Flac\ffmpeg\bin\` 整目录复制到 `promo/.tools/bin/`（11 个文件，149,194,240 B，含 ffmpeg.exe/ffprobe.exe/ffplay.exe 及全部 DLL，本地不提交）。sha256 见 `checks/toolchain-sha256.txt`（ffmpeg.exe `4C2652B3…E831A` 436,736 B；ffprobe.exe `D7C1BF51…9FDA` 200,192 B）。`scripts/tools.mjs` 解析顺序：env `FFMPEG_PATH`/`FFPROBE_PATH` → `promo/.tools/bin/` → ffmpeg-static → @ffmpeg-installer。无网络/换机：把同版本（或任意带 libx264+aac 的）ffmpeg/ffprobe 整套（exe+全部 DLL）放入 `promo/.tools/bin/`，或设 `FFMPEG_PATH`/`FFPROBE_PATH`；Chrome 路径可用 `CHROME_PATH` 覆盖。旧 4b 的 ffmpeg-static 安装包不可用（缺 win32 可执行），已改用上述完整 build。
- 录制素材重建：`recordings/clips/` 不提交；无 clips 时 `prep-screens-v3.mjs`/`render-v3.mjs` 无法还原 S3–S6 真实画面（动画段/字幕/配乐/封面仍可重建）。`recordings/raw/` 永不对外。

## 9. 限制、未交付与遗留风险
- **9:16 成片未交付**（best-effort 未做）；仅交付 16:9 主片 + 两版封面。旧 9:16 属 4b 历史，已移出 final。
- **无提醒/通知镜头**：R5 真实提醒未复现 → S7 用金句版，不声称「DSH 里提醒你」。
- **无导出演示**：按用户 22:43 指示整片不做导出/下载；导出入口已遮；不声称「都能导出」也不声称没有导出；README 如实说明。
- **S5 摘要是模型生成、可能有误**；片中真实正文/数据为录制当时状态，非本片承诺的实时数据；日期为 2026-12-17/18。
- 真实界面原生小字残留见 §5.4（如 R6 帮助句、R1 表单说明、正文新闻词）；未口播/未字幕/未作为卖点，但客观存在。
- 用户立绘版权/授权由用户确认；本片仅装饰；如需对外投放请确认授权范围。发布前须由 lead/用户确认 `npm search live-subscriber` 实际可搜到可安装；npm 未就绪不得发布带 CTA 物料，也不得声称已发布/已上架官方市场（当前 CTA 为发布时目标）。
- 真实录屏依赖本地 `recordings/clips/`（不提交）；仓库内无法单独重渲染 S3–S6。
- 片尾 `大肥鱼贴图由用户提供，仅作装饰；不代表官方、联名或代言。` 与 `非官方 · 非联名` 为必现合规注记，不得删改。

## 10. 发布口径（与 copy-pack §14.2 一致）
> Live Subscriber 是独立开源项目，不是「大肥鱼」，也不替你养鱼；它只读关注列表，把 UP 更新整理成日报。与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/社区项目无隶属、授权或联名关系；未使用第三方角色美术。（v3 画面另使用用户提供的大肥鱼贴图作装饰：由用户提供并确认授权，仅作装饰，不代表官方、联名或代言；本片未使用其他第三方角色美术。）
> 视频/封面：`非官方 · 非联名`；`大肥鱼贴图由用户提供，仅作装饰；不代表官方、联名或代言。`

## 11. 证据索引
- `promo/storyboard.md`（v3 终稿分镜/字幕/事实核对/验收钩子）、`promo/storyboard-v3.md`（v3 分镜草稿与变更记录，终稿以 storyboard.md 为准）
- `promo/checks/`: `v3-acceptance.md`（V1–V10 逐条）、`factcheck-v3.json|md`、`cover-v3-layout.json`、`toolchain-sha256.txt`；历史：`checklist-4b.md`、`factcheck*.md/json`、`cover-layout.json`、`dafeiyu-4b.json` 等（4b 历史，不删除）
- `promo/verify/v3/final-16x9/`: `report.json|md`、`ffprobe.json`、`atoms.json`、`decode-full.log`、`audio-*.log`、`audio-tail-*.png`、`frames/*.jpg`、`contact-sheet-*.jpg`、`contact-sheets-index.txt`
- `promo/verify/README.md`（证据索引）、`promo/recordings/**`（本地制作素材，不提交）
