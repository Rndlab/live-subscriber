# 自检证据索引（`promo/verify/`）

> 本目录保存验收证据（报告、日志、抽帧、contact sheet、音频可视化），均由 `promo/scripts/` 下的脚本真实生成，可重跑复现。
> 成片与封面的**当前哈希、规格、目检结论与限制**见 [../README.md](../README.md)；分镜、事实核对与过时引用清理见 [../storyboard.md](../storyboard.md)；机器可读结果在 [../checks/](../checks/)；4b 清单逐项落实见 [../checks/checklist-4b.md](../checks/checklist-4b.md)。
> 目录约定：`baseline-4a/` = 4a 收尾基线（**历史**，哈希已自 4b 起失效，仅作回归对照）；`4b/` = 16:9 增补重渲染后的最终验收；`9x16/` = 9:16 竖版 cutdown 最终验收。开发期截图目录 `dev-4b/` 已清理（非交付）。

## 当前有效结论（4b 最终态）

| 交付 | 规格（实测） | 大小 / SHA-256 | 验收报告 | 结果 |
|---|---|---|---|---|
| `final/live-subscriber-promo-16x9-1080p.mp4` | 1920×1080 / 30 fps / 1785 帧 / 59.5 s / H.264 High L4.2 yuv420p / AAC-LC 48 kHz stereo 207.9 kbps 59.5 s | 24,590,381 B / `8d6f7aac3e3752492c6255a0ef83355ba5276894df05277f09d05fae0a683ed4` | `4b/report.json`、`4b/report.md` | overall_ok=true；76/76 帧；解码 exit 0；faststart；尾部有声；−15.8 LUFS / TP −1.0 dBFS |
| `final/cover.png` | 1920×1080 PNG | 1,194,229 B / `95d9d25f3d88429ba088d691d0ce28adb2efa0b4cff5b66ad8bad658af0d644e` | `../checks/cover-layout.json` | warnings 0；fishImages 1 |
| `final/cover-9x16.png` | 1080×1920 PNG | 988,655 B / `d7919608dd8a1608754f8e5561c742cddaf406deacc0209613f2aad9346fba6d` | `../checks/cover-layout.json` | warnings 0；fishImages 1 |
| `final/live-subscriber-promo-9x16-1080x1920.mp4` | 1080×1920 / 30 fps / 1080 帧 / 36.0 s / H.264 High L4.2 yuv420p / AAC-LC 48 kHz stereo 204.6 kbps 36.0 s | 11,158,423 B / `826df6d1bca00f43ea3fa166ad4169c0b94c98b627ffe8b30fedd9a34b12ad38` | `9x16/report.json`、`9x16/report.md` | overall_ok=true；45/45 帧；解码 exit 0；faststart；尾部有声（max −3.4 dB）；−15.8 LUFS / TP −1.0 dBFS |

> 4b 重渲染后 16:9 为 **76 帧 + 5 张 contact sheet**（不是 4a 的 55 帧/4 张）；9:16 为 **45 帧 + 3 张 contact sheet + 17 张布局截图**。三份报告均已实际目检。

## 4b（16:9 增补重渲染 · 最终）

生成命令（在 `promo/` 下；`node` 来自 `D:\project\.tools\node-v22.20.0-win-x64`，`python` 需带 Pillow 的 DSH 运行时环境，详见 README §5）：

```powershell
node scripts/render.mjs --audio=out/audio.wav              # 1785 帧 → final/live-subscriber-promo-16x9-1080p.mp4
node scripts/verify.mjs --out=verify/4b --label=16x9-final-4b --video=final/live-subscriber-promo-16x9-1080p.mp4 --covers=final/cover.png
python scripts/contact_sheet.py verify/4b/frames verify/4b/contact-sheet --cols=4 --per-sheet=16 --thumb-h=270
node scripts/factcheck.mjs                                 # → checks/factcheck.*（final-4b）
```

