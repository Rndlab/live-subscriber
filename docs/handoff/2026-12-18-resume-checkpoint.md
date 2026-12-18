# Live Subscriber 续作与再交接快照（2026-12-18 晚）

> 快照时间：2026-12-18 21:55（Asia/Shanghai）｜ 工作目录：`D:\project\live-subscriber`｜ 生成者：lead
> 配套文件：入口 `docs/handoff/README.md`、机器可读 `docs/handoff/2026-12-18-team-state-v2.json`（schema `live-subscriber.team-handoff.v2`）
> **读取约定**：旧 `2026-12-18-team-checkpoint.md` / `2026-12-18-team-state.json` 是 18:08 首轮暂停快照，仅作历史；本轮事实以 README、本文件与 state-v2 为准。

## 1. 交接缘起与边界

- 18:08 首轮团队因用户暂停而交接（旧快照 `docs/handoff/2026-12-18-team-checkpoint.md`）。用户随后要求：按 `D:\project\live-subscriber\docs` 的交接文档完成交接，并重新组建团队。
- 本轮（20:46–21:55）恢复的团队：`lead`（root）、`plugin-dev`、`growth-ops`、`video-finisher`。**`e2e-qa` 未重建、未重启**——用户已停止 e2e 线；未另派测试智能体、未重跑 e2e。
- 继续有效的边界：不实际发布/上传到任何平台；不登录真实账号、不发帖/评论/私信/`@`/提交目录、不采集个人信息、不刷量、不诱导 Agent 互动；**小红书完全排除**；不使用第三方角色美术、不冒充大肥鱼官方/联名；不把未验证当已验收；无 GitHub 凭据，推送/CI 启用/发布均需用户后续授权。
- 本轮已完成全部可在本地完成的收尾，并做**本地提交**；唯一未闭合的交付动作是**把提交推送到 GitHub**（无凭据，见 §2）。

## 2. Git、提交与上传

| 项目 | 状态 |
|---|---|
| 仓库 | `D:\project\live-subscriber`（Windows；`core.autocrlf=true`；Node v22.20.0 / npm 10.9.3） |
| 基线 | `369e37a`（首轮检查点提交，父 `cc8c454`）；`origin/main` 仍为 `369e37a` |
| 本轮本地提交 | `main` 上的 **`chore: complete team handoff for 0.3.8-demo`**，父提交 `369e37a`；实际 40 位 SHA 以 `git log -1 --format='%H'` 为准（提交在本文档生成后创建，无法自引用自身 SHA） |
| 本地分支 | `handoff/2026-12-18-team-resume` 指向同一提交（由 lead 创建；是否推送由用户决定） |
| 提交范围 | 全部工作树改动：开发/测试/根 README/发布文档/CI 草案、`docs/growth/**`、`promo/**`（含 4 件最终成品与 checks/verify 证据）、`docs/handoff/**`；排除 `.gitignore` 的 `promo/.tools/`、`promo/out/`、`node_modules/`。精确清单/统计以 `git show --stat --oneline HEAD` 为准 |
| 推送 | **未推送**。本环境无可用 GitHub 凭据；`git push --dry-run origin main` 触发 GitHub 设备登录，已终止并清理进程，未完成认证、未再次触发。远端没有本轮提交/分支，也没有 `.github/workflows/ci.yml` |
| 工作树 | 提交后应为 clean（`git status --short` 无输出）；`promo/.tools`、`promo/out`、`node_modules` 保留在本地但被忽略 |

**如何完成上传**（用户/有凭据的环境）：

```powershell
git log -1 --format='%H %s'
git status --short
git push origin main handoff/2026-12-18-team-resume   # 不要 force push
```

CI 需要额外授权：把 `docs/handoff/assets/ci-workflow.draft.yml` 复制为 `.github/workflows/ci.yml` 并另提交/推送，需要带 `workflow` scope 的 token 或 GitHub 网页端操作，并在 GitHub 上完成首次运行（Linux 未验证）。本轮未做。

**文本规范化提醒**：本轮新增 `.gitattributes`（`* text=auto eol=lf` + 二进制保护），提交入库的文本为 LF；当前 Windows 工作树中部分旧文本仍显示 CRLF。因此：

