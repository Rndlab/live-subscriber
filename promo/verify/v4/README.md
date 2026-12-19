# verify/v4 — 最终成片（A331BEA9…）自检证据

对象：`promo/final/live-subscriber-promo-16x9-1080p.mp4`（**16,215,154 B · SHA-256 `A331BEA966B22E15A25CE7B0E840947A2C86E500B7B222F9A48C44B25426497B` · 41.900 s · 1257 帧**；与 `out/v4/v4-16x9-1080p.mp4` 同字节，mtime 14:10:02）。

复现命令（在 `promo/`）：
```
node scripts/verify.mjs --video=final/live-subscriber-promo-16x9-1080p.mp4 --out=verify/v4/final-16x9 --label=v4-16x9-final \
  --covers=final/cover.png,final/cover-9x16.png --tail-start=38.9 --tail-end=41.9 \
  --times=0.80,2.00,3.40,4.30,5.20,6.40,7.40,8.30,8.55,8.62,8.90,9.00,9.60,10.20,11.20,12.20,13.00,14.00,14.60,15.40,16.20,17.00,17.40,17.90,18.30,18.90,19.20,19.80,20.60,21.30,22.50,23.00,23.60,24.10,25.60,26.90,27.40,27.80,28.62,29.20,29.60,30.20,30.60,31.80,32.28,32.60,32.90,33.40,33.90,34.40,34.90,35.30,35.65,35.90,36.20,36.50,36.90,37.40,37.80,38.50,39.30,40.40,41.30,41.50,41.75
python scripts/contact_sheet.py verify/v4/final-16x9/frames verify/v4/final-16x9/contact-sheet --cols=4 --per-sheet=16 --thumb-h=270
```
> 重跑前请先删除 `verify/v4/final-16x9/frames/` 旧帧（否则 contact sheet 会混入旧帧）；`--times` 共 65 点。

## 文件
| 文件 | 内容 |
|---|---|
| `final-16x9/report.json` / `report.md` | 机器/人可读结论：`checks.overall_ok=true`（probe / faststart / decode / audio / frames 全 ok） |
| `final-16x9/ffprobe.json`、`atoms.json`、`ffmpeg.json` | 容器/流信息；MP4 box 顺序；编码器信息 |
| `final-16x9/decode-full.log`、`decode.exit` | 全片解码：exit 0，stderr 0 字节 |
| `final-16x9/ebur128.txt`、`volumedetect.txt`、`silencedetect*.txt`、`astats-tail.txt`、`audio-tail-*.png` | 整片/尾部响度、峰值、静音、波形/频谱 |
| `final-16x9/frames/f_XX.XX.jpg`（65 张） | 从最终 final 抽的帧 |
| `final-16x9/contact-sheet-1..5.jpg` | 16/16/16/16/1 格；新片全部目检（S1 拍 A/拍 B → S2 → S3 → S4 → S5 → S6 → S7 真机 → S8） |
| `final-16x9/recheck-0-9s.jpg`、`recheck/t*.jpg` | 从 **final mp4 本身**直抽 0.3/0.8/1.6/2.4/3.2/4.0/4.8/5.8/6.8/7.6/8.2/9.2 s 的 12 帧拼图，用于确认 S1→S2→S3 顺序（回应 EA54318E 遮挡返工） |
| `run.log` | 本次 verify 控制台输出 |

## 关键数值（最终 final）
- probe：h264 High L4.2 · 1920×1080 · yuv420p · 30/1 fps · 1257 帧 · 41.9 s · 2,880,631 bps · bt709/tv；AAC-LC · 48000 Hz · stereo · 1966 帧 · 206,698 bps · 41.9 s。
- faststart：`ftyp@0+32 → moov@32+44,662 → free@44,694+8 → mdat@44,702+16,170,452`。
- 音频：整片 EBU R128 **I −16.2 LUFS / LRA 3.9 LU / TP −1.3 dBFS**；尾部（38.9–41.9 s）mean −18.6 dB / max −2.3 dB；astats peak −2.292 dB / RMS −18.626 dB / DC −0.000101 / 144000 samples；静音（−50 dB/0.15 s）仅 `41.601 → 41.92`（0.319 s，片尾淡出）；无 1 s 以上尾部静音。
- 封面：`final/cover.png`（689,257 B `43B1E028…`）、`final/cover-9x16.png`（784,141 B `F56C1846…`）随 verify 记录在 `report.json`（covers 项）；布局审计 `checks/cover-v4-layout.json` ok=true。

## 重要历史（勿混用）
- **`EA54318E…`（13,908,383 B，41.9 s）作废**：旧 S7 四步字卡 DOM 未删，盖住 0–27.6 s；已修复重渲染。若见该哈希/大小（13,908,383 B）一律不是最终交付。
- `8FE63FD4…` 39.0 s 字卡 S7 草稿：`archive/v4-draft/`，仅历史。
- v3（`D8B90F73…` 49.6 s）与 4b 全部作废。
