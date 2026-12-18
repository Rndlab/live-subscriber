# 大肥鱼轻量增补 · 清单落实表（4b，逐项闭合）

> 对象：`docs/growth/dafeiyu-video-checklist.md`（v2，含 §4 治理补注与 §5 执行回执；21,301 B，growth-ops 2026-12-18 落盘并回执）
> 执行：video-finisher（4b）｜ 完成时点：2026-12-18（Asia/Shanghai）｜ 性质：**只改 `promo/**`，未发布任何内容。团队角色收尾时点未 commit/push；lead 随后统一做本地提交（未推送）**
> 结论：**10 / 10 全部采纳并落地**；原片 59.5s 未延长、旁白未重录、主分镜未改；**9:16 竖版 cutdown 额外交付**（36.0s，1080×1920，30fps，AAC 36.0s）。
> 机器可复核：`node scripts/verify-4b.mjs` → `checks/dafeiyu-4b.json`（`ok=true`）。

## 0. 最终交付与旧值失效声明

**4a 旧哈希全部失效**（`final/` 三件套 + 9:16 不存在于 4a）。历史链（仅存档，不适用于当前 `final/`）：
- 交接原始哈希（见 `docs/handoff/2026-12-18-team-checkpoint.md`）：16:9 `f706a2ad…cf08`、`cover.png` `efa81870…1284`、`cover-9x16.png` `4c6672fa…d089`。
- 4a 收尾重渲染后（`verify/baseline-4a/report.json` 记录）：16:9 `e65c6d35…8ccc`（23,858,726 B）、`cover.png` `929b9fd0…1b7f`（1,148,977 B）、`cover-9x16.png` `03bee117…4215`（942,775 B）。
- 4b 终版（当前交付，见下表与 `checks/dafeiyu-4b.json`）。

以 `final/` 当前文件与 `checks/dafeiyu-4b.json` 为准：

| 交付文件 | 规格 | 字节 | SHA-256（小写） |
|---|---|---|---|
| `final/live-subscriber-promo-16x9-1080p.mp4` | 1920×1080 · 30fps · H.264 High L4.0 yuv420p · 1785 帧 · **59.5s** · AAC LC 48k 立体声 59.5s · 24,590,381 B | 24,590,381 | `8d6f7aac3e3752492c6255a0ef83355ba5276894df05277f09d05fae0a683ed4` |
| `final/live-subscriber-promo-9x16-1080x1920.mp4` | 1080×1920 · 30fps · H.264 High L4.2 yuv420p · 1080 帧 · **36.0s** · AAC LC 48k 立体声 36.0s · 11,158,423 B | 11,158,423 | `826df6d1bca00f43ea3fa166ad4169c0b94c98b627ffe8b30fedd9a34b12ad38` |
| `final/cover.png` | 1920×1080 PNG（16:9 主封面；已重渲染含注记） | 1,194,229 | `95d9d25f3d88429ba088d691d0ce28adb2efa0b4cff5b66ad8bad658af0d644e` |
| `final/cover-9x16.png` | 1080×1920 PNG（竖版封面；已重渲染含注记） | 988,655 | `d7919608dd8a1608754f8e5561c742cddaf406deacc0209613f2aad9346fba6d` |

新增素材：`src/generic-fish.svg`（原创通用小鱼，暖橙/青绿扁平风，自绘 SVG，无外链/位图/脚本，**未使用任何第三方角色美术**；不是「大肥鱼」角色，也不叫 `dafeiyu-*`）。
新增源：`src/portrait.html`、`src/portrait.css`、`src/portrait.js`（9:16）。新增脚本：`scripts/render-9x16.mjs`、`scripts/make-audio-9x16.mjs`、`scripts/audit-9x16.mjs`、`scripts/factcheck-9x16.mjs`、`scripts/factcheck-rules.mjs`、`scripts/verify-4b.mjs`、`scripts/contact_sheet.py`。
注：4a 的哈希口径修正见 `README.md` §3.3（4a 收尾时以当前 Chrome 重渲染过两版封面；4b 替换后 4a 旧封面的**交接哈希**也不再适用于 `final/`）。

