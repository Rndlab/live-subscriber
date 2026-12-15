# Live Subscriber

面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 B 站 UP 主订阅与直播日报插件。

> **状态：`0.2.0-demo`（第一版 demo）。** 已实现 B 站扫码登录与 Cookie 刷新、UID 订阅、手动追新/回填（含自动检查单独的直播回放合集/列表）、B 站字幕获取、使用 DSH 当前默认模型总结，以及侧栏日报页、订阅页、账号页和 4 个对话工具。自动化测试覆盖全部核心流程，但使用模拟的 B 站/模型接口；真实账号的登录、回放合集追新/回填、字幕获取与真实默认模型总结也已完成联调（暂无字幕的视频会如实标为「无可用字幕」并留待重试）。B 站接口和风控可能随时变化。

需求与边界见 [`docs/requirements.md`](docs/requirements.md)。

## 它能做什么

- **B 站扫码登录**：用 B 站手机 App 扫码确认。Cookie 只写入本机 DSH 凭据库，通过 B 站自身的 refresh 流程尽量保持登录；刷新失败会提示重新扫码。
- **订阅 UP 主**：输入数字 UID，海报、昵称等资料从 B 站获取。支持三种收录规则：
  - 按关键词识别（默认：`直播回放`、`录播`、`直播录像`、`直播实录`、`字幕版`、`全程回放`，匹配标题、简介、标签和分区）；同时自动检查该 UP 主的直播回放合集/列表（例如单独的“直播回放”列表），其中的回放不需要再次命中关键词；
  - 收录全部投稿；同样自动检查直播回放合集/列表；
  - 只跟指定合集（seasonId）；只检查所选合集，不自动发现其他合集/列表。
  - 自动发现只挑标题/简介明确是直播回放/录播类的合集/列表，并忽略标题含“切片”“精选”“混剪”等字样的条目；无法确认的回放仍可手动指定合集。目录或单个合集读取失败只记一条提示，不影响普通投稿。
- **只追新增，回填需手动**：添加订阅时记录基线，之后只收录基线之后的新投稿；每个订阅提供「回填最近 3 天」，回填完成后会自动按投稿发布日期生成或更新对应自然日的日报。界面上还有「立即追新」。
- **只取 B 站字幕**：优先使用 B 站已有的中文 AI/ASR 字幕，也可使用该视频已有的中文 CC 字幕。**不做本地 ASR，不下载、不保存视频或音频。** 没有可用中文台词的字幕时，该条标记为「无可用字幕」且不调用模型；稍后重新生成同一天日报会重试。
- **默认模型日报**：在生成时刻读取 DSH 全局默认模型，对当日（Asia/Shanghai 自然日）新增且已收录的录像逐条总结，生成 150–300 字摘要、3–5 条要点、可选的可靠时间戳亮点，并汇总今日速览。没有新增已收录录像时不会调用模型。
- **先缓存，少花钱**：已生成的摘要与速览持久化在本地，对同一天重复「生成日报」会复用已有结果；个别视频失败的条目可下次重试。
- **侧栏页面**：左侧栏 `Live Subscriber` 入口，提供「日报 / 订阅 / 账号」三个标签页；输入区下方的 `Live Subscriber · 打开日报` 徽标可直接打开日报页。
- **在对话里使用**：随包注册一个 `live-subscriber` skill 和 4 个工具，可直接让当前 DSH 模型帮你查状态、管理订阅、追新或生成/读取日报：
  - `live_subscriber_status`
  - `live_subscriber_subscriptions`
  - `live_subscriber_sync`
  - `live_subscriber_report`

## 环境要求

- DeepSeek Harness `0.3.0-rc.1` 或满足 `^0.3.0-rc.1` 的兼容版本（见 `engines.dsh`）。
- Node.js 22+，仅用于开发/测试。
- 一个可用的 B 站账号（扫码登录）和可用的中文/双语字幕；未登录时仍可打开侧栏，但添加、同步和生成日报会被拒绝。

## 安装

本仓库目前**不发布到 npm**，`private: true`。获取源码后：

```powershell
npm install --omit=dev      # 只安装运行期依赖 qrcode，用于生成登录二维码
```