- 4 件视频/封面成品与 `promo/src/generic-fish.svg`（LF，实测 4,126 B）的哈希/大小在克隆后不变；它们才是应长期引用的交付哈希。
- `promo/checks/dafeiyu-4b.json` 里的 `sourceFiles`/部分 `outputs` 的 SHA 是**当前工作树时点快照**（部分源文件为 CRLF）；重新克隆/重跑后会按 LF 源码重算，属预期，不是交付物漂移。`docs/growth/*.md` 等文本大小同理可能略变。

## 3. 团队与任务板最终状态

| 新 task | 负责人 | 状态 | revision | 产出 |
|---|---|---|---|---|
| task-1 | plugin-dev | completed | 3 | `.gitattributes`、`test/host.test.mjs`、`README.md`、`docs/release-readiness.md` §9、`docs/handoff/assets/ci-workflow.draft.yml`（后两项后续有 lead 补注） |
| task-2 | growth-ops | completed | 3 | `docs/growth/**`：2 新增 + 4 增补 + 给 video 的 10 条清单；A1–A14 授权清单 |
| task-3 | video-finisher | completed | 3 | 4a 基线验收、`promo/README.md`、`promo/storyboard.md`、`promo/verify/baseline-4a/**` |
| task-4 | lead | completed | 3 | 本交接目录、差异复核、独立终验、本地提交、最终汇报 |
| task-5 | video-finisher | completed | 3 | 4b 大肥鱼轻量增补、重渲染、9:16 cutdown、`promo/checks/**`、`promo/verify/4b/**`、`promo/verify/9x16/**` |
| task-6 | plugin-dev | completed | 3 | README CI 现状/目录树/英文同步、release-readiness §9.5–§9.7 收尾 |

历史成员 `e2e-qa` 不在新任务板；历史 27/27 e2e 仅作旧记录。新旧任务号映射见 `docs/handoff/README.md` §3（旧 task-5 = 新 task-2；旧 task-4 = 新 task-3 + task-5；旧 task-2 e2e 无对应；旧 task-1/3 对应新 task-1/6/2）。

**写作用域**：plugin-dev 只改根配置/测试/README/发布文档/CI 草案；growth-ops 只改 `docs/growth/**`；video-finisher 只改 `promo/**`；lead 负责 `docs/handoff/**`，并在三角色收尾后为交接自洽对 `promo/README.md`、`promo/storyboard.md`、`promo/checks/checklist-4b.md`、`docs/growth/dafeiyu-video-checklist.md`（仅状态/大小口径）与 `docs/release-readiness.md`（§9.8 等）做了整合性小改；无并行写入冲突。

## 4. 各线完成内容

### 4.1 开发与发布工程（plugin-dev，lead 复核）

- **CRLF 根因**：新环境 `git core.autocrlf=true` 使工作树的 `skills/live-subscriber/SKILL.md` 为 CRLF，而 `test/host.test.mjs:201` 以 `^---\n...` 断言 LF 开头，导致 `npm test` 61/62。不是产品逻辑缺陷，而是跨平台检出/测试脆弱性。
- **修复**：
  - 新增 `.gitattributes`：`* text=auto eol=lf`；二进制扩展名（png/jpg/jpeg/gif/webp/ico/mp4/mov/webm/wav/mp3/ogg/woff/woff2/ttf/otf/pdf/zip/gz/tgz）标 `binary`，防止图片/成片被文本规范化；提交时仓库文本统一 LF。
  - `test/host.test.mjs` 将 SKILL.md 的 front matter 断言改为接受 LF 或 CRLF：`assert.match(skill.content, /^---\r?\nname: live-subscriber\r?\n/);`，并加说明注释；未改产品行为。
