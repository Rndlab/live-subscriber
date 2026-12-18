# Promo 自检报告 · 9x16

生成时间（UTC）：2026-12-18T13:35:28.358Z ｜ 证据目录：`verify/9x16/`（路径相对 `promo/`）

## 交付文件

| 文件 | 字节 | SHA-256 | 尺寸 |
|---|---:|---|---|
| `final/live-subscriber-promo-9x16-1080x1920.mp4` | 11,158,423 | `826DF6D1BCA00F43EA3FA166AD4169C0B94C98B627FFE8B30FEDD9A34B12AD38` | — |
| `final/cover-9x16.png` | 988,655 | `D7919608DD8A1608754F8E5561C742CDDAF406DEACC0209613F2AAD9346FBA6D` | 1080×1920 |

## 容器 / 流（ffprobe 实测）

```
format      : mov,mp4,m4a,3gp,3g2,mj2  major_brand=isom  duration=36s  size=11158423B  bit_rate=2479649
video       : h264 High level 42 1080x1920 yuv420p r_frame_rate=30/1 avg_frame_rate=30/1
              nb_frames=1080 nb_read_frames=1080 duration=36s bit_rate=2266215 color=bt709/bt709/bt709/tv
audio       : aac LC 48000Hz 2ch(stereo) bit_rate=204636 duration=36s start_time=0.000000 nb_frames=1689
```

## 通过项

| 检查 | 结果 | 证据 |
|---|---|---|
| 全片解码（`-v error -i … -f null -`，含音视频） | PASS（exit 0，stderr 0B） | `verify/9x16/decode-full.log` |
| faststart（moov 在 mdat 前） | PASS | `verify/9x16/atoms.json`：ftyp@0+32 > moov@32+38993 > free@39025+8 > mdat@39033+11119390 |
| 关键帧抽取 | PASS（45/45） | `verify/9x16/frames/` |

## 音频实测

尾部窗口：**33.0–36.0 s**（`atrim` 精确取窗）

| 指标 | 实测 | 证据 |
|---|---|---|
| 尾部 mean_volume / max_volume | -19.5 dB dB / -3.4 dB dB | `verify/9x16/audio-volumedetect-tail.log` |
| 整片 silencedetect（-50dB, ≥0.15s） | silence_start=[35.6066]；silence_end=[{"end":36.0107,"duration":0.404021}] | `verify/9x16/audio-silencedetect-whole.log` |
| 尾部 silencedetect（-50dB, ≥0.05s，绝对时间） | silence_start=[35.607]；silence_end=[{"end":36,"duration":0.393354}] | `verify/9x16/audio-silencedetect-tail.log` |
| 整片 EBU R128 | Integrated -15.8 LUFS；LRA 4 LU；True Peak -1 dBFS | `verify/9x16/audio-ebur128-whole.log` |
| 尾部 EBU R128 | Integrated -15.8 LUFS；LRA 20 LU；True Peak -3.4 dBFS | `verify/9x16/audio-ebur128-tail.log` |
| 尾部 astats | peak -3.351985 dB；RMS -19.491115 dB；crest null；DC -0.000039；samples 144000 | `verify/9x16/audio-astats-tail.log` |
| AAC 流时长 vs 容器 | 36s vs 36s（差 0.000s） | `verify/9x16/ffprobe.json` |

尾部音频可视化：`verify/9x16/audio-tail-waveform.png`、`verify/9x16/audio-tail-spectrum.png`

## 关键帧清单

45 张（JPEG q=1，1920×1080 或对应成片分辨率），时间点（秒）：0, 0.3, 0.6, 1, 2, 3, 3.95, 4.03, 4.2, 5, 6.2, 7.6, 7.7, 8.2, 9.2, 10.4, 11.9, 12.6, 13, 14.4, 15.6, 17, 17.55, 17.9, 18.9, 19.2, 19.9, 20.95, 21.4, 22.4, 23.9, 24.8, 25.6, 26.6, 27, 28, 30.2, 31.57, 31.63, 31.75, 31.9, 32.4, 33.4, 34.6, 35.9

contact sheet 与目检结论见 `promo/README.md` / `promo/verify/README.md`。

> 原始数据：`report.json`、`ffprobe.json`、`atoms.json` 与各 `audio-*.log`、`audio-tail-*.png` 均在本目录。