然后在 DeepSeek Harness 的插件管理器中从本地目录安装/启用 `live-subscriber`（DSH 会将该目录链接进当前 profile）。若修改代码后插件没有生效，在插件管理器里重新启用一次；Web Client 开发时支持热更新。

当前开发者机器的本地路径是 `D:\lyw\live-subscriber`。其他机器请使用自己的仓库路径。

安装后：

1. 在 DSH 左侧栏找到 `Live Subscriber`，或点击消息输入区下方的日报徽标；
2. 进入「账号」页获取二维码并用 B 站 App 扫码确认；
3. 进入「订阅」页添加 UID；首次添加会同步一次基线之后的新投稿及识别到的回放合集/列表；
4. 进入「日报」页查看/生成昨天的日报，也可以选择更早的日期。

命令行验证插件是否已注册（在本机 DSH 的 CUA/Cordis 环境中）可检查 `cordis_inspect` 的 Host `Config.listConfigs({ name: 'live-subscriber' })` 与 Client `Slots.listSubTree({ root: 'sidebar.panellist' })`。

## 数据、隐私与安全

- **Cookie**：通过 `ctx.credentials` 的 grant 记录保存在本机 DSH 凭据库，键为 `live-subscriber/bilibili`。不会出现在页面、工具返回值、日志或 `data.json` 中。
- **业务数据**：保存在 `~/.dsh/live-subscriber/data.json`（可用环境变量 `LIVE_SUBSCRIBER_HOME` 覆盖，测试即使用临时目录）。包含账号公开资料摘要、订阅、已收录视频的 metadata 与字幕文本、摘要与日报缓存。**不包含 Cookie、refresh token 或登录密码。**
- **字幕文本**属于视频内容，会发给 DSH 当前配置的默认模型用于总结。请确认这是你愿意发送的数据；本地不调用任何 ASR 服务。除 B 站接口与 DSH 自身配置的模型 provider 外，插件不接入第三方服务。
- **模型**：只使用 DSH 当前全局默认模型；如果未配置默认模型，条目会标记为失败，不会偷偷选择别的模型。
- **退出登录**：删除凭据并保留订阅与历史日报；要再次同步需重新扫码。
- **写操作只在本地**：订阅、同步、生成日报均由你在界面或对话中手动触发（demo 不注册定时任务），插件不会自动向 B 站发布任何内容。

## 使用细节

### 账号页

- 点击「获取登录二维码」，用 B 站 App 扫码并在手机上确认；页面会轮询等待扫码、确认或过期。
- Cookie 在 B 站接口提示过期时自动尝试刷新；刷新失败会把账号标记为需要重新扫码登录。
- 页面和工具只会返回登录状态与公开昵称/UID，不返回 Cookie。

### 订阅页

- 先登录 B 站，再输入数字 UID。
- 关键词规则匹配标题、简介、标签与分区；添加订阅时使用默认关键词或你填写的关键词。
- 在「按关键词识别」或「收录全部投稿」下，「立即追新」除了普通投稿列表，还会读取 UP 主的合集/列表目录并自动检查直播回放类条目；这些回放即使不在普通投稿列表里、或不含关键词，也可按同一基线收录。自动发现不会把普通合集、歌单、切片或混剪当成回放。
- 「指定合集」模式通过合集的 season ID 收录，只检查所选合集，不自动发现其他合集/列表，也不按关键词筛选。
- 「立即追新」逐页检查到基线为止（单个来源最多 5 页），只处理上次基线之后的新内容；「回填最近 3 天」会额外处理最近 3 天内（最多 30 天）的投稿（单个来源最多 10 页），只在你明确点击时执行。回填完成后会自动按各视频投稿所在的 `Asia/Shanghai` 自然日生成或更新日报（即使本次没有新收录视频），今天也可以生成截至当前时刻的当日版本；没有字幕的视频不会调用模型。
- 取消订阅会保留历史日报；重复订阅同一 UID 会合并/拒绝，不会产生两份订阅。

### 日报页

