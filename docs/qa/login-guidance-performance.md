# 登录引导与徽标轮询性能验证（2026-12-18 交接复验）

本轮交接恢复期间，新用户未登录时的引导不足被列为首要功能问题。修复覆盖三处：主面板任何 tab 首屏的未登录/失效引导与醒目主 CTA、账号 tab 自动发起扫码并在二维码过期后自动换新、底部徽标在未登录或登录失效时的提示。本文只记录**本轮实际做过的验证**及其边界，不把静态推断或单元测试当作真实环境压测。

- 验证日期：2026-12-18 晚（Asia/Shanghai）
- 代码基线：`76804b5` 之上的本轮工作树（`client.js`、`lib/service.js`、`test/client.test.mjs`、`test/host.test.mjs`、`README.md` 与本文件）；最终本地提交见 `docs/handoff/2026-12-19-team-state-v3.json` 与 `git log`
- 环境：Windows，Node `v22.20.0`（`D:\project\.tools\node-v22.20.0-win-x64`），仓库 `npm test` / `npm run check:package`；真实 DSH 桌面端（当前用户窗口，已登录账号）
- 结论摘要：
  - **未登录/失效首屏不触发登录请求**：仅在页面加载时调用 `status`，`login.start` 为 0；只有账号 tab 真正挂载后才自动请求一次二维码并直接显示。
  - **CTA 只切 tab，不重复开码**：任意 tab 的主 CTA 都切到账号 tab；自动出码由账号 tab 的挂载 effect 负责，且用 ref 防止重渲染/StrictMode 重复触发。
  - **二维码过期自动换新**：轮询收到 `expired` 后自动再次调用 `login.start`；换码失败会保留可见错误并可手动重试。
  - **徽标轮询频率与请求数未增加**：仍复用原来的 `notifications.next` 2 秒轮询，没有为登录摘要新增 RPC 或定时器；单次响应只增加 67–69 bytes，服务端每轮多 1 次凭据读取。
  - **已登录无警告**：当前 DSH 已登录态下，底部徽标显示 `Live Subscriber`（无红点/“未登录”），面板正常显示日报、订阅、账号三个 tab 与可用的“生成日报”，无任何登录提示。
  - 未覆盖：未登录/失效状态的真实 DSH 窗口首屏（本轮未退出用户登录，也未录制未登录首屏；仅以自动化组件测试与 UI/UX 评审为据）、真实凭据存储的读取延迟、长时/多会话/慢存储压力测试、全量手工 UI 回归。真实 DSH 账号页扫码登录链路由用户手动走通（登录后账号为 `爪哇莫斯`），但首屏未登录状态的真实截图仍缺。

## 1. 用户路径与证据

| 路径 | 预期行为 | 证据 |
| --- | --- | --- |
| 未登录/登录失效时打开插件，默认“日报”tab | 首屏顶部出现醒目的登录说明与主 CTA；不自动请求二维码 | `test/client.test.mjs`「the page leads with a sign-in hero on reports and subscriptions…」：首屏 `rpcCalls` 全部为 `status`，`login.start` 计数 0（该测试约 L1547–1548）；hero 为主 CTA 按钮 `ls-auth-hero-cta` / `ls-btn-primary`；失效状态见「the expired hero and the signed-in page render their distinct states」 |
| 切换到“订阅”tab | 同样首屏出现登录 hero 与主 CTA | 同上测试约 L1561–1574：订阅 tab 渲染 `AuthGateBanner`，点击 `onLogin` 后渲染 `AccountTab` |
| 点击任意 tab 的主 CTA | 切到“账号”tab，自动请求并显示二维码 | 同上测试约 L1550–1555 断言点击后只渲染 `AccountTab`、不再重复渲染 hero；自动出码由下一条证明 |
| 直接进入“账号”tab（或 CTA 切入） | 无需第二次点击：挂载即调用一次 `login.start`，加载中显示“正在获取二维码”，随后直接显示二维码图片 | `test/client.test.mjs`「entering the Account tab signed out starts the QR login automatically and shows the code」：`startCalls().length === 1`，payload `{}`，`ls-qr-pending` → `ls-qr-img`（约 L983–1009）；重渲染与等待轮询不重开码（约 L1012–1023）；手动刷新按钮可再开一次（约 L1025–1029） |
| 二维码过期 | 轮询返回 `expired` 后自动重新 `login.start`，无需手动点刷新 | `test/client.test.mjs`「an expired QR code is replaced automatically, and a failed refresh stays visible and retryable」：自动换码后 `login.start` 次数为 2（约 L1196）；自动换码失败保留错误且可重试 |
| 扫码确认 | 提示登录成功、刷新状态、隐藏 hero/警告 | `test/client.test.mjs` 确认登录用例（约 L1105–1135）断言 `login.poll` 后调用刷新；徽标三态用例证明签入后提示消失 |
| 已登录用户进入任意 tab | 不显示登录 hero/警告；受保护动作恢复可用 | `test/client.test.mjs`「the expired hero and the signed-in page render their distinct states」约 L1626–1632：无 `onLogin` hero、chip 仍为账号名 `测试账号`、三个 tab 与日报内容正常渲染；本轮真实 DSH 只读核验见第 3 节 |
| 底部徽标（主面板未打开时也生效） | 未登录显示红点+“未登录”，失效显示红点+“登录已失效”，已登录不显示警告 | `test/client.test.mjs`「the dock badge polls the sign-in summary and clears its hint once signed in」（约 L881–949）：依次轮询 signed-out → expired → signed-in，徽标文本、`data-auth-state`、红点类名随之变化；`TICKER_CSS` 自带 `.ls-ticker-auth` / `.ls-ticker-auth-dot`，无需等主面板挂载 |

