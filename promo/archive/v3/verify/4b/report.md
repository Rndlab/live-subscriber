# Promo 自检报告 · 16x9-4b

生成时间（UTC）：2026-12-18T13:24:07.895Z ｜ 证据目录：`verify/4b/`（路径相对 `promo/`）

## 交付文件

| 文件 | 字节 | SHA-256 | 尺寸 |
|---|---:|---|---|
| `final/live-subscriber-promo-16x9-1080p.mp4` | 24,590,381 | `8D6F7AAC3E3752492C6255A0EF83355BA5276894DF05277F09D05FAE0A683ED4` | — |
| `final/cover.png` | 1,194,229 | `95D9D25F3D88429BA088D691D0CE28ADB2EFA0B4CFF5B66AD8BAD658AF0D644E` | 1920×1080 |
| `final/cover-9x16.png` | 988,655 | `D7919608DD8A1608754F8E5561C742CDDAF406DEACC0209613F2AAD9346FBA6D` | 1080×1920 |

## 容器 / 流（ffprobe 实测）

```
format      : mov,mp4,m4a,3gp,3g2,mj2  major_brand=isom  duration=59.5s  size=24590381B  bit_rate=3306269
video       : h264 High level 42 1920x1080 yuv420p r_frame_rate=30/1 avg_frame_rate=30/1
              nb_frames=1785 nb_read_frames=1785 duration=59.5s bit_rate=3089819 color=bt709/bt709/bt709/tv
audio       : aac LC 48000Hz 2ch(stereo) bit_rate=207927 duration=59.5s start_time=0.000000 nb_frames=2791
```

## 通过项

| 检查 | 结果 | 证据 |
|---|---|---|
| 全片解码（`-v error -i … -f null -`，含音视频） | PASS（exit 0，stderr 0B） | `verify/4b/decode-full.log` |
| faststart（moov 在 mdat 前） | PASS | `verify/4b/atoms.json`：ftyp@0+32 > moov@32+62786 > free@62818+8 > mdat@62826+24527555 |
| 关键帧抽取 | PASS（76/76） | `verify/4b/frames/` |

## 音频实测

尾部窗口：**56.0–59.5 s**（`atrim` 精确取窗）

| 指标 | 实测 | 证据 |
|---|---|---|
| 尾部 mean_volume / max_volume | -16.9 dB dB / -1.3 dB dB | `verify/4b/audio-volumedetect-tail.log` |
| 整片 silencedetect（-50dB, ≥0.15s） | silence_start=[59.3334]；silence_end=[{"end":59.52,"duration":0.186583}] | `verify/4b/audio-silencedetect-whole.log` |
| 尾部 silencedetect（-50dB, ≥0.05s，绝对时间） | silence_start=[59.333]；silence_end=[{"end":59.5,"duration":0.166583}] | `verify/4b/audio-silencedetect-tail.log` |
| 整片 EBU R128 | Integrated -15.8 LUFS；LRA 3.9 LU；True Peak -1 dBFS | `verify/4b/audio-ebur128-whole.log` |
| 尾部 EBU R128 | Integrated -14.5 LUFS；LRA 1.7 LU；True Peak -1.3 dBFS | `verify/4b/audio-ebur128-tail.log` |
| 尾部 astats | peak -1.265168 dB；RMS -16.938841 dB；crest null；DC 0.000160；samples 168000 | `verify/4b/audio-astats-tail.log` |
| AAC 流时长 vs 容器 | 59.5s vs 59.5s（差 0.000s） | `verify/4b/ffprobe.json` |

尾部音频可视化：`verify/4b/audio-tail-waveform.png`、`verify/4b/audio-tail-spectrum.png`

## 关键帧清单

76 张（JPEG q=1，1920×1080 或对应成片分辨率），时间点（秒）：0.1, 0.35, 0.6, 0.8, 1.4, 2, 2.6, 2.8, 3, 3.45, 4.1, 4.3, 4.9, 5, 6, 6.2, 7, 7.9, 8.5, 8.7, 9.2, 10.4, 11.9, 13, 14.8, 15.6, 17, 17.8, 18.9, 19.9, 21.6, 22.4, 23.9, 24.8, 26.4, 26.9, 27, 27.6, 28.3, 28.9, 29.5, 31.2, 32.6, 33.4, 34.6, 35, 35.8, 36.9, 38.4, 40.8, 41.4, 42.6, 43.3, 44.6, 45.8, 46.8, 47.9, 48.7, 49.5, 50.8, 51.8, 53.2, 54.2, 55.2, 55.7, 55.8, 56, 56.6, 57, 57.4, 57.5, 58, 58.5, 59, 59.35, 59.45

contact sheet 与目检结论见 `promo/README.md` / `promo/verify/README.md`。

> 原始数据：`report.json`、`ffprobe.json`、`atoms.json` 与各 `audio-*.log`、`audio-tail-*.png` 均在本目录。
