# Live Subscriber 发布就绪审计（0.3.8-demo → 1.0.0 正式版）

- 审计日期：2026-12-18
- 审计基线：`main` 分支 `cc8c454`（工作树含本报告所述修改，尚未提交；最新核对时 `HEAD` 仍为 `cc8c454`）〔历史记录；2026-12-18 18:08 的检查点已提交并推送为 `369e37a`，新一轮复验见 §9〕
- 环境：Windows，Node v22.20.0，npm 10.9.3
- 角色：插件开发工程师（task-1）；本报告与代码修改仅限该任务写作用域。`test/e2e/**`、`docs/qa/**`、`docs/growth/**`、`promo/**` 为其他角色并行产出，本任务未修改。

> **复验提示（2026-12-18 晚，新一轮交接环境）**：§1–§8 为首次审计的历史记录（原环境 `D:\lyw\live-subscriber`、原基线 `cc8c454`）。新一轮复验在新环境 `D:\project\live-subscriber`、检查点提交 `369e37a` 上进行：CRLF 导致的单测失败已修复，`npm test` 62/62、`npm run check:package` 通过；**发布结论仍为 NO-GO**。最新环境、复跑数字、tarball 大小差异说明、CI 草案复审与遗留风险见文末新增的 **§9 交接环境复验（新一轮）**。旧条目保留原文，仅在过时指向处加注时间。

> **终验归档（lead，2026-12-18 晚）**：§9 是 plugin-dev 收尾时点的复验记录；其后 lead 已把全部团队产出统一做**本地提交（未推送）**。本文 §9 中的“未提交/未推送/本轮无 commit”均指开发角色收尾时点，最终状态以 [交接索引](handoff/README.md)、[续作与再交接快照](handoff/2026-12-18-resume-checkpoint.md) 与下文 **§9.8** 为准。

> **发布后状态（lead，2026-12-19 11:50）**：本文 §1–§10 的「NO-GO / private: true / 未 npm publish / 未 push」均为发布前的历史结论。2026-12-19 用户授权后，GitHub 已推送（`origin/main` 快进到 `9b3182c`），**`live-subscriber@0.3.8-demo` 已发布到 npm 公共 registry 且 `latest` 指向它**，npm 账号已启用 passkey 2FA、一次性发布 token 已撤销；详见文末新增的 **§11 发布记录** 与 [发布补记](handoff/2026-12-19-publication-addendum.md)。仍未做：GitHub Release/tag、CI 启用/首跑、e2e 重跑；这些仍是开放项。

> **v4 追加状态（lead，2026-12-19 14:15）**：按用户 13:35 的 5 点反馈重制的 **v4 成片/两版封面已交付**（`promo/final/live-subscriber-promo-16x9-1080p.mp4`，16,215,154 B，SHA-256 `A331BEA966B22E15A25CE7B0E840947A2C86E500B7B222F9A48C44B25426497B`，41.900 s，1257 帧），并已通过 **DSH 真实「插件 → 添加插件」流程**安装 `live-subscriber@0.3.8-demo`（当前 desktop profile 为 registry 包，不再是工作树 link）；根 `README.md` 安装段已改为 DSH 添加插件流程。**npm registry 上的 `0.3.8-demo` 未重新发布**（包内 README 仍为发布前版本；本次只更新 GitHub 仓库）。详见文末新增的 **§12 v4 交付与官方添加流程验证** 与 [v4 补记](handoff/2026-12-19-v4-promo-addendum.md)；§11 中 v3 成片/link 安装/85 kB 等为 11:50 时点记录。

