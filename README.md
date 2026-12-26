# Live Subscriber

面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 B 站 UP 主订阅与直播日报插件。

> **状态：`1.0.0` 正式版（已发布到 npm 公共注册表 [`live-subscriber`](https://www.npmjs.com/package/live-subscriber)；GitHub 源码、`v1.0.0` tag 与 Release 已同步更新）。** 已实现 B 站扫码登录与 Cookie 刷新、统一订阅输入框（数字 UID 直接订阅、用户名/昵称搜索候选确认后订阅）、手动追新/回填（含自动检查单独的直播回放合集/列表）、普通投稿与 UP 主动态收录、B 站字幕获取与自动重试、使用 DSH 当前默认模型总结（无可用字幕时仅按标题与时长生成标题速览），以及由底部栏徽标打开的日报/订阅/账号页、4 个对话工具、日报 Markdown 导出、周报/月报聚合、订阅对象头像与加粗排版、默认折叠的总结/动态卡片、v2 本地数据存储和 DSH 内底部栏通知。未登录或登录失效时，任意标签页首屏会显示醒目的登录引导，主按钮直达账号页并自动获取登录二维码（二维码过期会自动换新），受保护操作被禁用并提示先登录，底部徽标也会显示登录状态提示。自动化测试使用模拟的 B 站/模型接口；真实账号的登录、用户名搜索、回放合集追新/回填、字幕获取、默认模型总结、动态同步与新版日报/周报排版已验证。B 站接口和风控可能随时变化。`1.0.0` 相对 `0.3.8-demo` 为正式版版本升级：功能行为与数据结构不变（无破坏性变更），同步更新版本元数据、安装说明与发布文档。

需求与边界见 [`docs/requirements.md`](docs/requirements.md)。

## 它能做什么

- **B 站扫码登录**：用 B 站手机 App 扫码确认。进入「账号」页会自动获取登录二维码，二维码过期会自动换新码并继续等待；Cookie 只写入本机 DSH 凭据库，通过 B 站自身的 refresh 流程尽量保持登录；刷新失败会提示重新扫码。
- **订阅 UP 主**：订阅页只提供一个输入框：填入数字 UID 直接订阅；填入 B 站用户名/昵称关键词则搜索候选，确认后再订阅。搜索结果会展示头像、昵称、UID、粉丝数、投稿数、认证与简介，并标明是否已订阅；候选不是订阅，需点击确认（或选用工具 `action=search` 后再带 `mid` 添加）。按用户名直接添加仅在唯一完全同名时成功，重名时请先确认 UID。支持三种投稿规则：
  - 按关键词识别（默认：`直播回放`、`录播`、`直播录像`、`直播实录`、`字幕版`、`全程回放`，匹配标题、简介、标签和分区）；同时自动检查该 UP 主的直播回放合集/列表（例如单独的“直播回放”列表），其中的回放不需要再次命中关键词；
  - 收录全部投稿（普通投稿视频也会进入日报）；同样自动检查直播回放合集/列表；
  - 只跟指定合集（seasonId）；只检查所选合集，不自动发现其他合集/列表。
  - 自动发现只挑标题/简介明确是直播回放/录播类的合集/列表，并忽略标题含“切片”“精选”“混剪”等字样的条目；无法确认的回放仍可手动指定合集。目录或单个合集读取失败只记一条提示，不影响普通投稿。
- **UP 主动态**：每个订阅默认额外收录该 UP 主新发布的动态（`includeDynamics: true`），可在订阅页或工具里关闭。动态不受关键词/合集规则限制；转发动态会保留被转发内容。图文动态按原文展示，带配图链接，不逐条调用模型做摘要，但会进入当天的日报与“今日速览”。
- **只追新增，回填需手动**：添加订阅时记录基线，之后只收录基线之后的新投稿/动态；每个订阅提供「回填最近 3 天」（也可调用工具自定义 1–30 天），回填完成后会自动按日报归属日期生成或更新对应自然日的日报。界面上有「立即追新」。
- **直播回放的日期归属**：直播回放标题通常会写真实的直播日期，但 B 站投稿可能是次日凌晨才发布。日报按标题里的真实直播日期归属回放：支持 `2026年12月17日20点场`、`2026-12-17`、`2026/12/17`、`12月17日` 等写法；`12月17日` 这类无年份日期按投稿年份推算，若晚于投稿日则回退一年；标题里有多个日期时，取不晚于投稿日的最晚一个。仅当回放合集/列表元数据已标记为回放，或标题明确含「直播回放 / 直播录像 / 直播实录 / 录播 / 全程回放」时启用此规则；标题没有可用日期则回退到 `pubdate`。普通投稿和动态始终按 B 站发布时间归属，不因标题出现日期而改变；界面显示的投稿时间仍是真实 `pubdate`。
- **只取 B 站字幕**：优先使用 B 站已有的中文 AI/ASR 字幕，也可使用该视频已有的中文 CC 字幕。**不做本地 ASR，不下载、不保存视频或音频。** 没有可用中文字幕时，该条标记为「无可用字幕」，不会生成字幕摘要；但会依据标题、UP 主与时长，用 DSH 当前默认模型生成自然、口语化的 20–60 字「标题速览」（例如“直播了 5 个多小时，内容为玩 Galgame”）。正文直接概括标题显示的主题与时长，不堆砌“仅据标题可知”“无法判断”等免责声明；界面和导出统一标注“标题速览（根据标题与时长整理）”。
- **字幕自动重试**：暂无字幕或字幕请求失败的视频会按 30 分钟、2 小时、6 小时、24 小时、48 小时退避。字幕重试只在用户主动点击同步/生成日报时执行（通知后台轮询不会重试字幕）；5 次自动尝试后仍失败会暂停，之后手动重新生成对应日期日报可立即再试。标题速览不替代字幕摘要，重试仍会继续；字幕恢复后会自动更新该视频所属日期（回放为直播日期，普通投稿为发布日）的已有日报，并把标题速览替换为完整字幕摘要。
- **默认模型总结**：在生成时刻读取 DSH 全局默认模型，对归属当日（Asia/Shanghai 自然日；普通投稿按 B 站 `pubdate`，直播回放按标题里的真实直播日期）的已收录视频逐条总结，生成 150–300 字摘要、3–5 条要点、可选的可靠时间戳亮点，并生成“今日速览”。无可用字幕的视频不生成字幕摘要，只按标题、UP 主与时长生成自然概括的 20–60 字标题速览，并作为速览素材；概览同样直接、自然，不添加模板化免责声明。只有动态的日期也会生成速览；没有任何内容时不会调用模型。
- **先缓存，少花钱**：摘要、速览、日报与聚合结果持久化在本地，同一天重复生成会复用已有结果；仅模型生成过内容时才记录模型署名。
- **日报导出与周报/月报**：日报页或 `live_subscriber_report` 可导出某天日报的 Markdown（含标题、原文链接、摘要、要点、字幕状态和模型署名）；可按自然周（周一到周日）或自然月对已有日报生成周报/月报，在页面以结构化统计、周期摘要和要点卡片展示，并可下载 Markdown。周期统计截至今天，只汇总已生成的日报。
- **订阅对象头像与加粗排版**：日报、周报、月报中提到的订阅对象名字前显示该 UP 主的圆形小头像，名字加粗；UP 主常用简称也能映射到对应头像。导出到 Markdown 的内容保持纯文本。
- **可折叠卡片**：单条视频的总结（摘要、要点、时间戳亮点与字幕/模型署名）、无字幕视频的标题速览和动态卡片的正文、配图、转发内容默认折叠，只展示标题、作者与状态徽标；点击「展开总结」「展开标题速览」或「展开动态原文」查看。使用浏览器原生 `<details>/<summary>` 实现，支持键盘操作；无字幕说明、失败与重试提示、今日速览与周报/月报摘要保持展开。
- **DSH 内通知**：默认开启，可通过「账号」页的「DSH 内通知」开关关闭。订阅的主播开播、新投稿或有新动态时，输入区下方原有的 `Live Subscriber` 徽标会原位滚动显示简短通知，没有弹窗或提示音；点击立即停止并清空排队提醒，不点击则 30 秒后自动停止，有排队时切到下一条。首次轮询或重新开启只建立基线，不补发历史。通知只在 DSH 内显示，不发送系统桌面通知或外部消息；通知后台轮询不会抓字幕、调用模型或生成日报。
- **页面入口**：不在 DSH 左侧栏添加 `Live Subscriber` 入口；消息输入区下方的底部胶囊在已登录且空闲时只显示 `Live Subscriber`，未登录时显示 `Live Subscriber · 未登录`，登录失效时显示 `Live Subscriber · 登录已失效`，点击它打开页面，提供「日报 / 订阅 / 账号」三个标签页。通知滚动时胶囊显示 `Live Subscriber · 通知文案`，登录提示不会覆盖正在滚动的通知；此时点击只停止提醒，待其恢复空闲后再点击打开页面。
- **在对话里使用**：随包注册一个 `live-subscriber` skill 和 4 个工具，可直接让当前 DSH 模型帮你查状态、管理订阅、追新、生成/读取/导出/聚合日报：
  - `live_subscriber_status`
  - `live_subscriber_subscriptions`（`search` 可按用户名搜索候选，`includeDynamics` 可开关动态，`add` 支持 UID）
  - `live_subscriber_sync`
  - `live_subscriber_report`（`generate` / `get` / `export` / `aggregate`）

## 环境要求

- DeepSeek Harness `0.3.0-rc.1` 或满足 `^0.3.0-rc.1` 的兼容版本（见 `engines.dsh`）。
- Node.js 22+，仅用于开发/测试。
- 一个可用的 B 站账号（扫码登录）和可用的中文/双语字幕。未登录或登录失效时仍可打开页面、查看已有订阅与历史日报、切换日报日期或导出已有日报；添加/搜索并订阅、立即追新、回填、生成日报与聚合会被禁用并提示先登录，不会发送受保护请求。动态同步也需要登录。

## 安装

已发布到 npm 公共注册表：`live-subscriber@1.0.0`（MIT，正式版；`0.3.8-demo` 是首发预发布历史版本）。推荐直接在 DeepSeek Harness 中通过官方「添加插件」流程安装：

1. 打开 DeepSeek Harness，在左侧栏选择「插件」。
2. 点击页头的「添加插件」按钮（也可以从按钮旁的箭头菜单选择「安装第三方插件」）。
3. 在安装对话框输入包名 `live-subscriber`（也可以写 `live-subscriber@1.0.0`），按 Enter 或点击「安装」。
4. 等待 Host 解析并安装完成；完成页会显示实际安装的版本，点击「立即启用」。

插件会从 DSH 配置的 npm 安装源获取（npm 官方源或中国大陆镜像源）；如果所在网络无法访问默认源，可在对话框的「安装源」处切换。安装并启用后，插件会出现在「插件」页，消息输入区下方会出现 `Live Subscriber` 胶囊。

开发时也可以从本地源码目录安装：先在本仓库安装运行期依赖（只安装 `qrcode`，用于生成登录二维码）：

```powershell
npm install --omit=dev
```

然后在「插件」→「添加插件」中输入本仓库的绝对路径（当前开发机为 `D:\project\live-subscriber`，其他机器请使用自己的路径），安装后点击「立即启用」；DSH 会将该目录链接进当前 profile。若修改代码后插件没有生效，在插件管理器里重新启用一次；Web Client 开发时支持热更新。

安装后：

1. 点击消息输入区下方空闲的 `Live Subscriber` 胶囊（正在滚动通知时先点击停止，再点击一次）；未登录时胶囊文本为 `Live Subscriber · 未登录`；
2. 未登录时任意标签页顶部都会显示醒目的登录引导，点击主按钮「去账号页登录」（或直接切到「账号」标签页）即自动获取二维码，用 B 站 App 扫码并在手机上确认；二维码过期会自动换新码，自动换码失败时可点击「重新获取二维码」手动重试；
3. 登录后进入「订阅」页，在同一个输入框填入 UID 直接添加，或填入 B 站用户名/昵称关键词搜索并确认候选后添加；可按需关闭「收录 UP 主动态」，或选择「收录全部投稿」/「指定合集」；
4. 进入「日报」页查看/生成昨天的日报，也可以选择更早的日期或今天（截至生成时刻）。

## 数据、隐私与安全

- **Cookie**：通过 `ctx.credentials` 的 grant 记录保存在本机 DSH 凭据库，键为 `live-subscriber/bilibili`。不会出现在页面、工具返回值、日志或业务数据文件中。
- **业务数据（v2）**：保存在 `~/.dsh/live-subscriber/`（可用环境变量 `LIVE_SUBSCRIBER_HOME` 覆盖，测试使用临时目录）：
  - `state.json`：账号公开资料摘要、订阅、视频/动态 metadata、字幕与摘要缓存、聚合缓存及日报索引；
  - `reports/YYYY-MM-DD.json`：按日期拆分的日报正文；
  - 最新一次周报/月报聚合缓存写入 `state.json` 的 `aggregates` 字段。
  - 从旧版升级时，首次加载会把 `data.json` 自动迁移到 v2，旧文件重命名为 `data.v1.json.bak`（冲突时递增后缀），迁移过程不会删除旧文件。**上述文件不包含 Cookie、refresh token 或登录密码。**
- **字幕文本**属于视频内容，动态原文/配图也属于用户订阅的公开内容，会发给 DSH 当前配置的默认模型用于总结（动态本身不逐条送模型，但可能进入速览汇总）。请确认这是你愿意发送的数据；本地不调用任何 ASR 服务。除 B 站接口与 DSH 自身配置的模型 provider 外，插件不接入第三方服务。
- **通知轮询**：开启通知后，DSH 运行期间插件约每 60 秒查询一次订阅主播的公开直播间状态（不需要 Cookie），并在已登录、有订阅时约每 3 分钟检查一次新投稿与 UP 主动态元数据，仅用于底部栏提醒。关闭开关后停止通知轮询并清空当前和排队通知；通知轮询不抓字幕、不调用模型、不写入日报。`state.json` 的 `settings.notifications` 与 `notifications` 只保存开关、基线、直播状态和待展示的简短队列，不包含 Cookie。
- **模型**：只使用 DSH 当前全局默认模型；如果未配置默认模型，视频条目会标记为失败，不会偷偷选择别的模型。
- **退出登录**：删除凭据并保留订阅与历史日报；要再次同步需重新扫码。
- **写操作只在本地**：订阅、同步、回填、生成日报、导出/聚合均由你在界面或对话中手动触发；除仅用于提醒的通知轮询外没有后台任务，通知轮询只把新投稿/动态元数据写入本地，不抓字幕、不调用模型、不生成日报。插件不会自动向 B 站发布任何内容。

## 使用细节

### 未登录与登录失效时的引导

- 未登录时打开页面默认进入「日报」标签页；「日报」和「订阅」标签页顶部都会显示醒目的登录提示卡，包含标题、说明与唯一主按钮「去账号页登录」。点击主按钮会切换到「账号」标签页并自动开始获取登录二维码，无需再手动点击「获取登录二维码」。
- 登录失效（例如 Cookie 刷新失败）时，提示卡改为「B 站登录已失效，请重新扫码」，主按钮为「重新扫码登录」；账号页同时显示过期前绑定的账号，并自动获取新的二维码。
- 直接点击「账号」标签页也会自动开始获取二维码；加载期间显示「正在获取二维码…」。二维码过期后会自动换新码并继续轮询；若自动换码失败，会保留过期状态与可见错误信息，可点击「重新获取二维码」手动重试。登录成功后，登录引导与过期标记消失，底部徽标恢复为 `Live Subscriber`。
- 未登录或登录失效时，已有订阅和日报仍可查看：可切换日报日期、浏览历史日报、导出已有日报；订阅仍可展开筛选编辑或取消。添加/搜索并订阅、立即追新、回填、生成日报与聚合会被禁用并提示先登录（按钮附提示文案），直接触发处理函数也不会发送受保护请求；登录恢复后这些操作自动恢复可用。

### 账号页

- 进入「账号」页会自动获取登录二维码，用 B 站 App 扫码并在手机上确认；页面会轮询等待扫码、确认或过期。二维码过期会自动换新码；自动换新失败时会显示错误与过期提示，按钮变为「重新获取二维码」可供手动重试。
- Cookie 在 B 站接口提示过期时自动尝试刷新；刷新失败会把账号标记为需要重新扫码登录。
- 页面和工具只会返回登录状态与公开昵称/UID，不返回 Cookie。
- 「DSH 内通知」区有一个「在底部栏显示订阅通知」开关，默认开启；关闭后停止通知轮询并清空当前和待显示提醒，重新开启只从此刻建立基线。开关状态持久化在 `state.json`。

### 通知

- **开播提醒**：约每 60 秒查询一次已订阅主播的公开直播状态（无需登录）。首次看到某个主播时只记录基线，之后从离线变为开播或切换到新的直播场次，会在底部栏显示「开播｜主播：直播间标题」。
- **新投稿 / 新动态提醒**：已登录且有订阅时约每 3 分钟在后台追新一次，仅在底部栏提示「新视频｜…」或「新动态｜…」。它只处理元数据用于提醒，不抓字幕、不调用模型、不生成或更新日报；首次成功轮询只建立内容水位，不补发此前已有的内容。
- **显示与停止**：有通知时原有 `Live Subscriber` 胶囊原位滚动显示简短文案，不新增弹窗、面板或提示音。点击胶囊立即停止当前提醒并清空所有排队通知；不点击时每条显示 30 秒后自动停止，若还有排队则继续显示下一条。通知队列只在 DSH 内生效。

### 订阅页

- 先登录 B 站，在订阅页唯一的输入框里填入数字 UID 或用户名/昵称关键词。纯数字 UID 会直接添加订阅并开始首次追新；关键词则由「搜索 UP 主」搜索候选。候选会显示头像、昵称、UID、认证、粉丝数、投稿数、简介与已订阅状态；确认是目标后点击候选旁的「订阅」，按表单当前筛选规则添加。已订阅的候选不会重复添加。
- 用户名搜索受 B 站接口风控影响，可能暂时限流；会给出可重试的提示。直接按用户名添加（工具 `action=add` 的 `username`）仅当搜索结果中只有一个完全同名账号时成功；出现同名或没有完全匹配时会提示先搜索确认，不会自动挑选相似候选。
- 可勾选/取消「收录 UP 主动态」（默认开启，独立于投稿规则）。
- 关键词规则匹配标题、简介、标签与分区；添加订阅时使用默认关键词或你填写的关键词。
- 在「按关键词识别」或「收录全部投稿」下，「立即追新」除了普通投稿列表，还会读取 UP 主的合集/列表目录并自动检查直播回放类条目；这些回放即使不在普通投稿列表里、或不含关键词，也可按同一基线收录。自动发现不会把普通合集、歌单、切片或混剪当成回放。
- 「指定合集」模式通过合集的 season ID 收录，只检查所选合集，不自动发现其他合集/列表，也不按关键词筛选。
- 动态有独立的基线：同步时读取 UP 主空间动态（含置顶项，置顶旧动态不会重复收录），按 `pubdate`/发布日归入对应日期；转发的作者资料与原文也会保存。动态不按关键词过滤；取消「收录 UP 主动态」后已有动态仍保留，但之后不再收录，也不再进入新生成的日报。
- 「立即追新」逐页检查到基线为止，只处理上次基线之后的新内容；「回填最近 3 天」会额外处理最近 3 天内（最多 30 天）的投稿/回放合集/动态，只在你明确点击时执行。回填完成后会自动按各内容的日报归属日期（`Asia/Shanghai` 自然日；普通投稿和动态按 B 站 `pubdate`，直播回放按标题里的真实直播日期，无可用日期时回退到发布日）生成或更新日报（即使本次没有新收录内容）；没有字幕的视频仍会按标题与时长生成标题速览，字幕可用后重试会补成完整摘要。
- 取消订阅会保留历史日报；重复订阅同一 UID 会合并/拒绝，不会产生两份订阅。

### 日报页

- 默认日期是昨天（Asia/Shanghai）；可以选择今天或过去的任意日期，不能选择未来日期。选择今天时，日报覆盖 `00:00` 至生成时刻的已收录内容，界面会提示当天尚未结束，之后可再次生成以纳入新内容。
- 生成前会先追新一次（也会自动检查回放合集/列表，并处理到期字幕重试）；没有可用字幕的视频进入日报条目但状态是「无可用字幕」，会依据标题、UP 主与时长生成自然概括的标题速览（不生成字幕摘要）；标题速览失败时保留可见错误信息与无字幕重试说明。同步或模型调用失败的条目会保留可见错误状态，重新生成同一天会立即重试字幕。
- 视频日报条目包含：标题与原视频 B 站链接、UP 主、发布时间、时长、字幕状态、摘要、要点、可选亮点、字幕语言和使用的模型；无字幕条目以「标题速览（根据标题与时长整理）」替代摘要，正文自然概括标题主题与时长、不重复免责声明，可折叠查看。
- 动态条目包含：作者、发布时间、原文文本、配图链接、转发时被转发内容的原文/作者/视频链接（如有）、原动态链接与“动态原文（未做模型总结）”标识。
- 只有日报中有模型生成（或已缓存）的成功字幕摘要、标题速览或速览时才记录模型署名；空日或全部失败（包括标题速览也失败）时不会显示模型。
- 同一天重复生成会复用已成功保存的条目摘要与相同内容的速览；视频字幕恢复或内容集合变化时，会更新对应日报。
- 日报中的「今日速览」、条目作者行、摘要与要点在提到订阅对象时，会在名字前显示圆形头像并加粗名字；简称同样匹配同一头像。
- 工具栏提供「导出当天」下载 Markdown；「周报/月报」区域可选择周期和日期后生成，页面以结构化卡片显示统计、周期摘要、要点和来源日报，保留折叠的 Markdown 原文并可下载为 `.md`。只使用已存在的日报；没有日报时不会调用模型。
- 用对话使用工具时，省略日期同样表示昨天；`live_subscriber_report` 的 `action` 可为 `generate`、`get`、`export`、`aggregate`。

## 已知限制

- 仅支持单个 B 站账号；通知只显示在 DSH 内，不做系统桌面通知、外部 IM/邮件/Webhook，也不做弹幕、直播流录制、视频/音频下载。开播状态约每 60 秒轮询一次，新投稿/动态约每 3 分钟轮询一次，可能受网络与 B 站接口延迟影响；首次轮询只建立基线。
- **仅用 B 站自身提供的可用中文字幕**；不下载音轨、不自建 ASR。B 站尚未生成字幕或只提供不可用字幕的视频无法生成字幕摘要，仅按标题与时长生成自然概括的「标题速览（根据标题与时长整理）」，并等字幕出现后重试。
- 字幕自动重试只在用户主动触发同步/生成日报时检查到期项（通知后台轮询不会重试字幕），没有后台字幕轮询；5 次自动尝试失败后暂停，需手动重新生成触发。若视频一直无字幕，标题速览会按标题与时长生成并缓存；标题、时长或内置提示词版本变化时会重新生成，不编造标题之外的剧情、人物、观点或评价。
- UP 主动态不会被逐条模型总结；转发、抽奖/预约等特殊动态只保存 B 站接口可读取到的文本、配图和转发引用，可能没有完整卡片信息。动态删除/编辑不会回写已保存的内容；多 P 视频只总结整期/首个 `cid` 的字幕，尚未按 P 拆分。
- 日报只在手动触发时生成；通知后台轮询只同步提醒所需的投稿/动态元数据，不会抓字幕、调用模型或生成日报。完整追新/回填仍可手动点击或调用工具，周报/月报只聚合已存在日报，不会为缺失日期自动补跑。
- 存储已按日期拆分日报，但尚未实现历史清理/压缩；保留旧版 `data.v1.json.bak` 供回退。
- B 站登录、投稿列表、字幕、合集、回放合集/列表目录、动态与 WBI 校验接口属于非官方公开接口，可能变动或触发风控；接口异常会返回可见错误信息，不保证在所有账号/网络环境下可用。
- 摘要由模型生成，可能遗漏或出错；请以原视频为准。工具和页面不会修改 B 站账号内容。
- 自动化测试使用模拟 B 站响应和模拟模型流，不访问网络也不调用真实模型；另外已用真实账号与真实 DSH 默认模型做过联调验收（登录、回放合集追新/回填、字幕获取、日报生成与动态同步）。演示数据与凭据只保存在本机；仓库未包含真实账号数据。仓库当前没有 `.github/workflows/ci.yml`，也没有生效的 CI；CI 的唯一副本是归档草案 [docs/handoff/assets/ci-workflow.draft.yml](docs/handoff/assets/ci-workflow.draft.yml)，尚未推送、尚未在 GitHub 上运行验证。草案中的 `e2e` job 已按 e2e 线停止的现状注释停用；启用 CI 需要带 `workflow` scope 的授权（或网页端操作）、用户批准，并在 GitHub 上完成首次运行验证（含 Linux）。参见 Roadmap 与 [发布就绪审计](docs/release-readiness.md)。

## 最近更新（2026-12-19 复验）

- **新用户登录引导**：未登录或登录失效时，任意非账号标签页（日报、订阅等）首屏显示醒目的提示卡与主 CTA；点击主按钮切到「账号」页并由账号页自动发起扫码（无需再点一次），直接进入「账号」页同样自动出码；二维码过期后自动换新，自动换码失败时保留错误并可手动重试；添加/搜索订阅、立即追新/回填、生成日报/聚合等受保护动作被禁用并提示先登录；底部徽标在未登录/登录失效时显示红点与相应提示，已登录时保持普通 `Live Subscriber`。中英文案均已补齐。
- **低开销的徽标登录提示**：复用原有的 2 秒 `notifications.next` 轮询附带 3 个布尔值的 `auth` 摘要，不新增轮询或 RPC；实测单次响应仅增加 67–69 bytes，服务端每轮多 1 次凭据读取，`nextNotification()` 的返回形状不变。测试次数、实测数据与未覆盖边界见 [登录引导与徽标轮询性能验证](docs/qa/login-guidance-performance.md)。
- **复验记录**：Node 22.20.0 下 `npm test` 76/76 通过、`npm run check:package` 通过；当前 DSH 已登录态只读核验徽标、面板与日报/订阅/账号三个标签页正常，无登录警告；未登录/失效路径仅有自动化测试与组件级验证，**未做真实 DSH 退出登录后的首屏实拍或完整手工 UI 回归**；真实 DSH 账号页扫码登录链路已由用户手动走通，详见 docs/qa/login-guidance-performance.md。
- **样式与兼容**：`TICKER_CSS` 自带徽标登录提示红点样式（与主面板样式重复声明，保证徽标先于主面板挂载时也有完整样式）；`docs/qa/login-guidance-performance.md` 为本轮新增验证文档。CI 仍未启用；npm 公共包已于 2026-12-19 发布 `0.3.8-demo` 预发布版，并同日发布 `1.0.0` 正式版（见 Roadmap 与 [发布就绪审计](docs/release-readiness.md) 的发布记录）；GitHub `v1.0.0` tag 与 Release 已创建。

## 开发

```powershell
npm install
npm test               # 5 个单测文件（node --test，不访问网络）
npm run test:e2e       # 端到端套件（本地模拟 B 站/模型服务，见 test/e2e/）
npm run check:package  # 发布 tarball 门禁（npm pack --dry-run + 必需文件 / 禁止误标 private 保护）
```

当前 5 个单元测试文件共 81 个测试，全部通过（2026-12-26 复验：Node 22 `npm test` 81/81，`npm run check:package` 通过）；端到端套件另有独立入口 `npm run test:e2e`，用例数量随业务场景演进，以实际运行输出为准（最近一次本地结果见 [发布就绪审计](docs/release-readiness.md)）：

- `test/manifest.test.mjs`：manifest、loader patch、双语元数据、图标、Host 导出与关键静态约束；
- `test/client.test.mjs`：Client 模块注册、词典、槽位、界面行为、订阅对象头像/加粗提及、结构化周/月报渲染、视频总结/标题速览与动态卡片默认折叠、底部栏通知滚动/点击停止/30 秒到期、统一订阅输入框的 UID 直接订阅、用户名搜索候选与确认订阅、候选防竞态及防回归约束；以及未登录/登录失效分类、底部徽标登录提示、任意标签页登录引导与主 CTA、账号页自动出码、二维码过期自动换新与自动换码失败后的手动重试、扫码确认刷新状态、受保护动作禁用与 AUTH_REQUIRED 后刷新状态；「生成日报」按钮的加载旋转指示、`aria-busy`、禁用态与完成后的恢复；
- `test/bilibili.test.mjs`：WBI 签名、二维码登录与刷新、投稿/合集/回放目录/回放列表/UP 主动态解析、公开直播状态解析、B 站用户名搜索（含重复 UID 去重）与限流错误、字幕选择与解析、Cookie 刷新等逻辑；
- `test/service.test.mjs`：日期/筛选/字幕摘要与标题速览解析、回放标题里的直播日期解析与归属（含跨年、次日上传、多日期、无效日期和不误伤普通投稿）、回放按直播日期生成/回填/字幕恢复更新日报并保留真实 `pubdate`、登录持久化、冷启动加载已保存状态、用户名搜索标记与唯一完全同名订阅、订阅与追新/回填、自动发现回放合集/列表与容错、分页截断告警、动态同步与开关、Cookie 刷新、日报生成（含今天）与缓存、全缓存日报在切换默认模型后保留原署名、回填自动生成日报、无字幕标题速览/失败降级与字幕退避重试、v2 数据迁移、日报导出与周报/月报聚合、通知开关/队列/基线/直播与内容轮询等；
- `test/host.test.mjs`：Host 实际注册 RPC、4 个工具、skill、错误封装、通知后台轮询与 disposer 清理，以及 `notifications.next` 返回的登录摘要（已登录/未登录/登录失效）与 `login.start` 的 `{}` 空负载约定。

单元测试均使用临时数据目录、内存凭据库、假的 B 站/模型接口，不读取或污染 `~/.dsh`。`npm run test:e2e` 使用本地模拟的 B 站与模型服务，覆盖打包安装、登录与订阅、追新/回填与日报、失败重试等端到端链路，同样不访问真实 B 站、不调用真实模型。

目录结构：

```text
live-subscriber/
├─ docs/
│  ├─ requirements.md           # MVP 需求与验收基线 + v0.2 扩展
│  ├─ release-readiness.md      # 发布就绪审计：结论、已修复项、验证结果、发布阻塞与授权事项
│  ├─ handoff/                  # 团队交接检查点与状态（2026-12-18）；仓库无 .github/，无生效 CI
│  │  └─ assets/ci-workflow.draft.yml  # CI 唯一副本：归档草案（未启用、未推送、未在 GitHub 运行；e2e job 已注释停用）
│  └─ growth/                   # 增长与推广文档（launch-plan、market-research、copy-pack 等，不随包发布）
├─ assets/
│  ├─ icon-180.png              # 市场卡片图标（180×180，B 站小电视 + 订阅铃铛）
│  ├─ icon-512.png              # 图标母版（512×512）
│  └─ make_icon.py              # 图标生成脚本
├─ lib/
│  ├─ bilibili.js               # B 站接口：WBI、扫码登录/刷新、用户名搜索、投稿、合集、回放目录/列表、动态、字幕
│  ├─ service.js                # 业务服务：订阅规则、同步、字幕重试、日报、导出/聚合、模型总结、RPC dispatch
│  └─ store.js                  # v2 存储：state.json + reports/YYYY-MM-DD.json，旧版 v1 自动迁移
├─ locale/
│  ├─ en.json                   # 插件管理器元数据（英文）
│  └─ zh.json                   # 插件管理器元数据（中文）
├─ skills/
│  └─ live-subscriber/SKILL.md  # 随包注册的对话 skill 使用手册
├─ scripts/
│  └─ check-package.mjs         # 发布 tarball 门禁（不随包发布）
├─ test/                        # 上述 5 个单测文件 + e2e/（端到端套件与本地模拟服务）
├─ promo/                       # 推广物料与工具链：storyboard、src、final 成品、checks/verify（不随包发布）
├─ .gitattributes               # 文本文件统一 LF、二进制资产保护（跨平台检出稳定）
├─ client.js                    # Client 半区：主页面、输入区徽标、双语词典、样式
├─ cordis.patch.yml             # DSH loader patch
├─ icon.svg                     # 小电视 + 订阅铃铛图标（36×36，512 坐标系）
├─ index.js                     # Host 半区：私有 RPC、4 个工具、skill 注册
├─ LICENSE
└─ package.json
```

### 架构约定

- **Host 半区** `index.js` 的 `apply(ctx)` 通过 `ctx.connection.rpc.handle('/live-subscriber', ...)` 注册包私有 RPC，只给本插件 Client 使用；业务逻辑在 `lib/service.js`。
- **Client 半区** `client.js` 使用 `window.__ModuleLoader__.load({ id: 'live-subscriber', factory(require) { ... } })`，只从 `require('react')` 取 React，通过 `ctx.connection.rpc.call` 调 Host；不直接 import Harness 内部 Client 包。注册位置：`main`（日报/订阅/账号主面板，key=`live-subscriber`）与 `conversation.composer.dock`（输入区徽标）；不注册 `sidebar.panellist` 或其他左侧栏入口，页面只通过空闲的底部徽标打开。
- **名称保持一致**：`package.json` 的 `name`、`cordis.patch.yml` 的 `name`、Client loader 的 `id`、RPC channel 的拥有者必须对齐。
- **样式用主题 token**：UI 颜色取 `--dsw-alias-*` 变量，不写死明暗主题色；字号随 DSH 内容字号变量缩放。
- **文案走 locale**：可见文字用 `ctx.locale.register` 注册的 `en` / `zh` 词典与 `t()` 读取；新增语言时保证 key 对齐。
- **资源回收**：Host 的工具、RPC、skill、登录会话清理，以及 Client 的词典与槽位注册都通过 `ctx.effect(...)` / `ctx.slots.inject(...)` 挂到插件生命周期。
- **通知与后台轮询**：Host 注入 `timer`，通过 `ctx.timer.interval` 每 60 秒查询公开直播状态、每 180 秒在已开启通知且已登录有订阅时同步提醒所需的新投稿/动态元数据；Client 通过 `notifications.next` / `notifications.dismiss` / `notifications.config` RPC 显示或停止底部栏通知。`notifications.next` 同时携带由凭据与账号状态派生的 `auth` 摘要（`hasCredential` / `needsRelogin` / `signedIn` 三个布尔值，不含账号详情），供底部徽标显示未登录或登录失效提示；它不触发额外轮询，也不改变原有通知队列语义。关闭通知后轮询立即变为空操作并清空当前与排队通知；Host 卸载时经 `ctx.effect` 回收定时器。
- **发布清单**：`package.json` 的 `files` 列出运行期必需资产（`index.js`、`client.js`、`lib`、`skills` 等）；新增运行期文件时同步加入，并由测试兜底。`npm run check:package` 会对 `npm pack --dry-run` 的真实文件清单做门禁，确认必需资产齐全、测试/文档/推广物料未混入 tarball、且 `private` 未被误标为 `true`（保持可发布态）。发布记录与后续事项见 [发布就绪审计](docs/release-readiness.md)；`live-subscriber@1.0.0` 已于 2026-12-19 发布到 npm（首发 `0.3.8-demo` 仅作历史），GitHub `v1.0.0` tag/Release 已创建，CI 尚未启用。

## Roadmap

- [x] 可安装的 DSH bundle 骨架与双语元数据
- [x] 需求文档与 MVP 范围确认（v0.1.1，B 站字幕限定）
- [x] B 站扫码登录、凭据保存与 Cookie 刷新
- [x] UID 订阅、关键词/全部/合集规则、追新与手动回填
- [x] 关键词/全部投稿模式自动检查单独的直播回放合集/列表，目录或列表失败不拖垮普通投稿
- [x] B 站字幕获取（无本地 ASR、无音视频下载）
- [x] DSH 默认模型总结、日报持久化与重复生成复用
- [x] 由底部栏徽标打开的日报/订阅/账号界面、输入区徽标、4 个工具与随包 skill
- [x] 核心流程自动化测试（模拟接口）
- [x] 真实 B 站账号与真实 DSH 默认模型的端到端联调（登录、回放合集追新/回填、字幕获取与日报总结）
- [x] v0.2 扩展：普通投稿与 UP 主动态纳入订阅日报、字幕自动重试、日报 Markdown 导出与周报/月报聚合、v2 存储分片与旧版迁移
- [x] 真实账号动态同步联调
- [x] 排版优化：日报/周报/月报中的订阅对象名字前显示圆形头像并加粗，周报/月报改为结构化卡片展示
- [x] 视频总结与动态卡片默认折叠，标题/作者/状态保持可见
- [x] 无可用字幕的视频按标题与时长生成独立标注、默认折叠的标题速览；字幕恢复后替换为完整字幕摘要
- [x] DSH 内底部栏通知：开播、新投稿与 UP 主动态提醒，原位滚动，点击或 30 秒停止，账号页开关可关闭
- [x] 移除插件在 DSH 左侧栏的入口；页面只通过空闲的底部栏 `Live Subscriber` 徽标打开
- [x] B 站用户名搜索候选并确认订阅（同时保留 UID 订阅）；底部胶囊空闲时仅显示 `Live Subscriber`，不再附“打开日报”
- [x] 订阅页合并为单一输入框：数字 UID 直接订阅，用户名/昵称关键词搜索候选后确认订阅
- [x] 新用户登录引导：未登录/登录失效时任意标签页首屏醒目提示与主 CTA、点击直达账号页并自动出码、二维码过期自动换新、受保护动作门控与提示、底部徽标登录状态提示（中英文）
- [x] npm 发布：`live-subscriber@1.0.0` 正式版（MIT，dist-tag `latest`）已于 2026-12-19 发布到 npm 公共注册表；首发 `0.3.8-demo` 预发布版仅作历史；`private` 已移除，包门禁改为防止误标 private
- [x] GitHub Release / tag：`v1.0.0` 已创建并推送（https://github.com/Rndlab/live-subscriber/releases/tag/v1.0.0 ）
- [ ] GitHub Actions CI：仓库当前没有 `.github/workflows/ci.yml`，也无生效 CI；唯一副本是归档草案 [docs/handoff/assets/ci-workflow.draft.yml](docs/handoff/assets/ci-workflow.draft.yml)（未推送、未在 GitHub 运行；`e2e` job 已按停线现状注释停用）。启用需带 `workflow` scope 的授权（或网页端操作）+ 用户批准，并在 GitHub 上完成首次运行验证（含 Linux）；恢复 `e2e` job 另需用户明确同意、补齐套件并稳定通过

## English

**Live Subscriber** is a DeepSeek Harness plugin for following Bilibili creators and generating illustrated daily and weekly/monthly reports. Version `1.0.0` supports QR sign-in with a locally stored, auto-refreshed Bilibili session; one subscription input where a numeric UID subscribes directly and a Bilibili username or nickname keyword searches candidates for confirmation and subscription using the chosen creator's UID, with keyword, all-uploads, or collection filters (keyword/all modes also auto-check a creator's standalone livestream-replay collections and lists); ordinary uploads and creator dynamics (on by default and independently switchable, shown as original text/images rather than individually summarized); manual sync and backfill; and video summaries built only from Bilibili-provided Chinese subtitles (AI/ASR first, existing CC as fallback) using the current DSH default model. It never performs local ASR or downloads video/audio. Videos without usable subtitles are still reported as “no usable subtitles”, and the plugin generates a natural 20–60-character “title brief” using only the title, uploader and duration with the current default model, labelled “Title brief (based on title and duration)” in the UI and exports; the brief summarizes the title and duration conversationally without stock disclaimers or invented details, and remains distinct from a subtitle summary. These videos are retried with 30-minute, 2-hour, 6-hour, 24-hour and 48-hour backoff whenever the user triggers sync/report generation, pause after five failed automatic attempts, can be retried immediately by regenerating that day's report, and refresh the existing report with a full subtitle summary when subtitles appear. Reports accept today or any past date (never the future). Regular uploads and dynamics are grouped by their `pubdate`/publication time in Asia/Shanghai; livestream replays use the actual livestream date written in the title (for example “2026年12月17日20点场”; yearless dates infer the year and roll back across New Year, and the latest valid date not after publication wins) and fall back to `pubdate` when no usable date exists. The original upload time is still shown. Backfill automatically creates or refreshes the report for each affected report day. In daily and weekly/monthly reports, mentioned subscribers appear with a small circular avatar and a bold name (common short names map to the same avatar); weekly/monthly roundups render as structured cards while the Markdown remains downloadable. Individual video summaries, subtitle-less title briefs and dynamic cards are collapsed by default, with the title, author and status kept visible and keyboard-accessible expand controls; the overview and weekly/monthly digest stay expanded. Daily reports can be exported as Markdown, and existing daily reports can be aggregated into weekly (Monday–Sunday) or monthly summaries. Storage v2 keeps an index in `state.json` and one shard per report date under `reports/`, migrating `data.json` to `data.v1.json.bak` on first load. A DSH-only notification ticker in the existing composer badge scrolls brief alerts for new uploads, creator dynamics and subscribed livestreams; clicking stops the alert immediately, alerts stop after 30 seconds, and an account-page switch disables notifications. Polling runs in the background only for notifications (about 60 seconds for public live status and 3 minutes for content while signed in); the first poll is a baseline, and notification polling never fetches subtitles, calls a model or generates reports. The plugin deliberately registers no left-sidebar entry. Its page (reports, subscriptions, account) is opened from the idle composer-dock badge, which reads only `Live Subscriber` (there is no "open reports" suffix), alongside the badge ticker, four tools and the bundled skill; clicking the badge while it is scrolling a notification only stops that alert, so a later click on the idle badge opens the page. Cookies live in the DSH credential store, never in business data, UI responses, or tool output. `npm test` runs 76 hermetic unit tests (five files, no network or real model calls), `npm run test:e2e` runs the end-to-end suite against local mock Bilibili and model services, and `npm run check:package` gates the npm tarball. There is currently no `.github/workflows/ci.yml` and no active CI in this repository; the only copy of the CI draft is archived at [docs/handoff/assets/ci-workflow.draft.yml](docs/handoff/assets/ci-workflow.draft.yml). It has not been pushed or run on GitHub yet, and its `e2e` job is commented out while the e2e work is stopped. Enabling CI requires a token with the `workflow` scope (or the GitHub web UI), explicit approval from the user, and a first green run on GitHub (including Linux). Known limitations: live Bilibili APIs and risk controls may change, and there is no scheduled report generation, system-level or external notification delivery, or danmaku support yet. Real-account login, replay-collection sync/backfill, subtitle retrieval, real-model summarization and dynamics sync have been exercised end to end. When signed out or when the session has expired, every tab leads with a prominent sign-in call-to-action; it opens the Account tab, starts the QR login automatically (expired QR codes are refreshed automatically), keeps existing reports and subscriptions readable, and explains why protected actions such as adding subscriptions, syncing and generating reports are disabled. The dock badge also shows a not-signed-in or sign-in-expired hint without hiding active notifications. Full details and documented limitations are in Chinese above.

## License

[MIT](LICENSE)
