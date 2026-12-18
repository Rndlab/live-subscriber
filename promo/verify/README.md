# promo/verify · 证据索引（v3 终稿）

> 最后更新：2026-12-19 00:45（Asia/Shanghai）· video-finisher
> **当前有效交付 = v3-final-r2**：`final/live-subscriber-promo-16x9-1080p.mp4`，**14,779,952 B**，SHA-256 `D8B90F7333B0FCD69EF1BCB69291130E2AA68B09CA698F711885237E6B77C08B`，**49.600 s / 1488 帧**，1920×1080@30 H.264 High L4.2 yuv420p + AAC-LC 48 kHz stereo。
> 封面：`final/cover.png` 1,403,523 B / `1E3076EC18F3BA3A30BA38ED477119E77F2B92A0B375AF1671DA6D0EC3385A01`（1920×1080）；`final/cover-9x16.png` 1,374,601 B / `523855ED91D368C0B9BDE388A6BC77741C252E6D93EAB05892347EA631D582FC`（1080×1920）。
> **历史/失效**：v3 第一版（`B22D93C6…19C0`，49.0 s / 1470 帧 / 14,100,513 B，因 S5 字幕-可见性错配被取代）；4b（16:9 24,590,381 B `8d6f7aac…`；9:16 11,158,423 B `826df6d1…`）；4a 基线（`E65C6D35…`）。旧目录 `verify/4b/`、`verify/9x16/`、`verify/baseline-4a/` 仅作历史，不再对应当前交付。

## 当前有效：`verify/v3/final-16x9/`
由 `node scripts/verify.mjs --video=out/v3/v3-16x9-1080p.mp4 --out=verify/v3/final-16x9 --label=v3-16x9-final --covers=final/cover.png,final/cover-9x16.png --times=<85 点> --tail-start=46.0 --tail-end=49.6` 生成（exit 0，`overall_ok=true`）；`out/v3/v3-16x9-1080p.mp4` 与 `final/live-subscriber-promo-16x9-1080p.mp4` 字节相同（SHA 一致）。

| 文件 | 内容 |
|---|---|
| `report.json` / `report.md` | 机器报告：files（大小/SHA/图片尺寸）、probe（全量 ffprobe 摘要）、atoms（faststart）、checks、audio、frames |
| `ffprobe.json` | `ffprobe -count_frames -show_format -show_streams -of json` 原始输出 |
| `atoms.json` | 顶层 MP4 atom 偏移/大小（faststart 判定：`ftyp@0+32 > moov@32+52486 > free@52518+8 > mdat@52526+14727426`） |
| `decode-full.log` | 全片 `ffmpeg -v error -i … -f null -` 输出（0 字节 = exit 0 无错误） |
| `audio-volumedetect-tail.log` / `audio-silencedetect-whole.log` / `audio-silencedetect-tail.log` / `audio-ebur128-whole.log` / `audio-ebur128-tail.log` / `audio-astats-tail.log` | 音频实测日志（尾部窗口 46.0–49.6 s；整片静音/响度） |
| `audio-tail-waveform.png`（1600×360）/ `audio-tail-spectrum.png`（1600×480） | 尾部 46.0–49.6 s 波形/频谱 |
| `frames/f_XX.XX.jpg`（**85 张**，q=1） | 成片抽帧：0.60–49.40 s，覆盖 S1–S8、S4 候选/订阅、S5 过渡/平移/静止段、S6 周报、S7 金句、S8 CTA |
| `contact-sheet-1..6.jpg`（16/16/16/16/16/5，1978×1274） | 4 列带时间标签 contact sheet（`scripts/contact_sheet.py`） |
| `contact-sheets-index.txt` | 抽帧/分页索引（时间、分页） |

