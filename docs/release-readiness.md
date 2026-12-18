# Live Subscriber 发布就绪审计（0.3.8-demo）

- 审计日期：2026-12-18
- 审计基线：`main` 分支 `cc8c454`（工作树含本报告所述修改，尚未提交；最新核对时 `HEAD` 仍为 `cc8c454`）
- 环境：Windows，Node v22.20.0，npm 10.9.3
- 角色：插件开发工程师（task-1）；本报告与代码修改仅限该任务写作用域。`test/e2e/**`、`docs/qa/**`、`docs/growth/**`、`promo/**` 为其他角色并行产出，本任务未修改。

## 1. 结论

**质量结论：代码达到「发布候选（release candidate）」质量，本轮未发现尚未关闭的高置信代码缺陷。**

- 基线 `npm test` 为 56/56 通过；修复并补充回归测试后为 **62/62 通过**（5 个单测文件，0 失败）。
- 独立端到端套件 `npm run test:e2e` 在本次最终核对时 **27/27 通过**（`test/e2e` 由 e2e-qa 并行维护，数量仍可能增长，最终以 `docs/qa/e2e-report.md` 与入库后复跑为准）。
- `npm run check:package`（`npm pack --dry-run` 真实 tarball 门禁）通过：13 个文件、约 78 kB，`private=true` 保持不变。
- 本轮补齐了 CI 草案与发布清单，未执行任何 `npm publish`、`git push`、GitHub Release、外部服务调用或真实账号操作。

**发布结论：当前不可直接发布（NO-GO for publish）。** 阻塞项均为流程、授权与真实环境验证缺口，而非已知单元/端到端测试失败：

1. `package.json` 仍为 `"private": true`、版本仍为 `0.3.8-demo`，README 仍将产品定位为 demo；解除 `private`、确定正式版本号与是否作为预发布（`next`/`beta` tag）需用户拍板。
2. 本轮所有改动与并行产物都还在工作树，未提交、未推送；`test/e2e/`、`docs/`、`promo/` 等仍为未跟踪文件，需用户确认提交范围与推送授权。
3. `.github/workflows/ci.yml` 只是本地草案：尚未推送（推送 workflow 需要带 `workflow` scope 的授权或 GitHub 网页端操作），也从未在 GitHub 上运行；Linux 首次运行结果未知（本机只在 Windows + Node 22.20 验证）。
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

以下均为 2026-12-18 在本机 `D:\lyw\live-subscriber` 的最终一次核对结果（改动完成后）：

| 命令 | 结果 |
|------|------|
| `npm test` | **tests 62 / pass 62 / fail 0**，5 个测试文件，约 9.4 s |
| `npm run test:e2e` | **tests 27 / pass 27 / fail 0**，约 3.6 s（独立端到端套件，本地模拟 B 站/模型；e2e-qa 仍在并行扩充，以最终入库版为准） |
| `npm run check:package` | `package check passed: 13 files, 78 kB tarball (live-subscriber-0.3.8-demo.tgz), version 0.3.8-demo, private=true` |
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
| 未提交/未推送 | 修改与新增文件均在本地工作树；`test/e2e/`、`docs/`、`promo/` 含未跟踪文件 | 用户/lead 确认提交范围（是否纳入 e2e、qa/growth 文档、promo 资产）并授权 commit/push |
| CI 未上线 | `.github/workflows/ci.yml` 仅为本地草案，未运行过 | 用带 `workflow` scope 的授权推送或网页端添加；首次运行观察并修复 Linux 差异 |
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

未修改：`index.js`、`locale/**`、`skills/**`、`cordis.patch.yml`、`package-lock.json`、`docs/requirements.md`、`test/host.test.mjs`，以及并行产物 `test/e2e/**`、`docs/qa/**`、`docs/growth/**`、`promo/**`。
