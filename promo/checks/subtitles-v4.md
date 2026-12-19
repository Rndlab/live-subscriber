# v4.1 中文字幕与全稿 · 自检报告

- 生成时间：2026-12-19T09:09:51.842Z
- 成片：`live-subscriber-promo-16x9-1080p.mp4`，17,131,511 B，SHA-256 `75d6e6b16d8d73696846656ca8fc924e69ef509fd3097b3e4064cb3355518643`（未改动）
- 底部字幕：19 条；SRT/VTT 逐条回读一致；必现画面锚点 23/23；公开文稿禁词 0 命中。

## 交付文件

| 文件 | 字节 | SHA-256 | 说明 |
| --- | ---: | --- | --- |
| `live-subscriber-promo-16x9-1080p.zh.srt` | 1,461 | `228d443e1bf5d4462fa8c6ba0585dbd12dc49827133177ee780ce12033c5ad39` | 底部字幕 SRT（19 条） |
| `live-subscriber-promo-16x9-1080p.zh.vtt` | 1,500 | `281ff9499eb43da0f4b816d764ba9d53cdd8e08350a9c73fbe508d1bce9142ac` | WebVTT 同内容 |
| `live-subscriber-promo-16x9-1080p.transcript.zh.md` | 13,965 | `10758e3605c3019a7874998b1ac9bf6102bb03896e529bc26f30123c58f07b4b` | 全稿：速览 + 19 条底部字幕 + 8 个场景全部画面文字 |
| `live-subscriber-promo-16x9-1080p.zh-subtitled.mp4` | 17,133,322 | `f24de9f3e43b5e9b520502ab8bc754038d9e74eec6bb7d168257110efb6bbb28` | 内嵌中文字幕软轨（stream copy，视频/音频包与主成片一致） |

## 字幕时间表（绝对时间）

| # | 开始 | 结束 | 场景 | 字幕 |
| ---: | --- | --- | --- | --- |
| 1 | 00:00:00,340 | 00:00:02,880 | S1 | B 站关注越来越多，时间线越刷越长。 |
| 2 | 00:00:02,880 | 00:00:05,920 | S1 | 真正关心的，反而被淹没了。 |
| 3 | 00:00:06,280 | 00:00:10,120 | S2 | 把昨晚的直播，整理成图文总结。 |
| 4 | 00:00:10,480 | 00:00:12,350 | S3 | 直播回放，也有摘要和要点。 |
| 5 | 00:00:12,500 | 00:00:14,900 | S3 | 274 字摘要，先看昨晚播了什么。 |
| 6 | 00:00:15,250 | 00:00:17,280 | S4 | 直播回放的要点，一条条列好了。 |
| 7 | 00:00:17,420 | 00:00:19,660 | S4 | 亮点标了时间点，回去直接看。 |
| 8 | 00:00:20,100 | 00:00:21,350 | S5 | 灰泽满的直播回放，也整理好了。 |
| 9 | 00:00:21,600 | 00:00:23,250 | S5 | 216 字摘要，一场直播讲了什么。 |
| 10 | 00:00:23,550 | 00:00:25,540 | S5 | 要点、亮点时间点，都列好了。 |
| 11 | 00:00:26,100 | 00:00:27,850 | S6 | 普通投稿，也能总结成图文日报。 |
| 12 | 00:00:28,080 | 00:00:29,820 | S6 | 摘要、要点，一眼看清。 |
| 13 | 00:00:30,220 | 00:00:31,240 | S7 | 在「插件」页，点「添加插件」。 |
| 14 | 00:00:31,420 | 00:00:35,080 | S7 | 输入 live-subscriber，点「安装」。 |
| 15 | 00:00:35,140 | 00:00:36,640 | S7 | 正在安装，稍等一下。 |
| 16 | 00:00:36,720 | 00:00:38,200 | S7 | 装好了，点「立即启用」。 |
| 17 | 00:00:38,420 | 00:00:39,380 | S7 | 装好了，底部出现 Live Subscriber。 |
| 18 | 00:00:39,920 | 00:00:41,720 | S8 | 把昨晚的直播，装进你的日报。 |
| 19 | 00:00:41,880 | 00:00:44,120 | S8 | 打开 DSH，在「插件」里添加 live-subscriber。 |

## 内嵌软字幕版校验

- 输出：`live-subscriber-promo-16x9-1080p.zh-subtitled.mp4`，17,133,322 B，SHA-256 `f24de9f3e43b5e9b520502ab8bc754038d9e74eec6bb7d168257110efb6bbb28`；流数 3；容器时长 44.3 s。
- 字幕轨：codec=`mov_text`，tag=`tx3g`，language=`zho`，handler=`简体中文`，default=`0`，forced=`0`，38 帧。
- 默认不自动选中：仅清除字幕 `trak` 的 `tkhd` enabled 位（trackId=3，0x000003 → 0x000002；ffmpeg ticket #9056 / `-disposition:s:0 0` 不生效）；视频/音频 track 与所有媒体数据未动。
- 视频/音频：字段一致=true/true；原始 packet md5 一致=true（视频 `582358e5e10735b204ddb2ba20cee4d4`；音频 `c25227be1458e75a824f24d962efef7c`）。
- 字幕回读：`-map 0:s:0 -f srt -` → 19 条，与 sidecar SRT 逐字节一致=true；视频+音频全解码 exit=0，stderr=0 B。
- faststart：ftyp@0+32 moov@32+48011 free@48043+8 mdat@48051+17085271（moov 在 mdat 前=true）。
- 全部检查：duration=true，videoFieldsEqual=true，audioFieldsEqual=true，subtitleStream=true，packetMd5Equal=true，extractedMatchesSrt=true，subtitleExtractClean=true，decodeClean=true，faststart=true。

## 复现

```powershell
cd D:\project\live-subscriber\promo
node scripts/subtitles-v4.mjs
# 只生成 SRT/VTT/全稿（不动 MP4）
node scripts/subtitles-v4.mjs --no-embed
```

> 原始数据：`checks/subtitles-v4.json`、`checks/subtitles-v4-extracted.srt`（从内嵌轨回读的 SRT）。