| 证据 | 说明 |
|---|---|
| `4b/report.md`、`4b/report.json` | 16:9 最终验收：交付文件哈希/尺寸、ffprobe、PASS/FAIL 逐项、尾部音频实测、76 个抽帧时间点 |
| `4b/ffprobe.json`、`4b/atoms.json` | 原始 ffprobe JSON；MP4 atom 表（faststart：`ftyp@0+32 > moov@32+62786 > free@62818+8 > mdat@62826+24527555`） |
| `4b/decode-full.log` | 全片解码 `ffmpeg -v error -i <mp4> -f null -`：exit 0，stderr 0 字节 |
| `4b/audio-volumedetect-tail.log` | 尾部 56.0–59.5 s：mean −16.9 dB / max −1.3 dB |
| `4b/audio-silencedetect-whole.log` | 整片 `-50 dB:d=0.15`：仅 59.3334→59.52（0.187 s 自然收束） |
| `4b/audio-silencedetect-tail.log` | 尾部 `-50 dB:d=0.05`：仅 59.333→59.5（0.167 s） |
| `4b/audio-ebur128-whole.log`、`audio-ebur128-tail.log` | 整片 I −15.8 LUFS / LRA 3.9 / TP −1.0 dBFS；尾部 I −14.5 / LRA 1.7 / TP −1.3 dBFS |
| `4b/audio-astats-tail.log` | 尾部 Peak −1.265 dBFS、RMS −16.939 dBFS、DC 0.000160、采样数 168,000 |
| `4b/audio-tail-waveform.png`、`audio-tail-spectrum.png` | 尾部 56.0–59.5 s 波形/频谱（尾部非静音的可视证据） |
| `4b/frames/f_*.jpg`（76 张） | 默认抽帧表 63 点 + 4b 增补关键点（S1 鱼注记 1.4/2.0/2.6/2.8/3.0/3.45、S2 第五胶囊 5.0/6.0/6.2/7.0/7.9/8.5、S5 鱼塘块 26.4/26.9/27.0/27.6/28.3/28.9/29.5/31.2/32.6/33.4/34.6、CTA 56.0/56.6/57.0/57.4/57.5/58.0/58.5/59.0/59.35/59.45 等），1920×1080，JPEG q=1 |
| `4b/contact-sheet-1.jpg` … `contact-sheet-5.jpg` | 5 张带时间码拼图（16+16+16+16+12 帧）；4b 已逐张目检 |
| `4b/contact-sheet-index.txt` | 每张 sheet 的时间点清单 |
| `../checks/factcheck.json`、`factcheck.md` | 16:9 终版可见文本事实扫描（`mode=final-4b`）：1,191 采样、required 60 全过、forbidden 0、pageErrors 0、fishTracks = 1.10–4.10 / 5.60–8.55 / 26.40–35.00（各 1 只）；S6 区间无鱼 |
| `../checks/cover-layout.json` | 两版封面布局/浮层审计（16:9 与 9:16 均 warnings 0、fishImages 1）+ 目检截图元数据 |
| `../checks/dafeiyu-4b.json` | `scripts/verify-4b.mjs` 扩展校验结果（素材、接线、S6 未动、9:16、封面尺寸、文档闭合、哈希等） |
| `../checks/toolchain-sha256.txt` | 实际使用的 node/ffmpeg/ffprobe/Chrome/puppeteer 版本与工具链哈希 |
| `../checks/checklist-4b.md` | 清单 10 条逐项落实/证据/偏差/回退预案 |

### 16:9 目检摘要（4b）

