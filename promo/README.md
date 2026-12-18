# Live Subscriber 首发短片 · 交付与自检说明（Promo README）

> 版本口径：`live-subscriber 0.3.8-demo`（截至 2026-12-18，仓库 `github.com/Rndlab/live-subscriber`）
> 文档状态：**4a 收尾 + 4b 增补（通用小鱼 / 鱼塘友好 / 非官方注记）+ 9:16 竖版 cutdown 均已完成（2026-12-18）**。
> 性质：**内部交付与验收材料**。短片与封面**未实际发布到任何平台**；渠道、标题、简介与发布均由用户决定。本目录不包含任何已发布声明。团队角色收尾时点未执行 git commit/push；lead 随后于 2026-12-18 晚统一做**本地提交（未推送）**，证据见 [docs/handoff/README.md](../docs/handoff/README.md)。
> 配套文档：[storyboard.md](storyboard.md)（分镜、字幕总表、事实核对、验收记录）｜[checks/checklist-4b.md](checks/checklist-4b.md)（growth 清单 10 条逐项闭合）｜[verify/README.md](verify/README.md)（自检证据索引）｜[checks/](checks/)（机器可读结果）。

---

## 1. 交付清单（`promo/final/`，4 件，最终值）

| 交付物 | 文件 | 规格 | 字节数 | SHA-256（小写） |
|---|---|---|---|---|
| 16:9 成片（主交付，4b） | `final/live-subscriber-promo-16x9-1080p.mp4` | 1920×1080 / 30 fps / H.264 High yuv420p / **59.5 s** / AAC 59.5 s | 24,590,381 | `8d6f7aac3e3752492c6255a0ef83355ba5276894df05277f09d05fae0a683ed4` |
| 16:9 封面（4b） | `final/cover.png` | 1920×1080 PNG / rgb24 | 1,194,229 | `95d9d25f3d88429ba088d691d0ce28adb2efa0b4cff5b66ad8bad658af0d644e` |
| 9:16 竖版封面（4b） | `final/cover-9x16.png` | 1080×1920 PNG / rgb24 | 988,655 | `d7919608dd8a1608754f8e5561c742cddaf406deacc0209613f2aad9346fba6d` |
| 9:16 竖版 cutdown（**4b 新交付**） | `final/live-subscriber-promo-9x16-1080x1920.mp4` | 1080×1920 / 30 fps / H.264 High yuv420p / **36.0 s** / AAC 36.0 s | 11,158,423 | `826df6d1bca00f43ea3fa166ad4169c0b94c98b627ffe8b30fedd9a34b12ad38` |

**哈希历史（均不适用于当前 `final/`，仅存档）**：
- 交接原始哈希（`docs/handoff/2026-12-18-team-checkpoint.md`）：16:9 `f706a2ad…cf08`、`cover.png` `efa81870…1284`（1,149,746 B）、`cover-9x16.png` `4c6672fa…d089`（944,021 B）；当时无 9:16 成片。
- 4a 收尾重渲染后（`verify/baseline-4a/report.json` 记录，4a 验收对象）：16:9 `e65c6d35…8ccc`（23,858,726 B）、`cover.png` `929b9fd0…1b7f`（1,148,977 B）、`cover-9x16.png` `03bee117…4215`（942,775 B）。
- **4b 终版即上表**：16:9 与两版封面均在 4a 基础上重渲染（新增小鱼/注记/文案调整）；9:16 成片为 4b 全新交付。**4a 及更早哈希自 4b 起全部失效**；机器快照见 `checks/dafeiyu-4b.json` 的 `deliverables`。

- `final/` 只放最终交付物（上述 4 个文件）；帧序列、WAV、日志、构建工具等中间物在已 gitignore 的 `promo/out/`、`promo/.tools/`；开发期截图目录 `promo/verify/dev-4b/` 已在交付前清理（不随交付保留）。最终 `promo/final/`、`promo/checks/`、`promo/verify/`（含 4b/9x16/baseline-4a 抽帧与 contact sheet，约 63 MB）为证据/交付物，可随仓库提交，并已随 lead 的本地提交入库；未提交大体积中间物。
- 9:16 成片命名 `live-subscriber-promo-9x16-1080x1920.mp4`，与 16:9 `live-subscriber-promo-16x9-1080p.mp4` 同前缀；封面 `cover.png` / `cover-9x16.png` 沿用原名。

## 2. 16:9 成片规格与实测验收结果（4b 终版）

数据来源：`verify/4b/report.md`、`report.json`、`ffprobe.json`、`atoms.json`、`audio-*.log`（`node scripts/verify.mjs --video=final/live-subscriber-promo-16x9-1080p.mp4 --label=16x9-4b --out=verify/4b --covers=final/cover.png --times=<76 个时间点>` 生成；**overall_ok=true**）。