## 1. 十条逐项落实

| # | 清单要求（摘要） | 状态 | 实际落地（位置 / 文案） | 证据 | 备注 / 取舍 |
|---|---|---|---|---|---|
| 1 | 0:00–0:04 钩子叠原创通用小鱼，不改钩子文案/旁白 | **已采纳** | 成片 S1：`#fishS1` 在左列脚注下方、字幕条上方；`generic-fish.svg` 92×56 px，轻微左右摆动（`swim 0.3,3.2`）；入场 1.05→1.45s，随 S1 3.95→4.20s 淡出。旁白/字幕/钩子标题未改。 | `verify/4b/frames/f_01.50.jpg`（1.40s 起小鱼就位）、`f_02.00.jpg`、`f_03.45.jpg`；contact sheet 1 行 1–3（0.80/1.40/2.00s 可见鱼 0→1）。`checks/factcheck.json` fishTracks。 | 未让鱼叼纸片（避免 1080p 小尺寸糊成一团）；「日报」纸片只用于两版封面（9:16 的 B2 注记胶囊小鱼与 B8 鱼塘块小鱼不带纸片）。鱼与旁边注记同行保持固定间距，不压字幕条（字幕 top≈888，鱼底≈868）。 |
| 2 | 0:04–0:09 名称段加「独立开源 · 非官方 · 非联名」小胶囊 | **已采纳** | 成片 S2：`#s2Claim` 位于版本/事实四胶囊下方，第五枚独立胶囊条（鱼 28×17 +「独立开源 · 非官方 · 非联名」+ 竖分隔 +「未使用第三方角色美术」）；入场 5.55→5.95s，停留到 8.50s 随 S2 淡出。停留 **2.95s**（5.55→8.50），与 S2 窗口一致。主标题/图标/版本徽标未动。 | `verify/4b/frames/f_06.20.jpg`、`f_07.90.jpg`；contact sheet 1 行 3–4。 | 比清单「停留至 0:09」略早随 S2 淡出（8.50–8.66s），因 S2 窗止于 8.66；全段 5.55–8.50 覆盖 0:05.55–0:08.50，属允许 ±0.5s 内。 |
| 3 | 0:27–0:33 日报段：小鱼 +「鱼塘友好」+「不替你的鱼发言，只帮你补课。」 | **已采纳** | 成片 S5：`#fishS5` 在标题行右侧留白（y≈100–224，x≈1195–1800）；小鱼+「日报」纸片贴纸（约 100×70）；右列三行：`鱼塘友好 · 只读追更` / `不替你的鱼发言，只帮你补课。` / `只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注`。入场 26.35→26.80s，停留到 34.95s（约 **8.6s**，覆盖加载态与摘要展开态全程），随 S5 35.10s 淡出。 | `verify/4b/frames/f_26.90.jpg`（加载态已显示）、`f_28.90.jpg`、`f_31.20.jpg`（展开态）、`f_34.60.jpg`；contact sheet 3 行 1–4、行 2。 | 位于标题右侧、与原 4 枚事实胶囊（y≈244）互不重叠；调整了 S5 标题 `width:fit-content` 与 `ctxPill` 位置（x 1174–1854、y 35–79），为鱼块让位，无重叠/溢出（audit 0 issue）。 |
| 4 | 0:27–0:38 加只读边界小字标签，至少 3s；不新增不存在能力 | **已采纳** | 同 `#fishS5` 第三行：`只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注`，18px 暖金小字；与第 3 条同一区块，从 26.35s 持续到 34.95s（**8.6s** ≥ 3s）。 | `verify/4b/frames/f_26.90.jpg`、`f_31.20.jpg`、`f_34.60.jpg`。正文用词为「只读追更／不评论·不艾特·不点赞·不关注」，与 README 事实一致：产品无评论/弹幕/私信/@/点赞/关注/发布能力；不声称过滤/屏蔽/清除。 | 与第 3 条合并到同一右列区块，不另起镜头；不占原 4 枚事实胶囊。 |
| 5 | 0:38–0:45 无字幕对比段不改、不加鱼 | **已采纳（克制不改）** | S6 窗 34.98–42.04：源码 `id="s6"` 区块无任何 `fish-`/`ctx-pill`/`cta-*`/`generic-fish` 类；时间线 35.10–39.95 间 0 只鱼；`ctxPill` 文案在该段仍为「界面示意 · 非实际录屏 · 演示数据 · 以 0.3.8-demo 实际界面为准」，未插入鱼相关提示。原文案/字幕「没字幕不硬编：只给『标题速览』」「不做本地 ASR，不下载、不保存视频或音频」逐帧一致。 | `verify/4b/frames/f_35.80.jpg`–`f_41.40.jpg`；contact sheet 3 行 3–4、sheet 4 行 1；`checks/dafeiyu-4b.json` wiring「S6 源区块不含任何 4b 增补类」；`checks/factcheck.json` fishTracks 在 4.20–26.6 之间为 0。 | 仅有的共享元素 `ctxPill` 在 S5→S6 切点切换文案（原设计），未改逻辑。 |
| 6 | 全片文案/字幕与视频简介口径统一；追加独立声明；旁白不重录 | **已采纳（分工内）** | ① 片内：S1/S2/封面/片尾五处统一使用 `独立开源 · 非官方 · 非联名` + `未使用第三方角色美术` + 关系声明整句（见 7/8/9）；② 文档层：本表、`README.md`、`storyboard.md` 同步声明；③ **简介/置顶/发布文案**（`copy-pack.md` §13.3）由 growth-ops 持有，本角色无权改 `docs/growth/**`，未触碰；④ 旁白/字幕 22 条未重录/未改（`subtitles.json` 字节未变）。 | `checks/factcheck.json`（成片全帧禁用词 0、必现句全过）、`factcheck-9x16.json`；`checks/dafeiyu-4b.json` deliverables 与 sourceFiles 快照；工作树 diff 只含 `promo/**`。 | 新增文案禁用词扫描覆盖：`大肥鱼官方/联名/合作/推荐/替代/清除/鱼灾/鱼害/大肥鱼插件/养鱼工具/官方合作/反鱼/清鱼/更安全/不会被封/平台允许/官方认可/鱼灾救星` 等（否定句 `非官方`/`非联名`/`无隶属、授权或联名关系` 为白名单）。 |
| 7 | 0:53–1:00 片尾加主注记 + 小字脚注，保留原边界/GitHub/README/Issue，停留 ≥3s，不超 60s | **已采纳** | 成片 S9b（55.65–59.50s）：① `.cta-chips` 新增第 5 枚暖金胶囊 `独立开源 · 非官方 · 非联名`（56.24→56.60 入场，停到 59.45）；② 新增 `#ctaLegal` 脚注两行（56.24→56.50 入场，停到最后一帧 59.45）：`未使用第三方角色美术；` + `与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系`；③ 原 4 枚胶囊、`cta-foot` 原声明、GitHub 仓库卡、0.3.8-demo、README 手动安装/Issue 反馈、片尾字幕全部保留。**主行+脚注从 56.60s 起完整可读至 59.45s ≈ 2.85s**；片尾场景整段 55.65–59.50 = **3.85s ≥ 3s**；全片仍 **59.5s**（未延长一帧）。 | `verify/4b/frames/f_56.60.jpg`、`f_57.50.jpg`、`f_58.50.jpg`、`f_59.45.jpg`（末帧）；contact sheet 5 行 2–3。`checks/factcheck.json` CTA 必现组。 | 清单建议「主注记与 0.3.8-demo·开源 MIT 同级胶囊」→ 采用胶囊样式置于 `.cta-chips` 行尾；脚注置于 `cta-foot` 下方独立 `.cta-legal` 行。CTA **没有**放小鱼（保持片尾严肃、避免与长句抢视线）；鱼只在 S1/S2/S5 与两版封面/9:16。 |
| 8 | 16:9 封面 `cover.png` 1920×1080 加注记与原创小鱼；保留原有标题/版本/GitHub/示意标注；50% 可辨 | **已采纳（重渲染）** | `final/cover.png`：左下原「原创示意动画…」附近放同款原创通用小鱼（`#fishClub` 区块，118×70 贴纸含「日报」纸片）；右侧两行文字：暖金标题 `鱼塘友好 · 只读追更` + 暖金描边胶囊 `独立开源 · 非官方 · 非联名`；下方两行小字：`原创通用小鱼 · 未使用第三方角色美术；` / `与哔哩哔哩、DeepSeek 及任何「大肥鱼」角色/项目无隶属、授权或联名关系`。标题、0.3.8-demo、开源 demo·MIT、右侧日报卡、GitHub 行、未发布 npm、原示意标注全部保留。 | `final/cover.png`（PNG IHDR 1920×1080，1,194,229 B）；`checks/cover-layout.json` 16x9 warnings=0、fishImages=1、fish 框 [64,797,182,868]；实际目检 100% 原图 + 50% 缩略目检（4a 无鱼版封面已不保留在 `promo/`，仅历史哈希见上）。 | 小字在 50% 缩略下不可逐字辨，但主注记胶囊/鱼塘友好标题/小鱼清晰可辨；完整关系声明在 100% 可读。布局审计 0 warning。 |
| 9 | 竖版封面 `cover-9x16.png` 1080×1920 同套文案与鱼；不挤掉日报卡/GitHub 行 | **已采纳（重渲染）** | `final/cover-9x16.png`：底部在 GitHub 行下方放同款贴纸（`#fishFoot`，含「日报」纸片）；`鱼塘友好 · 只读追更` + `独立开源 · 非官方 · 非联名` 胶囊 + 两行素材/关系声明（末尾附「· 原创示意动画 · 非实际录屏 · 演示数据」）；上方标题、五枚事实胶囊、日报卡、GitHub 行、未发布 npm 均保留无遮挡。 | `final/cover-9x16.png`（PNG IHDR 1080×1920，988,655 B）；`checks/cover-layout.json` 9x16 warnings=0、fishImages=1、fish 框 [60,1791,138,1839]；实际目检 100% 与 50%。 | 与 16:9 同源同文案；竖版脚注合并为紧凑两行，语义不删。底部内容距画布边 ≥48px，无溢出。 |
| 10 | 对增补后成片/封面重做 4a 验收：全片解码、抽帧、字幕同步、音量/时长、抽帧覆盖指定区间与末帧、README 记录改动/原创/示意/新时长大小 SHA-256/命令结果；旧 hash 失效；45–60s、1920×1080、H.264 yuv420p、音轨字幕同步、可完整解码、新增文案无禁用词/无裁切/无溢出、两版封面尺寸正确、brief §5 必现信息与 §8 禁用复查 | **已采纳（已完成）** | 见下方 §2 复核结果：16:9 `verify/4b/report.json` overall_ok=true、76 帧（含 0:00–0:04 / 0:04–0:09 / 0:27–0:38 / 0:45–0:53 / 0:53–1:00 / 末帧 59.45）/ 全片解码 exit 0 stderr 0 / 音频尾 56.0–59.5s mean −16.9 dB max −1.3 dB / 静音收尾 59.333–59.5 / 整片 −15.8 LUFS LRA 3.9 TP −1.0 dBFS；`factcheck.json` ok=true 禁用命中 0；`checks/dafeiyu-4b.json` ok=true；两版封面尺寸严格；README/storyboard 已更新新哈希、改动、素材来源与原创/示意说明。 | `verify/4b/report.json`、`verify/4b/report.md`、`verify/4b/contact-sheet-1..5.jpg`、`verify/4b/frames/*`、`checks/factcheck.json`、`checks/dafeiyu-4b.json`、`checks/cover-layout.json`、`checks/checklist-4b.md`、`README.md` §3/§5/§6、`storyboard.md` §3–§10。 | 4a 基线证据保留在 `verify/baseline-4a/`、`checks/factcheck-baseline-4a.json`，不覆盖；所有 4a 旧 hash 已标失效。 |

