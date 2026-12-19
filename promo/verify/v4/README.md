# verify/v4 · 自检证据说明（v4.1 终稿）

> 本目录为 `final/live-subscriber-promo-16x9-1080p.mp4` **v4.1**（44.3 s / 1329 帧）的重算证据；v4 初稿（41.9 s）证据已被本次运行覆盖，旧数字仅存于 `checks/v4-acceptance.md` §6 与 README §11 历史。

## 目录

```
verify/v4/
├─ README.md                    （本文件）
└─ final-16x9/
   ├─ report.json               （机器可读：checks.overall_ok / video / audio / frames / files）
   ├─ report.md                 （可读版，含本次 --times 列表与命令）
   ├─ ffprobe.json              （ffprobe -count_frames 全量 JSON）
   ├─ atoms.json                （MP4 顶层 atom 偏移，faststart 判定）
   ├─ logs/                     （verify / decode / ebur128 / volumedetect / silencedetect / astats 原始日志）
   ├─ frames/                   （103 张 JPG：f_XX.XX.jpg，按本次 --times 抽取）
   ├─ contact-sheet-1..7.jpg    （16/16/16/16/16/16/7 格，由 frames 生成）
   ├─ recheck-v41-0-10s.jpg     （16 帧：0.3–10.3 s，直接抽自 final 本体，用于首两屏复检）
   ├─ recheck-v41/              （上述 16 帧原图）
   ├─ audio-tail-waveform.png   （41.3–44.3 s 波形图）
   └─ audio-tail-spectrum.png   （41.3–44.3 s 频谱图）
```

## 运行命令（cwd=promo）

```
node scripts/verify.mjs --video=final/live-subscriber-promo-16x9-1080p.mp4 --out=verify/v4/final-16x9 --label=v4.1-16x9-final --covers=final/cover.png,final/cover-9x16.png --times=<103 个时间点，见 report.md> --tail-start=41.3 --tail-end=44.3
python scripts/contact_sheet.py verify/v4/final-16x9/frames verify/v4/final-16x9/contact-sheet --cols=4 --per-sheet=16 --thumb-h=270
```

- 运行前已清空 `frames/`、旧 `contact-sheet-*.jpg`、旧 `recheck*`；`report.*` 与日志由 verify 重写（exit 0，`overall_ok=true`）。
- `recheck-v41-0-10s.jpg` 由 `ffmpeg -ss <t> -i final/... -frames:v 1` 直接抽自 final 本体（0.3/0.5/0.8/1.6/2.4/2.8/3.2/3.6/4.6/5.6/6.0/6.4/7.6/9.6/10.0/10.3），非从 `out/` 母版或旧 recheck 复用。

## 本次关键结果（完整值见 report.json / report.md）

| 项 | 结果 |
|---|---|
| 被检文件 | `final/live-subscriber-promo-16x9-1080p.mp4` · 17,131,511 B · SHA-256 `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643` |
| probe | h264 High L4.2 · 1920×1080 · yuv420p · 30/1 fps · 1329 帧 · 44.3 s · 2,877,745 bps · bt709 / tv；AAC-LC 48 kHz stereo · 2078 帧 · 44.3 s · 207,370 bps；容器 3,093,726 bps |
| faststart | `ftyp@0+32 > moov@32+47082 > free@47114+8 > mdat@47122+17084389` |
| decode | exit 0，stderr 0 字节 |
| EBU 整片 | I −16.8 LUFS / LRA 6.2 LU / TP −1.0 dBFS |
| 尾部 41.3–44.3 s | mean −19.0 dB / max −2.8 dB；astats peak −2.785150 dB / RMS −19.043037 dB / DC −0.000078 / 144000 samples；EBU tail I −16.4 / LRA 20 / TP −2.8 dBFS |
| silence（−50 dB） | 全片 44.001 → 44.309（0.308 s）；尾部 44.001 → 44.3（0.299 s） |
| 抽帧 | 103 请求 / 103 抽出；contact-sheet-1..7（16/16/16/16/16/16/7） |
| 总体 | `checks.overall_ok = true` |

## 说明与限制

- `verify.mjs` 中 `audio.tail_not_silent_at_minus50db_before_59_0` 是历史字段名（沿用自 9:16 检查项）；v4 系列 `audio.ok` 依据 `flow_aac_duration`、`flow_audio_matches_container`、`ebur128`、`astats` 等，本次 `audio.ok=true`。
- 报告里的 `ffmpeg` 日志来自 `promo/.tools/bin/ffmpeg.exe`；`decode-full.log` 的 `stderr` 为空。
- 本目录只含成片/封面抽帧与日志，**不含任何 raw 录屏**；真实 S3–S7 的素材来源与遮罩口径见 `README.md` §4–§5 与 `src/v4/screens.json`。
- 旧 `recheck-0-9s.jpg`（v4 初稿 41.9 s 的 0–9 s 复检图）已删除，由 `recheck-v41-0-10s.jpg` 取代。