### 关键单帧（成片 ffmpeg 抽帧，非舞台预览）
- `frames/f_07.40.jpg`（S3 面板打开中）、`frames/f_09.40.jpg`（R0 12-17 日报 0/1/1，22:20）
- `frames/f_13.80.jpg` / `f_15.60.jpg`（R1 候选：infinite 灵感港 + 订阅按钮；简介/vx 行已遮、UID 行保留）
- `frames/f_16.50.jpg`（候选仍在、遮罩覆盖）、`f_18.00.jpg`（绿条+正在添加）、`f_19.80.jpg` / `f_20.40.jpg`（四卡含 infinite 灵感港）
- `frames/f_21.30.jpg`（正在追新并总结…）、`f_23.30.jpg`（「日报已生成。」+ 1/2/2，23:27）
- `frames/f_25.10.jpg`（折叠态、字幕尚为上一句）、`f_25.60.jpg` / `f_26.50.jpg`（展开态：摘要+要点；字幕「展开总结，摘要和要点一眼看清。」）、`f_27.40.jpg`（阅读平移后：收起总结+摘要+要点 1–4/5）
- `frames/f_28.70.jpg` / `f_29.50.jpg` / `f_30.20.jpg` / `f_31.80.jpg` / `f_32.40.jpg`（PageDown 稳定视图：摘要+5 要点+3 亮点 00:02/01:50/03:41；无模型行/字幕来源/原视频链接/导出按钮）
- `frames/f_33.00.jpg`（聚合区）、`f_34.60.jpg`（正在生成聚合…）、`f_36.00.jpg` / `f_38.40.jpg` / `f_40.80.jpg`（周报完整视图，仅 R6 原生帮助句残留）
- `frames/f_42.60.jpg` / `f_43.40.jpg`（S7 金句）、`f_45.20.jpg` / `f_47.60.jpg` / `f_48.40.jpg`（S8 CTA）、`f_49.40.jpg`（末尾淡出）

### 结论（r2）
- `overall_ok=true`；容器/流见 `report.md`：duration 49.600 s、size 14,779,952 B、1488 帧、30/1 fps、H.264 High L4.2 1920×1080 yuv420p bt709/tv、AAC LC 48 kHz stereo 206,126 bps / 2326 帧；faststart；解码 exit 0、stderr 0 字节。
- 音频：silencedetect(−50 dB/0.15 s) 整片仅 `49.3019→49.6`；尾部 46.0–49.6 mean −19.5 dB / max −5.5 dB；ebur128 整片 I −16.4 LUFS / LRA 2.6 / TP −1.1 dBFS；尾部 I −16.8 / LRA 0.9 / TP −5.5；astats 尾部 peak −5.500553 dB / RMS −19.491753 dB / DC −0.000141 / samples 172800。
- 人工目检：contact sheets 1–6 + 关键单帧 read_image（详见 `checks/v3-acceptance.md` §3）；lead 独立抽帧通过并接受 r2 为最终版。
- 事实/禁用词/必现词：`checks/factcheck-v3.md`（ok=true, failed=0, overlayForbidden=0, required 46/51 must 40 全过, absent 36/36, cover audit ok）；封面布局 `checks/cover-v3-layout.json`（issues=0 ×2）。

## 历史（仅存档，勿引用为当前交付）
- `verify/baseline-4a/`：旧 4a 59.5 s 动画片基线（`E65C6D35…`，已失效）。
- `verify/4b/`、`verify/9x16/`：旧 4b（59.5 s / 36.0 s；`8d6f7aac…` / `826df6d1…`）及旧竖版证据；旧 9:16 成片文件留档 `promo/out/archive-4b/`。旧 `verify/README.md` 已由本文件取代。
- `verify/v3/dev/`：仅 `art-preview.png`（立绘处理深底预览，非成片帧）；`verify/v3` 下无 raw 录制、无未遮昵称帧。
- 旧 4a/4b `checks/`（`checklist-4b.md`、`factcheck*.json|md`、`cover-layout.json`、`dafeiyu-4b.json`、`portrait-layout.*`、`factcheck-9x16.*`）为历史证据保留，不再作为 v3 验收依据。

## 备注
- `promo/recordings/**` 为本地制作素材（raw 含左侧私有会话/未遮昵称，**不提交 git、不对外**）；`promo/verify/v3/**` 只含成片抽帧/舞台/封面预览，无 raw 帧。
- 重新运行 `verify.mjs` 会覆盖 `verify/v3/final-16x9/`；改片后须重跑并重做 contact sheet，然后更新 `README.md`/`storyboard.md`/`checks/v3-acceptance.md` 的哈希与帧数。
- 相关：`promo/checks/v3-acceptance.md`（V1–V10 + 验收全记录）、`promo/README.md`、`promo/storyboard.md`、`promo/checks/factcheck-v3.md`、`promo/checks/cover-v3-layout.json`。