- **复验**：`npm test` **62/62 pass / 0 fail**（固定 5 个单测文件，约 7.0 s，hermetic，无网络/真实模型）；`npm run check:package` 通过（13 files、80 kB、`live-subscriber-0.3.8-demo.tgz`、版本 `0.3.8-demo`、`private=true`）。
- **tarball 差异**：旧报告 78 kB / 本轮 80 kB；本轮不同次 `npm pack --dry-run` 原始大小 81,612 B 与 82,272 B（均 80 kB，entryCount/内容一致；gzip 头/压缩元数据差异），非文件内容变化；详情见 `docs/release-readiness.md` §9.4。
- **README 同步**：中文 L122、目录树、Roadmap 与英文段落统一为「仓库当前无 `.github/workflows/ci.yml`、无生效 CI；唯一副本是归档草案 `docs/handoff/assets/ci-workflow.draft.yml`；e2e job 已注释停用；启用需 workflow scope/网页端 + 用户批准 + GitHub 首跑（含 Linux）；恢复 e2e 需用户明确同意」。目录树补充 `docs/handoff/`、`docs/growth/`、`promo/`、`.gitattributes` 等真实条目。
- **CI 归档草案复审**（`docs/handoff/assets/ci-workflow.draft.yml`）：归档只读副本、不生效；unit job 在 ubuntu-latest + windows-latest 运行 `npm ci`、`npm test`、`npm run check:package`（包门禁不再仅限 Linux）；e2e job 注释停用并保留原定义；publish job 保持注释且未纳入；未新增 secrets/发布动作。**没有启用/推送/运行 CI**。
- **审计**：`docs/release-readiness.md` 保留旧 §1–§8 历史并加时间注，新增 §9（环境/根因/复跑/差异/CI/遗留/文件清单）与 lead 的 §9.8 终验补注。旧路径 `D:\lyw\...` 为历史，新环境为 `D:\project\live-subscriber`。

### 4.2 增长与传播（growth-ops，task-2 = 旧 handoff task-5）

- 新增 `docs/growth/dafeiyu-playbook.md`（414 行 / 65,390 B，13 节）与 `docs/growth/dafeiyu-video-checklist.md`（103 行 / 21,301 B；含给视频的 ≤10 条清单、§4 治理补注与 §5 执行回执）。
- 对既有四份均为**纯增补**（无删除既有结论）：`market-research.md`（用户/生态/风险）、`launch-plan.md`（渠道/日历/资产/协作 + §13.9 执行回执）、`copy-pack.md`（合规文案/FAQ/禁用表述）、`video-brief.md`（成片增补要求）。改动局限 `docs/growth/**`。
- Playbook 要点：以公开报道/目录为证据并区分事实/推断/待验证；8 条一页结论；人群分层与需求；生态项目/许可对照；角色美术与许可风险 → **零使用第三方角色美术**；绿灯（原创通用鱼/鱼缸/摸鱼/鱼群意象、B 站单一渠道等）与红灯（小红书、冒充官方/联名、未授权美术、刷量、诱导 Agent 互动、真实用户信息等）；B 站「鱼鱼友好」信息屋、5 个内容角度、标题候选、互动纪律、停损线、两周建议计划（2026-12-18 至 12-31，仅建议未执行）、指标与验证、R11、证据缺口、来源清单、变更记录。
- 视频清单：10 条低成本调整（如片头/字幕段/CTA 的原创小鱼与 `独立开源 · 非官方 · 非联名`、`鱼塘友好 · 只读追更` 主句与只读边界、无字幕/边界段不出现 4b 文案、封面等）；video-finisher 10/10 采纳并落地，回执见 `dafeiyu-video-checklist.md` §5 与 `promo/checks/checklist-4b.md`。
- 授权与执行状态：`launch-plan.md` 的 **A1–A14** 仍需用户逐条确认，平台规则需发布前复核；本轮**未发布、未登录、未联系任何项目/官方/用户、未做外部互动**；未新增小红书渠道内容，仅在排除渠道记录中说明原因。

### 4.3 视频（video-finisher，4a/4b/9:16）