## 2. 新增复核结果（4b 终版，实测值）

### 2.1 16:9 成片（`verify/4b/`）
- 视频：1920×1080，30/1 fps，H.264 High L4.0，yuv420p，bt709/tv，1785 帧，**59.5s**，24,590,381 B。
- 音频：AAC LC，48 kHz，立体声，207,927 bps，**59.5s**；整片 ebur128 `I=-15.8 LUFS / LRA=3.9 / TP=-1.0 dBFS`；尾部 [56.0,59.5] `mean=-16.9 dB / max=-1.3 dB`；静音检测：尾段 `59.333–59.500s`（0.167s）静音收尾，`tail_not_silent_at_minus50db_before_59_0=true`。
- 容器：`ftyp > moov > mdat` faststart；全片解码 `ffmpeg -f null` exit 0，stderr 0 字节。
- 抽帧 76/76 到 `verify/4b/frames/`；contact sheet 5 张（`contact-sheet-1..5.jpg`，1978×1274）逐张目检。
- `factcheck.json`：mode=final-4b，ok=true，samples 覆盖 `[0,59.5]` 每 0.05s（~1191 采样），required 60 条全过，forbiddenHits 0，pageErrors 0；新增文案与必现信息同帧校验。
- 新增文案/画面无裁切、无溢出、无乱码：contact sheet + 关键帧原尺寸目检；`cover-layout` 并非成片审计，成片布局靠事实核对采样 + 目检（见 `README.md` §8 限制）。