- 默认日期是昨天（Asia/Shanghai）；可以选择今天或过去的任意日期，不能选择未来日期。选择今天时，日报覆盖 `00:00` 至生成时刻的已收录视频，界面会提示当天尚未结束，之后可再次生成以纳入新内容。
- 生成前会先追新一次（也会自动检查回放合集/列表）；没有可用字幕的视频进入日报条目但状态是「无可用字幕」，不调用模型；同步或模型调用失败的条目会保留可见错误状态，重新生成同一天可重试。
- 日报条目包含：标题与原视频 B 站链接、UP 主、发布时间、时长、字幕状态、摘要、要点、可选亮点、字幕语言和使用的模型。
- 只有日报中有模型生成（或已缓存）的成功摘要时才记录模型署名；空日、无可用字幕或全部失败时不会显示模型。
- 同一天重复生成会复用已成功保存的条目摘要；没有新增时会直接返回已有日报。
- 用对话使用工具时，省略日期同样表示昨天；`live_subscriber_report` 的 `action` 可为 `generate` 或 `get`。

## 已知限制（demo）

- 仅支持单个 B 站账号；不做实时开播提醒、弹幕、直播流录制、视频/音频下载。
- **仅用 B 站自身提供的可用中文字幕**；不下载音轨、不自建 ASR。B 站尚未生成字幕或只提供不可用字幕的视频无法总结，只能稍后重试。
- 日报只在手动触发时生成，没有定时任务；订阅的日常追新也需手动点击同步或调用工具。
- B 站登录、投稿列表、字幕、合集、回放合集/列表目录与 WBI 校验接口属于非官方公开接口，可能变动或触发风控；接口异常会返回可见错误信息，不保证在所有账号/网络环境下可用。
- 摘要由模型生成，可能遗漏或出错；请以原视频为准。工具和页面不会修改 B 站账号内容。
- 自动化测试使用模拟 B 站响应和模拟模型流，不访问网络也不调用真实模型；另外已用真实账号与真实 DSH 默认模型做过联调验收（登录、回放合集追新/回填、字幕获取、日报生成）。演示数据与凭据只保存在本机；仓库未包含真实账号数据，也未配置 GitHub Actions CI。参见 Roadmap。

## 开发

```powershell
npm install
npm test          # node --test
```

当前 5 个测试文件共 31 个测试，全部通过：

- `test/manifest.test.mjs`：manifest、loader patch、双语元数据、图标、Host 导出与关键静态约束；
- `test/client.test.mjs`：Client 模块注册、词典、槽位与界面行为；
- `test/bilibili.test.mjs`：WBI 签名、二维码登录与刷新、投稿/合集/回放目录/回放列表解析、字幕选择与解析、Cookie 刷新等逻辑；
- `test/service.test.mjs`：日期/筛选/摘要解析、登录持久化、订阅与追新/回填、自动发现回放合集/列表与容错、Cookie 刷新、日报生成（含今天）与缓存、回填自动生成日报（含无新增视频和按日期记录失败）、无字幕与缺默认模型降级等；
- `test/host.test.mjs`：Host 实际注册 RPC、4 个工具、skill、错误封装与 disposer 清理。

测试均使用临时数据目录、内存凭据库、假的 B 站/模型接口，不读取或污染 `~/.dsh`。

目录结构：

```text
live-subscriber/
├─ docs/
│  └─ requirements.md           # MVP 需求与验收基线（v0.1.1）
├─ lib/
│  ├─ bilibili.js               # B 站接口：WBI、扫码登录/刷新、投稿、合集、回放目录/列表、字幕
│  ├─ service.js                # 业务服务：订阅规则、同步、日报、模型总结、RPC dispatch
│  └─ store.js                  # JSON 原子持久化
├─ locale/
│  ├─ en.json                   # 插件管理器元数据（英文）
│  └─ zh.json                   # 插件管理器元数据（中文）
├─ skills/
│  └─ live-subscriber/SKILL.md  # 随包注册的对话 skill 使用手册
├─ test/                        # 上述 5 个 .test.mjs 文件
├─ client.js                    # Client 半区：侧栏页、输入区徽标、双语词典、样式
├─ cordis.patch.yml             # DSH loader patch
├─ icon.svg                     # 原创广播信号图标（36×36）
├─ index.js                     # Host 半区：私有 RPC、4 个工具、skill 注册
├─ LICENSE
└─ package.json
```