| 项 | 规格 / 实测 | 结论 |
|---|---|---|
| 容器 | MP4（`mov,mp4,m4a,3gp,3g2,mj2`，`major_brand=isom`），时长 59.5 s，大小 24,590,381 B，总码率 3,306,269 bps；元数据 title `Live Subscriber 0.3.8-demo · 产品介绍（原创示意动画）` / artist `Live Subscriber promo` / comment 含「非实际录屏、虚构演示数据、MIT」 | PASS |
| 视频流 | H.264（High，level 4.2）、`yuv420p`、1920×1080、`r_frame_rate=30/1`、`avg_frame_rate=30/1`、`nb_frames=1785`、`nb_read_frames=1785`、视频时长 59.5 s、视频码率 3,089,819 bps、色彩 `bt709/bt709/bt709/tv` | PASS |
| 音频流 | AAC LC、48,000 Hz、2 声道（stereo）、码率 207,927 bps、时长 59.5 s、`start_time=0.000000`、`nb_frames=2791` | PASS |
| 音画时长一致 | 容器 59.5 s；视频 59.5 s（1785 帧 ÷ 30 fps）；AAC 流 59.5 s；差 0.000 s | PASS |
| 全片解码 | `ffmpeg -v error -i final/…mp4 -f null -` → exit 0，stderr 0 B（`decode-full.log`） | PASS |
| faststart | atom 顺序 `ftyp@0+32 > moov@32+62786 > free@62818+8 > mdat@62826+24527555`（moov 在 mdat 之前） | PASS |
| 尾部 56.0–59.5 s 电平 | `volumedetect`：mean −16.9 dB / max −1.3 dB（`audio-volumedetect-tail.log`） | PASS（不静音、不削波） |
| 尾部 56.0–59.5 s 静音检测 | `silencedetect=-50dB:d=0.05`：仅 `silence_start=59.333` → `silence_end=59.5`（0.167 s）（`audio-silencedetect-tail.log`） | PASS（尾音自然收束，前 3.33 s 有声；脚本布尔 `tail_not_silent_at_minus50db_before_59_0=true`） |
| 整片静音检测 | `silencedetect=-50dB:d=0.15`：仅 `59.3334 → 59.52`（0.187 s），其余无 ≥0.15 s 静音（`audio-silencedetect-whole.log`） | PASS |
| 整片响度 | EBU R128：Integrated **−15.8 LUFS**，LRA 3.9 LU，True Peak −1.0 dBFS | PASS |
| 尾部 56.0–59.5 s 响度 | EBU R128：Integrated −14.5 LUFS，LRA 1.7 LU，True Peak −1.3 dBFS | PASS |
| 尾部 astats | Peak −1.265 dBFS，RMS −16.939 dBFS，DC offset 0.000160，采样数 168,000 | PASS |
| 关键帧抽取 | **76/76** 张（JPEG q=1，1920×1080；覆盖 0:00–0:04、0:04–0:09、0:27–0:38、0:45–0:53、0:53–1:00 与末帧 59.45，含 S1–S9 每个场景首/中/尾、字幕切换、状态变化、CTA 与 4b 新增区块） | PASS |

**音轨修复记录（4a 起沿用，未回退）**：更早版本尾段（约 56.9–59.5 s）因封装参数问题被提前截断/静音；4a 由 `scripts/render.mjs` 的封装参数修正（**不使用** `-frames:v` 限制视频帧数，改由 `-t 59.5` 约束输出长度，AAC 192 kbps / 48 kHz / stereo 完整封装），实测尾部 56.0–59.5 s 全程有声（仅最后 0.167 s 为自然渐弱收束），AAC 流时长 59.5 s 与容器一致。4b 未改音频脚本 `make-audio.mjs`，仅重渲染画面帧并重新封装（成片音频码率 207.9 kbps、尾部实测与 4a 同量级，见上表）；4a 的修复记录与证据保留在 `verify/baseline-4a/` 与 `storyboard.md` §4/§8。

> 9:16 竖版的规格、音频与抽帧实测见 §7；`verify/9x16/report.json` overall_ok=true。

## 3. 目检复核（实际看图，非仅依赖布局审计）

### 3.1 16:9 成片（4b）——contact sheet 5 张 + 关键原帧

- 证据：`verify/4b/frames/`（76 张 JPEG，1920×1080）与 `verify/4b/contact-sheet-1.jpg` … `contact-sheet-5.jpg`（5 张带时间码拼图，1978×1274，共 76 帧，索引 `contact-sheet-index.txt`）。
- 已实际用看图工具逐张目检 5 张 contact sheet，并以原尺寸关键帧放大复核：S1 钩子（1.40 / 2.00 / 3.45）、S2 揭示（6.20 / 7.90）、S5 加载与展开（26.90 / 27.60 / 28.30 / 28.90 / 31.20 / 34.60）、S6 无字幕对比（35.80 / 41.40）、S8 提醒与工具（48.70）、S9 边界（54.20）、CTA（56.60 / 57.50 / 58.50 / 59.45 末帧）与两版封面原图。
- 结论：
  - S1–S9 所有场景标题、小标、版本徽标 `0.3.8-demo`、顶部演示声明胶囊完整可见，无裁切、无溢出、无乱码、无重叠遮挡；底部烧录字幕与画面同时可见、单行不折行、不压关键 UI。
  - **4b 新增（加注记后）目检**：
    - S1：小鱼 + `独立开源 · 非官方 · 非联名` / `原创通用小鱼 · 未使用第三方角色美术` 位于左下脚注与字幕条之间（1.40s 起清晰可见，2.00/3.45 稳定），不压钩子标题、回放卡与字幕。
    - S2：第五枚暖金胶囊 `独立开源 · 非官方 · 非联名 | 未使用第三方角色美术` 在四枚事实胶囊下方独立成行，不压主标题、图标、四枚胶囊与三枚内容标签（6.20/7.90 清晰）。
    - S5：右上 `鱼塘友好 · 只读追更` / `不替你的鱼发言，只帮你补课。` / `只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注` + 带「日报」纸片的小鱼，在加载态（26.90/27.60）即出现并保持到展开态（28.30/28.90/31.20/34.60）；鱼块位于标题右侧留白，不压标题、顶部声明胶囊、四枚事实胶囊、摘要卡与字幕；展开态摘要/要点/时间戳完整。
    - S6：无字幕对比段画面、字幕、对比卡与高亮框与 4a 一致，无鱼、无新增文案、无遮挡。
    - 片尾 CTA（56.60/57.50/58.50/59.45）：五枚胶囊（第 5 枚 `独立开源 · 非官方 · 非联名` 暖金高亮）+ 两行脚注（`未使用第三方角色美术；` / `与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系`）+ 原声明行 + GitHub 仓库卡 + 字幕完整；末帧 59.45 保持稳定，无黑帧/花屏；文本无裁切/折行错位（16:9 脚注单行完整）。
  - 封面：`cover.png` 生成后实际打开原图目检（100% 与 50% 缩略）：左下小鱼贴纸（含「日报」纸片）+ 暖金 `鱼塘友好 · 只读追更` + 描边胶囊 `独立开源 · 非官方 · 非联名` + 两行素材/关系注记；主标题两行、副题、7 枚卖点胶囊、右侧日报卡、GitHub 行与右下声明均保留且无遮挡。`cover-9x16.png`：底部新增同款鱼贴纸 + 文案块，标题、五枚事实胶囊、日报卡、GitHub 行完整保留；注记占底部新增区域，不挤压既有内容。
- 局限：contact sheet 缩略仅用于结构/溢出复核，小字级校对以原尺寸帧与 `factcheck*.mjs` 可见文本采样为准；未做人耳听审，配乐仅按响度/峰值/波形/频谱核验（见 §8）。

