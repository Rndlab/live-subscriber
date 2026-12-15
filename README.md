# Live Subscriber

面向 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的可安装插件工程骨架。

> **状态：`0.1.0` 骨架就绪。** 当前只打通一条最小可验证链路：bundle 可被 DSH 安装和加载，Host 入口就位，Client 在消息输入区下方渲染一个双语状态徽标。真正的订阅能力尚未实现。

产品的 MVP 范围、已确认决策与验收场景见 [`docs/requirements.md`](docs/requirements.md)。

## 当前能力

- 以 DSH bundle 形式声明自身：`package.json` 的 `dsh.bundle.patch` + `cordis.patch.yml`。
- **Host 入口** [`index.js`](index.js)：预留 `apply(ctx)` 生命周期，后续可在这里通过 `ctx.tools.register(...)`、`ctx.on(...)`、`ctx.effect(...)` 注册工具、事件与服务。
- **Client 入口** [`client.js`](client.js)：通过 `conversation.composer.dock` 槽位，在消息输入区下方显示「Live Subscriber · 骨架就绪」状态徽标；配色取自 DSH 主题 token，字号与行高随宿主文字大小设置缩放。
- **双语词典**：界面文案提供 `en` / `zh` 两套（`ctx.locale.register`），其他界面语言回退到英文；插件元数据见 [`locale/en.json`](locale/en.json)、[`locale/zh.json`](locale/zh.json)。
- **测试**：使用 Node.js 内置测试运行器覆盖 manifest、loader patch、locale、图标、Host 入口与 Client 注册行为，零第三方依赖。

## 环境要求

- DeepSeek Harness `0.3.0-rc.1` 或满足 `^0.3.0-rc.1` 的兼容版本（见 `engines.dsh`）。
- Node.js 22+（仅运行测试需要；工程零第三方依赖）。

## 安装到 DSH

在 DSH 的插件管理器中从本地目录安装本仓库目录即可；loader patch 会向当前 profile 注册一条 `live-subscriber` 配置。

安装后开启或刷新任一对话，输入框下方出现状态徽标即加载成功。如果没有出现：

1. 在插件管理器中确认 `live-subscriber` 已启用；
2. 检查 DSH 版本是否满足 `engines.dsh`，以及 Host / Client 是否都已被加载。

卸载时在插件管理器中停用或移除 `live-subscriber` 即可。

> 本仓库暂时没有发布到 npm（`package.json` 中 `private: true`），从源码目录安装即可。准备发布时移除 `private`，并同步更新版本号。

## 开发

```powershell
node --test        # 或 npm test；无需 npm install
```

目录结构：

```text
live-subscriber/
├─ docs/
│  └─ requirements.md          # MVP 需求文档（已达成共识）
├─ locale/
│  ├─ en.json                 # 插件管理器元数据（英文）
│  └─ zh.json                 # 插件管理器元数据（中文）
├─ test/
│  ├─ manifest.test.mjs       # manifest / patch / locale / icon / Host 入口
│  └─ client.test.mjs         # Client 注册与渲染行为
├─ client.js                  # Client 入口：槽位注册 + 双语词典 + 徽标组件
├─ cordis.patch.yml           # DSH loader patch
├─ icon.svg                   # 原创广播信号图标（36×36）
├─ index.js                   # Host 入口（当前为空骨架）
├─ LICENSE
└─ package.json
```

## 工程约定

- **名称保持一致**：`package.json` 的 `name`、`client.js` 中 `window.__ModuleLoader__.load({ id })`、`cordis.patch.yml` 的 `name` 必须同为 `live-subscriber`。
- **双入口**：Host 代码放 `index.js`（Node 侧）；Web UI 代码放 `client.js`，通过 `require('react')` 使用 React，不要直接 import Harness 内部 Client 包。
- **样式用主题 token**：UI 颜色取 `--dsw-alias-*` 变量，不写死明暗主题色；图标绘制文件 `icon.svg` 使用自有颜色。
- **文案走 locale**：可见文字通过 `ctx.locale.register` 注册的词典与 `t()` 读取；新增语言时保证 key 与 `en` 对齐。
- **发布清单**：`package.json` 的 `files` 列出 bundle 必需资产；新增运行期文件时同步加入，并用测试兜底。
- **资源回收**：Host / Client 中注册的工具、事件、词典都应通过 `ctx.effect(...)` 或 `ctx.on(...)` 挂到插件生命周期上。

### 下一步扩展点

1. 按需求文档实现 MVP：B 站扫码登录与 Cookie 刷新、UID 订阅、字幕/本地 ASR、默认模型总结与日报。
2. 在 Host 侧实现服务 / 工具与持久化；在 `index.js` 的 `apply(ctx)` 中注册。
3. 把 Client 徽标从静态骨架升级为真实状态展示与交互（`conversation.composer.dock` 或其他槽位）。
4. 按语义化版本发布，并补齐发布 / Release 流程。

## Roadmap

- [x] 可安装的 DSH bundle 骨架
- [x] Host / Client 双入口与示例槽位
- [x] 双语词典、原创图标、单元测试
- [x] 明确订阅源与领域模型（见需求文档）
- [ ] Host 服务 / 工具与持久化
- [ ] 真实订阅流与界面交互
- [ ] 版本发布流程（npm / GitHub Release）
- [ ] GitHub Actions CI（推送 workflow 文件需要带 `workflow` scope 的 gh 授权）

## English

An installable DeepSeek Harness plugin skeleton for **Live Subscriber**. It ships a host entry, a localized status badge below the message composer, bilingual metadata and dictionaries (`en` / `zh`), and zero-dependency Node tests. The badge is intentionally static until the subscription domain is defined.

## License

[MIT](LICENSE)
