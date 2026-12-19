# Promo 文案与口径扫描（factcheck）

生成时间（UTC）：2026-12-18T13:54:17.329Z ｜ 模式：final-4b ｜ 结论：**PASS**

- 渲染采样：16:9 成片页面每 0.05s 一次，共 1191 帧样本，去重可见文案 333 条；两版封面实际渲染取可见文本；字幕 22 条；README/storyboard 去掉行内代码与代码块后扫描。
- 页面错误：无
- 禁用/风险词命中：**0**；必现项：60 项，未通过 **0**。

## 禁用 / 风险词规则（否定感知）

| 规则 | 处理 |
|---|---|
| 小红书 | 零容忍，任何位置出现即失败（渠道红线：全片/封面/README/分镜均不得出现） |
| 官方 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称官方/官方合作/官方推荐/官方市场可装；仅允许「非官方」「尚未发布…官方市场」等否定表述） |
| 联名 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称联名；仅允许「非联名」「无…联名关系」等否定表述） |
| 合作 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称合作；仅允许否定表述） |
| 授权 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称获得官方/角色授权；仅允许「无…授权」「未授权」等否定表述） |
| 推荐 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称官方/媒体/他人推荐） |
| 替代 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称替代 B 站关注/官方功能） |
| 清除/屏蔽/清鱼/鱼灾/鱼害/反鱼 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得出现「反鱼/清鱼/鱼灾救星/不会被封/更安全/平台允许/官方认可/蹭热点」等治理或效果承诺） |
| 大肥鱼（正向使用） | 正向使用即失败；否定注记/免责声明/未发布说明允许（「大肥鱼」只允许出现在否定/免责声明中（不是大肥鱼、非大肥鱼、与任何「大肥鱼」角色/项目无隶属…）；不得称插件为大肥鱼） |
| 养鱼工具/养鱼神器/养鱼 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得把插件称为养鱼工具；仅允许「不替你养鱼」等否定表述） |
| 实时（正向） | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称实时字幕/实时总结/实时通知；仅允许「不做实时…」「不是实时…」） |
| 全自动/自动追更/自动抓取/自动总结/自动转写/自动订阅 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称全自动追更/抓取/总结；仅允许「没有全自动抓取或总结」等否定表述） |
| 发布/上架（正向） | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得宣称已发布 npm/官方市场；实测 npm 未发布） |
| 绝对化/口碑 | 正向使用即失败；否定注记/免责声明/未发布说明允许（不得使用绝对化/口碑/认证类表述） |
| 平台/渠道引流 | 正向使用即失败；否定注记/免责声明/未发布说明允许（CTA 只引导 GitHub / README / Issue，不加微信/进群/扫码关注） |

说明：README/storyboard 中行内 `代码` 与代码块用于**引用**禁用词表、规则与历史问题，不参与正向文案扫描；原始文本仅做零容忍词（小红书）扫描。成片画面文本、字幕、两版封面不做任何剥离。

## 禁用词命中明细

无。

## 必现项检查

