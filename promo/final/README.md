# promo/final · 交付物索引

> 版本：成片 v4.1（44.300 s，1329 帧）+ 精简封面 v4.2 + 中文字幕/全稿（2026-12-19 17:10 追加，Asia/Shanghai）
> 这里只放最终交付文件；选片说明、分镜、验收与返工记录见 [`../README.md`](../README.md)、[`../storyboard-v4.md`](../storyboard-v4.md)、[`../checks/v4-acceptance.md`](../checks/v4-acceptance.md)。

## 一眼找到你要的

| 你要什么 | 直接拿这个 |
| --- | --- |
| 让其他 agent 快速了解视频内容（无需打开视频） | [`live-subscriber-promo-16x9-1080p.transcript.zh.md`](live-subscriber-promo-16x9-1080p.transcript.zh.md) —— 速览 + 19 条底部字幕 + 8 个场景全部画面文字 |
| 逐句中文字幕（B 站 CC / 剪辑 / 播放器外挂） | [`live-subscriber-promo-16x9-1080p.zh.srt`](live-subscriber-promo-16x9-1080p.zh.srt) |
| WebVTT 版本 | [`live-subscriber-promo-16x9-1080p.zh.vtt`](live-subscriber-promo-16x9-1080p.zh.vtt) |
| 主成片（底部字幕已烧录进画面） | [`live-subscriber-promo-16x9-1080p.mp4`](live-subscriber-promo-16x9-1080p.mp4) |
| 带内嵌中文软字幕轨的成片（画面/声音与主成片一致） | [`live-subscriber-promo-16x9-1080p.zh-subtitled.mp4`](live-subscriber-promo-16x9-1080p.zh-subtitled.mp4) |
| 16:9 封面 / 9:16 竖版封面 | [`cover.png`](cover.png) / [`cover-9x16.png`](cover-9x16.png) |

## 视频

| 文件 | 规格 | 字节 | SHA-256 |
| --- | --- | ---: | --- |
| `live-subscriber-promo-16x9-1080p.mp4` | 1920×1080 · 30 fps · 44.300 s · 1329 帧 · H.264 High L4.2 yuv420p bt709/tv + AAC-LC 48 kHz stereo；faststart | 17,131,511 | `75d6e6b16d8d73696846656ca8fc924e69ef509fd3097b3e4064cb3355518643` |
| `live-subscriber-promo-16x9-1080p.zh-subtitled.mp4` | 与主成片同视频/音频流（stream copy）+ 一条中文 `mov_text` 软字幕轨（language=`zho`，handler=`简体中文`，default=0，38 帧/19 条） | 17,133,322 | `f24de9f3e43b5e9b520502ab8bc754038d9e74eec6bb7d168257110efb6bbb28` |

主成片字节未因字幕任务改动。软字幕版由 `../scripts/subtitles-v4.mjs` 生成：视频/音频 packet 的 md5 与主成片一致（视频 `582358e5e10735b204ddb2ba20cee4d4`，音频 `c25227be1458e75a824f24d962efef7c`）；ffprobe 视频/音频字段一致；解码干净。为让软字幕默认不选中，只清除了字幕 `trak` 的 `tkhd` enabled 位（0x000003 → 0x000002），媒体数据未动；细节见 [`../checks/subtitles-v4.md`](../checks/subtitles-v4.md)。

## 封面

| 文件 | 规格 | 字节 | SHA-256 |
| --- | --- | ---: | --- |
| `cover.png` | 1920×1080 | 636,864 | `9343f7ccf208564b9851c7793b4864ed3a5225724bf787d9005970ae65d1408b` |
| `cover-9x16.png` | 1080×1920 | 728,155 | `11bac3ebe3aa8626b2ea2d1781a327cf2116eb24a566f4ffa6eeec415d3be236` |

封面 v4.2 文案只保留四组：品牌 `Live Subscriber` + `开源 MIT`；主标题「关注 UP 主的更新，／读成图文日报。」；副文案「直播回放、投稿、动态都能读。」；CTA「DSH 添加插件：live-subscriber」。