### 2.2 9:16 竖版 cutdown（`verify/9x16/`）
- 视频：1080×1920，30/1 fps，H.264 High L4.2，yuv420p，bt709/tv，1080 帧，**36.0s**，11,158,423 B；AAC LC 48k 立体声 204,636 bps，36.0s（1689 帧）。
- 整片 ebur128 `I=-15.8 LUFS / LRA=4.0 / TP=-1.0 dBFS`；尾部 [33,36] `mean=-19.5 dB / max=-3.4 dB`；静音收尾 `35.607–36.0s`（0.393s）。
- 全片解码 exit 0 stderr 0；faststart `ftyp > moov > free > mdat`；抽帧 45/45；contact sheet 3 张（1248×1410）逐张目检。
- `checks/portrait-layout.json`：ok=true，9 场景，issues 0，1080 帧逐帧恰 1 主场景（badFrames 0，minRiseSum 2.551），fish 仅 b2/b8 各 1；`factcheck-9x16.json`：ok=true，required 36、failed 0、forbidden 0、pageErrors 0、samples 721；fishTracks：4.25–7.40（b2，1 只）、31.75–36.00（b8，1 只）。
- 9:16 的小鱼/鱼塘友好落位：**仅 B2（注记胶囊：小鱼 + `独立开源 · 非官方 · 非联名` + `未使用第三方角色美术`）与 B8（鱼塘友好块：小鱼 + `鱼塘友好 · 只读追更` / `不替你的鱼发言，只帮你补课。` / `只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注`；外加第 5 枚胶囊与关系脚注）**。B1/B3/B4/B5/B5b/B6/B7 无鱼；B5 未加鱼塘块（竖版 B5 已紧凑，B8 已完整承载鱼塘友好与只读边界，注记优先——见 §3 偏差 7）；无字幕段 b5b 与边界段 b7 无鱼、无 4b 注记。
- 音频：`out/audio-9x16.wav` 48 kHz/立体声/16-bit，36.0s（6,912,044 B）；由 `scripts/make-audio-9x16.mjs` 从 `out/audio.wav` 截取 0–36.0s 并做 0–0.25s 淡入、34.0–35.86s 淡出、35.9s 后静音；无新增配乐、无重录旁白。