### 3.2 9:16 成片（4b 新交付）——contact sheet 3 张 + 关键原帧

- 证据：`verify/9x16/frames/`（45 张 JPEG，1080×1920）与 `verify/9x16/contact-sheet-1.jpg` … `contact-sheet-3.jpg`（3 张带时间码拼图，1248×1410，共 45 帧，索引 `contact-sheet-index.txt`）；布局截图在 `verify/9x16/layout-frames/`（9 张 settled + 8 张 cut）。
- 已实际目检 3 张 contact sheet 与关键原帧（如 `f_04.03.jpg`、`f_31.75.jpg`）：0.00 首帧钩子标题完整；3.95/4.03 B2 揭示成形；7.60 B3 首帧标题已成形；B5 加载→摘要展开（17.00/17.55/17.90→18.90）、B5b（19.20/19.90/20.95/21.40）、B6（22.40/23.90/24.80/25.60/26.60）、B7（27.00/28.00/30.20）、B8 片尾（31.57/31.63/31.75/31.90→35.90）全部在安全区内无裁切、无溢出、无乱码；无字幕对比内容（B5b）同样无鱼、无新增注记；片尾 `独立开源 · 非官方 · 非联名` + 鱼塘友好块 + 素材/关系注记两行 + 字幕在 32.40 起完整稳定，末帧 35.90 完整。9:16 的鱼只出现在 B2（约 4.25s 起）与 B8（约 31.75s 起），B1/B3/B4/B5/B5b/B6/B7 无鱼。
- 局限同 §3.1；9:16 布局审计 `checks/portrait-layout.json` 0 issue、逐帧恰 1 主场景、鱼仅 B2/B8。

### 3.3 文案与事实扫描（4b 终版）

- `node scripts/factcheck.mjs`（16:9 最终模式 `final-4b`）：实际渲染 `src/index.html`，0.05 s 步长采样 1191 帧，收集**可见文本**、两版封面实际渲染文本、22 条字幕、README/storyboard（去行内代码）并做否定感知禁用/风险词扫描与必现事实检查 → `checks/factcheck.json` / `.md`：**ok=true；禁用/风险词命中 0；页面错误 0；必现 60 条全过；samples 1191**。新增必现：S1 身份注记/素材说明、S2 非官方胶囊、S5 鱼塘友好/主句/只读边界、CTA 主注记/脚注素材/脚注关系、封面副标/主注记/素材/关系声明、小鱼 `alt="原创通用小鱼"`；S6 区间不含 4b 文案；鱼出现轨迹 `1.10–4.10`（S1）、`5.60–8.55`（S2）、`26.40–35.00`（S5），各 1 只；1.10 前/8.65–26.30 间/35.10–59.50 间 0 只。
- `node scripts/factcheck-9x16.mjs`：实际渲染 `src/portrait.html`，0.05 s 采样 721 帧 → `checks/factcheck-9x16.json`：**ok=true；required 36 全过；forbidden 0；pageErrors 0**；鱼轨迹仅 `4.25–7.40`（B2）与 `31.75–36.00`（B8），各 1 只；B8 含完整主行 + 素材句 + 关系声明整句。
- 规则定义在 `scripts/factcheck-rules.mjs`（16:9 与 9:16 共用禁用词/否定豁免/必现文案）；禁用词覆盖：`大肥鱼官方/联名/合作/推荐/替代/清除/鱼灾/鱼害/大肥鱼插件/养鱼工具/官方合作/反鱼/清鱼/更安全/不会被封/平台允许/官方认可/鱼灾救星` 等；否定句 `非官方`/`非联名`/`无隶属、授权或联名关系` 白名单豁免。**治理背景未进入视频口播/字幕/封面**；`#大肥鱼`、@鱼相关账号、评论区接龙/打卡等号召均未出现。
- 事实口径以 `storyboard.md` §6 与 `docs/growth/video-brief.md` 为准：界面为原创示意、非真实录屏；UP 主「星野记录簿」、UID、粉丝数、摘要、统计与时长均为虚构演示数据；不出现真实账号、真实订阅、站外引流信息或 Cookie。4b 未改任何原有事实句、限制句与字幕 22 条。

### 3.4 封面重渲染说明（4a → 4b）

- **4a**：交接要求把 `checks/cover-layout.json` 的 `file` 字段由绝对路径改为相对路径（`src/cover.html` 等）并重跑 cover。`node scripts/cover.mjs` 重渲染两版封面，得到 4a 基线 `e65c…` / `929b…` / `03be…`；与交接旧 PNG 逐像素对比 mean abs diff 0.16/255、774/2,073,600 像素（0.037%）>32，均为字形抗锯齿微差（同源、同 Chrome 159.0.8154.59、同启动参数）；已重新目检。详见 `verify/baseline-4a/`。
- **4b**：`src/cover.html` + `src/cover.css` 新增 `#fishClub`（16:9）与 `#fishFoot`（9:16）两个浮层区块（鱼贴纸 + 标题 + 胶囊 + 注记），`scripts/cover.mjs` 的布局审计同步识别 `.fish-club` / `.fish-foot` 浮层与 `.fish-sticker` 图片，并输出 `fish` 框与 `fishImages` 计数。重渲染后 16:9 warnings=0 / fishImages=1 / fish 框 [64,797,182,868]；9:16 warnings=0 / fishImages=1 / fish 框 [60,1791,138,1839]。**4b 新封面哈希 `95d9…` / `d791…` 为当前值**；4a 早期封面不再保留于 `final/`，仅历史哈希见 §1。
- 定向调整记录：16:9 鱼塘注记曾出现「角色/项目」跨行拆字，给关系声明在「；」后加 `<br>` 固定为两行（`原创通用小鱼 · 未使用第三方角色美术；` / `与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系`）；9:16 鱼块下移并压缩间距以让出底部安全区，消除与 GitHub/声明行的重叠（`cover.mjs` 由 6 条 float-overlap 告警降到 0）。以上均重新目检。

## 4. 素材来源与许可

