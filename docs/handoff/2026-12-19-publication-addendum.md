# 发布补记（2026-12-19 11:45–11:55）：GitHub 推送与 npm 首发

> 本文是 `2026-12-19` 凌晨交付快照的**追加记录**，用于覆盖旧快照中「未推送 / npm 未发布 / private:true / NO-GO」的时点结论。旧 `README.md`、`2026-12-19-resume-checkpoint.md`、`2026-12-19-team-state-v3.json` 的当日记录保留为历史；当前事实以本文与 `docs/release-readiness.md` §11 为准。

## 1. 授权与触发

- 用户在 Edge 已登录 GitHub 的前提下指示：「我的edge已登录github 只后推进npm 发布」（2026-12-19 11:12 左右）。
- 用户随后明确选择「直接操作帮我启用2fa」，并在 npm 网页登录/邮箱验证中提供 OTP；用户此前已确认 npm 版本/发布意图（`0.3.8-demo`，MIT，public，`latest`）。
- 本次只执行：GitHub 推送、npm 公测发布、npm 账号 2FA 启用。**未**创建 GitHub Release/tag、**未**启用 CI、**未**重启 e2e 线、**未**在任何内容/社交平台发布或互动。

## 2. GitHub 推送（已完成）

| 项 | 值 |
|---|---|
| 远端 | `origin` → `https://github.com/Rndlab/live-subscriber.git` |
| 认证 | Git Credential Manager 2.0.886 浏览器 OAuth（Edge 已登录 `Rndlab`；用户完成授权与 sudo 确认） |
| `origin/main`（发布前） | `9b3182cb110b76277231600c175e55f7c01a93cb`（`docs: record final handoff commit for 0.3.8-demo`，父 `719a4e3`）；已快进至 C3 `1f319eb` |
| `origin/feature/login-guidance-promo-v3` | `719a4e36fa92b46244e38bd02f64f8740de0e626`（`chore: ship login guidance and v3 screen-recorded promo for 0.3.8-demo`，父 `76804b5`） |
| 上轮记录 | 旧 `origin/main` 为 `369e37a`；现已快进至 `9b3182c` |

> 本补记、发布记录与后续文档同步作为 **C3 `1f319ebe89c0cfd079258dca12b6986306e6be01`**（`chore: publish 0.3.8-demo to npm and record release`）在 `9b3182c` 之后提交并推送；其后可能还有仅更新 C3 SHA 的文档校正提交，最终 `main`/远端 SHA 以 `git log -1`、`git ls-remote origin` 为准。发布代码对应 `9b3182c`（npm `gitHead` 同此值）。

## 3. npm 发布（已完成）

### 3.1 发布前改动

- `package.json`：移除 `"private": true`；版本保持 `0.3.8-demo`，`license: MIT`，`repository` 指向 `Rndlab/live-subscriber`。
- `scripts/check-package.mjs`：打包门禁由「必须 private」改为「不得设置 `private: true`」，输出 `publishable (private not set)`；文件清单仍为 13 项。
- `README.md`：状态与安装段更新为已发布 npm 包；Roadmap/发布清单同步。
- `docs/release-readiness.md`：新增 §11（发布记录）；§1–§10 的 NO-GO 为发布前历史结论。

### 3.2 发布命令与结果

- 环境：Windows，Node `v22.20.0`，npm `10.9.3`；registry `https://registry.npmjs.org/`。
- 首次 `npm publish --access public --tag latest`（网页登录 session token）→ **E403**：要求 2FA 或启用 bypass 2FA 的 granular token；registry 未写入。
- 启用 2FA 后再次发布 → **EOTP**：该账号仅配置了 security key/passkey，无 TOTP authenticator code 可传给 `--otp`。
- 最终使用 **granular access token（Bypass 2FA、Read and write (publish and stage)、All packages、7 天有效）**执行：
  `npm publish --access public --tag latest --//registry.npmjs.org/:_authToken=<token>` → **exit 0**，`+ live-subscriber@0.3.8-demo`。

### 3.3 Registry 最终事实（2026-12-19 11:47–11:50 核对）

| 项 | 值 |
|---|---|
| 包 | `live-subscriber`（public） |
| 当前 `latest` | **`0.3.8-demo`** |
| 其他版本 | `0.0.0-stage`（npm 为新包自动创建的临时占位版本，见 §3.4） |
| 维护者 | `banyoutai <dave113@qq.com>` |
| `0.3.8-demo` 发布时间 | `2026-12-19T03:46:15.818Z`（= 11:46:15 +08） |
| tarball | `https://registry.npmjs.org/live-subscriber/-/live-subscriber-0.3.8-demo.tgz` |
| shasum | `d07af06bd781e562d2c4f9c59411bec2dc9ce980`（与发布前 `--dry-run` 一致） |
| integrity | `sha512-swxbh4o9YgsPW57z3Fip5NmSSRegOeGPO7oesLI8MTGzICGAj1gdAPrrJm8hVqc0sF+MW9Hy2xEitFYahbQuGw==` |
| 文件数 / 解包大小 | 13 / 302,909 B（tarball 87.5 kB） |
| `gitHead` | `9b3182cb110b76277231600c175e55f7c01a93cb` |
| 包页面 | `https://www.npmjs.com/package/live-subscriber` |