- **4a 基线**：修正 `promo/checks/cover-layout.json` 的绝对路径为相对，重渲染两版封面得到 baseline-4a（`e65c…`、`929b…`、`03be…`）；与旧封面逐像素对比 mean abs diff 0.16/255、>32 的像素 774/2,073,600（0.04%），仅字形抗锯齿边缘差异；重新目检无裁切；baseline-4a 证据保留，旧值仅历史。
- **4b 增补**：原创通用小鱼 `promo/src/generic-fish.svg`（手写、原创、无第三方角色美术；LF、4,126 B、sha256 `a6debe19735ea6233e05458f454413d5a1bdbce33cdb4d32c33a4a46b4a8f9bf`）；用于 16:9 S1/S2/S5 与 9:16 B2/B8；两版封面加入鱼与身份注记；未使用大肥鱼官方/第三方角色美术，不冒充官方/联名。BGM 为原创程序化合成；界面为示意动画、非真实录屏，人物/UP/数据/摘要为虚构演示。
- **16:9 终版**：`promo/final/live-subscriber-promo-16x9-1080p.mp4`，59.5 s，1920×1080，30 fps，H.264 High yuv420p 1785 帧，AAC LC 48 kHz 立体声（约 208 kbps，59.5 s）；24,590,381 B；sha256 `8d6f7aac3e3752492c6255a0ef83355ba5276894df05277f09d05fae0a683ed4`。成片 22 条字幕中英注记与只读边界完整；`verify/4b/report.json` `overall_ok=true`。
- **9:16 终版**：`promo/final/live-subscriber-promo-9x16-1080x1920.mp4`，36.0 s，1080×1920，30 fps，H.264 High yuv420p 1080 帧，AAC LC 48 kHz 立体声（约 205 kbps，36.0 s）；11,158,423 B；sha256 `826df6d1bca00f43ea3fa166ad4169c0b94c98b627ffe8b30fedd9a34b12ad38`。BGM 复用 36 s 音轨（`out/audio-9x16.wav` 6,912,044 B）。9:16 是主片信息的竖版 cutdown，**不是逐字等价、无独立 SRT/旁白**；B5 未加鱼（按注记优先），B8 末帧含完整身份/只读注记；偏差已记入 `promo/checks/checklist-4b.md` §3 与 `promo/README.md` §8。
- **封面**：`promo/final/cover.png` 1920×1080，1,194,229 B，sha256 `95d9d25f3d88429ba088d691d0ce28adb2efa0b4cff5b66ad8bad658af0d644e`；`promo/final/cover-9x16.png` 1080×1920，988,655 B，sha256 `d7919608dd8a1608754f8e5561c742cddaf406deacc0209613f2aad9346fba6d`。
- **证据**：`promo/README.md`（交付/规格/许可/重建命令/限制/证据索引）、`promo/storyboard.md`（分镜/事实/9:16/偏差/终版状态）、`promo/checks/**`（checklist-4b、dafeiyu-4b.json、factcheck*.json/md、portrait-layout、cover-layout、toolchain-sha256）、`promo/verify/**`（4b/9x16/baseline-4a、report/ffprobe/atoms/frames/contact sheets）。最终 4 件/旧哈希失效见 §5。
- **限制**：BGM 仅客观指标，未做人耳听审；平台转码/裁切/压缩未验证（2 文件 > 10 MB 为上传时观察项）；9:16 无独立 SRT/旁白；`verify/baseline-4a/frames` 多 1 张辅助帧；详见 `promo/storyboard.md` §13。

### 4.4 lead 整合与终验

- 核对三角色回报、任务板与写作用域；修正交接时点文档漂移（promo/growth 文件由「未 commit」改为「团队角色收尾时点未 commit，lead 随后统一本地提交、未推送」；`generic-fish.svg` 由约 1.4 KB 改为实测 **4,126 B**；`checklist-4b.md` 引用的 growth checklist 大小改为 **21,301 B**；`docs/release-readiness.md` 增加 §9.8；`docs/growth/dafeiyu-video-checklist.md` 状态句对齐）。
- 独立复跑并核验（§6）：`npm test` 62/62、`npm run check:package`、`verify-4b` 57/0、16:9/9:16 事实扫描、Get-FileHash、ffprobe 与全片解码；查看 4b 抽帧、contact sheet 与两版封面。
- 编写 `docs/handoff/README.md`、本快照、`2026-12-18-team-state-v2.json`；本地提交与交接分支；更新共享任务与最终汇报。

## 5. 最终交付物、哈希与文档