- `verify/4b/contact-sheet-1..5.jpg` 全部实际查看：S1 钩子（鱼注记 1.40 s 起入画、2.00/2.80/3.45 完整，0.60/0.80 无鱼属入场前）、S2（6.20/7.90 第五胶囊完整、不换行不压主标题/徽标）、S3–S4（未改动，无回归）、S5（26.90 鱼块+加载态、27.60/28.30 加载、28.90/29.50/30.80/31.20 摘要展开、32.60/33.40/34.60 高亮，鱼块与标题/胶囊/面板/字幕无碰撞，摘要正文三行、要点两列、亮点两枚完整）、S6（35.80–41.40 无鱼、无改文案、双卡完整）、S7（42.60/43.30/44.60/45.80/46.80 完整）、S8（47.90–51.80 完整）、S9a（54.20 六卡完整无鱼）、CTA（56.60/57.50/58.50/59.45 五胶囊+两行脚注完整，末帧无裁切）。
- 原帧放大复核：`4b/frames/f_02.00.jpg`（S1 鱼+注记）、`f_06.20.jpg`（S2）、`f_31.20.jpg`（S5 摘要）、`f_48.70.jpg`（S8）、`f_54.20.jpg`（边界）、`f_59.45.jpg`（CTA 末帧）等。
- 封面：`final/cover.png` 与 `final/cover-9x16.png` 在 4b 重渲染后均已 100% 实际查看（文字无截断/重叠、鱼+注记与主视觉协调）；`checks/cover-layout.json` 记录每版布局盒、鱼元素 `fish` 与 `warnings=[]`（16:9 鱼框 [64,797,182,868]；9:16 鱼框 [60,1791,138,1839]）。16:9 封面脚注曾因「角色/项目」被折成「角色/项｜目」而微调 `<br>` 后重渲染（终版 `95d9d25f…`），已再次目检。

### 4a 历史基线 → 4b 变化的性质

- 4a 基线：16:9 23,858,726 B / `e65c6d35…`（与 handoff 原始 `f706a2ad…` 不同，4a 交接时已说明）；`cover.png` 1,148,977 B / `929b9fd0…`；`cover-9x16.png` 942,775 B / `03bee117…`；当时**无 9:16 成片**。
- 4b 重渲染后：16:9 24,590,381 B / `8d6f7aac…`（新增 S1/S2/S5/CTA 四组元素，时长仍 59.5 s）；两版封面 + 鱼塘注记（`95d9d25f…` / `d7919608…`）；新增 9:16 成片。**4a 及交接旧哈希全部失效**，仅保留在 `baseline-4a/` 与 README/storyboard 历史段落中作对照。

## 9x16（竖版 cutdown · 最终）

生成命令（在 `promo/` 下）：

```powershell
node scripts/make-audio-9x16.mjs                                   # out/audio.wav → out/audio-9x16.wav（36.0 s，淡入 0.25 s / 淡出 34.0–35.86 s）
node scripts/audit-9x16.mjs                                        # → checks/portrait-layout.json/.md + out/audit-9x16/
node scripts/render-9x16.mjs --audio=out/audio-9x16.wav            # 1080 帧 → final/live-subscriber-promo-9x16-1080x1920.mp4
node scripts/verify.mjs --out=verify/9x16 --label=9x16-4b --video=final/live-subscriber-promo-9x16-1080x1920.mp4 --covers=final/cover-9x16.png
python scripts/contact_sheet.py verify/9x16/frames verify/9x16/contact-sheet --cols=5 --per-sheet=15 --thumb-h=380
node scripts/factcheck-9x16.mjs                                    # → checks/factcheck-9x16.*
```

