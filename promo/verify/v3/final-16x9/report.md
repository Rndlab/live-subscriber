# Promo 自检报告 · v3-16x9-final

生成时间（UTC）：2026-12-18T16:34:44.353Z ｜ 证据目录：`verify\v3\final-16x9/`（路径相对 `promo/`）

## 交付文件

| 文件 | 字节 | SHA-256 | 尺寸 |
|---|---:|---|---|
| `out/v3/v3-16x9-1080p.mp4` | 14,779,952 | `D8B90F7333B0FCD69EF1BCB69291130E2AA68B09CA698F711885237E6B77C08B` | — |
| `final/cover.png` | 1,403,523 | `1E3076EC18F3BA3A30BA38ED477119E77F2B92A0B375AF1671DA6D0EC3385A01` | 1920×1080 |
| `final/cover-9x16.png` | 1,374,601 | `523855ED91D368C0B9BDE388A6BC77741C252E6D93EAB05892347EA631D582FC` | 1080×1920 |

## 容器 / 流（ffprobe 实测）

```
format      : mov,mp4,m4a,3gp,3g2,mj2  major_brand=isom  duration=49.6s  size=14779952B  bit_rate=2383863
video       : h264 High level 42 1920x1080 yuv420p r_frame_rate=30/1 avg_frame_rate=30/1
              nb_frames=1488 nb_read_frames=1488 duration=49.6s bit_rate=2169175 color=bt709/bt709/bt709/tv
audio       : aac LC 48000Hz 2ch(stereo) bit_rate=206126 duration=49.6s start_time=0.000000 nb_frames=2326
```

## 通过项

| 检查 | 结果 | 证据 |
|---|---|---|
| 全片解码（`-v error -i … -f null -`，含音视频） | PASS（exit 0，stderr 0B） | `verify\v3\final-16x9/decode-full.log` |
| faststart（moov 在 mdat 前） | PASS | `verify\v3\final-16x9/atoms.json`：ftyp@0+32 > moov@32+52486 > free@52518+8 > mdat@52526+14727426 |
| 关键帧抽取 | PASS（85/85） | `verify/v3/final-16x9/frames/` |

## 音频实测

尾部窗口：**46.0–49.6 s**（`atrim` 精确取窗）

| 指标 | 实测 | 证据 |
|---|---|---|
| 尾部 mean_volume / max_volume | -19.5 dB dB / -5.5 dB dB | `verify\v3\final-16x9/audio-volumedetect-tail.log` |
| 整片 silencedetect（-50dB, ≥0.15s） | silence_start=[49.3019]；silence_end=[{"end":49.6,"duration":0.298125}] | `verify\v3\final-16x9/audio-silencedetect-whole.log` |
| 尾部 silencedetect（-50dB, ≥0.05s，绝对时间） | silence_start=[49.302]；silence_end=[{"end":49.6,"duration":0.298125}] | `verify\v3\final-16x9/audio-silencedetect-tail.log` |
| 整片 EBU R128 | Integrated -16.4 LUFS；LRA 2.6 LU；True Peak -1.1 dBFS | `verify\v3\final-16x9/audio-ebur128-whole.log` |
| 尾部 EBU R128 | Integrated -16.8 LUFS；LRA 0.9 LU；True Peak -5.5 dBFS | `verify\v3\final-16x9/audio-ebur128-tail.log` |
| 尾部 astats | peak -5.500553 dB；RMS -19.491753 dB；crest null；DC -0.000141；samples 172800 | `verify\v3\final-16x9/audio-astats-tail.log` |
| AAC 流时长 vs 容器 | 49.6s vs 49.6s（差 0.000s） | `verify\v3\final-16x9/ffprobe.json` |

尾部音频可视化：`verify/v3/final-16x9/audio-tail-waveform.png`、`verify/v3/final-16x9/audio-tail-spectrum.png`

## 关键帧清单

85 张（JPEG q=1，1920×1080 或对应成片分辨率），时间点（秒）：0.6, 1.4, 2, 2.8, 3.2, 3.9, 4.6, 5.3, 5.9, 6.8, 7.4, 8, 8.4, 8.7, 9.4, 10.2, 10.8, 11.4, 12, 12.6, 13.2, 13.8, 14.4, 15, 15.6, 16.2, 16.5, 16.8, 17.4, 18, 18.6, 19.2, 19.8, 20.4, 20.9, 21.3, 21.9, 22.5, 22.8, 23.3, 24, 24.6, 25.1, 25.3, 25.6, 26, 26.5, 27, 27.4, 27.6, 27.9, 28.2, 28.7, 29, 29.5, 30.2, 30.6, 31.2, 31.8, 32.4, 33, 33.5, 34, 34.6, 35.2, 35.8, 36.4, 37, 38.4, 39, 39.6, 40.2, 40.8, 41.6, 42, 42.6, 43.4, 44.2, 45.2, 46, 46.8, 47.6, 48.4, 49.2, 49.4

contact sheet 与目检结论见 `promo/README.md` / `promo/verify/README.md`。

> 原始数据：`report.json`、`ffprobe.json`、`atoms.json` 与各 `audio-*.log`、`audio-tail-*.png` 均在本目录。