## 中文字幕与全稿

| 文件 | 字节 | SHA-256 | 说明 |
| --- | ---: | --- | --- |
| `live-subscriber-promo-16x9-1080p.zh.srt` | 1,461 | `228d443e1bf5d4462fa8c6ba0585dbd12dc49827133177ee780ce12033c5ad39` | UTF-8；19 条；成片绝对时间；`00:00:00,340` 起 |
| `live-subscriber-promo-16x9-1080p.zh.vtt` | 1,500 | `281ff9499eb43da0f4b816d764ba9d53cdd8e08350a9c73fbe508d1bce9142ac` | WebVTT，内容/SRT 同 19 条 |
| `live-subscriber-promo-16x9-1080p.transcript.zh.md` | 13,965 | `10758e3605c3019a7874998b1ac9bf6102bb03896e529bc26f30123c58f07b4b` | 全稿：§0 速览；§1 逐句字幕表；§2 8 个场景的画面文字 + 底部字幕；§3 其他 agent 读取说明 |
| `live-subscriber-promo-16x9-1080p.zh-subtitled.mp4` | 17,133,322 | `f24de9f3e43b5e9b520502ab8bc754038d9e74eec6bb7d168257110efb6bbb28` | 内嵌软字幕版（见上） |

说明：

- 成片音轨是原创程序化配乐，**没有旁白配音**。画面底部字幕是叙事字幕，已烧录进主成片；SRT/VTT 是这 19 条底部字幕的可机读版本。
- 画面里还有大量**未出现在底部字幕**的信息：S1/S2 顶部的插件身份标与两行说明句、S2 的片名与 tagline、S3–S7 的栏目标题/meta/真实界面标签、S8 的完整 CTA 与 GitHub 页脚。这些都按场景收在 `transcript.zh.md` 的 §2 里；给其他 agent 用时优先给全稿。
- 字幕由 `src/v4/timeline.json`（底部字幕，场景相对时间转成片绝对时间）与 `src/v4/transcript.zh.json`（全稿文字）驱动生成；只改了 #1 结束时间 2.940 → 2.880 s 以消除 S1 两拍字幕 0.06 s 的交叉淡出重叠，其余时间与字句与成片一致。
- 内嵌版是附加文件：主成片已带烧录字幕，日常发布用主成片即可；内嵌版适合需要一条独立字幕轨的播放器/工具。软字幕轨默认不选中（default=0），播放器里如同时显示可用字幕菜单关闭。
- 复现：`cd promo; node scripts/subtitles-v4.mjs`（只生成文字稿与内嵌版，不改主成片）；重跑后的哈希如与本文件不一致，以脚本报告 `checks/subtitles-v4.json` 为准。

## 校验与复现

- 字幕自检：[`../checks/subtitles-v4.md`](../checks/subtitles-v4.md) / [`../checks/subtitles-v4.json`](../checks/subtitles-v4.json)（`overall_ok=true`；19 cue、23/23 画面锚点、SRT/VTT 回读一致、公开文稿禁词 0、内嵌版 9 项全 true）。
- 成片与封面总验收：[`../checks/v4-acceptance.md`](../checks/v4-acceptance.md)、[`../verify/v4/README.md`](../verify/v4/README.md)、[`../verify/v4/final-16x9/report.md`](../verify/v4/final-16x9/report.md)。
- 文案与事实核查：[`../checks/factcheck-v4.md`](../checks/factcheck-v4.md)。
- 校验命令：
  ```powershell
  cd D:\project\live-subscriber\promo
  node scripts/subtitles-v4.mjs
  # 从内嵌版再次提取字幕（应得到与 .zh.srt 相同的 19 条）
  ffmpeg -v error -i final\live-subscriber-promo-16x9-1080p.zh-subtitled.mp4 -map 0:s:0 -f srt -
  ```