| 证据 | 说明 |
|---|---|
| `9x16/report.md`、`9x16/report.json` | 9:16 最终验收：overall_ok=true；视频 1080×1920 / 30 fps / 1080 帧 / 36.0 s / 2,266,215 bps；音频 AAC-LC 48 kHz stereo 204,636 bps、36.0 s、1689 帧；尾部 [33,36] mean −19.5 dB / max −3.4 dB；静音收尾 35.607→36.0（0.393 s）；整片 I −15.8 LUFS / LRA 4.0 / TP −1.0 dBFS；45/45 帧 |
| `9x16/ffprobe.json`、`9x16/atoms.json` | 原始 ffprobe JSON；faststart：`ftyp@0+32 > moov@32+38993 > free@39025+8 > mdat@39033+11119390` |
| `9x16/decode-full.log` | 全片解码 exit 0，stderr 0 字节 |
| `9x16/audio-volumedetect-tail.log`、`audio-silencedetect-whole/tail.log`、`audio-ebur128-whole/tail.log`、`audio-astats-tail.log` | 尾部电平/静音/响度/统计原始日志：astats 尾部 Peak −3.352 dBFS、RMS −19.491 dBFS、DC −0.000039、采样数 144,000 |
| `9x16/audio-tail-waveform.png`、`audio-tail-spectrum.png` | 尾部 [33,36] s 波形/频谱（36 s 截取 + 自然淡出，尾部非静音） |
| `9x16/frames/f_*.jpg`（45 张） | 竖版 9 场关键帧（b1 0.1–3.95；b2 4.03/4.2/5.0/6.2/7.0；b3 7.6/7.7/8.2/9.2/10.4；b4 11.9/12.6/13.0/14.4/15.6；b5 17.0/17.55/17.9/18.9；b5b 19.2/19.9/20.95/21.4；b6 22.4/23.9/24.8/25.6/26.6；b7 27.0/28.0/30.2；b8 31.57/31.63/31.75/31.9/32.4/33.4/34.6/35.9），1080×1920 |
| `9x16/contact-sheet-1.jpg` … `contact-sheet-3.jpg` | 3 张带时间码拼图（5 列 × 3 行，共 45 帧，1248×1410）；已逐张目检 |
| `9x16/contact-sheet-index.txt` | 每张 sheet 的时间点清单 |
| `9x16/layout-frames/*.png`（17 张） | `audit-9x16.mjs` 的布局审计截图：各场景代表性时刻（b1 2.4 / b2 6.2 / b3 10.4 / b4 14.4 / b5 18.2 / b5 21.4 / b6 25.6 / b8 34.6 等，见 `../checks/portrait-layout.md`）；用于人工复核竖版重排 |
| `../checks/portrait-layout.json`、`portrait-layout.md` | 逐帧（1080 帧）布局/入场/切换审计：9 场景、issues 0、badFrames 0、minRiseSum 2.551（切点后内容已成形，无空窗/无叠映）、鱼元素仅 b2 与 b8 各 1 只 |
| `../checks/factcheck-9x16.json`、`factcheck-9x16.md` | 9:16 可见文本事实扫描（`mode=9x16-cutdown-4b`）：721 采样、required 36 全过、forbidden 0、pageErrors 0、fishTracks 4.25–7.40 与 31.75–36.00；B8 含 `独立开源 · 非官方 · 非联名`、两行关系注记与只读边界 |

### 9:16 目检摘要

- 三张 contact sheet 全部实际查看：b1 钩子（标题/三卡/统计胶囊，无鱼）、b2 揭示（4.03 s 切入即成形的强开场，5.0 s 起鱼+注记胶囊完整、7.0 s 仍完整）、b3 入口（7.60 s 切入即显示标题+输入框，无空窗）、b4 追新（12.60 切入即三行已检查 + 要点，15.60 完整）、b5 日报（17.55 加载态、18.90 摘要展开；**无鱼**，鱼塘友好/只读边界统一放 b8）、b5b 标题速览（19.90/20.95 完整、无鱼）、b6 留在 DSH（23.90/24.80/25.60 完整）、b7 边界（28.00/30.20 六卡完整、无鱼）、b8 CTA（31.57 切入即显示仓库卡与四胶囊；31.75 鱼塘块淡入；31.90 起全部完整；32.40–35.90 稳定保持到末帧，两行注记完整无裁切）。
- 原帧放大复核：`9x16/frames/f_04.03.jpg`（b2 首帧，标题已亮）、`f_31.75.jpg`（CTA 鱼塘块淡入阶段）、`f_35.90.jpg` 等；开发期还逐张查看了 `verify/dev-4b/tr/` 切点测试图与 `p/` 预览（已按非交付清理）。
- 结论：9:16 为**独立重排的 36.0 s 硬切 cutdown**（非 16:9 裁切、非逐字复刻）；在 1080×1920 竖屏安全区内，无裁切/叠字/溢出；小鱼与「鱼塘友好」**只在 b2（注记胶囊）与 b8（鱼塘友好块 + 只读边界 + 关系脚注）**，b1/b3/b4/b5/b5b/b6/b7 均无鱼；无字幕对比内容（b5b）与边界段（b7）未加任何 4b 注记。