受保护动作门禁（本轮新增并已测）：未登录或失效时，订阅的添加/搜索、每张订阅卡的“立即同步/回填”、日报的“生成日报/聚合”均被阻止并给出明确提示；`AUTH_REQUIRED` 返回时还会刷新页面状态。对应测试位于 `test/client.test.mjs` 的订阅/日报门禁用例与 `test/host.test.mjs` 的 `notifications.next` 登录摘要用例。

## 2. `notifications.next` 增量字段实测

### 2.1 测法

- 使用一次性 Node 22 脚本（位于系统临时目录，不入库），直接 import `lib/service.js` 的 `LiveSubscriberService` 与 `CREDENTIAL_KEY`、`lib/store.js` 的 `emptyState`；用**内存** credential mock（`readRecord` 计数）和临时 `dataDir`，不联网、不调用模型。
- 三种初始状态：未登录（无凭据、无账号）、登录失效（有凭据 + `account.needsRelogin:true`）、已登录（有凭据 + `account.needsRelogin:false`）。
- 每个场景先预热 2 次 `dispatch('notifications.next')`；随后单次调用统计 `readRecord` 增量；再连续调用 400 次并用 `performance.now()` 计时。字节数为 `Buffer.byteLength(JSON.stringify(...), 'utf8')`。
- **重要边界**：这是进程内 harness，`readRecord` 是立即返回的内存函数，**不含**真实 DSH RPC、凭据加密存储/钥匙串/DPAPI 延迟或浏览器调度开销；数字只用于比较“相对原响应增加多少”，不能当作 DSH 端到端时延或压力测试结论。

### 2.2 结果（400 次/场景，2026-12-18 实测）

| 初始状态 | 返回的 `auth` | 原 `{enabled,notification}` 字节 | 新响应字节 | 增量 | 每轮 `credentialReads` | 平均 / p50 / p95 / 最大（ms，内存 harness） |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 未登录 | `{"hasCredential":false,"needsRelogin":false,"signedIn":false}` | 36 | 105 | 69（auth 61） | 1 | 0.0095 / 0.0030 / 0.0086 / 1.0161 |
| 登录失效 | `{"hasCredential":true,"needsRelogin":true,"signedIn":false}` | 36 | 103 | 67（auth 59） | 1 | 0.0048 / 0.0030 / 0.0064 / 0.2629 |
| 已登录 | `{"hasCredential":true,"needsRelogin":false,"signedIn":true}` | 36 | 103 | 67（auth 59） | 1 | 0.0037 / 0.0027 / 0.0034 / 0.3336 |

结论：
- 响应增量固定且很小：每轮只多一个 `auth` 对象（3 个布尔值，59–61 bytes），总增量 67–69 bytes（相对原 36 bytes 的 payload，约 +186%～+192%，但绝对增量不足 70 bytes）。
- 服务端每轮轮询新增恰好 **1 次** `readRecord(CREDENTIAL_KEY)`，来自 `getAuthSummary()`；没有额外的网络/模型调用。
- 400 次均值在 0.004–0.010 ms 量级是内存 mock 的结果；真实环境中凭据读取可能走 DSH credential store，耗时未测，不能据此保证。该读取发生在 `getAuthSummary` 的 try/catch 内，读取失败只会保守返回 `hasCredential:false`（不会让徽标轮询崩掉）；但若真实存储读取很慢，2 秒一次的单次读取会叠加到该 RPC 的响应时间上，需在真实 profile 中观察，属于遗留风险。