| 组 | 文案 / 元素 | 结果 | 实测 |
|---|---|---|---|
| base | 0.3.8-demo | PASS | film visible 55.15s from t=4.4s |
| base | 尚未发布 npm | PASS | film visible 10.2s from t=5.3s |
| base | 按 README 手动安装 | PASS | film visible 6.45s from t=52.85s |
| base | 不做本地 ASR | PASS | film visible 11.7s from t=25.85s |
| base | 不下载、不保存视频或音频 | PASS | film visible 9.2s from t=25.85s |
| base | 非 B 站官方 | PASS | film visible 6s from t=52.95s |
| cover16:base | 0.3.8-demo | PASS |  |
| cover16:base | 开源 demo · MIT | PASS |  |
| cover16:base | github.com/Rndlab/live-subscriber | PASS |  |
| cover16:base | 尚未发布 npm | PASS |  |
| cover16:base | 原创示意动画 | PASS |  |
| cover916:base | 0.3.8-demo | PASS |  |
| cover916:base | 开源 demo · MIT | PASS |  |
| cover916:base | github.com/Rndlab/live-subscriber | PASS |  |
| cover916:base | 尚未发布 npm | PASS |  |
| cover916:base | 原创示意动画 | PASS |  |
| README.md:disclaimer | 0.3.8-demo | PASS |  |
| README.md:disclaimer | 非官方 | PASS |  |
| README.md:disclaimer | 非联名 | PASS |  |
| README.md:disclaimer | 未使用第三方角色美术 | PASS |  |
| README.md:disclaimer | 不是「大肥鱼」 | PASS |  |
| README.md:disclaimer | 无隶属、授权或联名关系 | PASS |  |
| README.md:disclaimer | 原创通用小鱼 | PASS |  |
| storyboard.md:disclaimer | 0.3.8-demo | PASS |  |
| storyboard.md:disclaimer | 非官方 | PASS |  |
| storyboard.md:disclaimer | 非联名 | PASS |  |
| storyboard.md:disclaimer | 未使用第三方角色美术 | PASS |  |
| storyboard.md:disclaimer | 不是「大肥鱼」 | PASS |  |
| storyboard.md:disclaimer | 无隶属、授权或联名关系 | PASS |  |
| storyboard.md:disclaimer | 原创通用小鱼 | PASS |  |
| 4b:film | 独立开源 · 非官方 · 非联名 | PASS | CTA dwell 3.3s, t=56.25–59.5s |
| 4b:film | 独立开源 · 非官方 · 非联名 @ final frame 59.45 | PASS |  |
| 4b:film:CTA | 未使用第三方角色美术 | PASS | CTA dwell 3.3s, t=56.25–59.5s |
| 4b:film:CTA | 角色/项目无隶属、授权或联名关系 | PASS | CTA dwell 3.3s, t=56.25–59.5s |
| 4b:film:CTA | 非官方 · 非联名 | PASS | CTA dwell 3.3s, t=56.25–59.5s |
| 4b:film:S2 | 非官方 · 非联名 | PASS | S2 dwell 3s, t=5.6–8.55s |
| 4b:film:S2 | 独立开源 · 非官方 · 非联名 | PASS | S2 dwell 3s |
| 4b:film:S1 | 原创通用小鱼 (0:00–0:04 钩子) | PASS | fish visible 2.15s, t=1.1–3.2s |
| 4b:film:S5 | 鱼塘友好 | PASS | dwell 8.05s, t=27–35s |
| 4b:film:S5 | 不替你的鱼发言，只帮你补课。 | PASS | dwell 8.05s |
| 4b:film:S5 | 只读追更 · 不评论 · 不艾特 · 不点赞 · 不关注 | PASS | dwell 8.05s, t=27–35s |
| 4b:film:S5 | 小鱼 + 鱼塘友好 note | PASS | fish visible 8.05s, t=27–35s |
| 4b:S6 | 无字幕对比段 (38.5–41.9s) 无小鱼/无新叠层 | PASS | fish frames in window: 0 |
| 4b:S6 | S6 无新文案「鱼塘友好」 | PASS | visible 0s |
| 4b:S6 | S6 无新文案「不替你的鱼发言」 | PASS | visible 0s |
| 4b:S6 | S6 无新文案「只读追更 · 不评论」 | PASS | visible 0s |
| 4b:S6 | S6 无新文案「非官方 · 非联名」 | PASS | visible 0s |
| 4b:S6 | S6 无新文案「独立开源 · 非官方 · 非联名」 | PASS | visible 0s |
| 4b:S6 | S6 无新文案「未使用第三方角色美术」 | PASS | visible 0s |
| 4b:cover16 | 非官方 · 非联名 | PASS |  |
| 4b:cover16 | 鱼塘友好 · 只读追更 | PASS |  |
| 4b:cover16 | 原创通用小鱼 | PASS |  |
| 4b:cover16 | 未使用第三方角色美术 | PASS |  |
| 4b:cover16 | 原创通用小鱼 img | PASS | fish boxes: [[64,797,182,868]] |
| 4b:cover916 | 非官方 · 非联名 | PASS |  |
| 4b:cover916 | 鱼塘友好 · 只读追更 | PASS |  |
| 4b:cover916 | 原创通用小鱼 | PASS |  |
| 4b:cover916 | 未使用第三方角色美术 | PASS |  |
| 4b:cover916 | 原创通用小鱼 img | PASS | fish boxes: [[60,1791,138,1839]] |
| 4b:DOM | 原创通用小鱼 img[src*=generic-fish] ×3（S1/S5/CTA） | PASS |  |

## 4b 增补元素出现窗口（0.05s 采样）

```json
[{"start":1.1,"end":4.1,"count":1},{"start":5.6,"end":8.55,"count":1},{"start":26.4,"end":35,"count":1}]
```
