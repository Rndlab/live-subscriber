# Promo 自检报告 · 16x9-baseline-4a

生成时间（UTC）：2026-12-18T13:09:22.910Z ｜ 证据目录：`verify/baseline-4a/`（路径相对 `promo/`）

## 交付文件

| 文件 | 字节 | SHA-256 | 尺寸 |
|---|---:|---|---|
| `final/live-subscriber-promo-16x9-1080p.mp4` | 23,858,726 | `E65C6D35E78A39AF3EC56E0F25183B850EA6189DB91FB128EE6DEC26DAA68CCC` | — |
| `final/cover.png` | 1,148,977 | `929B9FD0CDC7C215488B0AFFCED67F3DE86DA472822FA25DF9691CF555891B7F` | 1920×1080 |
| `final/cover-9x16.png` | 942,775 | `03BEE117C5733813D4ED059CC589A2173A10054B3F2A021B8508E2A5D9794215` | 1080×1920 |

## 容器 / 流（ffprobe 实测）

```
format      : mov,mp4,m4a,3gp,3g2,mj2  major_brand=isom  duration=59.5s  size=23858726B  bit_rate=3207895
video       : h264 High level 42 1920x1080 yuv420p r_frame_rate=30/1 avg_frame_rate=30/1
              nb_frames=1785 nb_read_frames=1785 duration=59.5s bit_rate=3006964 color=bt709/bt709/bt709/tv
audio       : aac LC 48000Hz 2ch(stereo) bit_rate=192423 duration=59.5s start_time=0.000000 nb_frames=2791
```

## 通过项

| 检查 | 结果 | 证据 |
|---|---|---|
| 全片解码（`-v error -i … -f null -`，含音视频） | PASS（exit 0，stderr 0B） | `verify/baseline-4a/decode-full.log` |
| faststart（moov 在 mdat 前） | PASS | `verify/baseline-4a/atoms.json`：ftyp@0+32 > moov@32+62715 > free@62747+8 > mdat@62755+23795971 |
| 关键帧抽取 | PASS（55/55） | `verify/baseline-4a/frames/` |

## 音频实测

尾部窗口：**56.0–59.5 s**（`atrim` 精确取窗）

| 指标 | 实测 | 证据 |
|---|---|---|
| 尾部 mean_volume / max_volume | -16.9 dB dB / -1.2 dB dB | `verify/baseline-4a/audio-volumedetect-tail.log` |
| 整片 silencedetect（-50dB, ≥0.15s） | silence_start=[59.3334]；silence_end=[{"end":59.52,"duration":0.186604}] | `verify/baseline-4a/audio-silencedetect-whole.log` |
| 尾部 silencedetect（-50dB, ≥0.05s，绝对时间） | silence_start=[59.333]；silence_end=[{"end":59.5,"duration":0.166604}] | `verify/baseline-4a/audio-silencedetect-tail.log` |
| 整片 EBU R128 | Integrated -15.8 LUFS；LRA 3.9 LU；True Peak -1 dBFS | `verify/baseline-4a/audio-ebur128-whole.log` |
| 尾部 EBU R128 | Integrated -14.5 LUFS；LRA 1.7 LU；True Peak -1.2 dBFS | `verify/baseline-4a/audio-ebur128-tail.log` |
| 尾部 astats | peak -1.198753 dB；RMS -16.934389 dB；crest null；DC 0.000156；samples 168000 | `verify/baseline-4a/audio-astats-tail.log` |
| AAC 流时长 vs 容器 | 59.5s vs 59.5s（差 0.000s） | `verify/baseline-4a/ffprobe.json` |

尾部音频可视化：`verify/baseline-4a/audio-tail-waveform.png`、`verify/baseline-4a/audio-tail-spectrum.png`

## 关键帧清单

55 张（JPEG q=1，1920×1080 或对应成片分辨率），时间点（秒）：0.6, 1.4, 2, 2.8, 3.45, 4.1, 4.9, 6.2, 7.9, 9.2, 10.4, 11.9, 13, 14.8, 15.6, 17, 17.8, 18.9, 19.9, 21.6, 22.4, 23.9, 24.8, 26.4, 27.6, 28.3, 28.9, 29.5, 31.2, 32.6, 33.4, 34.6, 35.8, 36.9, 38.4, 40.8, 41.4, 42.6, 43.3, 44.6, 45.8, 46.8, 47.9, 48.7, 49.5, 50.8, 51.8, 53.2, 54.2, 55.2, 55.8, 56.6, 57.4, 58.5, 59.35

contact sheet 与目检结论见 `promo/README.md` / `promo/verify/README.md`。

> 原始数据：`report.json`、`ffprobe.json`、`atoms.json` 与各 `audio-*.log`、`audio-tail-*.png` 均在本目录。