### 2.3 服务端代码边界

- `lib/service.js:392-399` `getAuthSummary()`：`await this._ensureState()`（首次由 `JsonStore.load()` 读盘，之后 `_loaded` 缓存，不再重复读盘）；`hasCredential` 来自 `_readGrant()?.cookies?.SESSDATA`，读取异常时按 `false`；`needsRelogin = Boolean(account?.needsRelogin) || Boolean(hasCredential && !account)`；`signedIn = Boolean(hasCredential && account && !account.needsRelogin)`。
- `lib/service.js:1608-1614`：`notifications.next` 先 `await this.nextNotification()`（保留其文档形状 `{enabled, notification}`，`test/service.test.mjs` 的精确 `deepEqual` 不变），再追加 `auth: await this.getAuthSummary()`（串行等待一次凭据读取）。
- 只有 `notifications.next` 被扩展；`notifications.config`、`notifications.dismiss` 等其它接口形状未变。

## 3. 轮询与登录请求次数（自动化测试证据）

以下数字来自 `test/client.test.mjs` 的 fake-timer / RPC mock 断言，**不是**在真实 DSH 里抓包得到的次数：

- 徽标：挂载后立即请求 1 次 `notifications.next`，之后每次完成后才 `setTimeout(poll, 2000)` 排下一次（`client.js:549`），不是 `setInterval`，因此不会重叠请求；失败也继续下一轮（best-effort，`catch` 静默）。测试模拟 3 次轮询（signed-out → expired → signed-in），`notifications.next` 总数恰好 3，没有为登录摘要额外发请求；首轮 `rpcCalls.map(endpoint)` 为 `['notifications.next']`。
- 徽标请求仅此一个 endpoint：测试里 `notifications.dismiss` 仅在用户关闭通知时调用，不随轮询触发。
- 页面首屏 / 切到账号 tab：首屏只发 `status`，`login.start` 为 0；账号 tab 挂载后自动 `login.start` 恰好 1 次（payload `{}`）；等待中的轮询不会重开；二维码过期自动换新后为 2 次；已登录账号 tab 不自动取二维码（`login.start` 为 0，见确认登录用例约 L1141）；仅显示失效 hero 时也不会调用 `login.start`（约 L1623）。
- 登录轮询：自动出码后首 tick 延迟 1800 ms，之后每 tick 间隔 2200 ms（`client.js:1100-1102`）；收到 `confirmed` 后刷新状态并停止；`expired` 触发自动 `startLogin()` 并停止旧码轮询；网络/接口错误显示错误并停止轮询，可手动刷新重试。
- 定时器清理：徽标 effect cleanup 会 `stopped = true` 并 `clearTimeout`（`client.js:552`）；账号 tab 的登录轮询同样在 cleanup 清 timer（`client.js:1103`），避免卸载后追加请求。

## 4. 当前 DSH 实机只读核验（已登录态）

时间：2026-12-18 约 23:35–23:40 Asia/Shanghai。仅做只读观察与打开/关闭面板，没有在本轮执行登录、退出、订阅/取关、生成、同步或任何数据写入；没有改 profile。

1. 核验前 `live_subscriber_status`：B 站已登录「爪哇莫斯（UID 1223185756）」，默认模型 `deepseek-account/deepseek-flash`，已订阅 4 位 UP 主，通知开启，已有日报 `2026-12-18`、`2026-12-17`、`2026-12-16`。本次核验处于**已登录**状态。
2. 重载前打开面板：能看到新 UI（标题 `Live Subscriber`、账号名、`日报/订阅/账号` 三个 tab、可用的“生成日报”），随后回到原聊天视图核验。
3. 通过 `plugin_manager` 对 `include:live-subscriber` 执行 `set_plugin(enabled:true)`：返回 `stage:"enable"`, `changed:false`, `application:"applied"`, `warnings:[]`（HMR 已送达，未重启 DSH）。等待约 3.5 秒后：窗口无错误提示；底部徽标仍在，无障碍名称 `Live Subscriber`，`helpText="打开 Live Subscriber 日报面板"`。
4. 重载后再次打开面板（无障碍树 + 截图双重确认）：
   - 标题 `Live Subscriber`；
   - 三个 tab：`日报`（选中）、`订阅`、`账号`；
   - “生成日报”按钮存在且可用；
   - 账号显示「爪哇莫斯」；
   - 整个面板无障碍树中没有任何“尚未登录 / 去账号页登录 / 登录已失效 / 重新扫码登录”文案；没有出现登录 hero；没有报错；
   - 底部状态栏的徽标仍显示普通 `Live Subscriber`（无红点/警告），与 `signedIn:true` 预期一致。