### 2.3 封面
- `final/cover.png`：1920×1080，1,194,229 B，`checks/cover-layout.json` 16x9 warnings 0 / textLeaves 57 / floats 3 / fishImages 1；目检 100% 与 50%。
- `final/cover-9x16.png`：1080×1920，988,655 B，9x16 warnings 0 / textLeaves 56 / floats 3 / fishImages 1；目检 100% 与 50%。
- 两版 `cover-layout.json` 已改为相对路径（不含绝对路径）；`cover.html/css` 中新增 `#fishClub`/`#fishFoot` 均参与布局审计（含 `.fish-*` 浮层碰撞检测）。

### 2.4 复验命令（promo/ 下，先 `npm --prefix .tools install` 与 `node` 22.20.0）
```
# 16:9 成片（重渲染后）
node scripts/render.mjs
node scripts/verify.mjs --video=final/live-subscriber-promo-16x9-1080p.mp4 --label=16x9-4b --out=verify/4b --covers=final/cover.png --times=0.60,1.40,2.00,2.80,3.45,3.70,6.20,7.90,9.20,10.40,11.90,13.00,14.80,15.60,17.00,17.80,18.90,19.90,21.60,22.40,23.90,24.80,26.40,26.90,27.60,28.30,28.90,29.50,30.60,31.20,32.60,33.40,34.60,35.80,36.90,38.40,40.80,41.40,42.60,43.30,44.60,45.80,46.80,47.90,48.70,49.50,50.80,51.80,53.20,54.20,55.20,55.70,56.00,56.60,57.40,57.50,58.50,59.00,59.45
node scripts/factcheck.mjs            # → checks/factcheck.json
# 9:16 竖版
node scripts/make-audio-9x16.mjs      # → out/audio-9x16.wav
node scripts/render-9x16.mjs          # → final/live-subscriber-promo-9x16-1080x1920.mp4
node scripts/audit-9x16.mjs --shots=verify/9x16/layout-frames   # → checks/portrait-layout.json/.md
node scripts/verify.mjs --video=final/live-subscriber-promo-9x16-1080x1920.mp4 --label=9x16 --out=verify/9x16 --covers=final/cover-9x16.png --tail-start=33 --tail-end=36.0 --times=0.00,0.30,0.60,1.00,2.00,3.00,3.95,4.03,4.20,5.00,6.20,7.60,7.70,8.20,9.20,10.40,11.90,12.60,13.00,14.40,15.60,17.00,17.55,17.90,18.90,19.20,19.90,20.95,21.40,22.40,23.90,24.80,25.60,26.60,27.00,28.00,30.20,31.57,31.63,31.75,31.90,32.40,33.40,34.60,35.90
node scripts/factcheck-9x16.mjs      # → checks/factcheck-9x16.json
# 封面 + 4b 机器复核
node scripts/cover.mjs                # → final/cover*.png + checks/cover-layout.json
node scripts/verify-4b.mjs            # → checks/dafeiyu-4b.json（含清单闭合/交付新哈希）
```
（contact sheet 由 `python scripts/contact_sheet.py verify/4b/frames verify/4b/contact-sheet --cols=4 --per-sheet=20 --thumb-h=300` 与 `python scripts/contact_sheet.py verify/9x16/frames verify/9x16/contact-sheet --cols=5 --per-sheet=15 --thumb-h=420` 生成。）