| 素材 | 来源 | 许可 / 说明 |
|---|---|---|
| `icon.svg`、`assets/icon-512.png`（小电视 + 订阅铃铛） | 本仓库（MIT，见 `LICENSE`） | 片头揭示与片尾 CTA 直接使用 `icon.svg` 矢量原件，未改色/未变形 |
| 背景、极光、卡片、界面示意、光标、文件卡、通知胶囊等图形 | `src/index.html` + `src/styles.css` + `src/promo.js`（16:9）／`src/portrait.html` + `portrait.css` + `portrait.js`（9:16）原创 HTML/CSS/JS 代码绘制 | 本项目原创；无第三方图片、无 AI 生成位图、无影视/录屏素材；无第三方角色美术/名称/Logo |
| 配乐（BGM） | `scripts/make-audio.mjs` 纯 Node 数学合成（正弦/三角波垫音、拨弦琶音、低音、轻鼓、噪声转场、钟声；无采样、无外部音频） | 本项目原创、免版权；AI 辅助编写合成代码；16:9 成片含 AAC 音轨；`out/audio.wav` 48 kHz/16-bit/stereo/59.5 s 为中间物（不提交）。9:16 配乐直接截取同一 WAV 0–36.0 s 并加淡入/淡出/静音收尾，无新增采样 |
| **原创通用小鱼**（4b 素材） | `src/generic-fish.svg`（手写 SVG，4,126 B（约 4.0 KiB；`verify-4b` 实测），含注释的源文件，viewBox 0 0 280 170） | **本项目原创 / 自制**：暖橙鱼身（#FFBE6C/#FF8E58…）+ 青绿鱼鳍（#7CF2D4/#25B6A0…）的扁平通用小鱼；圆点眼+腮红、无人类五官与发型、无服装、无鲸尾/鲸鱼娘等角色特征；不指向任何现有角色、名称或 Logo；素材名 `generic-fish-*`、alt `原创通用小鱼`，源文件与文档不含 `dafeiyu` 命名；**未使用任何第三方「大肥鱼」角色立绘/Q 版/Live2D/表情包/截图/同人图，也未模仿其可识别特征**；无外链、无位图、无脚本、无字体依赖，仅用 `#FFF` 白色描边与半透明高光 |
| 字体 | 本机 Windows 自带：Microsoft YaHei UI / Microsoft YaHei、Bahnschrift、Segoe UI、Consolas | 仅渲染时调用系统字体，不分发字体文件 |
| 界面文案 / 标签 | 以 `README.md`、`client.js` 词典与 0.3.8-demo 真实 UI 结构为依据重排的界面示意 | 仓库 MIT；非真实录屏，不冒充实际界面截图；演示数据均为虚构 |

**原创与关系声明（成片片尾、S1/S2/S5 注记、两版封面与本文档口径一致）**：

> 本片为独立开源演示内容：**独立开源 · 非官方 · 非联名**。本片不是「大肥鱼」官方内容，也不是联名或合作内容；**未使用第三方角色美术**；与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系。

- 片内通用小鱼（`原创通用小鱼`，素材名 `generic-fish-*`）是通用「鱼 / 鱼缸 / 摸鱼」意象的原创装饰，不代表任何第三方 IP，也不暗示任何联名或背书；该角色/项目名在片中**仅**出现在片尾/封面的否定关系声明里（`任何「大肥鱼」角色/项目无隶属、授权或联名关系`），作为语境词用于切割，不用于自称、标题或卖点。
- 4a 时点小鱼已绘制并预览（`verify/baseline-4a/fish-preview.png`）但尚未进片；**4b 已进入 16:9（S1/S2/S5 + 封面）、9:16（B2 注记胶囊、B8 鱼塘友好块 + 竖版封面）**，逐处位置见 §3、§6、§7 与 `checks/checklist-4b.md`。
- 素材来源：全部为本项目原创/自制代码与矢量绘制；无外部下载素材、无 AI 生成图片、无第三方角色美术。字体仅调用系统字体。

## 5. 工具链与重建命令（本机实测可复现）

### 5.1 环境与依赖

| 组件 | 位置 / 版本 | 说明 |
|---|---|---|
| Node.js | `D:\project\.tools\node-v22.20.0-win-x64\node.exe`（v22.20.0） | 每个新 shell 先 `$env:Path='D:\project\.tools\node-v22.20.0-win-x64;'+$env:Path`；不在全局 PATH |
| Chrome | `C:/Program Files/Google/Chrome/Application/chrome.exe`（本机 159.0.8154.59） | `scripts/tools.mjs` 的 `CHROME` 常量；headless 截帧；需 `--font-render-hinting=none --disable-lcd-text` 等稳定参数（脚本内已固定） |
| ffmpeg / ffprobe | `promo/.tools/bin/ffmpeg.exe` / `ffprobe.exe`（x64 便携版，`N-113568-gcd31eac999-20240208`，含 `avcodec-60.dll` 等配套 DLL，共 11 个文件） | `scripts/tools.mjs` 解析顺序：`FFMPEG_PATH`/`FFMPEG_BIN` 环境变量 → `promo/.tools/bin/` → `node_modules/ffmpeg-static` → npm installer 包。**本机全局 PATH 无 ffmpeg，不使用全局安装**。SHA-256 见 `checks/toolchain-sha256.txt`；来源为 ffmpeg 上游发布页的 win64 构建解压件（`.tools/dl/`） |
| puppeteer-core | `promo/.tools/node_modules/puppeteer-core`（26.3.0） | 仅本地渲染/自检用；已 gitignore，不进插件运行依赖、不改根 `package.json` / lock。**未随 `promo/` 提交**，新机器需按下文重装 |
| Python + Pillow | 本机随 DSH 运行时提供：`C:\Users\Administrator\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe`（Pillow 12.3.0） | 仅 `scripts/contact_sheet.py` 拼 contact sheet；若 `python` 不在 PATH 可直接用该路径 |
| 不可用的尝试（旧记录） | `@ffmpeg-installer/win32-x64`、`@ffprobe-installer/win32-x64`（报「不是此操作系统平台的有效应用程序」）；随后安装的 `ffmpeg-static`、`ffprobe-static` 在本机同样未产出可运行二进制 | 已保留为后备候选；本机实际可用的是 `.tools/bin/` 便携版。**不要假设 npm 安装的 ffmpeg 包可直接运行**；换机器需重新放置可执行的 ffmpeg/ffprobe 到 `.tools/bin/` 或设 `FFMPEG_PATH` |
| 其他 | `promo/.tools/package.json`（本机已装依赖记录）、`.tools/`、`out/` 均被根 `.gitignore` 忽略（L10–11）；`verify/`、`checks/`、`scripts/`、`src/` 与文档为交付物，已随 lead 统一本地提交入库（未推送） | 未改根配置、源码、`docs/**` |