- 独立验证：`npm view live-subscriber version dist-tags.latest dist.shasum gitHead` → `0.3.8-demo` / `0.3.8-demo` / `d07af06b…` / `9b3182cb…`。
- 干净安装验证：在仓库外空目录 `D:\project\.tools\npm-install-check` 执行 `npm install live-subscriber@0.3.8-demo` → `added 30 packages in 9s`，`node_modules/live-subscriber/package.json` 为 `name=live-subscriber, version=0.3.8-demo, private` 未设置。
- 截至 11:48 检查，`npm search live-subscriber` 的搜索索引尚未出现该包（新包索引有延迟；不影响 registry 可安装与包页面）；未据此宣称搜索已命中。
- 发布前本地复验：`npm test` **76/76 pass**；`npm run check:package` → 13 files / 85 kB / `0.3.8-demo` / `publishable (private not set)`。
- 邮箱独立确认（QQ 邮箱 `dave113@qq.com`，2026-12-19 12:00 左右复查）：收到 npm 邮件 **`Successfully published live-subscriber@0.3.8-demo`**（11:46；发布时间 `2026-12-19T03:46:15.818Z`、shasum `d07af06bd781e562d2c4f9c59411bec2dc9ce980`），与 registry 一致。另收到 `[npm] Granular access token created`、`[npm] Granular access tokens expiring in 7 days`（自动提醒；该 token 已删除，可忽略）、`[npm] Two-factor authentication enabled`（11:40）、`[npm] A security key was added to your account`（11:39）、`[npm] Granular access token deleted`（11:47，token name `live-subscriber publish 2026-12-19`）。未发现需要进一步处理的 npm 邮件。

### 3.4 关于 `0.0.0-stage`

- npm 对新包首发的 staged-publishing 流程会自动发布临时占位 `0.0.0-stage`（README 为 “Temporary Holding Version”；description 为 “Temporary package placeholder for staged publishing”）。
- 发布后最初几分钟 `npm view live-subscriber` 曾显示 `latest: 0.0.0-stage`（仅 2 个文件的占位包），随后真实版本 `0.3.8-demo` 上线并将 `latest` 指向它。当前 registry 版本为 `0.0.0-stage, 0.3.8-demo`。
- 这不是本仓库源码被替换，也不是发布失败；公开包页面/registry 的 `latest` 已为 `0.3.8-demo`。

## 4. npm 账号 2FA 与临时凭据

- **2FA 已启用**：npm 账号 `banyoutai` 现为 `Enabled for authorization and publishing`；已注册 1 个 security key/passkey：**`Rndlab Windows Hello`**（保存在 Microsoft 密码管理器中）。
- **PIN 与恢复码（不在 git 仓库）**：
  - 6 位 Windows 密码管理器 PIN：`D:\project\.npm-2fa-pin.txt`（仅本机；用户应自行妥善保管/修改）。
  - 5 个 npm recovery codes：`D:\project\.npm-2fa-recovery-codes.txt`（仅本机；请离线保存，勿外传）。
- **临时 granular token 已撤销**：`live-subscriber publish 2026-12-19`（Bypass 2FA、all packages、read+write、原定 2026-12-26 过期）在发布成功后已从 npm Access Tokens 页面删除；页面显示 `deleted 1 token`、`Rows 1 to 0 of 0`；用旧 token `npm whoami` 返回 `E401`；`D:\project\.npm-publish-token.txt` 已删除。账号当前**无**任何 granular token 留存。
- 后续发布：不要复用旧 session/bypass 思路；npm 正在收紧 bypass 2FA 直接发布，建议后续用 **Trusted Publishing（OIDC）** 或 `stage publish` + 维护者 2FA 审批流程（需要时再单独配置与授权）。

## 5. 仍未做 / 未验证（不得过度宣称）

- GitHub Release / tag（如 `v0.3.8-demo`）**未创建**；`.github/workflows/ci.yml` **未启用**，仓库仍只有 `docs/handoff/assets/ci-workflow.draft.yml` 归档草案；GitHub Actions 未首跑。
- e2e 线仍按用户既有决定**未重启、未重跑**；真实已登录 DSH 的未登录首屏实拍/完整手工 UI 回归仍未做。
- 视频 v3 9:16 未做；真实 R5 提醒未录；其余视频限制见 `promo/README.md` 与 handoff README §4。
- 增长文档 A1–A14 的对外发布/渠道/标题等仍未获逐项授权；本轮只完成 npm 包发布与代码/文档推送，不代表授权任何内容平台发布、评论或互动。
- `npm search` 索引可能延迟；以包页面/registry 可安装为准，稍后可再查。