> **1.0.0 正式版状态（lead，2026-12-19 16:00）**：用户 m04901 要求的 npm/GitHub 更新已完成。`live-subscriber@1.0.0` 已发布到 npm（`latest`，`2026-12-19T07:46:36.707Z`，13 files / 88,022 B / shasum `2c57271b…`），`main` 已推送 **`e565e69`**（`chore: release live-subscriber 1.0.0`），annotated tag **`v1.0.0`** 与 GitHub Release [`live-subscriber 1.0.0`](https://github.com/Rndlab/live-subscriber/releases/tag/v1.0.0)（Latest）已创建；临时发布 token 已撤销。Node 22.23.5 下 `npm test` 76/76、`check:package` 通过；干净安装与 DSH 内「更新到 1.0.0」均通过，5 订阅/12 视频/23 动态/4 日报数据完好。**仍为 NO-GO 的事项仅限未做的 CI/e2e/9:16 等，不涉及本次 1.0.0 版本发布**；详见 **§13** 与 [1.0.0 发布补记](handoff/2026-12-19-v1.0.0-release-addendum.md)。§11–§12 中 npm 仍为 0.3.8-demo、无 tag/Release、DSH 安装 0.3.8-demo 等均为当时记录。

> **中文字幕稿状态（lead，2026-12-19 17:10）**：按用户 m05426「另外视频要附带中文字幕，使其他agent也能获取到字幕」，`promo/final/` 新增 19 条中文字幕 `live-subscriber-promo-16x9-1080p.zh.srt` / `.zh.vtt`、全稿 `live-subscriber-promo-16x9-1080p.transcript.zh.md`（速览 + 逐句字幕 + 8 场景全部画面文字）与内嵌中文软字幕附加版 `.zh-subtitled.mp4`（`mov_text`，default=0）；主成片未重编码，仍 **`75D6E6B1…8643` / 17,131,511 B / 44.300 s / 1329 帧**；两版 v4.2 封面未改。详见 **§12.8**、[v4 补记](handoff/2026-12-19-v4-promo-addendum.md) §10 与 `promo/final/README.md`。

> **B 站发布状态（lead，2026-12-19 17:59，最新）**：按用户 m05909「目前没问题 你来决定后投稿」授权，v4.1 成片已由当前已登录的 B 站账号「爪哇莫斯」UID 1223185756 在网页投稿并公开：**`BV11jULz4Edy`**（<https://www.bilibili.com/video/BV11jULz4Edy>，aid `117812362223132`，2026-12-19 17:53:47 +08，公开可播，创作者中心「已发布」）。最终标题由用户 m06106 手动定为 47 字「关注越多越漏看？订阅 UP 主，把更新读成图文日报｜DSH插件 | 直播回放、投稿、动态都能读」；创作声明由用户改为「含AI生成内容」；分区 人工智能；8 tag = `deepseek harness 插件`、`图文日报`、`插件`、`开源项目`、`DSH`、`直播总结`、`AI工具`、`DeepSeek`（`DeepSeek Harness` 被平台判为话题专用，按调研备选换为 `DeepSeek`；无 `直播回放`/`live-subscriber`）；简介 764 字模板 A；4:3 封面用 Lead 派生 1440×1080 适配版（`promo/out/bilibili/cover-4x3.png`，忽略目录，不改 `promo/final` 原图），16:9 用 v4.2 `cover.png`；成片未改。用户随后在「视频字幕管理」上传中文字幕：列表 `中文 / 已发布 / 26-12-19 17:54:59`、视频管理「当前字幕: 1」（匿名 player API 暂未返回 subtitle，观众端 CC 未独立验证）；公开页已发布并**置顶** 1 条 231 字安装/反馈评论（页面「置顶」徽标确认）。**仍未做**：CI 启用/首跑、e2e 重跑、9:16 成片；增长渠道外部发布以 B 站本次为唯一外部发布。详见 **§14** 与 [B 站发布记录](handoff/2026-12-19-bilibili-publication.md)。

## 1. 结论

**质量结论：代码达到「发布候选（release candidate）」质量，本轮未发现尚未关闭的高置信代码缺陷。**

- 基线 `npm test` 为 56/56 通过；修复并补充回归测试后为 **62/62 通过**（5 个单测文件，0 失败）。
- 独立端到端套件 `npm run test:e2e` 在本次最终核对时 **27/27 通过**（`test/e2e` 由 e2e-qa 并行维护，数量仍可能增长，最终以 `docs/qa/e2e-report.md` 与入库后复跑为准）。
- `npm run check:package`（`npm pack --dry-run` 真实 tarball 门禁）通过：13 个文件、约 78 kB，`private=true` 保持不变。
- 本轮补齐了 CI 草案与发布清单，未执行任何 `npm publish`、`git push`、GitHub Release、外部服务调用或真实账号操作。

**发布结论：当前不可直接发布（NO-GO for publish）。** 阻塞项均为流程、授权与真实环境验证缺口，而非已知单元/端到端测试失败：

1. `package.json` 仍为 `"private": true`、版本仍为 `0.3.8-demo`，README 仍将产品定位为 demo；解除 `private`、确定正式版本号与是否作为预发布（`next`/`beta` tag）需用户拍板。
2. 本轮所有改动与并行产物都还在工作树，未提交、未推送；`test/e2e/`、`docs/`、`promo/` 等仍为未跟踪文件，需用户确认提交范围与推送授权。〔历史状态；2026-12-18 18:08 检查点 `369e37a` 已提交并推送至 `main` 与 `handoff/2026-12-18-team-checkpoint`；新一轮改动在开发收尾时仍未提交，随后由 lead 统一做本地提交（未推送），见 §9.8〕
3. `.github/workflows/ci.yml` 只是本地草案：尚未推送（推送 workflow 需要带 `workflow` scope 的授权或 GitHub 网页端操作），也从未在 GitHub 上运行；Linux 首次运行结果未知（本机只在 Windows + Node 22.20 验证）。〔2026-12-18 晚复验确认：新环境仓库没有 `.github/` 目录，仅剩归档草案 `docs/handoff/assets/ci-workflow.draft.yml`；草案的 e2e job 已按停线决定注释停用，见 §9.5〕
4. 真实环境验证缺口：本轮单测与端到端测试均使用本地模拟的 DSH Host、B 站接口与模型流；没有在真实 DSH 进程里重新加载插件，也没有用真实 B 站账号与真实默认模型复验（仓库所说的真实账号联调是此前的人工记录，CI 无法复现）。
5. npm 发布凭证（`NPM_TOKEN`/2FA）、GitHub tag/Release、npm 公共注册表可见性等外部动作都需要用户授权或亲自执行。

建议推进顺序见第 6 节；需用户拍板的事项见第 7 节。

## 2. 审计范围与方法

对照 `README.md` 与 `docs/requirements.md`，逐项审阅了：

- 登录与凭据：扫码登录、Cookie 刷新、DSH 凭据库读写、非 RPC 队列的 `login.confirm` / 重登录标记路径；
- 订阅搜索：B 站 WBI 用户搜索解析、搜索候选标记、唯一完全同名直加、重复 UID；
- 追新与回填：`new`/`backfill` 阈值、分页上限、基线推进、回放合集/列表发现、动态同步、关键词匹配与容错；
- 字幕、标题速览与重试：字幕选择与解析、无字幕标题速览缓存与失败降级、退避重试、强制恢复；
- 日报/导出/聚合：缓存复用、模型署名、空日、今日日报、回填自动生成、Markdown 导出、周/月报聚合；
- 通知：开关、队列/基线、直播与内容轮询、30 秒到期与点击停止；
- 存储迁移：v1 → v2、日报分片、原子写、并发保存、状态规范化；
- Host/Client 边界与打包：私有 RPC、4 个工具、skill、`cordis.patch.yml`、`files` 白名单、`exports`、图标/双语元数据。

先跑基线再改代码：修复前 `npm test` → 56 tests / 56 pass / 0 fail。随后按「高置信真实缺陷优先、设计取舍只记录不改契约」原则修复；每项均补回归测试。Host/Client 边界与打包结构本轮未发现需要修改契约的问题。

## 3. 已修复项

| # | 严重度 | 问题与影响 | 修复 | 回归测试 |
|---|--------|------------|------|----------|
| F1 | 高 | **冷启动首个调用绕过持久化状态**：`_withAuth()` 原先直接 `_readGrant()`，fresh service 实例首次调用搜索/同步等鉴权路径时，`this.state` 还是空的，`subscribed`、`needsRelogin` 等标记基于空订阅计算；登录态恢复标记还可能以空状态为底写回。 | `_withAuth()` 开头 `await this._ensureState()`，再读取凭据与刷新 Cookie，确保任何鉴权路径先加载 `state.json`。 | `test/service.test.mjs`：`a fresh service loads persisted state before search or auth recovery touches it` |
| F2 | 中 | **用户名搜索重复 UID**：B 站搜索响应可能跨结果块重复同一 UP 主，候选列表出现重复项，且同一 UID 可能被再次确认订阅。 | `BiliClient.searchUsers()` 用 `Set<mid>` 去重、保留首次出现并保持 `mid` 为数字；`total` 仍为接口原值。 | `test/bilibili.test.mjs`：`searchUsers lists each creator UID at most once when Bilibili repeats a row` |
| F3 | 中 | **全缓存日报的模型署名错误**：切换 DSH 默认模型后重新生成日报，若所有字幕总结、标题速览与 overview 都命中缓存（本轮零次模型调用），原逻辑仍按 `okItems.length \|\| briefItems.length` 把新默认模型写进 `report.model`，与「记录实际生成模型」的语义不符。 | 记录 `summaryUsedModel` / `briefUsedModel` / `overviewUsedModel`：只有本轮真正新生成过内容才署名当前 `selection`；复用旧 overview 时沿用 `previous.model`；否则回退条目自身记录的原模型（`_titleBrief` 改为返回 `{ brief, generated }`）。 | `test/service.test.mjs`：`a fully cached report keeps its original model attribution when the default model changes` |
| F4 | 高 | **分页到上限后静默漏收**：`new` 模式最多 5 页、`backfill` 10 页；达到上限且仍未到基线时循环直接结束，较早内容不会被检查，结果与 UI 没有任何提示；README 的「逐页检查到基线为止」在超限场景下不成立。 | 对普通投稿、手动合集、回放合集、UP 主动态四路，在「到达页数上限且未到基线」时向本次 `results[].warnings` 写入明确中文告警（含页数、约多少条与「可能未收录」）；`index.js` 原本已把 `warnings` 打进工具输出，另在 `client.js` 的 `syncSummary` 中把 `results[].warnings` 以 `⚠` 加入同步结果通知，保证页面点「同步」的用户也能看到。 | `test/service.test.mjs`：`a feed that reaches the page cap before its baseline warns instead of silently dropping older items`；`a collection or replay collection that hits the page cap reports which list may be incomplete`；`test/client.test.mjs` 的 UID 直接订阅用例断言告警进入通知文本 |
| F5 | 中 | **并发保存竞争与临时文件冲突**：登录确认、重登录标记等路径在 RPC 串行队列之外调用 `_save()`，可能与队列中的报告生成/后台轮询保存并发；`writeAtomic` 原先固定使用 `${file}.${pid}.tmp`，并发时可能互相覆盖临时文件或 `rename` 失败（ENOENT），并可能让旧快照后落盘。 | `JsonStore.save()` 通过 `_saveTail` 把同一 store 的保存串行化，失败只拒绝本次调用且不毒化后续队列；`writeAtomic()` 使用进程内递增的唯一临时名，失败时清理残留临时文件后重新抛出。 | `test/service.test.mjs`：`overlapping saves on one store are serialized, and a failed save does not poison the queue`（用真实 writer 验证先后顺序、失败后不阻塞、最终文件为最后一次快照） |
| F6 | 低 | **测试/文档事实漂移**：`test/manifest.test.mjs` 仍断言 `scripts.test === 'node --test'`；README 写「5 个测试文件 56 项」「未配置 GitHub Actions CI」、目录树与发布清单缺少新增资产。 | manifest 测试改为校验 `scripts.test` 明确列出 5 个单测文件、不含 `e2e`、`test:e2e` 为 `node --test "test/e2e/*.test.mjs"`；README 同步为 62 项、测试分层、目录树、发布清单、Roadmap 与 CI 草案状态；英文段落同步更新。 | `test/manifest.test.mjs`；`npm test` 全量 |

### 新增发布资产

- `scripts/check-package.mjs` + `npm run check:package`：对 `npm pack --dry-run --json` 的真实清单断言 13 个必需运行时文件齐全、测试/文档/推广物料/脚本/依赖/环境文件/日志/tarball 均未混入、`private === true`、`test:e2e` 脚本未被改坏。它不发布任何东西，也不随包发布。
- `.github/workflows/ci.yml`（**本地草案，未推送、未运行**）：`unit` job（ubuntu-latest + windows-latest，Node 22.x：`npm ci` → `npm test` → Linux 上 `npm run check:package`）与 `e2e` job（ubuntu-latest，Node 22.x：`npm ci` → `npm run test:e2e`）；`permissions: contents: read`、并发取消；发布 job 仅以注释模板形式保留，需 `workflow_dispatch`、`private` 解除与 `NPM_TOKEN`，不在本草案中启用。
- `package.json` scripts：`test`（固定 5 个单测文件）、`test:e2e`（`test/e2e/*.test.mjs`）、`check:package`。这样 `npm test` 不再把 `test/e2e/helpers/*.mjs` 误计为测试，也不会让端到端用例数量波动影响单测口径。

## 4. 验证命令与结果

以下均为 2026-12-18 在本机 `D:\lyw\live-subscriber` 的最终一次核对结果（改动完成后）。〔历史记录：原审计环境，旧数据；新环境复验见 §9.3〕

| 命令 | 结果 |
|------|------|
| `npm test` | **tests 62 / pass 62 / fail 0**，5 个测试文件，约 9.4 s |
| `npm run test:e2e` | **tests 27 / pass 27 / fail 0**，约 3.6 s（独立端到端套件，本地模拟 B 站/模型；e2e-qa 仍在并行扩充，以最终入库版为准） |
| `npm run check:package` | `package check passed: 13 files, 78 kB tarball (live-subscriber-0.3.8-demo.tgz), version 0.3.8-demo, private=true`〔原记录；新环境实测 80 kB / 81,612 bytes，差异说明见 §9.4〕 |
| `npm pack --dry-run --json` | `entryCount=13`：`LICENSE`、`README.md`、`package.json`、`index.js`、`client.js`、`cordis.patch.yml`、`icon.svg`、`lib/bilibili.js`、`lib/service.js`、`lib/store.js`、`locale/en.json`、`locale/zh.json`、`skills/live-subscriber/SKILL.md`；无 `test/`、`docs/`、`scripts/`、`.github/`、`promo/`、`node_modules/` |
| 修复前基线 `npm test` | tests 56 / pass 56 / fail 0（用于对照） |

**e2e 稳定性观察（需 e2e-qa 关注，`test/e2e/**` 不在本任务写作用域）：** 2026-12-18 17:14–17:22 的多次全量 `npm run test:e2e` 中，有两次运行在 `test/e2e/05-notifications.test.mjs` 失败（第一次 1 项失败，第二次 3 项失败：仅 `live` 开播提醒入队，`video`/`dynamic` 提醒未入队），随后单独运行该文件 4/4 通过、全量套件 27/27 通过；期间 e2e 文件最后修改时间均为 17:05，未再改动。用相同步骤单独复现（基线轮询 → 新投稿+新动态 → 再轮询）时三条提醒均正常入队，因此更像端到端夹具/时序相关的偶发问题（或当时并行负载），未定位到插件侧稳定缺陷；e2e 由 e2e-qa 维护，已同步 risk。`npm test` 单测在全部复跑中稳定为 62/62。

**本轮未执行、因此不能声称已验证：**

- 真实 DSH 进程安装/重载插件与界面冒烟（本轮 Host 为 mock harness；仅历史记录声称做过真实账号联调）；
- 真实 B 站账号登录、订阅搜索、回放合集追新/回填、字幕与动态、真实风控行为；
- 真实 DSH 默认模型调用与总结质量、模型成本；
- 在 GitHub 上运行 `.github/workflows/ci.yml`（含 ubuntu-latest 兼容性）；
- `npm publish`、GitHub Release/tag、任何外部平台发布。

## 5. 发布阻塞与剩余风险

### 5.1 发布阻塞（提交/发布前必须处理，均需用户拍板或授权）

| 阻塞 | 现状 | 需要谁/如何解除 |
|------|------|-----------------|
| 包仍为私有 | `package.json`: `"private": true` | 用户明确同意正式发布后，在单独提交中移除 `private`；本轮按要求未改 |
| 版本仍为 demo | `version: "0.3.8-demo"`、README 定位 demo | 用户决定首发版本号与 dist-tag（预发布/稳定） |
| 未提交/未推送 | 修改与新增文件均在本地工作树；`test/e2e/`、`docs/`、`promo/` 含未跟踪文件〔历史；检查点 `369e37a` 已提交并推送，当前新一轮改动仍未提交/未推送〕 | 用户/lead 确认提交范围（是否纳入 e2e、qa/growth 文档、promo 资产）并授权 commit/push |
| CI 未上线 | `.github/workflows/ci.yml` 仅为本地草案，未运行过〔2026-12-18 晚：新环境无 `.github/workflows/`，仅 `docs/handoff/assets/` 归档草案；e2e job 已注释停用，见 §9.5〕 | 用带 `workflow` scope 的授权推送或网页端添加；首次运行观察并修复 Linux 差异 |
| 真实环境未复验 | 仅本地 mock；未重载真实 DSH，未做真实账号/真实模型复验 | 发布前由用户在可控环境安装 `npm pack` 产物冒烟：登录、搜索订阅、追新/回填、日报/导出/聚合、通知、卸载清理 |
| 发布凭据与平台动作 | 无 `NPM_TOKEN`/登录；未建 tag/Release | 用户提供发布权限或亲自执行；`npm publish` 永不放入本轮自动动作 |

### 5.2 未修复的已知限制与设计取舍（未擅改契约，需产品决策）

1. **超长字幕截断**：`transcriptForModel()` 会把超长字幕中间省略到约 16000 字后单次调用模型；`docs/requirements.md` 的 SUM-02 提到「超长字幕分段覆盖全部」，当前实现与该表述存在偏差。改动会显著影响 token 成本、摘要质量与失败语义，属产品/成本取舍；本轮只记录，建议要么实现分段汇总（需新测试与提示词设计），要么在 README/需求中明确这一上限。
2. **分页上限只告警、不自动续页**：本次修复保证不再静默漏收，但达到 5/10 页后更早的条目当次仍未检查；`_syncOne()` 在截断时仍会更新 `lastSyncAt`（界面展示用；`new` 的筛选阈值取自 `baselineAt`），未检查条目需靠后续 `backfill` 补齐。更彻底的方案（截断时自动续页/不更新 `lastSyncAt`/提示用户回填的交互）会改变同步契约与请求量，建议后续单独立项。
3. **同步告警仅展示在当次结果中**：告警进入同步工具输出与页面同步通知（toast 文本会较长），不落盘为持久告警、不弹确认框。
4. **Markdown 导出未做特殊字符转义**：`_reportMarkdown()` 直接拼接视频标题、简介与动态原文；含 `[`、`*`、`#` 等字符时可能影响导出排版，属低风险，本轮未改。
5. **损坏数据文件容错**：`state.json` 或日报分片若不是合法 JSON，`JsonStore.load()` 会抛出（仅 v1 迁移有 `.bak` 备份）；无自动修复或隔离坏分片机制。属低概率故障，建议后续加降级或备份轮转。
6. **既有 demo 限制（README 已声明，未改变）**：仅单 B 站账号；仅 B 站中文字幕，无本地 ASR、无音视频下载；B 站非官方接口可能变动/风控；通知仅 DSH 底部栏，无系统通知/外部 IM/Webhook；无弹幕/直播流录制；无定时日报（周/月报只聚合已有日报）；历史日报无自动清理/压缩。
7. **模型署名语义**：F3 后 `report.model` 表示「实际生成过内容的模型」；纯缓存重建保留原署名。若产品希望改为「本次使用的默认模型」，需要重新定义展示契约。
8. **真实环境风险**：真实 B 站搜索/动态/字幕接口与真实模型的稳定性、限流、输出质量无法由本地 mock 覆盖；首次真实发布前的人工冒烟不可省略。

## 6. 下一步建议（按优先级）

- **P0（发布前，需用户授权）**
  1. 由 lead/用户确认提交范围，提交本轮源码、单测、`scripts/check-package.mjs`、`.github/workflows/ci.yml`、README 与 `docs/release-readiness.md`；并行产物（`test/e2e`、`docs/qa`、`docs/growth`、`promo`）是否同批提交由用户决定。
  2. 推送后用带 `workflow` scope 的授权启用 CI，观察首次 `unit`（ubuntu + windows）与 `e2e`（ubuntu）运行；若 Linux 出现差异再修。
  3. 在真实 DSH 中安装 `npm pack` 产物做发布前冒烟（登录 → 搜索订阅 → 追新/回填 → 日报/导出/聚合 → 通知 → 卸载清理），并核对无真实凭据/订阅数据被写入仓库或打包产物。
- **P1（发布动作，需用户明确拍板）**
  4. 决定正式版本号与 dist-tag，补发布说明/CHANGELOG（仓库当前无 CHANGELOG），解除 `private`，打 tag、创建 GitHub Release、执行 `npm publish`（建议带 provenance）；发布后核对 npm 页面与 `npm install` 安装结果。
  5. 按 `docs/growth/` 的渠道方案由用户决定对外推广动作；任何发帖/提交目录由用户授权执行。
- **P2（后续迭代）**
  6. 决策并处理「超长字幕分段 vs README 明示上限」；为 `_reportMarkdown` 增加转义；为损坏分片/状态增加恢复或备份策略；考虑把「分页截断」升级为自动续页或持久提示。
  7. 持续监控 B 站接口变更与风控；真实账号复验纳入每个发布候选的人工清单。

## 7. 需要用户授权或拍板的事项

1. 是否提交本轮全部改动，以及提交信息的规范；是否将 `test/e2e/`、`docs/qa/`、`docs/growth/`、`promo/` 纳入仓库。
2. 是否 `git push` 到 `github.com/Rndlab/live-subscriber`；是否推送 `.github/workflows/ci.yml`（需要 `workflow` scope）。
3. 是否解除 `private: true`、确定正式版本号（如 `0.4.0` / 保留 `-demo` 预发布）与发布渠道（npm 公共注册表、GitHub Release/tag）。
4. 是否提供/使用 npm 发布凭据（`NPM_TOKEN` 或用户本人执行 `npm publish`）。
5. 是否同意在发布前用真实 B 站账号与真实 DSH 默认模型做一次人工冒烟（涉及账号凭据、网络与模型调用）。
6. 是否要对「超长字幕分段汇总」与「分页上限自动续页」投入改造，还是先以文档明确限制。
7. 对外推广文案、渠道与时间表由用户确认后执行；本任务不联系任何外部服务、不发布内容。

## 8. 本轮改动文件清单

已修改（tracked）：

- `lib/bilibili.js` —— 搜索重复 UID 去重
- `lib/service.js` —— F1 冷启动状态加载、F3 模型署名、F4 分页截断告警
- `lib/store.js` —— F5 保存串行化、唯一临时文件与失败清理
- `client.js` —— 同步告警展示在页面同步结果通知
- `test/bilibili.test.mjs` —— 搜索去重回归
- `test/service.test.mjs` —— 冷启动、模型署名、截断告警、并发保存回归（+5 项；总 56 → 62）
- `test/client.test.mjs` —— UID 订阅用例增加同步告警展示断言（测试数不变）
- `test/manifest.test.mjs` —— 更新 scripts 约定断言
- `package.json` —— `test` 固定 5 个单测文件、新增 `test:e2e` 与 `check:package`
- `README.md` —— 测试数 62、测试分层、目录树、发布清单、Roadmap 与 CI 草案状态、英文段落同步

新增（untracked，待提交）：

- `.github/workflows/ci.yml` —— CI 本地草案（未推送）
- `scripts/check-package.mjs` —— tarball 发布门禁
- `docs/release-readiness.md` —— 本报告

未修改：`index.js`、`locale/**`、`skills/**`、`cordis.patch.yml`、`package-lock.json`、`docs/requirements.md`、`test/host.test.mjs`，以及并行产物 `test/e2e/**`、`docs/qa/**`、`docs/growth/**`、`promo/**`。〔以上为 2026-12-18 首轮审计的历史清单；新一轮已修改 `test/host.test.mjs`、新增 `.gitattributes`、更新 CI 草案副本与本报告，见 §9.7〕

## 9. 交接环境复验（新一轮，2026-12-18 晚）

> 本节为 2026-12-18 晚在新环境按 `docs/handoff/2026-12-18-team-checkpoint.md` 重新组建团队后的复验记录。§1–§8 是首轮审计的历史记录，保留原文；首轮发布结论与未验证项不因本节而失效。

### 9.1 环境与基线

- 仓库：`D:\project\live-subscriber`（新环境；首轮 `D:\lyw\live-subscriber` 为历史路径，本环境不存在）
- 系统：Windows；`git core.autocrlf=true`（Git for Windows 全局配置）
- Node：`v22.20.0`（`D:\project\.tools\node-v22.20.0-win-x64`，每次运行前加入 PATH）；npm：`10.9.3`；根 `node_modules` 已由 `npm ci` 预装（本轮未重跑 `npm ci`）
- Git 基线：`main` @ `369e37a0fbad8a263ac36433fdeebd72486acf32`（`chore: checkpoint team handoff state for 0.3.8-demo`）；本轮开始前工作树干净；本轮未 commit/push
- 元数据：`version 0.3.8-demo`、`private: true`、`engines.node >=22` 均保持不变
- 本轮只做开发/发布工程复验；未修改 `test/e2e/**`、`docs/qa/**`、`docs/growth/**`、`promo/**`，未改 `docs/handoff/**` 其他文件（仅审阅并修订归档的 CI 草案副本）

### 9.2 CRLF 根因与修复

**现象**：本轮首次 `npm test` 为 61/62，唯一失败为 `test/host.test.mjs:201`（用例 `host registers private RPC, four tools and one runtime skill, then cleans them up`）：断言 `^---\nname: live-subscriber\n` 不匹配，实际 `skill.content` 以 `---\r\nname: live-subscriber\r\n` 开头。

**根因**：不是产品缺陷。仓库原先没有 `.gitattributes`，而本机 `core.autocrlf=true`，因此已跟踪文本文件在索引中为 LF、工作树被检出为 CRLF（`git ls-files --eol` 显示 `skills/live-subscriber/SKILL.md` 等全部为 `i/lf w/crlf`）。`index.js:233` 用 `readFileSync(..., 'utf8')` 原样读取 `SKILL.md` 并注册为运行时技能，`test/host.test.mjs:201` 的断言只接受 LF，故在 Windows 工作树失败；Linux/CI 或 `core.autocrlf=false` 环境不复现。产品行为无需改动，本轮未改任何运行时源码。

**修复**：

1. 新增 `.gitattributes`：`* text=auto eol=lf` 让文本文件在任意平台（包括 `core.autocrlf=true` 的 Windows）检出为 LF；`*.png`、`*.mp4` 等用 `binary` 明确标记为二进制（`-text -diff -merge`），不参与换行转换/合并/文本 diff。
2. `test/host.test.mjs:201` 的断言放宽为 `/^---\r?\nname: live-subscriber\r?\n/`，对 LF 与 CRLF 都成立，并加注释说明；只改测试，不改产品。
3. 将当前工作树中的 `skills/live-subscriber/SKILL.md` 重新检出（删除后 `git checkout --`），现为 LF；其他成员正在编辑的文本文件未批量重写，仍可能暂时是 CRLF，但 Git 归一化后与索引一致、`git status` 不会误报，后续新检出/克隆会按 `.gitattributes` 得到 LF。`test/host.test.mjs` 因含未提交改动，工作树暂保持 CRLF（测试文件自身行尾不影响断言）。

**验证**（Node v22.20.0；完整命令与结果见 §9.3）：

- `SKILL.md` 仍为 CRLF 时（修复后、重新检出前）：`npm test` → **tests 62 / pass 62 / fail 0**，证明测试对 CRLF 成立。
- 将 `SKILL.md` 重新检出为 LF 后：`npm test` → **tests 62 / pass 62 / fail 0**，`npm run check:package` 通过，证明 LF 同样成立、打包不受影响。
- 在临时 clone 中提交 `.gitattributes` 后，显式以 `core.autocrlf=true` 删除并重新检出文件：`SKILL.md` 首字节为 `2D 2D 2D 0A`（LF，`i/lf w/lf attr/text=auto eol=lf`）；5 个二进制资产（`promo/final/cover.png`、`promo/final/cover-9x16.png`、`promo/final/live-subscriber-promo-16x9-1080p.mp4`、`assets/icon-180.png`、`assets/icon-512.png`）checkout 前后 git blob hash 一致、未损坏。
- 主工作树 `git ls-files --eol`：`assets/icon-*.png`、`promo/final/*.png`、`promo/final/*.mp4` 均为 `i/-text w/-text attr/-text`；`skills/live-subscriber/SKILL.md` 为 `i/lf w/lf attr/text=auto eol=lf`。

### 9.3 复跑命令与结果

环境：Windows、Node v22.20.0、npm 10.9.3、HEAD `369e37a` + 本轮改动（工作树，未提交）。命令均先执行 `$env:Path = 'D:\project\.tools\node-v22.20.0-win-x64;' + $env:Path`。

| 命令 | 本轮实测结果 | 说明 |
|---|---|---|
| `npm test` | **tests 62 / suites 0 / pass 62 / fail 0 / cancelled 0 / skipped 0 / todo 0**（约 2.0 s） | 5 个文件：`test/bilibili.test.mjs`、`test/client.test.mjs`、`test/host.test.mjs`、`test/manifest.test.mjs`、`test/service.test.mjs`；`package.json#scripts.test` 显式列这 5 个，**不含 e2e** |
| `npm run check:package` | `package check passed: 13 files, 80 kB tarball (live-subscriber-0.3.8-demo.tgz), version 0.3.8-demo, private=true` | 真实 `npm pack --dry-run --json` 门禁；13 个文件与首轮一致 |
| `npm pack --dry-run --json` | **终验（README 同步后）**：`size=82272` B、`unpackedSize=282288` B、`entryCount=13`；task-6 时点（README 同步前）：`size=81612` B、`unpackedSize=280788` B、`entryCount=13` | 原始字节数；README 同步使 tarball 增 660 B、解包后增 1,500 B；两次均显示 80 kB。取整与差异说明见 §9.4 |
| `npm run test:e2e` | **未运行（本轮按要求不执行）** | e2e 线被用户停止；不恢复、不声称端到端通过；历史 27/27 与 05 偶发仅作历史记录 |

未运行项（因此不能声称已验证）：e2e 套件、`npm ci` 重装（复用预装 `node_modules`）、真实 DSH 进程安装/重载、真实 B 站账号与真实默认模型、GitHub Actions 实跑、任何发布/推送。

### 9.4 tarball 大小差异说明（78 / 79 / 80 kB）

- 首轮报告记 78 kB（`check:package` 输出），检查点快照记 79 kB，本轮 `check:package` 报 **80 kB**。三者都是 `Math.round(pack.size / 1024)` 的取整显示，不是文件数量或内容契约变化：本轮 `entryCount=13`、文件清单、版本 `0.3.8-demo`、`private=true` 与首轮完全一致。
- task-6 时点（README CI 同步前）原始值：`pack.size = 81,612` bytes（81,612 / 1024 = 79.70 → 80 kB），`unpackedSize = 280,788` bytes。为区分 CRLF 的影响，当时把 13 个打包文件按 LF 复制到临时目录后运行 `npm pack --dry-run --json`：`size = 81,308` bytes（仍为 80 kB）、`unpackedSize = 276,621` bytes。即 CRLF 仅使 tarball 增大 304 bytes（解包后增大 4,167 bytes），**不足以单独解释 78→80 kB**；旧值更可能来自首轮环境的 npm/tar/gzip 版本差异或当时文件快照。
- **终验（lead，全部文档/工具链落盘后）**：`pack.size = 82,272` bytes（82,272 / 1024 = 80.34 → 80 kB），`unpackedSize = 282,288` bytes；相较 task-6 时点增 660 bytes / 1,500 bytes，来自 `README.md` 同步 CI 现状后的体积增长（README 在 tarball 内，doc/、promo/ 不随包发布）。`entryCount=13`、文件清单、版本、`private=true` 不变，`check:package` 仍通过。旧环境 `D:\lyw` 已不在，旧值无法复现；后续文档引用请以终验值 `82,272` bytes / 80 kB（并注明取整口径与日期 2026-12-18）为准，发布记录建议写原始字节数。
- 该差异不影响发布门禁（门禁只断言文件清单、版本、`private`，不断言字节数或显示大小）；但后续文档引用 tarball 大小时应写明取整口径与日期，避免把 78/79/80 kB 误读为内容漂移。

### 9.5 CI 草案复审结论

- **现状**：新环境仓库中**不存在 `.github/` 目录**（`git ls-files .github` 为空）；检查点提交未包含 workflow（首轮 token 缺 `workflow` scope）。唯一副本是归档草案 `docs/handoff/assets/ci-workflow.draft.yml`；仓库上**没有生效的 CI，且从未在 GitHub 运行**。
- **审阅**：`unit` job（ubuntu-latest + windows-latest，Node 22.x，`npm ci` → `npm test` → package gate）与当前 `package.json` scripts、`engines.node >=22`、锁文件（`package-lock.json` 已跟踪，供 `npm ci` 与 setup-node `cache: npm` 使用）一致；`npm test` 已固定 5 个单测文件、不含 e2e；本机 Node 22.20.0 实测通过。`scripts/check-package.mjs` 已做 `\`→`/` 路径归一化且本机 Windows 实测通过，原 `if: runner.os == 'Linux'` 的限定没有必要。
- **本轮对草案副本的修订**（仅 `docs/handoff/assets/ci-workflow.draft.yml`；**未创建** `.github/workflows/ci.yml`，未启用/推送）：
  1. 更新头部状态与本地证据：注明未在 GitHub 运行、Linux 未验证、e2e 本轮未复跑、`npm ci` 未重跑；
  2. `unit` job 的 package gate 改为在 ubuntu 与 windows 都运行；
  3. **将 `e2e` job 注释停用**：用户已停止 e2e 线，套件缺 06–08 与 `docs/qa/e2e-report.md`，且 05-notifications 历史偶发；若按原草案直接启用，会把未完成/不稳定套件变成 CI 门禁。待用户明确同意、套件补齐并稳定通过后再恢复（原 job 体保留在注释中，publish 模板同步改为 `needs: [unit]`）。
- **仍待授权/验证**：推送 workflow 需 `workflow` scope 或网页端操作并获用户授权；启用后首跑需观察 ubuntu 与 windows 的 `unit` 结果；`e2e` job 目前不是门禁的一部分。
- 文档漂移**已由本轮同步**（task-6，2026-12-18 晚）：`README.md` 中文已知限制（第 122 行）、目录树（第 145 行起；删除不存在的 `.github/` 条目，改列 `docs/handoff/`、`docs/growth/`、`promo/`、`.gitattributes` 等真实条目）、Roadmap（原第 209 行 → 现第 212 行）与英文段落（原第 213 行 → 现第 216 行）已统一为当前事实：仓库无 `.github/workflows/ci.yml`、无生效 CI；唯一副本为归档草案 `docs/handoff/assets/ci-workflow.draft.yml`，未推送、未在 GitHub 运行；`e2e` job 已注释停用；启用需带 `workflow` scope 的授权（或网页端操作）、用户批准及 GitHub 首跑验证（含 Linux）。原漂移的两处事实（CI 文件存在、草案 e2e 启用且 package gate 仅 Linux）均已从 README 现状描述中消除。

### 9.6 结论与遗留

- **发布结论仍为 NO-GO（不可发布）**：`private: true`、`0.3.8-demo` 未变；本轮无 commit/push/publish；CI 未上线未验证；真实 DSH/真实账号/真实模型冒烟未做；e2e 未在本轮重跑且整条线仍处于用户停止状态；首轮 §5 的发布阻塞与 §5.2 的 8 项已知限制/设计取舍全部继续有效。
- 本轮没有发现新的产品代码缺陷；61/62 是换行符环境问题，已用 `.gitattributes` + 测试兼容修复，未改运行时源码（`index.js`、`lib/**`、`client.js` 未动）。
- 遗留风险/决策：CI 草案的 e2e job 何时恢复由用户决定；工作树中其他成员文件仍为 CRLF 直到下次检出（`.gitattributes` 已确保新克隆为 LF，`git status` 不误报）；tarball 显示大小随环境小幅变化，发布记录建议以原始字节数为准。README 的 CI 现状已由 task-6 同步（见 §9.5、§9.7），不再列为遗留待办。

### 9.7 本轮改动文件清单（2026-12-18 晚，开发角色收尾时点均未提交）

- 新增 `.gitattributes` —— 文本 LF、二进制保护
- 修改 `test/host.test.mjs` —— `SKILL.md` frontmatter 断言兼容 CRLF/LF（不改产品行为）
- 修改 `docs/handoff/assets/ci-workflow.draft.yml` —— CI 草案复审修订（状态/证据、Windows package gate、e2e job 注释停用）
- 修改 `docs/release-readiness.md` —— 本 §9 与过时指向的时间标注
- 修改 `README.md`（task-6 补尾）—— 同步中文已知限制 L122、目录树（L145 起）、Roadmap L212 与英文 L216（改动前为 L209 / L213）的 CI 现状（归档草案、无 `.github/workflows/ci.yml`、无生效 CI、未推送未运行、`e2e` job 注释停用、启用需 `workflow` scope + 用户批准 + 首跑验证）；中英文口径一致
- 未改动内容：运行时源码（`index.js`、`client.js`、`lib/**`、`skills/**`、`locale/**`、`cordis.patch.yml`、`icon.svg`）、`package.json`、`package-lock.json`、`scripts/check-package.mjs`、`test/manifest.test.mjs`、`test/e2e/**`、`docs/qa/**`、`docs/growth/**`、`promo/**`、`docs/handoff/` 其他文件、根 `.gitignore`（`skills/live-subscriber/SKILL.md` 仅工作树重新检出为 LF，索引内容未变，`git status` 不显示改动）

### 9.8 终验补注（lead，2026-12-18 晚）

- **本地提交**：lead 已把全部团队产出（开发、增长、视频 4a/4b/9:16、交接文档）统一做**本地提交**，主题为 `chore: complete team handoff for 0.3.8-demo`，并创建本地分支 `handoff/2026-12-18-team-resume` 指向同一提交；实际 SHA 以 `git log -1` 与 [续作与再交接快照](handoff/2026-12-18-resume-checkpoint.md) 为准。
- **推送边界**：本环境无可用 GitHub 凭据（`git push --dry-run` 触发设备登录，已终止并清理进程），因此**未推送**；远端 `origin/main` 仍为 `369e37a`。未执行 npm publish、GitHub Release、任何平台发布/登录/外部互动。
- **终验实测（lead 独立复跑）**：`npm test` → 62/62 pass、0 fail；`npm run check:package` → `13 files, 80 kB tarball, version 0.3.8-demo, private=true`（终验原始 `size=82,272` B）；`promo` 下 `node scripts/verify-4b.mjs` → `ok=true checks=57 failed=0`；16:9 禁用词命中 0（required 60）、9:16 禁用词命中 0（required 36）；`promo/final/` 四件哈希与大小由 lead 用 `Get-FileHash`/`ffprobe` 独立核对。
- **结论不变**：**发布 NO-GO**；e2e 未在最终代码上重跑（整条线仍被用户停止）；CI 仍只是归档草案（仓库无 `.github/`、无生效 CI、未在 GitHub 运行）；真实 DSH 进程/真实 B 站账号/真实默认模型冒烟未做；这些均需用户授权后另行推进。已完成的只是“按交接文档恢复并收尾团队产出 + 本地交接”。

## 10. 第二轮交付复验（2026-12-18 晚–12-19 凌晨：登录引导 + v3 真实录屏 + 环境安装）

> 本节记录交接提交 `76804b5` 之后的新一轮用户需求与复验；不删除 §5–§9 的历史结论。时点：2026-12-19 00:20（Asia/Shanghai）。

### 10.1 本轮完成内容

- **未登录/登录失效引导（产品代码改动）**：
  - `client.js`：`AuthGateBanner` 与各标签页门禁；未登录/失效时任意标签页首屏显示醒目登录提示卡与唯一主 CTA「去账号页登录」，账号页自动获取二维码/过期自动换新，受保护操作禁用并就地提示，底部胶囊显示 `Live Subscriber · 未登录` / `登录已失效`；中英文文案同步。
  - `lib/service.js`：仅在既有 2 秒 `notifications.next` 轮询中附带 `auth` 布尔摘要供徽标使用；`nextNotification()` 返回形状不变，未新增轮询或 RPC。
  - 依据：用户 22:24 的明确要求（见 `docs/handoff/2026-12-19-resume-checkpoint.md` §1）。
- **本环境真实安装与真实账号联调**：将当前工作树 `0.3.8-demo` 以 `link:D:/project/live-subscriber` 安装到当前 DSH `desktop` profile 并重载；用户扫码登录真实 B 站账号（UID 1223185756）；新增三个真实订阅，随后 `live_subscriber_sync` 真实回填 3 天，生成三份真实日报与一份真实周报。**该实测是当前工作树代码在打包前进行**（之后打包门禁仍通过）；真实数据仅保存在本机 `~/.dsh/live-subscriber/`，仓库与 profile 不含 Cookie/账号数据。
- **v3 宣传片（真实界面录屏 + 低密度动效）**：按用户 5 点反馈与“导出功能不用演示”，以真实 DSH/Live Subscriber 操作录屏重剪 16:9 主片，交付最终成片与两版封面；旧 4b 动画片只作历史。用户确认的演示 UP 主名单为 `infinite灵感港、乃琳Queen、瓶子君152`（不使用罗翔）；其中前两位预订阅作为背景，`infinite灵感港` 为片中实拍新订阅对象。真实提醒弹窗/滚动 R5 未复现，S7 用金句版，不伪造。
- **增长文档收尾**：`docs/growth/**` 6 份文档补入 v3 最终回执、R0/S5 真实细节、客观残留与授权边界；所有增长方案仍为**未执行的待授权建议**。

### 10.2 本轮独立复验

| 项目 | 结果 |
|---|---|
| `npm test`（Node 22.20.0） | **76/76 pass，0 fail**（5 个单测文件；含登录引导/自动换码/门禁/徽标 14 个新增与旧回归） |
| `npm run check:package` | **通过**：13 files、**85 kB** tarball、`0.3.8-demo`、`private=true`；`npm pack --dry-run --json` 原始 `size=87,375` B、`unpackedSize=302,354` B、`entryCount=13`；tarball 不含真实数据/录屏/QA 图。80 kB 是 12-18 交接轮时点值，本轮因 README 登录引导/使用说明增补及 `.gitattributes`/测试/文档更新而增大 |
| `live_subscriber_status`（只读） | 已登录账号；4 个真实订阅；`videos=3`、`dynamics=5`；已有日报 2026-12-16/17/18 与周报 `week:2026-12-14`；无凭据/ Cookie 输出 |
| 最终 16:9 成片（r2） | `promo/final/live-subscriber-promo-16x9-1080p.mp4`：**14,779,952 B**，SHA-256 `d8b90f7333b0fcd69ef1bcb69291130e2aa68b09ca698f711885237e6b77c08b`，**49.600 s** / 1920×1080 / 30fps / H.264 High yuv420p / **1488 帧** / AAC LC 48k stereo；lead 独立完整解码退出码 0、ffprobe 与哈希复核一致；证据 `promo/verify/v3/final-16x9/report.md`（85/85 帧、6 张 contact sheet）与 `promo/checks/`。旧 49.0s 版（14,100,513 B / `b22d93c6…` / 1470 帧）因 S5 字幕与画面可见性错配被取代，仅历史 |
| 两版 v3 封面 | `cover.png` 1,403,523 B SHA-256 `1E3076EC18F3BA3A30BA38ED477119E77F2B92A0B375AF1671DA6D0EC3385A01`；`cover-9x16.png` 1,374,601 B SHA-256 `523855ED91D368C0B9BDE388A6BC77741C252E6D93EAB05892347EA631D582FC`；均与 v3 低密度口径一致 |
| 成片抽帧/隐私/口径 | lead 对最终 r2 15.2/16.5/17.0/19.8/20.2/24.8/25.2/25.6/26.0/27.0/28.0/29.5/30.5/32.0/32.2/32.8/32.9/33.5/35.0/36.5/39.0/40.5/43.3/46.5/47.9s 抽帧目检：R1 候选整行简介+vx 与 helper 已遮、UID 保留；R3 顶/底模型行、字幕来源、原视频链接全程已清；S5 在 24.8s 前仍折叠、25.1–25.6s 滚动中，26.0s 起摘要/要点已进入视口且与字幕匹配；29.5–32.9s 摘要/5 要点/3 亮点完整且无模型/来源残留；S6 33.2–41.5s 模型行/源文/下载已清；R1 末段 4 卡含 infinite灵感港；无导出演示/按钮/文字；四卡/字幕/角标/贴图注记正常。完整证据见 `promo/verify/v3/` 与 `promo/checks/` |
| 真实界面客观残留 | R3 摘要 264 字、5 条要点、3 个静态时间点（00:02/01:50/03:41，不可点）；R6 帮助小字「…需要调用 DSH 默认模型撰写周期摘要。」在 36.5/39.4s 仍可见（非模型行，未遮）；R3/R6 真实正文含 DeepSeek/Meta/Gemini 等新闻词；R6 聚合说明含「DSH 默认模型」。均属真实 UI/真实新闻内容，已如实写入 README/交接，不宣称“模型字样 0 处” |
| 实录真实性 | S3 为 R0 在回填前 22:20 记录的真实 12-17（0 视频/1 动态/1 UP，千问APP）；S5 为真实回填 3 天后重生成的 12-17（1 视频/2 动态/2 UP，23:27）；周报为真实 2026-12-14–12-18 聚合（3 视频/5 动态/2 UP/3/5 日报）；均未加“演示数据”、非种子/合成 UI |
| 录屏素材边界 | `promo/recordings/` 共 46 文件约 130 MiB，**仅本地保留、不提交 git**（`.gitignore` 已忽略；raw 含私有侧栏/未遮昵称，绝不对外）；`promo/out/` 同理仅本地；`promo/verify/v3/`、`promo/checks/`、`promo/src/v3/`、`promo/scripts/*v3*` 随提交留证 |

### 10.3 已知限制 / 未做（不得声称已验证）

- **未做真实 DSH 退出登录/登录失效后的首屏首拍或完整手工 UI 回归**：登录引导/失效/自动换码/门禁/徽标仅由自动化测试、组件级验证与独立 UI/UX 评审覆盖；真实扫码登录链路已由用户在本轮手动走通（旧版界面），不是新版未登录首屏的实拍证据。
- **v3 9:16 未做/未交付**：本轮仅交付 16:9 主片 + 两版封面；旧 4b 9:16 已归档到 `promo/out/archive-4b/`，不得当作 v3。两条旧 4b 哈希/规格已失效。
- **R5 真实提醒未复现**：S7 为金句版；不声称片中演示了真实提醒/推送。
- **R3 时间点不可点**：只是静态文本展示「00:02 / 01:50 / 03:41」，文案用“回看更方便”，未声称可点击跳转。
- **无平滑慢滚/无 OS 光标**：真实录屏用 PageDown 跳转，后期叠加轻量点击脉冲；素材本身 60fps 无音轨，成片配乐为原创程序化合成，无口播。以上已写入 `promo/README.md` 与录屏文档。
- **S5 返修历史（成片版本）**：23:54 首版（13,926,753 B / `ebfd12b0…`）在 R1 候选行/模型行/导出入口有残留且 R1 成功镜头缺卡，经 lead 打回后于 00:16 出 49.0s 版（14,100,513 B / `b22d93c6…`）；该版又被 video 自检发现 S5 在 25.1–27.7s 字幕称“展开总结”时画面仍停在折叠态（摘要/要点在视口下），lead 要求修复；返修中 lead 又发现末尾 29.5–32.8s 模型行/字幕来源/原视频链接复现，要求延长遮罩覆盖静止段并修正视图切点；最终 r2 于 00:34:32 落盘（14,779,952 B / `d8b90f73…` / 49.6s / 1488 帧），经 lead 独立抽帧验收后才签收。旧 49.0s 版与首版均仅作历史、不交付。
- **npm 未发布**：`package.json` 仍 `private: true`、`0.3.8-demo`；成片片尾 CTA 是“npm 搜索 / 安装到 DeepSeek Harness”的发布时引导，不等同于“已发布/已上架”；发布前须解除 private、确定版本/渠道/凭据并实际验证可搜可装，且发布后复核片尾与文档。
- **未推送/未开 CI/未做外部发布**：GitHub 凭据不可用；远端未更新；无 npm publish、GitHub Release、任何平台发帖/互动；e2e 线仍按用户决定停止，未在最终代码重跑。
- **增长授权**：`docs/growth/` 的 A1–A14 等发布授权、平台当期规则复核仍需用户逐项确认；本轮未执行任何发布/增长动作。

### 10.4 结论与提交

- **发布结论仍为 NO-GO**：上述限制未闭合前不得 npm publish / GitHub Release / 平台发布。本轮完成的是本地产品改动、本机安装与真实联调、v3 16:9 成片与交接收尾。
- **本地提交**：主交付提交 C1 = `719a4e36fa92b46244e38bd02f64f8740de0e626`（`chore: ship login guidance and v3 screen-recorded promo for 0.3.8-demo`，父 `76804b5`）；随后仅回填 C1 SHA/最终时间戳的交接文档收尾提交 C2 为当前 HEAD（`git log -1` 核对）；`main` 与本地分支 `feature/login-guidance-promo-v3` 均指向 C1，当前 HEAD 为仅回填 C1 SHA/最终时间戳的 C2 文档收尾提交；**未推送**，`origin/main` 仍 `369e37a`。详见 [2026-12-19 续作与交接快照](handoff/2026-12-19-resume-checkpoint.md) 与 `docs/handoff/2026-12-19-team-state-v3.json`。
- **复现入口**：开发/测试见 README“开发与测试”；v3 成片重建/验收见 `promo/README.md`、`promo/storyboard.md`；真实录屏流程与限制见 `promo/recordings/README.md`、`AUDIT.md`（本地保留）；登录引导性能/边界见 `docs/qa/login-guidance-performance.md`。

## 11. 发布记录（2026-12-19 11:45–11:55，发布后补记）

> 本节由 lead 在用户授权后补记；覆盖 §1–§10 的发布前时点结论。详版含 2FA/PIN/恢复码/临时 token 处置见 [发布补记](handoff/2026-12-19-publication-addendum.md)。

### 11.1 授权与执行

- 用户指示：Edge 已登录 GitHub，推进 npm 发布；随后用户选择「直接操作帮我启用2fa」，并在 npm 网页登录/邮箱验证中提供 OTP。
- GitHub：经 GCM 浏览器 OAuth（Edge 已登录 `Rndlab`，用户完成 sudo 确认）推送成功；`origin/main` 与 `origin/feature/login-guidance-promo-v3` 均已更新，远端 `origin/main` 从 `369e37a` 快进至 `9b3182c`（C1 `719a4e3`、C2 `9b3182c`），随后发布记录/`private` 移除/文档同步作为 **C3 `1f319eb`** 推送。最终 SHA 以 `git log -1`/`git ls-remote` 为准。
- npm：发布前 `package.json` 移除 `"private": true`；`scripts/check-package.mjs` 门禁改为断言 `private` 未设置并输出 `publishable`；本地 `npm test` 76/76、`npm run check:package` 通过（13 files / 85 kB / `0.3.8-demo` / `publishable`）。
- 首次以网页登录 session token 执行 `npm publish --access public --tag latest` 被 registry 以 **E403** 拒绝（要求 2FA 或 bypass-2FA granular token）；启用 2FA 后再试报 **EOTP**（账号仅有 security key/passkey，无 TOTP 可传 `--otp`）。最终以 7 天有效的 granular access token（Bypass 2FA、Read and write (publish and stage)、All packages）发布：**exit 0，`+ live-subscriber@0.3.8-demo`**。

### 11.2 发布结果（registry 实测）

| 项 | 值 |
|---|---|
| 包/版本 | `live-subscriber@0.3.8-demo`，public，MIT，maintainer `banyoutai <dave113@qq.com>` |
| `dist-tags.latest` | `0.3.8-demo` |
| 发布时间（UTC） | `2026-12-19T03:46:15.818Z`（= 11:46:15 +08） |
| tarball | `https://registry.npmjs.org/live-subscriber/-/live-subscriber-0.3.8-demo.tgz` |
| shasum / integrity | `d07af06bd781e562d2c4f9c59411bec2dc9ce980` / `sha512-swxbh4o9YgsPW57z3Fip5NmSSRegOeGPO7oesLI8MTGzICGAj1gdAPrrJm8hVqc0sF+MW9Hy2xEitFYahbQuGw==` |
| 文件数 / 解包大小 | 13 / 302,909 B（tarball 87.5 kB） |
| `gitHead` | `9b3182cb110b76277231600c175e55f7c01a93cb` |
| 包页面 | `https://www.npmjs.com/package/live-subscriber` |

- 独立核对：`npm view live-subscriber version dist-tags.latest dist.shasum gitHead` 返回 `0.3.8-demo` / `0.3.8-demo` / `d07af06b…` / `9b3182cb…`；在仓库外空目录 `npm install live-subscriber@0.3.8-demo` 成功（`added 30 packages in 9s`，安装后 `version=0.3.8-demo`、`private` 未设置）。
- **`0.0.0-stage` 说明**：npm 对新包首发会自动创建 `0.0.0-stage` 临时占位版本（两个文件的 holding package）。发布后最初 `npm view` 曾短暂只显示它；随后真实版本上线并成为 `latest`。registry 现有两版本 `0.0.0-stage, 0.3.8-demo`，不是源码被替换或发布失败。
- `npm search live-subscriber` 在 11:48 时搜索索引尚未收录（新包索引延迟）；以包页/registry 与干净安装为准确认。未据此宣称搜索已命中。

### 11.3 凭据与安全处置

- npm 账号 `banyoutai` 已启用 2FA（`Enabled for authorization and publishing`），已注册 1 个 passkey/security key：`Rndlab Windows Hello`（Microsoft 密码管理器）。
- 6 位 PIN 仅在仓库外 `D:\project\.npm-2fa-pin.txt`；5 个 recovery codes 仅在仓库外 `D:\project\.npm-2fa-recovery-codes.txt`；**不入库、不外传**，由用户自行离线保管。
- 一次性发布 token `live-subscriber publish 2026-12-19` 于发布成功后立即从 npm Access Tokens 删除：页面显示 `deleted 1 token`、`Rows 1 to 0 of 0`；用旧 token `npm whoami` 返回 E401；仓库外 token 文件已删除。当前账号无 granular token 留存。
- 后续发布建议走 Trusted Publishing（OIDC）或 `stage publish` + 维护者 2FA 审批；npm 正在收紧 bypass 2FA 直接发布，不应再依赖此类 token。

### 11.4 发布后仍未做 / 开放决策

- 未创建 GitHub Release/tag；未启用/推送 `.github/workflows/ci.yml`（仓库仍无 `.github/`，仅归档草案）；GitHub Actions 未首跑。
- e2e 线保持用户停止状态，未在最终代码重跑；真实 DSH 未登录首屏实拍/完整手工 UI 回归未做。
- v3 9:16 未做、真实 R5 提醒未录；视频其余限制见 `promo/README.md`。
- 增长文档 A1–A14 的对外发布/渠道/标题等仍未逐项授权；本次 npm 发布与 GitHub push 不等于授权内容平台发布或互动。
- 开放决策：D1（push）与 D2（npm 发布）已由用户授权并完成；D3（CI/e2e）、D4（增长对外发布）、D5（9:16/R5）、D6（素材外发）仍待用户决定。

## 12. v4 / v4.1 宣传片与 DSH 添加流程验证（2026-12-19 13:35–15:23）

> 本节由 lead 在用户对 v3 的 5 点反馈后追加；覆盖 §11 中 v3 成片、`link:` 安装与 85 kB 打包数字的时点结论。完整原文/落点/返工史见 [v4 补记](handoff/2026-12-19-v4-promo-addendum.md)。**§12.2–§12.5 是 v4（41.9 s）的时点快照；用户 15:12 追加首两屏插件说明后，v4.1（44.3 s / `75D6E6B1…`）为当前成片，见 §12.6；两版封面未变。**

### 12.1 用户反馈与执行

- 用户 13:35–13:37 五点：① 强调痛点「B 站关注越来越多，时间线淹没了真正关心的内容」；② 首要场景是总结昨天的直播内容（直播回放），其次才是投稿总结；③ 录制界面太宽/太长；④ 去掉“非官方非联名”说明；⑤ 安装方式应介绍 DSH 的官方添加插件流程。
- 团队：growth-ops（task-14，`docs/growth/**`）、ui-recorder（task-15，`promo/recordings/v4/` 本地实录）、video-finisher（task-16，`promo/**` 成片/封面/自检）、lead（task-17，README/交接/终审/提交推送）。全程未登录外部账号、未对外发布、未改产品代码。
- 文档已更新：`README.md` 安装段（DSH 添加插件流程）、`docs/growth/**` 6 份增补 + 新增 `video-brief-v4.md`（含最终回执）、`promo/README.md`/`storyboard-v4.md`/`checks/**`/`verify/v4/**`、`docs/handoff/2026-12-19-v4-promo-addendum.md` 与 `docs/handoff/README.md`；旧 v3/4b 证据归档 `promo/archive/v3/`，失效草稿 `promo/archive/v4-draft/`。

### 12.2 成效物（`promo/final/`，权威）

> **以下三行为 v4（41.9 s）历史成片快照，已被 §12.6 的 v4.1 成片取代；两版封面为当前 v4.2 精简版（17:00 重渲染，旧封面仅历史，见 §12.7）。**

| 文件 | 规格 | 大小 / SHA-256 |
|---|---|---|
| `live-subscriber-promo-16x9-1080p.mp4` | 41.900 s · 1257 帧 · 1920×1080@30 · H.264 High L4.2 yuv420p bt709/tv + AAC-LC 48k stereo | **16,215,154 B** · `A331BEA966B22E15A25CE7B0E840947A2C86E500B7B222F9A48C44B25426497B` |
| `cover.png`（v4.2 精简版） | 1920×1080 | 636,864 B · `9343F7CCF208564B9851C7793B4864ED3A5225724BF787D9005970AE65D1408B` |
| `cover-9x16.png`（v4.2 精简版） | 1080×1920 | 728,155 B · `11BAC3EBE3AA8626B2EA2D1781A327CF2116EB24A566F4FFA6EEEC415D3BE236` |

- 结构：S1 0.0–4.6 痛点两拍 → S2 4.6–7.8 片名承诺「直播回放，／也能总结成图文日报。」→ S3 7.8–12.6 乃琳Queen 直播回放点开+274 字摘要 → S4 12.6–17.4 其 5 要点+亮点 09:48/1:47:28/1:58:29 → S5 17.4–23.4 灰泽满Hazel 直播回放 216 字摘要+5 要点+亮点 08:49/1:46:53/1:53:10 → S6 23.4–27.6 普通投稿 221 字摘要/要点/亮点（4.2 s）→ **S7 27.6–37.1（9.5 s）真实 DSH 添加插件录屏** → S8 37.1–41.9 片尾 CTA/开源 MIT/GitHub/立绘。真实数据为 `~/.dsh/live-subscriber/reports/2026-12-19.json`（generatedAt 13:14:08，4 视频/2 动态/3 UP）；瓶子君152 无字幕回放未入镜，不宣称“每场/所有直播都有摘要”。
- 5 点落点：① S1 原话痛点「B 站关注越来越多，／时间线越刷越长。」→「真正关心的，／反而被淹没了。」；② 直播回放占 S3–S5 共 15.6 s，投稿只在 S6 用 4.2 s，片名/片尾均以“直播回放/昨晚的直播”为主；③ 12-19 素材用 1160×1460 窄窗原生布局采集，成片只取单卡/摘要/要点亮点紧裁特写（不再宽面板横铺/长页扫动），正文约 28–30 px；④ 成片/封面/公开文案旧免责与“非官方/联名”等关系词 0 命中；⑤ S7 为真实 DSH 界面：页头「添加插件」→弹窗输入 `live-subscriber`→「安装」→「插件安装中...」→「已安装」→「立即启用」→底部 `Live Subscriber` 徽标，片尾 CTA 同流程；无 npm 安装指引、无旧字卡。
- 隐私/口径遮罩：S7 安装弹窗橙框警告（含旧关系/“官方插件”字样）整块白遮；安装中/已安装内层卡（英文简介、`版本 0.3.8-demo`）白遮紧裁；其它第三方插件不展示，仅取徽标特写。成片抽帧确认无警告文字/版本/demo/英文简介/其它插件名。

### 12.3 DSH 添加插件流程真实安装验证

- 起点为 `link:D:/project/live-subscriber`。Lead 以 `plugin_manager remove_bundle target=live-subscriber` 卸载（`application: applied, changed: true`，pnpm exit 0），清理残留 junction（仅删链接）；仓库与 `~/.dsh/live-subscriber/` 数据未动。
- ui-recorder 在 DSH 3.0-rc.2、干净会话「问候确认测试」中以真实界面操作走完：插件页 → 添加插件 → 输入 `live-subscriber` → 安装 → 插件安装中 → 已安装 → 立即启用 → 已安装列表 Live Subscriber 开关开启 → 回会话底部出现 Live Subscriber 徽标（`R7_add_plugin.mp4` 48.10 s，内部 raw）。
- Lead 实测安装结果：`C:\Users\Administrator\.dsh\profiles\desktop\package.json` 的 dependencies 为 **`"live-subscriber": "0.3.8-demo"`**（非 link），bundles 含 `live-subscriber`；`node_modules/live-subscriber` 非 junction、version `0.3.8-demo`、无 `promo/`（来自 npm tarball）。`live_subscriber_status` 正常：账号爪哇莫斯（UID 1223185756）、默认 deepseek-account/deepseek-flash、5 订阅（千问APP、乃琳Queen、瓶子君152、infinite灵感港、灰泽满Hazel）、通知开、4 份日报（12-19/18/17/16），数据未丢。**官方添加流程在当前 DSH 实际可用，且当前装机为 registry 包；若后续改本地源码需重新以本地源码目录安装/链接。**

### 12.4 验收、返工与偏差

- **Lead 独立验收**：对 final mp4 `ffprobe` 41.900 s / 1257 帧 / 1920×1080 / 30 fps / H.264 High / yuv420p / AAC LC 48 kHz stereo；全片解码 exit 0、stderr 0 B；EBU R128 I −16.2 LUFS / LRA 3.9 LU / TP −1.3 dBFS；尾部 38.9–41.9 s RMS −18.63 dB、peak −2.29 dB。Lead 从 final 抽 30 帧（`promo/out/lead-review-v4/final2/`，gitignored）逐段目检 S1–S8 顺序、字幕、紧裁、遮罩、片尾均通过；`promo/final` 3 件哈希/大小复核一致。
- **工具自检**：`promo/verify/v4/final-16x9/report.json` → `overall_ok=true`（faststart `ftyp@0 → moov@32+44,662 → mdat@44,702`；65 帧 + contact-sheet 1–5 目检）；`promo/checks/factcheck-v4.json` → `ok=true, failed=0, overlayForbidden=0, docForbidden=0, required 109/109, absentInOverlay 74/74, coverAuditOk=true`；`checks/cover-v4-layout.json` ok。growth-ops 从新 final 独立抽 39 帧复核全片通过，公开候选 51 段/3,144 字禁词 0 命中。
- **返工史（如实）**：draft-2 39.0 s `8FE63FD4…`（16,789,396 B）S7 为纯排版四步字卡，不合“官方添加流程”，未交付，移入 `promo/archive/v4-draft/`；首版 41.9 s `EA54318E…`（13,908,383 B）因旧 S7 DOM 残留覆盖 0–~27 s（S1/S2 丢失、前面出现旧字卡），被 Lead 独立抽帧发现后判定作废；video-finisher 删除旧 `#s7`/`animS7` 后全量重渲染为当前 `A331BEA9…`，Lead 重新抽帧终审通过。`EA54318E…` 仅历史，不交付。
- **接受但不重渲染的 brief 偏差**（Lead 裁定、已写入 `promo/checks/v4-acceptance.md` 与 growth 回执）：S8 片尾 4.8 s（brief 建议 ≥6 s，CTA 完整可读）；演示占比 15.6/29.3=53.2%（S3–S6 核心功能占 78.8%；S7 真实安装计入分母；直播绝对时长 15.6 s 满足 ≥12 s）；真实界面镜头 13 个（建议 ≤8；S7 拆短切紧裁）；9:16 v4 成片本轮未交付（竖版封面已交）。

### 12.5 本地复验、发布与开放项

> 以下为 v4 交付时点记录；v4.1 的复验与提交见 §12.6。

- 本地（Node v22.20.0 / npm 10.9.3，v4 README 更新后）：`npm test` **76 pass / 0 fail / 0 skipped**；`npm run check:package` 通过：**13 files, 86 kB tarball (`npm pack --dry-run --json`: 87,818 B / unpacked 303,630 B / 13 entries), `live-subscriber-0.3.8-demo.tgz`, `0.3.8-demo`, publishable (private not set)**；`git diff --check` 干净。
- **npm 未重发**：registry 上的 `0.3.8-demo` 仍为 11:46 发布物（87.5 kB、shasum `d07af06b…`、`gitHead 9b3182c`、13 files），其包内 README 仍是发布前安装说明；本次 README 更新只进入 GitHub。若要让 npm 包页同步，需要下一次版本发布（同版本不可覆盖）；未改 dist-tag。
- **Git 提交与推送**：v4 交付提交 `42cccfc85bf5f9a9fdc3d30ca5a48a8dc5301570`（`feat: ship v4 live-replay promo and DSH add-plugin flow`，父 `55167b3`，478 files changed, +5846/−287）已推送 `origin/main`；`git ls-remote origin refs/heads/main` 核对为同一 SHA（2026-12-19 14:18）。首次推送遇 GitHub HTTP 408 / 连接重置，重试成功。`promo/recordings/`、`promo/out/`、`promo/.tools/` 被忽略，未提交。
- 本轮提交仅包含 README/docs/promo 与证据归档，**未改产品代码**（`client.js`、`lib/**`、`index.js`、`package.json`、`scripts/check-package.mjs` 与上一提交一致）。
- 仍未做/开放项：GitHub Release/tag、CI 启用/首跑、e2e 重跑、9:16 v4 成片、增长文档 A1–A14 的对外发布/渠道授权、素材外发（`promo/recordings/v4/` 本地保留，raw 含私有侧栏/真实信息，不提交不外发）；D3、D4、D5（含 9:16）、D6 仍待用户决定。

### 12.6 v4.1 首两屏插件说明修订（当前成片，2026-12-19 15:12–15:23）

- **追加要求（用户 m04543）**：视频第一屏和第二屏都要加上说明——这些是 DeepSeek Harness 插件【live-subscriber】要解决的问题；要让观众立马明白这是插件的宣传视频。
- **当前成片（`promo/final/`，权威，2026-12-19 15:19:06）**：

| 文件 | 规格 | 大小 / SHA-256 |
|---|---|---|
| `live-subscriber-promo-16x9-1080p.mp4`（v4.1） | **44.300 s · 1329 帧** · 1920×1080@30 · H.264 High L4.2 yuv420p bt709/tv + AAC-LC 48k stereo | **17,131,511 B** · `75D6E6B16D8D73696846656CA8FC924E69EF509FD3097B3E4064CB3355518643` |
| `cover.png`（v4.2 精简版） | 1920×1080 | 636,864 B · `9343F7CCF208564B9851C7793B4864ED3A5225724BF787D9005970AE65D1408B` |
| `cover-9x16.png`（v4.2 精简版） | 1080×1920 | 728,155 B · `11BAC3EBE3AA8626B2EA2D1781A327CF2116EB24A566F4FFA6EEEC415D3BE236` |

- **首两屏落点**：S1 0.0–6.0 s：0.04 s 起顶部身份标「DeepSeek Harness 插件 · live-subscriber」；拍 A 痛点+副句（0.84–2.86 s）→ 拍 B「真正关心的，／反而被淹没了。」；2.45 s 淡入、2.91 s 全亮至 6.0 的说明句「这些，就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」；副句随拍 A 淡出。S2 6.0–10.2 s：同位置身份标 + wordmark + 主标 + tagline；说明句「没刷到的直播回放，／就是 DeepSeek Harness 插件「live-subscriber」要解决的问题。」（采用 growth 方案 A：先行词清楚，避免「这些」就近指代 tagline）；底部字幕压为单句。S3–S8 整体后移 2.4 s：S3 10.2–15.0、S4 15.0–19.8、S5 19.8–25.8、S6 25.8–30.0、S7 30.0–39.5（真机流程，无回归）、S8 39.5–44.3；直播 15.6 s / 投稿 4.2 s / 安装 9.5 s 不变。两版封面于 17:00 精简重渲染为 v4.2（见 §12.7）。
- **Lead 独立验收（对 final 本身）**：`ffprobe` 44.300 s / 1329 帧 / 1920×1080 / 30 fps / H.264 High L4.2 / yuv420p bt709 tv / 视频 2,877,745 bps + AAC LC 48 kHz stereo 207,370 bps（2078 帧）/ 容器 3,093,726 bps；`ffmpeg -v error -i final -f null -` exit 0、stderr 0 B；EBU R128 **I −16.8 LUFS / LRA 6.2 LU / TP −1.0 dBFS**；尾部 41.3–44.3 s mean −19.0 dB / max −2.8 dB；静音仅 44.001→44.309 s；faststart `ftyp@0 → moov@32+47,082 → free@47,114 → mdat@47,122`。Lead 从 final 抽 51 帧（`promo/out/lead-review-v4/final3/`，gitignored）逐段目检 S1 身份标/拍 A/说明/拍 B→S2 说明与字幕→S3–S6 摘要/要点/亮点→S7 真机各态→S8 完整与收黑；`promo/final` 3 件哈希/大小复核一致，`promo/out/v4/v4-16x9-1080p.mp4` 与 final 同字节。
- **工具自检与增长复核**：`promo/verify/v4/final-16x9/report.json` → `overall_ok=true`（103 帧 + contact-sheet-1..7 + `recheck-v41-0-10s.jpg` 目检）；`promo/checks/factcheck-v4.json` → `ok=true, failed=0, overlayForbidden=0, docForbidden=0, required 116/116, absentInOverlay 74/74, coverAuditOk=true`（17:00 重跑）；`checks/cover-v4-layout.json` 已按精简封面重跑（ok，issues 0）。growth-ops 首两屏预览预审通过并完成 7 份 `docs/growth/**`（含 `video-brief-v4.md`）终稿回执；公开候选/成片旧声明、官方/联名/npm/免费/demo/0.3.8-demo/导出等禁词 0 命中。
- **返工历史（仅历史，不交付）**：draft-2 39.0 s `8FE63FD4…`（纯排版 S7 字卡）→ `promo/archive/v4-draft/`；41.9 s 首渲染 `EA54318E…`（旧 S7 DOM 残留）作废；修正为 v4 `A331BEA966B22E15A25CE7B0E840947A2C86E500B7B222F9A48C44B25426497B`（16,215,154 B / 41.900 s / 1257 帧）并交付至 15:19，随后被 v4.1 取代；v4.1 在 S1/S2 加说明并整体顺延 2.4 s，重渲染为 `75D6E6B1…`。
- **提交与状态**：v4.1 交付提交 **`ad0e64f1c36578d26609cb5a8a32266c0cf41ed7`**（`chore: ship v4.1 promo with plugin intro in first two scenes`，父 `1714722`，211 files changed, +1217/−512）于 2026-12-19 15:26 提交、15:27 推送 `origin/main`（`1714722..ad0e64f`）；本文件/README/release 的 SHA 回填为随后的纯文档提交，`origin/main` 以 `git ls-remote` 为准。仅改 `docs/**`、`promo/**`，未改产品代码。Lead 复验（15:25–15:26）：`npm test` 76/76 pass（~16.1 s）、`npm run check:package` 通过（13 files, 86 kB tarball, `live-subscriber-0.3.8-demo.tgz`, 0.3.8-demo, publishable/private not set）、`git diff --check` exit 0。npm 未重发、仍为 11:46 的 `0.3.8-demo`。仍未做：GitHub Release/tag、CI 启用/首跑、e2e 重跑、9:16 成片、增长对外发布/渠道授权、素材外发（`promo/recordings/v4/` 本地保留）。D3、D4、D5（含 9:16）、D6 待用户决定。

### 12.7 封面精简（v4.2，2026-12-19 17:00；用户 m05433）

- 用户反馈「封面文字信息太多了 精简一下」。两版封面 7 组/8 行 → **4 组/5 行**：品牌 `Live Subscriber` + `开源 MIT` pill；主标题两行「关注 UP 主的更新，／读成图文日报。」；副文案「直播回放、投稿、动态都能读。」；CTA「DSH 添加插件：live-subscriber」；立绘完整置右。删去 kicker、四步安装说明、页脚；主标题改为概括功能，不再以“直播回放”为唯一中心。
- 修改 `promo/src/v4/cover-v4.html`、`cover.css`、`scripts/cover-v4.mjs`、`scripts/factcheck-v4.mjs` 并重渲染（`cd promo; node scripts/cover-v4.mjs` → exit 0）。当前值：`cover.png` **636,864 B · `9343F7CCF208564B9851C7793B4864ED3A5225724BF787D9005970AE65D1408B`**（17:00:16）；`cover-9x16.png` **728,155 B · `11BAC3EBE3AA8626B2EA2D1781A327CF2116EB24A566F4FFA6EEEC415D3BE236`**（17:00:17）。旧 `43B1E028…9AFA`（689,257 B）/ `F56C1846…E585`（784,141 B）仅历史。
- 验证：`cover-v4-layout.json` ok=true（16:9 art 59.26%/11.11%，fonts 54/122/46/60；9:16 41.82%/17.5%，fonts 50/92/44/52；issues 0）；Lead read_image 目检两版通过；`factcheck-v4` 重跑 ok=true / req 116/116 / absent 74/74 / failed 0 / coverAuditOk=true；`verify/v4/final-16x9/report.*` 重跑 overall_ok=true / 103 帧。成片未重渲染，仍为 v4.1 `17,131,511 B / 75D6E6B1…8643 / 44.300 s / 1329 帧`。
- 范围：仅 `promo/**` 封面相关源码/脚本/成品/审计与文档；未改产品代码、未重发 npm、未动 GitHub Release；B 站投稿/封面替换待用户确认，未执行。
- 提交：`12884a4a96f72eb08eac2d409e193d724b531b82`（`chore: simplify promo covers and sync acceptance docs`，25 files，已推送 `origin/main`）；SHA 回填见随后的纯文档提交。

### 12.8 中文字幕与全稿（2026-12-19 17:10；用户 m05426）

- **用户要求**：「另外视频要附带中文字幕，使其他agent也能获取到字幕」。
- **交付**（`promo/final/`，入口 `promo/final/README.md`）：
  - `live-subscriber-promo-16x9-1080p.zh.srt` — 1,461 B / `228D443E1BF5D4462FA8C6BA0585DBD12DC49827133177EE780CE12033C5AD39`；UTF-8，19 条，成片绝对时间。
  - `live-subscriber-promo-16x9-1080p.zh.vtt` — 1,500 B / `281FF9499EB43DA0F4B816D764BA9D53CDD8E08350A9C73FBE508D1BCE9142AC`；与 SRT 同 19 条。
  - `live-subscriber-promo-16x9-1080p.transcript.zh.md` — 13,965 B / `10758E3605C3019A7874998B1AC9BF6102BB03896E529BC26F30123C58F07B4B`；§0 速览、§1 逐句字幕、§2 八场景全部画面文字、§3 其他 agent 读取说明。
  - `live-subscriber-promo-16x9-1080p.zh-subtitled.mp4` — 17,133,322 B / `F24DE9F3E43B5E9B520502AB8BC754038D9E74EEC6BB7D168257110EFB6BBB28`；主成片同视频/音频流（`-c copy`）+ 中文 `mov_text` 软字幕轨（`zho`，handler「简体中文」，default=0，forced=0，38 帧）。
- **内容边界**：成片音轨为原创配乐，**无旁白**；底部字幕共 19 条且已烧录进主成片（S2 为单句）；画面另有身份标、S1/S2 说明句、栏目标题、meta、真实界面标签、S8 CTA/页脚等，已逐场景收进全稿 §2（必现锚点 23/23）。SRT 由 `timeline.json` 换算绝对时间，仅将 #1 结束 2.940 → 2.880 s 以消除 0.06 s 交叉淡出重叠，其余与成片一致。
- **实现/验证**：新增 `promo/src/v4/transcript.zh.json`、`promo/scripts/subtitles-v4.mjs`；`cd promo; node scripts/subtitles-v4.mjs` 实跑 exit 0；`promo/checks/subtitles-v4.json`（generatedAt `2026-12-19T09:09:51.842Z`）`overall_ok=true`：19 条字幕、SRT/VTT 回读一致、锚点 23/23、公开文稿禁词 0；内嵌版 9/9 全 true（duration / videoFieldsEqual / audioFieldsEqual / subtitleStream / packetMd5Equal / extractedMatchesSrt / subtitleExtractClean / decodeClean / faststart）。视频 packet md5 `582358e5…`、音频 `c25227be…` 与主成片一致；回读字幕与 sidecar 逐字节一致；全解码 exit 0 / stderr 0 B；faststart。可读版 `promo/checks/subtitles-v4.md`。
- **未回归与范围**：主成片仍 `75D6E6B1…8643` / 17,131,511 B / 44.300 s / 1329 帧（未重编码）；两版封面未改；`promo/README.md`、`promo/checks/v4-acceptance.md`、v4 补记、handoff README 与本节已同步；`factcheck-v4` 在 README 更新后重跑 `ok=true failed=0 overlayForbidden=0 docForbidden=0 req=116/116 absent=74/74 coverAuditOk=true`。未改产品代码/包版本、未重发 npm、未改 GitHub Release、未做 9:16；B 站投稿/封面替换待用户确认（m05429），未执行。提交与推送以 `git log -1` / `git ls-remote` 为准。
- **提交**：`9a22fa44ccbdded1f79d160714d90a9b7dbe36f2`（`feat: add Chinese subtitles and full transcript for promo`，2026-12-19 17:12，17 files，已推送 `origin/main`）；本节回填的后续纯文档提交以 `git log -1` 为准。

## 13. 1.0.0 正式版发布记录（2026-12-19 15:38–16:00）

> 详细事实、验证输出与凭据处置见 [1.0.0 发布补记](handoff/2026-12-19-v1.0.0-release-addendum.md)；本节只记对发布就绪审计的更新。

- **发布提交 C1**：`e565e69df67a01634f0790b9a66421ce6bc1381b` `chore: release live-subscriber 1.0.0`（父 `a26035d`，5 files +17/−16）：`package.json`/`package-lock.json` 版本 `1.0.0`；`README.md` 发布状态/安装 1.0.0/已知限制/Release 已完成；`test/manifest.test.mjs` 与 `test/e2e/01-install-manifest.test.mjs` 更新版本与 `private` 非 true 断言。产品代码（`client.js`、`index.js`、`lib/**`、`scripts/check-package.mjs`）未改。
- **本地验证（Node 22.23.5 / npm 10.9.9，发布前）**：`npm test` **76 pass / 0 fail / 0 skipped**（5 文件，~2.1 s，exit 0）；`npm run check:package` 通过：**13 files, 86 kB tarball (`live-subscriber-1.0.0.tgz`), version 1.0.0, publishable (private not set)**；`npm pack --dry-run --json`：size **88,022 B**、unpackedSize **304,077 B**、13 entries；`git diff --check` exit 0。注：系统 `node` 为 v20.10.0，不满足 engines；最终验证使用本机 Node v22.23.5。
- **npm**：`live-subscriber@1.0.0` 已发布（public，MIT，`latest`；`2026-12-19T07:46:36.707Z`；tarball `https://registry.npmjs.org/live-subscriber/-/live-subscriber-1.0.0.tgz`；shasum `2c57271b87f1df4ab591c2b267e97b7a134b191a`；integrity `sha512-Uy3ZWNWehOSyFbp3Ny2DeL5EaQz6bdixpNqd3IDIvOjBprWxMiwiTPZN08no3u8chzoHSWHd+dhzxxoLjP0uwg==`；gitHead `e565e69…`；13 files）。0.3.8-demo 保留为历史版本；0.0.0-stage 为首次发布占位。发布用一次性 granular token（all packages、read+write、bypass 2FA、7 天）在 Edge 中创建，发布后立即删除（页面 `deleted 1 token`），仓库外临时文件已删；账号 2FA 保持开启。
- **GitHub**：`origin/main` = `e565e69`；tag `v1.0.0`（annotated tag 对象 `252740f3…`）已推送；Release `live-subscriber 1.0.0` 标记 Latest、published `2026-12-19T07:47:37Z`、正文含功能/安装/环境/说明，仅 GitHub 自动源码归档 2 个，无自定义二进制附件。
- **干净安装**：仓库外新目录执行 `npm install live-subscriber@1.0.0 --no-audit --no-fund` → `added 30 packages in 6s`；`version=1.0.0`、`private` 未设置、MIT、13 files 与 pack 清单一致。
- **DSH 安装/卸载实测**：卸载当前 1.0.0 之前的 registry 版 0.3.8-demo 后，插件/依赖/徽标/工具与 skill 均移除，state 数据保留；在 `添加插件` 中用 **npm 官方源 (registry.npmjs.org)**、输入 `live-subscriber` 可安装并启用（约 11 s）。latest 变为 1.0.0 后，插件详情「重新检查」显示「可更新到 1.0.0」，点击更新完成：`已更新到 1.0.0 / 新版本已经开始运行`，当前版本与依赖均为 **1.0.0**；数据（账号爪哇莫斯 UID 1223185756、5 订阅、12 视频、23 动态、4 日报、通知开）完好。
- **标题/简介/tag 调研 v2（用户 m04937 → m05165，task-21 → task-22）**：首版 11 个样本被用户 m05165 判为过少，并要求考虑高播放/高评论视频特点、**tag 不加 `直播回放` 与 `live-subscriber`**、**标题不只说直播回放而概括功能**。growth-ops 已重写交付 [`docs/growth/title-desc-tags-research.md`](growth/title-desc-tags-research.md)（736 行 / 105,438 B）与 [`title-desc-tags-research-samples.csv`](growth/title-desc-tags-research-samples.csv)（123 行 × 27 列 / 68,257 B）：28 查询/33 页→123 条公开样本（10 分段）；播放分层 high≥10万 45 条、mid 47、low 24、micro 7；高评论 Top 20（回复中位 9,139）对比其余 103 条；13 个样本 916 条公开评论（另 6 条高互动样本遇 412 未取、未绕过）；结论明确相关≠因果、头部/大UP/活动混杂。主推 **P2（75 字）**「关注越多越漏看？订阅 UP 主，把更新读成图文日报｜直播回放、投稿、动态都能读｜DeepSeek Harness 插件 live-subscriber」；低密度备选 P4（55 字）、版本向 P9（65 字）；简介 A 764 字/B 347 字/C 636 字/D 英文 151 词；**首发 tag A 组 8 个**：`DeepSeek Harness`、`deepseek harness 插件`、`DSH`、`插件`、`直播总结`、`图文日报`、`开源项目`、`AI工具`（B/C 两组见 v2 §7.2），三组均无 `直播回放`/`live-subscriber`/`大肥鱼`；洁净区禁词 0、占位符 0。**v1 的 11 样本结论与“以直播回放为标题中心 + 直播回放/live-subscriber 进 tag”已作废**（只保留于 git 与 v2 §9.4）。仅为调研文档；未对外发布、未做互动、未改封面/成片与 copy-pack。详见 [1.0.0 补记](handoff/2026-12-19-v1.0.0-release-addendum.md) §6.1。
- **仍未做**：CI 启用/首跑（无 `.github/workflows/ci.yml`，e2e job 停用）、e2e 重跑、9:16 成片、增长渠道外部发布、GitHub Release 自定义附件；D3–D6 待用户决定。上述不影响 1.0.0 正式版已发布这一事实。

## 14. B 站公开投稿记录（2026-12-19 17:38–17:59，用户 m05909 授权／m06106 手动改标题与声明）

> 完整事实、字段表、与调研默认方案的差异、字幕状态与置顶评论正文见 [B 站发布记录](handoff/2026-12-19-bilibili-publication.md)；本节记录对发布就绪审计的更新。B 站是本次唯一外部发布平台；未投放付费推广，未参加话题/活动/合集/定时发布。

- **授权与操作**：用户在 m05909 明确「用当前的b站账号投稿，公开投稿」并授权「目前没问题 你来决定后投稿」。Lead 在 Edge 新窗口使用已登录的 B 站账号（爪哇莫斯 UID 1223185756）完成投稿；未索取/记录密码、Cookie、验证码，未新建或修改账号凭据。用户在本轮中手动修改最终标题（m06106）与创作声明为「含AI生成内容」，并自行处理了 B 站中文字幕上传（17:54:59）。
- **发布结果**：`BV11jULz4Edy` / aid `117812362223132`；公开链接 <https://www.bilibili.com/video/BV11jULz4Edy>；`2026-12-19 17:53:47 +08`；公开页可播放（17:53 后公开可访问），创作者中心「稿件投递成功 / 稿件处理进度」，视频管理列表显示「已发布」。素材仍为 `promo/final/live-subscriber-promo-16x9-1080p.mp4`（**17,131,511 B / `75D6E6B1…8643` / 44.300 s / 1329 帧**）；B 站展示时长为 00:45（平台取整），`x/web-interface/view` 的 `duration=45`。
- **最终元数据**：标题（用户 m06106 改定，47/80 字）`关注越多越漏看？订阅 UP 主，把更新读成图文日报｜DSH插件 | 直播回放、投稿、动态都能读`；简介为调研模板 A（764/2000 字，含 274/216/221 字摘要、5 要点、3 带时间点亮点、5 步安装、AI 可能有误声明、不提供互动/发布边界、GitHub 与 MIT）；分区 `人工智能`；创作声明 `含AI生成内容`（用户改定）；tags（8/10）：`deepseek harness 插件`、`图文日报`、`插件`、`开源项目`、`DSH`、`直播总结`、`AI工具`、`DeepSeek`；公开视频页显示「含AI生成内容」；无 `直播回放`、无 `live-subscriber`、无 `大肥鱼` 作为 tag；无合集、无商业推广/花火、无必火推广、无定时、无话题；公开可见、允许二创、弹幕/评论开、精选评论关、水印关、不隐藏个人空间投稿。公开 API `x/web-interface/view` 已验证标题、发布时间、owner、state=0、duration=45、desc=模板 A；`x/tag/archive/tags` 验证 8 个 tag。
- **封面**：B 站编辑器要求同时配置 4:3（首页推荐）与 16:9（个人空间）两个比例；16:9 原图直接裁 4:3 会切掉左侧标题与右侧立绘。因此 Lead 在 `promo/out/bilibili/cover-4x3.png`（忽略目录）生成了 1440×1080、564,594 B、SHA-256 `F5B38C1DA135A0E08E8D2EA8100466401E9B61B42DEAC96CF4CED6C1F568F4F7` 的 4:3 适配版（文案/立绘/配色与 v4.2 一致），4:3 槽位上传适配版、16:9 槽位上传 v4.2 `promo/final/cover.png`（1920×1080，636,864 B，`9343F7CC…408B`）。**`promo/final` 两版封面及 `promo/src/v4/cover*` 未改**；`checks/cover-v4-layout.json` 仍针对两版 final 原图。平台页面缩略图显示适配版/原图均已生效（4:3 与 16:9 预览、公开页封面正常）。
- **B 站 CC 字幕（用户操作）**：Lead 尝试在投稿页「+上传字幕」时因语言下拉交互误选繁体/香港中文并取消（未上传）；之后用户自行在「视频字幕管理」上传并提交了 19 条中文字幕（内容/时间点与本地 `live-subscriber-promo-16x9-1080p.zh.srt` 一致）。创作者中心「投稿的字幕」显示 `中文 | 已发布 | 26-12-19 17:54:59`，视频管理「当前字幕: 1」，视频字幕页可见 19 条中文字幕记录。**匿名公开 `x/player/v2` 的 `subtitles` 在 17:55–17:59 仍为空**，因此不宣称观众端 CC 已验证；本地主成片底部中文字幕已烧录，v4.1 软字幕附加版与 SRT/VTT 保持不变。
- **置顶评论（Lead 执行）**：评论框粘贴 231 字模板（安装 5 步 + GitHub Issue/脱敏提醒 + 不提供凭据提醒 + AI 可能有误声明）并「发布」成功；评论作者「爪哇莫斯 LV4 UP」，随后通过 `…` 菜单「设为置顶」。刷新后评论数 1、正文前出现「置顶」徽标；公开 `x/web-interface/view` 的 `stat.reply=1`。正文见 [B 站发布记录](handoff/2026-12-19-bilibili-publication.md) §5。
- **与调研默认方案的差异（如实记录）**：① 标题用用户 47 字版本，不是 P2 75 字；保留了“直播回放、投稿、动态都能读”整体功能，并缩短到 47 字；② 创作声明由 Lead 最初选的「内容含营销信息」被用户改为「含AI生成内容」；③ tag 中 `DeepSeek Harness` 被 B 站判为话题专用词，按调研备选将首位替换为 `DeepSeek`；其余 7 个保留；④ 4:3 封面为适配重排，16:9 原图不变；⑤ 未上传 B 站 CC 的 Lead 尝试被取消，改由用户自行上传；⑥ 无付费加热/推广、无话题活动；⑦ 未做“置顶评论 + 回复话术”的后续互动运营。
- **验证证据**：公开视频页截图（标题、含AI生成内容、BV、播放器、tag、置顶评论）；创作者中心视频管理（已发布、当前字幕:1）；字幕管理列表（中文/已发布/17:54:59）；`x/web-interface/view`、`x/tag/archive/tags`、`x/player/v2` 的 JSON 记录（见 B 站发布记录）；未使用账号密码/验证码绕过，仅使用浏览器已登录会话。
- **仍未做**：CI 启用/首跑、e2e 重跑、9:16 成片、增长渠道（小红书等）外部发布、B 站后续数据/评论运营；不把“已发布”写成“已通过全部审核/已获得推荐”。提交与推送：本文档为 18:00 后的文档回执，最终 SHA 以 `git log -1` / `git ls-remote origin refs/heads/main` 为准（基线：B 站发布前 HEAD `18b40a9 docs: record subtitle delivery commit`，`origin/main` 同步）。