**重建依赖（在新机器/清理 `.tools` 后）**：

```powershell
Set-Location D:\project\live-subscriber\promo
$env:Path='D:\project\.tools\node-v22.20.0-win-x64;'+$env:Path
# 1) puppeteer-core（只需库本身；使用系统 Chrome，不下载 Chromium）
npm --prefix .tools install puppeteer-core@26.3.0 --no-audit --no-fund --registry=https://registry.npmmirror.com
# 2) 便携版 ffmpeg/ffprobe（x64）解压/放置到 promo/.tools/bin/（ffmpeg.exe、ffprobe.exe 与配套 DLL）
#    本机当前副本与校验值见 .tools/bin/ 与 checks/toolchain-sha256.txt（.tools 已 gitignore，不入库）
# 3) 校验解析
node scripts/tools.mjs   # 或直接运行 verify：解析失败会给出查找路径
```

### 5.2 重建流程（均在 `promo/` 下执行）

```powershell
$env:Path='D:\project\.tools\node-v22.20.0-win-x64;'+$env:Path
Set-Location D:\project\live-subscriber\promo

# 0) 若改了字幕：node scripts/build-subtitles.mjs；4b 未改字幕（22 条）
# 1) 原创配乐：Node 数学合成 59.5 s / 48 kHz / 16-bit / stereo -> out/audio.wav（约 20–40 s）
node scripts/make-audio.mjs

# 2) 16:9：逐帧渲染 + 编码（4 个 Chrome worker，1785 帧 @30fps；jpeg 帧 -> out/frames，ffmpeg 编码 -> final/live-subscriber-promo-16x9-1080p.mp4）
#    无 out/audio.wav 时会编码无音轨版；有则封装 AAC 192k/48k/stereo，-t 59.5、+faststart
node scripts/render.mjs
#    仅重编码已有帧：node scripts/render.mjs --only-encode ｜ 断点续渲：--resume ｜ 单进程：--workers=1

# 3) 两版封面 + 布局审计（写 final/cover.png、final/cover-9x16.png、checks/cover-layout.json；file 相对路径）
node scripts/cover.mjs

# 4) 16:9 正式自检（哈希/尺寸、ffprobe、全片解码、faststart、尾部 56.0–59.5 s 电平/静音/响度/astats、76 张关键帧、波形/频谱）
node scripts/verify.mjs --video=final/live-subscriber-promo-16x9-1080p.mp4 --label=16x9-4b --out=verify/4b --covers=final/cover.png --times=0.60,1.40,2.00,2.80,3.45,3.70,6.20,7.90,9.20,10.40,11.90,13.00,14.80,15.60,17.00,17.80,18.90,19.90,21.60,22.40,23.90,24.80,26.40,26.90,27.60,28.30,28.90,29.50,30.60,31.20,32.60,33.40,34.60,35.80,36.90,38.40,40.80,41.40,42.60,43.30,44.60,45.80,46.80,47.90,48.70,49.50,50.80,51.80,53.20,54.20,55.20,55.70,56.00,56.60,57.40,57.50,58.50,59.00,59.45
#    注：verify 会把 --times 与脚本默认表取并集；4b 实际 76 帧的完整时间表见 verify/4b/report.json 的 frames[].t（0.10, 0.35, 0.60, 0.80, 1.40, 2.00, 2.60, 2.80, 3.00, 3.45, 4.10, 4.30, 4.90, 5.00, 6.00, 6.20, 7.00, 7.90, 8.50, 8.70, 9.20, 10.40, 11.90, 13.00, 14.80, 15.60, 17.00, 17.80, 18.90, 19.90, 21.60, 22.40, 23.90, 24.80, 26.40, 26.90, 27.00, 27.60, 28.30, 28.90, 29.50, 31.20, 32.60, 33.40, 34.60, 35.00, 35.80, 36.90, 38.40, 40.80, 41.40, 42.60, 43.30, 44.60, 45.80, 46.80, 47.90, 48.70, 49.50, 50.80, 51.80, 53.20, 54.20, 55.20, 55.70, 55.80, 56.00, 56.60, 57.00, 57.40, 57.50, 58.00, 58.50, 59.00, 59.35, 59.45）

# 5) 9:16 竖版：先截取/处理 36.0 s 音轨，再逐帧渲染 1080×1920@30fps 并封装 -> final/live-subscriber-promo-9x16-1080x1920.mp4
node scripts/make-audio-9x16.mjs          # out/audio.wav -> out/audio-9x16.wav（6,912,044 B，36.0 s）
node scripts/render-9x16.mjs              # -> out/frames-9x16/ + final/live-subscriber-promo-9x16-1080x1920.mp4

# 6) 9:16 布局/逐帧审计（9 场景、1080 帧、鱼数量、安全区、重叠/溢出）→ checks/portrait-layout.json / .md
node scripts/audit-9x16.mjs --shots=verify/9x16/layout-frames

# 7) 9:16 正式自检（同 16:9；尾部窗口 33–36 s；45 张关键帧）
node scripts/verify.mjs --video=final/live-subscriber-promo-9x16-1080x1920.mp4 --label=9x16 --out=verify/9x16 --covers=final/cover-9x16.png --tail-start=33 --tail-end=36.0 --times=0.00,0.30,0.60,1.00,2.00,3.00,3.95,4.03,4.20,5.00,6.20,7.60,7.70,8.20,9.20,10.40,11.90,12.60,13.00,14.40,15.60,17.00,17.55,17.90,18.90,19.20,19.90,20.95,21.40,22.40,23.90,24.80,25.60,26.60,27.00,28.00,30.20,31.57,31.63,31.75,31.90,32.40,33.40,34.60,35.90

# 8) 文案/口径扫描 → checks/factcheck.json/.md、checks/factcheck-9x16.json
node scripts/factcheck.mjs
node scripts/factcheck-9x16.mjs

# 9) contact sheet（Pillow；输出 <prefix>-1.jpg … 与 <prefix>-index.txt）
python scripts/contact_sheet.py verify/4b/frames verify/4b/contact-sheet --cols=4 --per-sheet=20 --thumb-h=300
python scripts/contact_sheet.py verify/9x16/frames verify/9x16/contact-sheet --cols=5 --per-sheet=15 --thumb-h=420

# 10) 4b 机器复核（素材来源/接线/布局/factcheck/verify/9:16/哈希/清单闭合）→ checks/dafeiyu-4b.json
node scripts/verify-4b.mjs
```

