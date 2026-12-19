# Promo 自检报告 · v4.1-16x9-final

生成时间（UTC）：2026-12-19T09:01:19.999Z ｜ 证据目录：`verify/v4/final-16x9/`（路径相对 `promo/`）

## 交付文件

| 文件 | 字节 | SHA-256 | 尺寸 |
|---|---:|---|---|
| `final/live-subscriber-promo-16x9-1080p.mp4` | 17,131,511 | `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643` | — |
| `final/cover.png` | 636,864 | `9343F7CCF208564B9851C7793B4864ED3A5225724BF787D9005970AE65D1408B` | 1920×1080 |
| `final/cover-9x16.png` | 728,155 | `11BAC3EBE3AA8626B2EA2D1781A327CF2116EB24A566F4FFA6EEEC415D3BE236` | 1080×1920 |

## 容器 / 流（ffprobe 实测）

```
format      : mov,mp4,m4a,3gp,3g2,mj2  major_brand=isom  duration=44.3s  size=17131511B  bit_rate=3093726
video       : h264 High level 42 1920x1080 yuv420p r_frame_rate=30/1 avg_frame_rate=30/1
              nb_frames=1329 nb_read_frames=1329 duration=44.3s bit_rate=2877745 color=bt709/bt709/bt709/tv
audio       : aac LC 48000Hz 2ch(stereo) bit_rate=207370 duration=44.3s start_time=0.000000 nb_frames=2078
```

## 通过项

| 检查 | 结果 | 证据 |
|---|---|---|
| 全片解码（`-v error -i … -f null -`，含音视频） | PASS（exit 0，stderr 0B） | `verify/v4/final-16x9/decode-full.log` |
| faststart（moov 在 mdat 前） | PASS | `verify/v4/final-16x9/atoms.json`：ftyp@0+32 > moov@32+47082 > free@47114+8 > mdat@47122+17084389 |
| 关键帧抽取 | PASS（103/103） | `verify/v4/final-16x9/frames/` |

## 音频实测

尾部窗口：**41.3–44.3 s**（`atrim` 精确取窗）

| 指标 | 实测 | 证据 |
|---|---|---|
| 尾部 mean_volume / max_volume | -19.0 dB dB / -2.8 dB dB | `verify/v4/final-16x9/audio-volumedetect-tail.log` |
| 整片 silencedetect（-50dB, ≥0.15s） | silence_start=[44.001]；silence_end=[{"end":44.3093,"duration":0.308354}] | `verify/v4/final-16x9/audio-silencedetect-whole.log` |
| 尾部 silencedetect（-50dB, ≥0.05s，绝对时间） | silence_start=[44.001]；silence_end=[{"end":44.3,"duration":0.299021}] | `verify/v4/final-16x9/audio-silencedetect-tail.log` |
| 整片 EBU R128 | Integrated -16.8 LUFS；LRA 6.2 LU；True Peak -1 dBFS | `verify/v4/final-16x9/audio-ebur128-whole.log` |
| 尾部 EBU R128 | Integrated -16.4 LUFS；LRA 20 LU；True Peak -2.8 dBFS | `verify/v4/final-16x9/audio-ebur128-tail.log` |
| 尾部 astats | peak -2.785150 dB；RMS -19.043037 dB；crest null；DC -0.000078；samples 144000 | `verify/v4/final-16x9/audio-astats-tail.log` |
| AAC 流时长 vs 容器 | 44.3s vs 44.3s（差 0.000s） | `verify/v4/final-16x9/ffprobe.json` |

尾部音频可视化：`verify/v4/final-16x9/audio-tail-waveform.png`、`verify/v4/final-16x9/audio-tail-spectrum.png`

## 关键帧清单

103 张（JPEG q=1，1920×1080 或对应成片分辨率），时间点（秒）：0.4, 0.8, 1.4, 2, 2.4, 2.8, 3.2, 3.6, 4.2, 4.6, 5.2, 5.6, 5.9, 6, 6.3, 6.4, 6.8, 7.2, 7.6, 8.4, 9, 9.6, 10, 10.2, 10.3, 10.6, 11, 11.6, 12, 12.5, 12.9, 13.4, 14, 14.6, 14.9, 15.1, 15.4, 16, 16.8, 17.4, 18, 18.6, 19.2, 19.6, 19.9, 20.3, 20.8, 21.4, 21.9, 22.4, 22.8, 23.4, 23.9, 24.4, 24.9, 25.4, 25.7, 25.9, 26.3, 26.6, 27, 27.6, 28.4, 28.8, 29.2, 29.6, 29.9, 30, 30.3, 30.6, 31, 31.6, 32, 32.3, 32.6, 33, 33.6, 34, 34.4, 34.8, 35.2, 35.4, 35.7, 36, 36.4, 36.6, 37, 37.6, 38, 38.6, 39, 39.3, 39.6, 39.9, 40.2, 40.6, 41, 41.6, 42.2, 42.8, 43.4, 43.8, 44.1

contact sheet 与目检结论见 `promo/README.md` / `promo/verify/README.md`。

> 原始数据：`report.json`、`ffprobe.json`、`atoms.json` 与各 `audio-*.log`、`audio-tail-*.png` 均在本目录。