| 交付物 | 规格 | 字节 | SHA-256 |
|---|---|---|---|
| `promo/final/live-subscriber-promo-16x9-1080p.mp4` | 59.5 s / 1920×1080 / 30 fps / H.264 High yuv420p / AAC LC 48 kHz stereo | 24,590,381 | `8d6f7aac3e3752492c6255a0ef83355ba5276894df05277f09d05fae0a683ed4` |
| `promo/final/live-subscriber-promo-9x16-1080x1920.mp4` | 36.0 s / 1080×1920 / 30 fps / H.264 High yuv420p / AAC LC 48 kHz stereo | 11,158,423 | `826df6d1bca00f43ea3fa166ad4169c0b94c98b627ffe8b30fedd9a34b12ad38` |
| `promo/final/cover.png` | 1920×1080 PNG | 1,194,229 | `95d9d25f3d88429ba088d691d0ce28adb2efa0b4cff5b66ad8bad658af0d644e` |
| `promo/final/cover-9x16.png` | 1080×1920 PNG | 988,655 | `d7919608dd8a1608754f8e5561c742cddaf406deacc0209613f2aad9346fba6d` |
| `promo/src/generic-fish.svg` | 原创通用鱼 SVG（LF，手写） | 4,126 | `a6debe19735ea6233e05458f454413d5a1bdbce33cdb4d32c33a4a46b4a8f9bf` |

旧交接/4a 哈希 `f706a2ad…`、`e65c6d35…`、`929b9fd0…`、`03bee117…`、`4c6672fa…`、`efa81870…` **全部失效，仅历史存档**。4a 基线证据目录 `promo/verify/baseline-4a/` 保留旧值但不得当作终版。

主要文档：`docs/handoff/README.md`、本文件、`docs/handoff/2026-12-18-team-state-v2.json`、`promo/README.md`、`promo/storyboard.md`、`promo/checks/checklist-4b.md`、`docs/growth/dafeiyu-playbook.md`、`docs/growth/dafeiyu-video-checklist.md`、`docs/release-readiness.md`、根 `README.md`、`docs/handoff/assets/ci-workflow.draft.yml`。

## 6. 验证矩阵（lead 终验实测）

| 检查 | 命令 | 结果 |
|---|---|---|
| 单测 | `npm test`（Node v22.20.0 / npm 10.9.3） | **62/62 pass，0 fail**，5 个固定单测文件，约 7.0 s；不含 e2e |
| 包门禁 | `npm run check:package` | `package check passed: 13 files, 80 kB tarball (live-subscriber-0.3.8-demo.tgz), version 0.3.8-demo, private=true` |
| 4b 机器复核 | `cd promo; node scripts/verify-4b.mjs` | `ok=true`；**checks=57，failed=0**；更新 `promo/checks/dafeiyu-4b.json` |
| 16:9 事实/禁用词/必现 | `cd promo; node scripts/factcheck.mjs` | `ok=true`；required 60 全过、forbiddenHits 0、pageErrors 0；0.05 s 采样 1191 帧 |
| 9:16 事实/禁用词/必现 | `cd promo; node scripts/factcheck-9x16.mjs` | `ok=true`；required 36 全过、forbiddenHits 0、pageErrors 0；0.05 s 采样 721 帧 |
| 交付哈希 | `Get-FileHash -Algorithm SHA256 promo/final/*` | 4 件与 §5 及 promo 文档一致 |
| 规格/解码 | `promo/.tools/bin/ffprobe.exe`；`ffmpeg.exe -v error -i <mp4> -f null -` | 16:9/9:16 规格同 §5；两次全片解码 exit 0、stderr 0 字节 |
| 视觉 | lead 读取 4b 抽帧/contact sheet 5 张、封面与 9:16 帧；video 逐项审计 | 无裁切/溢出/乱码；身份注记与只读边界可见；9:16 B5 偏差已知并记录 |

**未验证/未执行**（不得当作已通过）：