## baseline-4a（4a 收尾基线 · 历史，2026-12-18）

生成命令（在 `promo/` 下）：

```powershell
$env:Path='D:\project\.tools\node-v22.20.0-win-x64;'+$env:Path
node scripts/verify.mjs --out=verify/baseline-4a --label=16x9-baseline-4a
python scripts/contact_sheet.py verify/baseline-4a/frames verify/baseline-4a/contact-sheet --cols=4 --per-sheet=16 --thumb-h=270
```

| 证据 | 说明 |
|---|---|
| `baseline-4a/report.md`、`baseline-4a/report.json` | 4a 时点人读/机读验收（`label=16x9-baseline-4a`，`overall_ok=true`）；当时成片 `e65c6d35…` 23,858,726 B、封面 `929b9fd0…`/`03bee117…`；**均已失效** |
| `baseline-4a/ffprobe.json`、`atoms.json`、`decode-full.log` | 原始 ffprobe / atom 表（faststart）/ 全片解码日志 |
| `baseline-4a/audio-*.log`、`audio-tail-waveform.png`、`audio-tail-spectrum.png` | 尾部 56.0–59.5 s：mean −16.9 dB / max −1.2 dB；静音仅 59.333→59.5（0.167 s）；整片 −15.8 LUFS / TP −1 dBFS；尾部 −14.5 LUFS / TP −1.2 dBFS；波形/频谱 |
| `baseline-4a/frames/f_*.jpg`（55 张报告帧；目录实际 56 个文件，另 1 张为 4a 辅助帧） | 默认抽帧表 55 个时间点，1920×1080 |
| `baseline-4a/contact-sheet-1..4.jpg` | 4 张带时间码拼图（16+16+16+8 帧），4a 已实际查看 |
| `baseline-4a/contact-sheets-index.txt` | 时间点清单 |
| `baseline-4a/fish-preview.png` | 原创通用小鱼多尺寸/贴纸/注记版式开发预览（4a 素材评估用，非成片帧） |
| `../checks/factcheck-baseline-4a.json/.md` | 4a 基线事实扫描（保留作对照；4b 终版见 `factcheck.json`） |

### 4a 结论摘要（历史）

- `overall_ok=true`：主片 1920×1080 / 30 fps / 1785 帧 / 59.5 s；容器、视频、AAC 时长一致 59.5 s；全片解码 exit 0；faststart 通过。
- 尾部 56.0–59.5 s 有声（mean −16.9 dB / max −1.2 dB），仅最后 0.167 s 自然收束；整片 −15.8 LUFS、TP −1 dBFS。
- 主片 23,858,726 B / SHA-256 `e65c6d35e78a39af3ec56e0f25183b850ea6189db91fb128ee6dec26daa68ccc`（4a 时点；4b 重渲染后失效）。
- 封面：4a 规范路径后重渲染为 `929b9fd0…` / `03bee117…`（旧 handoff 哈希 `EFA81870…` / `4C6672FA…` 失效）；已重新目检。
- 目检：55 帧 + 4 张 contact sheet 实际查看，S1–S9 无裁切/溢出/重叠/乱码，字幕与安全区正常。
- 4a 时点**不存在** 9:16 成片；4a 的竖版评估记录（需另建舞台，当时未交付）已被 4b 的 `9x16/` 实际交付取代（见 storyboard §9/§11）。

## 其他轮次与开发中间物

- `1`–`9`（4a 之前）：无独立验收目录；早期素材/预览位于 gitignored 的 `promo/out/` 或 `.tools/`，不属于交付证据。
- `verify/dev-4b/`：4b 开发期预览/切点测试截图（`p/`、`tr/`、`fish-preview` 等），已清理，不随交付保留；其结论已由 `9x16/layout-frames/`、`9x16/frames/`、`4b/frames/` 与 `checks/` 覆盖。
- `out/`、`promo/.tools/`、`node_modules/`：gitignored 中间物与工具（不提交、不交付）；`out/audio.wav`、`out/audio-9x16.wav` 为音频中间物（可重建，哈希记录在 `checks/dafeiyu-4b.json` 的 `outputs`）。