5. 关闭面板（点击左侧当前会话项）后回到原聊天视图，徽标仍可见，tooltip 不变。当前 DSH 是用户另一个活跃会话所在窗口，本轮操作仅限该徽标/面板的打开与关闭，结束后已恢复原视图。

**未能由本轮在真实 DSH 中直接证明的**：未登录/失效状态下的真实首屏、真实点击 CTA、真实扫码过期自动换新与徽标红点。原因是当前 DSH 已登录，且本轮明确不修改用户登录态/数据。这几条仅由 `test/client.test.mjs` 的交互/组件测试与 UI/UX 评审佐证（不是真实 DSH 未登录窗口实拍）；真实 DSH 的已登录态无回归行为已由上述只读核验确认，真实登录路径则由用户在账号页扫码走通。

## 5. 风险与边界（如实记录）

1. **未做真实凭据存储延迟测量**：每 2 秒一次轮询会多一次 `ctx.credentials.readRecord`。若真实存储为慢速 IPC/磁盘，会抬高该轮询的响应时延；内存 harness 的亚毫秒数字不代表真实端到端时延。
2. **未做长时观察/压力测试/多会话测试**：未验证数小时/多窗口/睡眠唤醒/网络抖动下 2 秒轮询的累积开销、定时器漂移或内存行为；也未在多客户端并发时观察。
3. **测试是 VM + fake timers + React 替身**：`test/client.test.mjs` 在 `vm` 中加载 `client.js`，用假的 `setTimeout`、RPC mock 和自研 `interactiveReact` 替身驱动；它能精确断言请求次数、按钮切换与 DOM 输出，但不等同于真实浏览器渲染/滚动/焦点/无障碍实测。本轮没有做完整的手工浏览器回归。
4. **真实 DSH 未做未登录实拍**（见第 4 节）；已登录态的无 hero/无警告/三 tab/生成按钮均可用已经实机核验；未登录/失效路径**只有自动化组件测试与 UI/UX 评审**，没有真实 DSH 未登录窗口的实拍或录屏证据（本轮录屏 R0 起均为已登录态）。
5. **响应体增量**：67–69 bytes 的绝对量很小，但相对原 36 bytes 的 payload 增幅明显；若未来把 `auth` 扩展为包含账号详情/订阅摘要，需重新评估 payload 与凭据读取频率。当前 `auth` 仅 3 个布尔值，不包含账号名、UID 等隐私字段。
6. **概览/徽标一致性**：徽标依赖 `notifications.next` 的 `auth`；主面板依赖 `status` 的 `authState` 推导。两者字段语义一致但来源不同（前者 `getAuthSummary()`，后者 `status` 的 `hasCredential/account` 推导）；若未来 `getStatus` 语义调整需同步检查两处。测试已覆盖未登录、失效、已登录三态，但未覆盖多标签页/多窗口状态不同步。
7. **二维码过期自动换新**：由 `login.poll` 返回 `expired` 驱动；若后端长期只返回 `waiting` 或轮询挂起，前端不会自行按时间强制刷新。自动换新失败时会保留错误与重试按钮，不会死循环（失败后由用户重试）。
8. **遗留产品体验取舍**：未登录首屏只显示账号 tab 的“扫码登录”流程，不存在账号密码登录方式；bilibili 扫码是唯一登录路径，符合既有产品口径。CTA 不直接请求二维码，而是切到账号 tab 再由 effect 自动出码，因此真实点击后会先看到账号 tab 的加载态再出码；测试用页壳/直挂账号 tab 的组合验证这一点，**真实未登录首屏点击后的首帧观感尚未实拍确认**（本轮录屏均为已登录态）。

## 6. 回归命令

在仓库根目录（Windows，先确保 PATH 指向 Node 22.20.0）：

```powershell
$env:Path = 'D:\project\.tools\node-v22.20.0-win-x64;' + $env:Path
node -v                       # v22.20.0
npm test                      # 期望 76/76 或以上
npm run check:package         # 打包检查
git diff --check
```

lead 收尾复验（2026-12-19 00:25，Node 22.20.0）：`npm test` **76/76 pass**；`npm run check:package` 通过（13 files, 85 kB tarball, `live-subscriber-0.3.8-demo.tgz`, version `0.3.8-demo`, private=true）；最终文件哈希与提交见 `docs/handoff/2026-12-19-team-state-v3.json` 与 `git log -1`。