- `npm ci` 本轮未重跑（`node_modules` 为预装）；Linux 任一命令未实跑；`.github` CI 未启用/未运行。
- `npm run test:e2e` 未执行；e2e 线保持停止；`test/e2e` 不完整（06–08 与 `docs/qa/e2e-report.md` 缺失），05-notifications 历史不稳定。
- 真实 DSH 进程安装/重载、真实 B 站账号登录/搜索/同步/字幕/动态、真实 DSH 默认模型摘要与成本均未在本轮复验；旧报告中的真实账号/模型联调是历史人工记录。
- 音频未做人耳听审；未做平台转码/上传测试；未做真实发布/Release/npm publish；未做外部通知/社区互动。

## 7. 风险、偏差与已知限制

1. **推送缺口（最高优先）**：本轮仅在本地提交；远端仍是 `369e37a`，新环境不能直接拉取。用户需在有凭据环境推送或复制工作树。
2. **发布 NO-GO**：`private:true`、`0.3.8-demo` 未动；无发布凭证/授权；明确需用户先决定版本、是否解除 private、发布渠道并完成真实环境冒烟。`docs/release-readiness.md` §1/§9.8 继续适用。
3. **CI**：只有归档草案；无 `.github/`；e2e job 注释停用；启用需 workflow scope/网页端 + 首跑；不得把草案当绿。
4. **视频**：9:16 B5 未加鱼（清单 10/10 采纳但该处按注记优先裁剪，已记录）；无独立 SRT/旁白；BGM 客观指标通过但未人耳听审；baseline-4a 多 1 张辅助帧；平台压缩/裁切未验；>10 MB 上传提示为观察项。详见 `promo/storyboard.md` §13 与 `promo/checks/checklist-4b.md` §3。
5. **增长**：内容为待授权建议稿，非既成事实；部分生态/风险结论依赖公开目录与报道（B/C 级证据已在 playbook 标出），发布前需重新核实；涉及平台规则/授权的 A1–A14 必须由用户逐条确认；未联系任何第三方。
6. **产品既有遗留（本轮未修）**：超长字幕截断与 SUM-02 分段偏差；分页上限仅告警不续页；Markdown 导出未转义；损坏 state/分片无恢复；详见 `docs/release-readiness.md` §5/§9.6。
7. **文本 CRLF 快照**：见 §2；交付二进制哈希不受影响；重新克隆后的 `dafeiyu-4b.json` 源文件哈希可能随 LF 规范化重算，重跑 `verify-4b` 即可，不应据此判定回归。

## 8. 开放决策与下一步

需用户拍板的事项：

1. 是否授权把本轮本地提交推送到 `origin`（`main` 与/或 `handoff/2026-12-18-team-resume`）。
2. 是否授权启用 CI（需 workflow scope/网页端 + 首次运行），以及是否恢复/完善 e2e 线（当前停用）。
3. 是否在真实环境做发布前冒烟（真实 DSH 安装/重载、真实账号登录/搜索/追新/字幕/摘要/通知、真实模型额度），以及在哪个版本号/是否解除 private 后发布（当前 NO-GO）。
4. 增长方案 A1–A14 授权的逐条确认、发布渠道/时间与平台当期规则复核；任何外部发布/互动/社区联络均需另获明确授权。
5. 视频是否进一步做人耳听审、9:16 独立字幕/旁白、平台转码测试或重录；当前 4 件交付物可作为本轮终版使用。

最短恢复路径见 `docs/handoff/README.md` §8。新团队第一步应 `git log -1 --format='%H %s'`、`git status --short`，读本目录三份新文档；先向用户确认范围，**不要默认恢复 e2e，不要默认发布或触发外部动作**。

## 9. 历史关系与检查表

- 旧 18:08 快照：`2026-12-18-team-checkpoint.md`（首轮暂停；旧哈希、旧成员/task 状态、旧路径）与 `2026-12-18-team-state.json`（schema v1）保持原样仅作历史；本轮未用其过时事实覆盖新结论。
- 本轮交付自检：`docs/handoff/README.md` 完成；本快照完成；state-v2 完成；开发/增长/视频产物落盘；独立复跑通过；本地提交与分支建立；task-4 完成；最终汇报。**未完成项仅剩推送/CI 启用/发布及用户授权/真实环境验证（见 §7–§8）。**