### 架构约定

- **Host 半区** `index.js` 的 `apply(ctx)` 通过 `ctx.connection.rpc.handle('/live-subscriber', ...)` 注册包私有 RPC，只给本插件 Client 使用；业务逻辑在 `lib/service.js`。
- **Client 半区** `client.js` 使用 `window.__ModuleLoader__.load({ id: 'live-subscriber', factory(require) { ... } })`，只从 `require('react')` 取 React，通过 `ctx.connection.rpc.call` 调 Host；不直接 import Harness 内部 Client 包。注册位置：`sidebar.panellist`（侧栏入口）、`main`（日报/订阅/账号主面板）、`conversation.composer.dock`（输入区徽标）。
- **名称保持一致**：`package.json` 的 `name`、`cordis.patch.yml` 的 `name`、Client loader 的 `id`、RPC channel 的拥有者必须对齐。
- **样式用主题 token**：UI 颜色取 `--dsw-alias-*` 变量，不写死明暗主题色；字号随 DSH 内容字号变量缩放。
- **文案走 locale**：可见文字用 `ctx.locale.register` 注册的 `en` / `zh` 词典与 `t()` 读取；新增语言时保证 key 对齐。
- **资源回收**：Host 的工具、RPC、skill、登录会话清理，以及 Client 的词典与槽位注册都通过 `ctx.effect(...)` / `ctx.slots.inject(...)` 挂到插件生命周期。
- **发布清单**：`package.json` 的 `files` 列出运行期必需资产（`index.js`、`client.js`、`lib`、`skills` 等）；新增运行期文件时同步加入，并由测试兜底。

## Roadmap

- [x] 可安装的 DSH bundle 骨架与双语元数据
- [x] 需求文档与 MVP 范围确认（v0.1.1，B 站字幕限定）
- [x] B 站扫码登录、凭据保存与 Cookie 刷新
- [x] UID 订阅、关键词/全部/合集规则、追新与手动回填
- [x] 关键词/全部投稿模式自动检查单独的直播回放合集/列表，目录或列表失败不拖垮普通投稿
- [x] B 站字幕获取（无本地 ASR、无音视频下载）
- [x] DSH 默认模型总结、日报持久化与重复生成复用
- [x] 侧栏日报/订阅/账号界面、输入区徽标、4 个工具与随包 skill
- [x] 核心流程自动化测试（模拟接口）
- [x] 真实 B 站账号与真实 DSH 默认模型的端到端联调（登录、回放合集追新/回填、字幕获取与日报总结）
- [ ] 版本发布流程（npm / GitHub Release）
- [ ] GitHub Actions CI（推送 workflow 文件需要带 `workflow` scope 的 gh 授权）

## English

**Live Subscriber** is a DeepSeek Harness plugin for following Bilibili creators and generating daily livestream reports. Version `0.2.0-demo` supports QR sign-in with a locally stored, auto-refreshed Bilibili session; UID subscriptions with keyword, all-uploads, or collection filters (keyword/all modes also auto-check a creator's standalone livestream-replay collections and lists); manual sync and a manual three-day backfill; and summaries built only from Bilibili-provided Chinese subtitles (AI/ASR first, existing CC as fallback) using the current DSH default model. It never performs local ASR or downloads video/audio. The packet ships a sidebar page (reports, subscriptions, account), a composer badge, four tools, and a bundled skill. Cookies live in the DSH credential store, never in `data.json`, UI responses, or tool output. `npm install` then `npm test` runs 31 hermetic tests. Generating a report accepts today or any past date (never the future); a backfill automatically creates or refreshes the report for each corresponding natural day by publication date, even when no new uploads were added. This is a demo: live Bilibili APIs and risk controls may change, and there is no scheduling, live alerting, or danmaku support yet. Real-account login, replay-collection sync/backfill, subtitle retrieval, and real-model summarization have been exercised end to end. Full details and documented limitations are in Chinese above.

## License

[MIT](LICENSE)