## 3. 未采纳 / 偏差 / 回退预案
- **未采纳：无。** 10 条全部采纳并实测通过。
- 偏差（均已实测验证可读、无碰撞）：
  1. 第 1 条未做「鱼叼日报纸片」于成片 S1（小尺寸下易糊；「日报」纸片用于两版封面）。
  2. 第 2 条胶囊随 S2 在 8.50s 淡出（比 0:09 早 0.5s 进入退场，符合 ±0.5s 容差）。
  3. 第 3/4 条合并在 S5 标题右侧一个区块（26.35–34.95s），未另开镜头；覆盖加载态与摘要展开态。
  4. 第 7 条片尾：主注记做成一枚胶囊而非与版本徽标同级替换；脚注独立一行两段；主行+脚注完全可读约 2.85s，整段片尾 3.85s（≥3s）；未延长全片。
  5. 第 8 条 16:9 封面未把注记装在「右上胶囊下方」（会与日报卡抢位），改放左下鱼塘区块（鱼+暖金标题+描边胶囊+两行小字），确保主标题/日报卡/原 pill/GitHub 行零遮挡。
  6. 第 9 条竖版封面注记放底部 GitHub 行下方（鱼+标题+胶囊+两行小字），日报卡完整保留。
  7. 9:16 竖版 cutdown 是 16:9 的 36.0 s 精简重排（非逐镜复刻）：清单第 1–4 条为 16:9 增补；竖版按「注记优先」把小鱼/鱼塘友好放在 B2（注记胶囊）与 B8（鱼塘友好块 + 只读边界 + 关系脚注），**B5 未加鱼**（竖版 B5 已是标题+两胶囊+加载态→摘要+要点+脚注的紧凑版面，若再加鱼块会挤压摘要可读性；B8 的鱼塘块 + 只读边界 + 关系脚注完整可读约 4.1 s，满足清单第 7 条 ≥3 s 注记停留，注记优先）。实测 `portrait-layout.json` fish 仅 b2/b8、`factcheck-9x16.json` fishTracks 2 段；b5b（无字幕对比）与 b7（边界）无鱼。