- 帧序列（`out/frames` ≈ 1785 张 JPEG、`out/frames-9x16` ≈ 1080 张、`out/preview`）为大体量中间物，位于已 gitignore 的 `promo/out/`，**不提交**；`final/` 只保留 4 个交付文件。
- `scripts/shot.mjs`（16:9 单帧预览）与 `scripts/verify.mjs` 的 `DEFAULT_TIMES` 仍可用；9:16 用 `--times` 显式传入。开发辅助脚本（`.tools/measure.mjs`、`.tools/dev-portrait.mjs` 等）在 gitignored 的 `.tools/`，不属交付工具链；`scripts/bench.mjs` 不参与交付重建。
- 常用环境变量：`FFMPEG_PATH` / `FFMPEG_BIN` 可覆盖 ffmpeg 路径。`scripts/render-9x16.mjs` 复用 `out/frames-9x16` 断点续渲（`--resume` 可选，按脚本参数为准）。

## 6. 通用鱼 / 鱼塘 / 摸鱼意象轻量增补（4b）——已实施

**状态：已完成并复验（10/10 采纳）**。依据 `docs/growth/dafeiyu-video-checklist.md`（含 §4 治理补注）+ `docs/growth/video-brief.md` §12；逐条落实表与实测值见 **[checks/checklist-4b.md](checks/checklist-4b.md)**。摘要：

- **原创小鱼**：`src/generic-fish.svg`（暖橙/青绿扁平通用鱼，原创自制，无第三方角色特征/名称/Logo）；出现于 16:9 的 S1 钩子（1.05→4.20s）、S2 揭示（5.55→8.66s）、S5 日报段（26.35→35.10s），以及两版封面、9:16 的 B2（注记胶囊）与 B8（鱼塘友好块）。**S6 无字幕对比段（34.98–42.04s；9:16 对应内容在 b5b）不加鱼、不加字**；9:16 的 B5 未加鱼塘块（取舍见 `checks/checklist-4b.md` §3 偏差 7）。
- **16:9 新增文案**（源见 `src/index.html` + `styles.css`，动画见 `promo.js`）：
  - S1：`独立开源 · 非官方 · 非联名` / `原创通用小鱼 · 未使用第三方角色美术`（左下鱼 + 两行注记，1.05–4.20s）。
  - S2：第五枚暖金胶囊 `独立开源 · 非官方 · 非联名 | 未使用第三方角色美术`（5.55–8.66s）。
  - S5（26.35–35.10s）：带「日报」纸片小鱼 + `鱼塘友好 · 只读追更` / `不替你的鱼发言，只帮你补课。` / `只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注`。
  - 片尾 CTA（55.65–59.50s）：`.cta-chips` 第 5 枚 `独立开源 · 非官方 · 非联名`（56.24→56.60s 入场）+ `#ctaLegal` 两行脚注 `未使用第三方角色美术；` / `与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系`（56.24→56.50s 入场，保持至末帧 59.45s）；原 4 枚胶囊、声明行、GitHub 卡、README/Issue 与字幕全部保留；**片尾无鱼图**。
- **两版封面**：新增小鱼贴纸（含「日报」纸片）+ `鱼塘友好 · 只读追更` + 胶囊 `独立开源 · 非官方 · 非联名` + 素材/关系注记两行（16:9 在左下鱼塘区块；9:16 在底部 GitHub 行下方）。主标题 / 0.3.8-demo / 开源 demo·MIT / 仅 DSH 内原位提醒等原卖点 / 日报卡 / GitHub 行 / 未发布 npm / 示意标注全部保留。
- **不变项实测**：全片仍 **59.5 s**（未延长一帧）；1920×1080 / 30 fps / H.264 yuv420p / AAC 59.5 s；旁白未重录（本就无旁白）、字幕 22 条未改、主分镜与主标题未改；S6 无改动、无鱼、无新增文案；不写渠道名/治理背景/效果承诺；无第三方角色美术/名称/Logo；新增文案禁用词 0 命中。
- **口径同步**：片内、封面、README、storyboard 用语一致；视频简介/置顶/FAQ 文本由 growth-ops 在 `docs/growth/copy-pack.md` §13.3 落盘（本角色不改 `docs/growth/**`）。
- **回退预案**（若 lead 判断出现 `官方/联名` 误认或 `蹭热点/反鱼` 为主反馈）：按 playbook §7.6，保 7/8/9/10 注记，撤第 1、3 条小鱼/鱼塘友好——隐藏/移除 `#fishS1`、`#s2Claim` 整块、`#fishS5` 整块、封面 `#fishClub`/`#fishFoot` 整块（保留 CTA 胶囊+脚注与封面注记），重渲染 16:9 + 两版封面；9:16 移除 B2/B8 两处小鱼与 B8 鱼塘友好主句/只读边界小字，保留 B2 的 `独立开源 · 非官方 · 非联名`+素材说明胶囊与 B8 的第 5 枚胶囊+关系脚注后重渲染；不重录旁白。详见 `checks/checklist-4b.md` §3。

## 7. 9:16 竖版 cutdown——已交付

**状态：已交付**（`final/live-subscriber-promo-9x16-1080x1920.mp4`，36.0 s；`verify/9x16/report.json` overall_ok=true；`checks/portrait-layout.json` 0 issue；`checks/factcheck-9x16.json` ok=true）。独立竖版入口：`src/portrait.html` + `src/portrait.css` + `src/portrait.js`；渲染 `scripts/render-9x16.mjs`；音轨 `scripts/make-audio-9x16.mjs`；审计/核对 `scripts/audit-9x16.mjs`、`scripts/factcheck-9x16.mjs`、`scripts/verify.mjs`。

