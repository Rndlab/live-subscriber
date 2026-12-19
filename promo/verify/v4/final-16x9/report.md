# Promo 自检报告 · v4-16x9-final

生成时间（UTC）：2026-12-19T06:10:35.889Z ｜ 证据目录：`verify/v4/final-16x9/`（路径相对 `promo/`）

## 交付文件

| 文件 | 字节 | SHA-256 | 尺寸 |
|---|---:|---|---|
| `final/live-subscriber-promo-16x9-1080p.mp4` | 16,215,154 | `A331BEA966B22E15A25CE7B0E840947A2C86E500B7B222F9A48C44B25426497B` | — |
| `final/cover.png` | 689,257 | `43B1E028C74CB45E0682BB9CC83302DD11C0686348C7163EE0CA96AA9DE29AFA` | 1920×1080 |
| `final/cover-9x16.png` | 784,141 | `F56C1846F1AC021A2FB238F895C235C8715075CB7791A7DEC3D9E3A4E9DBE585` | 1080×1920 |

## 容器 / 流（ffprobe 实测）

```
format      : mov,mp4,m4a,3gp,3g2,mj2  major_brand=isom  duration=41.9s  size=16215154B  bit_rate=3095972
video       : h264 High level 42 1920x1080 yuv420p r_frame_rate=30/1 avg_frame_rate=30/1
              nb_frames=1257 nb_read_frames=1257 duration=41.9s bit_rate=2880631 color=bt709/bt709/bt709/tv
audio       : aac LC 48000Hz 2ch(stereo) bit_rate=206698 duration=41.9s start_time=0.000000 nb_frames=1966
```

## 通过项

| 检查 | 结果 | 证据 |
|---|---|---|
| 全片解码（`-v error -i … -f null -`，含音视频） | PASS（exit 0，stderr 0B） | `verify/v4/final-16x9/decode-full.log` |
| faststart（moov 在 mdat 前） | PASS | `verify/v4/final-16x9/atoms.json`：ftyp@0+32 > moov@32+44662 > free@44694+8 > mdat@44702+16170452 |
| 关键帧抽取 | PASS（65/65） | `verify/v4/final-16x9/frames/` |

## 音频实测

尾部窗口：**38.9–41.9 s**（`atrim` 精确取窗）

| 指标 | 实测 | 证据 |
|---|---|---|
| 尾部 mean_volume / max_volume | -18.6 dB dB / -2.3 dB dB | `verify/v4/final-16x9/audio-volumedetect-tail.log` |
| 整片 silencedetect（-50dB, ≥0.15s） | silence_start=[41.601]；silence_end=[{"end":41.92,"duration":0.318979}] | `verify/v4/final-16x9/audio-silencedetect-whole.log` |
| 尾部 silencedetect（-50dB, ≥0.05s，绝对时间） | silence_start=[41.601]；silence_end=[{"end":41.9,"duration":0.298979}] | `verify/v4/final-16x9/audio-silencedetect-tail.log` |
| 整片 EBU R128 | Integrated -16.2 LUFS；LRA 3.9 LU；True Peak -1.3 dBFS | `verify/v4/final-16x9/audio-ebur128-whole.log` |
| 尾部 EBU R128 | Integrated -16.2 LUFS；LRA 20 LU；True Peak -2.3 dBFS | `verify/v4/final-16x9/audio-ebur128-tail.log` |
| 尾部 astats | peak -2.292333 dB；RMS -18.626138 dB；crest null；DC -0.000101；samples 144000 | `verify/v4/final-16x9/audio-astats-tail.log` |
| AAC 流时长 vs 容器 | 41.9s vs 41.9s（差 0.000s） | `verify/v4/final-16x9/ffprobe.json` |

尾部音频可视化：`verify/v4/final-16x9/audio-tail-waveform.png`、`verify/v4/final-16x9/audio-tail-spectrum.png`

## 关键帧清单

65 张（JPEG q=1，1920×1080 或对应成片分辨率），时间点（秒）：0.8, 2, 3.4, 4.3, 5.2, 6.4, 7.4, 8.3, 8.55, 8.62, 8.9, 9, 9.6, 10.2, 11.2, 12.2, 13, 14, 14.6, 15.4, 16.2, 17, 17.4, 17.9, 18.3, 18.9, 19.2, 19.8, 20.6, 21.3, 22.5, 23, 23.6, 24.1, 25.6, 26.9, 27.4, 27.8, 28.62, 29.2, 29.6, 30.2, 30.6, 31.8, 32.28, 32.6, 32.9, 33.4, 33.9, 34.4, 34.9, 35.3, 35.65, 35.9, 36.2, 36.5, 36.9, 37.4, 37.8, 38.5, 39.3, 40.4, 41.3, 41.5, 41.75

contact sheet 与目检结论见 `promo/README.md` / `promo/verify/README.md`。

> 原始数据：`report.json`、`ffprobe.json`、`atoms.json` 与各 `audio-*.log`、`audio-tail-*.png` 均在本目录。