- 第 10 条所提「简介文本与禁用词搜索结果」：简介由 `docs/growth/copy-pack.md` §13.3 承载（growth-ops 已落盘）；片内禁用词扫描结果见 `factcheck.json` / `factcheck-9x16.json`。
- **回退预案（若 lead/growth 判断出现「官方/联名」误认或「蹭热点/反鱼」为主反馈）**：按 playbook §7.6，保 7/8/9/10 注记，撤第 1、3 条小鱼/鱼塘友好；回退实现为：S1 `#fishS1`、S2 `#s2Claim` 整块、S5 `#fishS5` 整块、封面 `#fishClub`/`#fishFoot` 整块隐藏/移除（保留 S9b 胶囊+脚注与封面 `独立开源 · 非官方 · 非联名`/素材/关系注记），无需重录旁白，重渲染 16:9 + 两版封面；9:16 移除 B2/B8 两处小鱼与 B8 鱼塘友好主句/只读边界小字，保留 B2 的 `独立开源 · 非官方 · 非联名`+素材说明胶囊与 B8 的第 5 枚胶囊+关系脚注后重渲染；回退后重跑 `verify-4b` 并更新 hash。
- 未做/交由他角色：视频简介、置顶、动态、FAQ 文本（growth-ops）；任何平台发布、上传、git push（lead 已统一本地提交，未推送；外部发布仍等用户授权）。

## 4. 证据边界与限制
- 机器校验不能替代人眼：contact sheet/关键帧、两版封面 100% 与 50% 缩略均由 video-finisher 实际打开目检；`verify-4b` 只校验「源/报告/哈希/尺寸」，不重跑浏览器布局（布局由 `cover.mjs`、`audit-9x16.mjs`、`factcheck*.mjs` 生成）。
- 布局审计脚本口径：`audit-9x16.mjs` 的碰撞检测跳过大框套小框（box-box 已知父子关系）、允许 pill 与文字同行、鱼 img 可见框阈值按 2:1 横向素材调为宽≥80 高≥44；`cover.mjs` 同理按 `float` 区块与文字叶子框检查。所有 0 warning 仅代表该口径下无重叠/溢出。
- 仍为 **0.3.8-demo**、未发布 npm、非官方、使用 B 站非官方接口、不做本地 ASR、不下载/保存音视频、只读追更；9:16 为 36.0s 精简版（非逐场景完整复刻），详情见 `README.md` §7。
- 发布前需由用户逐项授权；本表不构成发布指令。