| 项 | 实测（`verify/9x16/report.json`） | 结论 |
|---|---|---|
| 视频 | 1080×1920，30/1 fps，H.264 High L4.2 yuv420p，bt709/tv，1080 帧，36.0 s，2,266,215 bps，11,158,423 B，SHA-256 `826df6d1…ad38` | PASS |
| 音频 | AAC LC 48 kHz 立体声 204,636 bps，36.0 s（1689 帧）；整片 I −15.8 LUFS / LRA 4.0 / TP −1.0 dBFS；尾部 [33,36] mean −19.5 dB / max −3.4 dB；静音收尾 35.607→36.0（0.393 s，对应淡出至静音） | PASS |
| 解码 / 快启 | 全片 `-f null` exit 0、stderr 0；`ftyp@0+32 > moov@32+38993 > free@39025+8 > mdat@39033+11119390` | PASS |
| 抽帧 / 目检 | 45/45 张到 `verify/9x16/frames/`；contact sheet 3 张（1248×1410）逐张目检 + 关键原帧；无裁切/溢出/乱码/重叠 | PASS |
| 布局审计 | 9 场景 × 1080 帧：逐帧恰 1 主场景（badFrames=0、minRiseSum 2.551），issues 0；安全区 [48,1032]×[40,1896]；鱼仅 b2、b8 各 1 | PASS |
| 事实扫描 | `factcheck-9x16.json`：samples 721，required 36 全过，forbidden 0，pageErrors 0；fishTracks 4.25–7.40（b2，1 只）、31.75–36.00（b8，1 只） | PASS |

- **内容映射（9 场，硬切 + 场景内元素错峰淡入；不复制 16:9 的 9 场 59.5s）**：
  - `b1` 0.00–4.00 钩子：`你关注的 UP 主，又更新了——` + `关注的 UP 主，` / `直播回放越堆越多？` + 三张回放卡逐张进（无鱼、无 4b 新增；字幕烧录为底部短句）。
  - `b2` 4.00–7.40 揭示：Live Subscriber 图标 + 字标 + 三枚徽标 + `独立开源 · 非官方 · 非联名 | 未使用第三方角色美术` 暖金注记（含小鱼，约 4.25s 起入画、5.0s 起清晰可读）+ `原创示意动画 · 非实际录屏 · 演示数据`。
  - `b3` 7.40–11.80 一个入口：`一个输入框，UID / 用户名都能订阅` + 搜索/候选/订阅示意 + 三条规则（不出现真实账号）。
  - `b4` 11.80–15.80 追新：`点「立即追新」，回放合集也会检查` + 立即追新 / 回填最近 3 天 + 三行检查项。
  - `b5` 15.80–19.20 日报（加载）：`只用 B 站字幕 + DSH 默认模型` + 两枚事实胶囊（不做本地 ASR / 不下载、不保存视频或音频）+ 摘要加载态 + 要点。**无鱼**（9:16 精简取舍：鱼塘友好/只读边界统一放 B8）。
  - `b5b` 19.20–22.40 标题速览：`没字幕不硬编：只给「标题速览」` + 无字幕视频卡 + 只读「不做本地 ASR」。**无鱼、无 4b 注记**（对应 16:9 S6 红线）。
  - `b6` 22.40–27.00 留在 DSH 里：原位提醒 + 4 个对话工具名 + 只读边界 4 条（仅在 DSH 里提醒 / 点击胶囊立即停止 / 通知轮询不抓字幕、不调用模型 / 数据与 Cookie 留本机）。
  - `b7` 27.00–31.60 写在使用之前：`先看清边界：它还是一个 demo` 6 条边界卡（0.3.8-demo 开源 MIT、非 B 站官方、单账号、仅 B 站字幕、手动触发、模型额度/以原视频为准、仅 DSH 内提醒）。
  - `b8` 31.60–36.00 CTA：图标+字标+仓库卡 GitHub/README/Issue/0.3.8-demo + 4 枚原胶囊 + 第 5 枚 `独立开源 · 非官方 · 非联名` + 鱼塘友好块（小鱼 + `鱼塘友好 · 只读追更` / `不替你的鱼发言，只帮你补课。` / `只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注`）+ 两行注记（`未使用第三方角色美术；` / `与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系`）+ 声明。
  - 说明：9:16 为精简 cutdown，**未逐字复刻 16:9 的全部副文案与所有动画步骤**（如 S7 可带走的日报资产 Markdown/周月报、S3 的候选排序规则等较长内容压缩/合并），但保留所有必现事实（0.3.8-demo、未发布 npm、手动安装、非官方、只用 B 站字幕、不做本地 ASR、不下载音视频、模型额度/以原视频为准、只读边界）；文案逐项见 `checks/factcheck-9x16.json` 的 `required`、`src/portrait.html`（文案）与 `src/portrait.js`（时间轴/动画）。
- **实现要点**：竖版不是把 16:9 裁切，而是独立舞台（`#stage` 1080×1920）；每场 `.wrap` 在启动时按 `offsetHeight` 垂直居中（区域 168–1884，min top 226），保证顶部品牌条与底部进度条不被遮挡；场景**硬切**（无交叉淡入），切点后元素已预启动形成「切入即成形态」；`topbar` 品牌自 b2 起显示；每场景自带鱼/注记/事实块。全部动画由 `window.__seek(t)` 确定性驱动，逐帧截图无时间漂移。
- **限制**：配乐为原 16:9 原创程序化合成曲的 0–36.0 s 截取 + 0–0.25s 淡入 / 34.0–35.86s 淡出 / 35.9s 后静音（非重新编曲）；人耳未听审；9:16 与 16:9 文案不是逐字等价（见上），对外发布时二者应为同一套口径（均已过 factcheck）。
- 4a 时点记录的「未交付」与候选方案已作废；旧 `src/stage-vertical.css`/`index.html?vertical=1` 未采用，实际实现为 `src/portrait.*`。

## 8. 已知限制与未完成项

- **无旁白**：全片信息由画面大字、界面示意与底部烧录字幕承担；无 AI 配音、无真人配音。若后续需要口播，需按新时间轴重新对齐。
- **界面为示意**：S3–S8（16:9）与 b3–b7（9:16）为按 0.3.8-demo 真实 UI 文案/结构重排的原创示意，不是录屏；所有 UP 主、UID、粉丝数、时长、摘要、统计均为虚构演示数据；未使用任何真实账号、真实订阅或 Cookie，不做站外引流。
- **配乐为原创程序化合成**：仅以客观指标（整片 −15.8 LUFS、True Peak −1.0 dBFS、尾部电平/静音、波形与频谱图）核验，未经专业人耳听审；如听感不适可按 §5.2 重建无音轨版，或替换为项目自有版权 / 已获书面许可的音乐（需重新验收）。9:16 为同曲 36.0 s 截取 + 淡出。
- **封面与主片未做 HDR/广色域**：sRGB / bt709 / tv 常规 SDR 输出，面向常规平台转码；未做平台特定二次压制。
- **9:16 为 36.0 s 精简 cutdown**：与 16:9 的 59.5 s 完整版不是逐字/逐镜等价（详见 §7 内容映射）；9:16 已实测 1080×1920 / 30fps / H.264 yuv420p / AAC 36.0 s / 完整解码 / 布局 0 issue / 事实扫描通过，但**未做逐帧与原 16:9 的语义等价证明**，仅以 `factcheck-9x16.json` 必现项 + 目检为准。
- **`cover-layout.json` / `portrait-layout.json` 为自定义口径审计**：碰撞检测跳过大框套小框（父子盒已知）、允许 pill 与文字同行、鱼 img 可见框阈值按 2:1 横向素材设为宽≥80 高≥44 等（详见 `checks/checklist-4b.md` §4）；0 warning 仅代表该口径下未发现重叠/溢出，不替代人眼目检（已目检）与平台实际展示（未发布，无法验证平台裁切/压缩）。
- **`checks/factcheck.json` 的可见文本采样为 0.05 s 步长**：极短闪现（<0.05s）的文案理论上可能漏采；片内关键注记均持续 ≥2.8 s，且 `factcheck-9x16.json` 另以 721 采样复验。
- **只读交付**：本目录不发布任何内容；未发布到任何平台、未上传 npm/官方市场；团队角色未执行 git commit/push，lead 随后统一做本地提交（未推送）；未改 `docs/**`、根配置或源码。
- **9:16 未做的可选项**：未另制 9:16 独立配乐/旁白、未做平台字幕（SRT 仅沿用 16:9 的 22 条，9:16 为烧录短字幕，无独立 SRT）；未做 4K/60fps。
- **仍未发生的动作**：发布、上传、git push（本地提交已由 lead 完成，未推送）、社区互动/评论（按红线不执行）；任何外部发布均需用户逐项许可。

## 9. 自检证据索引

| 证据 | 路径 | 说明 |
|---|---|---|
| **4b 清单落实表** | `checks/checklist-4b.md` | growth 10 条逐项状态/位置/证据/偏差/回退预案；最终哈希表 |
| **4b 机器复核** | `checks/dafeiyu-4b.json` | `node scripts/verify-4b.mjs`：素材来源/接线/封面/事实/16:9/9:16/哈希/文档闭合，全部 PASS |
| 16:9 验收报告（4b） | `verify/4b/report.md`、`report.json`、`ffprobe.json`、`atoms.json` | 哈希/尺寸、ffprobe、通过项、音频实测、76 帧清单 |
| 16:9 解码/音频日志 | `verify/4b/decode-full.log`、`audio-{volumedetect-tail,silencedetect-whole,silencedetect-tail,ebur128-whole,ebur128-tail,astats-tail}.log`、`audio-tail-waveform.png`、`audio-tail-spectrum.png` | 4b 终版实测原始输出 |
| 16:9 关键帧与拼图 | `verify/4b/frames/f_*.jpg`（76）、`verify/4b/contact-sheet-1..5.jpg`、`contact-sheet-index.txt` | 已逐张实际目检（§3.1） |
| 16:9 文案事实扫描 | `checks/factcheck.json` / `.md` | final-4b：1191 采样、required 60、forbidden 0、pageErrors 0 |
| 9:16 验收报告 | `verify/9x16/report.md`、`report.json`、`ffprobe.json`、`atoms.json`、`decode-full.log`、`audio-*.log`、`audio-tail-waveform.png`、`audio-tail-spectrum.png` | 36.0 s 成片实测（§7） |
| 9:16 关键帧与拼图 | `verify/9x16/frames/f_*.jpg`（45）、`verify/9x16/contact-sheet-1..3.jpg`、`contact-sheet-index.txt`；`verify/9x16/layout-frames/`（9 settled + 8 cut） | 已逐张实际目检（§3.2） |
| 9:16 布局/逐帧审计 | `checks/portrait-layout.json` / `.md` | 9 场景、1080 帧、安全区、鱼、0 issue |
| 9:16 文案事实扫描 | `checks/factcheck-9x16.json` / `.md` | 721 采样、required 36、forbidden 0；fishTracks 4.25–7.40 / 31.75–36.00 |
| 封面布局审计 | `checks/cover-layout.json` | 两版封面文本/浮层/鱼框、warnings=0（`file` 相对路径） |
| 工具链哈希 | `checks/toolchain-sha256.txt` | `.tools/bin/` ffmpeg/ffprobe 及 DLL 的 SHA-256 |
| 4a 基线证据（保留） | `verify/baseline-4a/`（`report.json`、`report.md`、55 帧、4 张 contact sheet、音频波形/频谱、`fish-preview.png`）、`checks/factcheck-baseline-4a.json` / `.md` | 4a 时点数据（overall_ok=true）与 `e65c…`/`929b…`/`03be…` 哈希；仅历史，不适用于当前 `final/` |
| 证据总索引 | `verify/README.md` | 各证据目录用途、命令与结论 |
| 分镜与事实核对 | `storyboard.md` | 时间表、字幕总表、事实核对、素材许可、4a/4b 验收记录、9:16、遗留项 |

> 维护约定：任何重渲染/改文案后，必须重跑 `verify.mjs`（16:9 与 9:16 各一次）、`factcheck*.mjs`、`audit-9x16.mjs`、`cover.mjs`、`verify-4b.mjs`，重新计算 `final/` 哈希并同步本 README、`storyboard.md`、`checks/checklist-4b.md` 与 `verify/README.md`；旧哈希即失效，不保留为当前值。
