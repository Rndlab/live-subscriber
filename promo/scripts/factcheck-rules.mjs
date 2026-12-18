// Shared copy / claim scanning rules — extracted verbatim from scripts/factcheck.mjs (16:9 master check).
// Used by scripts/factcheck.mjs, scripts/factcheck-9x16.mjs and scripts/verify-4b.mjs so the 16:9 film,
// the 9:16 cutdown, both covers and the promo docs are judged by the same negation-aware rule table.
// If a rule changes here, re-run `node scripts/factcheck.mjs` and `node scripts/factcheck-9x16.mjs`.
// ---------------------------------------------------------------- rules ----
// zeroTolerance: flagged anywhere in deliverable copy AND docs (even inside code spans).
export const ZERO = [
  { key: '小红书', re: /小红书/g, why: '渠道红线：全片/封面/README/分镜均不得出现' },
];
// Negation-aware rules. A hit is OK when (a) it sits inside one of `allowRe`, or (b) a negation
// marker appears shortly before it in the same clause (`negatedBefore`).
export const NEG = /(非|不是|并非|不做|不提供|不承诺|不支持|不宣称|不用于|不写|不叫|不推荐|不替代|不保证|不弹|不发|不下载|不保存|不收录|未|无|没有|没|尚未|禁止|拒绝|避免|去除|杜绝|勿|不是「|不是“)/;
export function negatedBefore(text, idx, dist = 30) {
  const from = Math.max(0, idx - dist);
  let before = text.slice(from, idx);
  // only the current clause counts
  const cut = Math.max(...['。', '；', ';', '！', '!', '？', '?', '\n'].map(p => before.lastIndexOf(p)));
  if (cut >= 0) before = before.slice(cut + 1);
  return NEG.test(before);
}
export const RULES = [
  // ---- 官方 / 联名 / 合作 / 授权 / 隶属 ----
  { key: '官方', re: /官方/g,
    allowRe: [/非\s*B?\s*站?\s*官方/g, /非官方/g, /(尚未发布|未发布|未上架|未开放|不在|不是)[^。；\n]{0,22}官方(插件)?市场/g, /(不是|并非|非)[^。；\n]{0,8}官方(插件|推荐|认证|合作|联名|认可|渠道|账号|出品)/g],
    why: '不得宣称官方/官方合作/官方推荐/官方市场可装；仅允许「非官方」「尚未发布…官方市场」等否定表述' },
  { key: '联名', re: /联名/g,
    allowRe: [/非联名/g, /无隶属、授权或联名关系/g, /(无|没有|并非|不是|不)[^。；\n]{0,12}联名/g],
    why: '不得宣称联名；仅允许「非联名」「无…联名关系」等否定表述' },
  { key: '合作', re: /合作/g,
    allowRe: [/(无|没有|并非|不是|不|未)[^。；\n]{0,10}合作/g],
    why: '不得宣称合作；仅允许否定表述' },
  { key: '授权', re: /授权/g,
    allowRe: [/无隶属、授权或联名关系/g, /(无|没有|未|非|不|并非|不是)[^。；\n]{0,14}授权/g],
    why: '不得宣称获得官方/角色授权；仅允许「无…授权」「未授权」等否定表述' },
  { key: '推荐', re: /推荐/g,
    allowRe: [/(不|非|无|没有|并非|不是)[^。；\n]{0,8}推荐/g],
    why: '不得宣称官方/媒体/他人推荐' },
  { key: '替代', re: /替代|取代/g,
    allowRe: [/(不|非|无|没有|并非|不是|不能)[^。；\n]{0,10}(替代|取代)/g],
    why: '不得宣称替代 B 站关注/官方功能' },
  { key: '清除/屏蔽/清鱼/鱼灾/鱼害/反鱼', re: /清除|屏蔽|清鱼|鱼灾|鱼害|反鱼|封号|不会被封|平台允许|更安全|官方认可|鱼灾救星|蹭热点/g,
    allowRe: [/(不|非|无|没有|并非|不是|不会|禁止|拒绝|避免|去除|杜绝|不写|不宣称)[^。；\n]{0,10}(清除|屏蔽|清鱼|鱼灾|鱼害|反鱼|封号|封|平台允许|更安全|官方认可|救星|蹭热点)/g],
    why: '不得出现「反鱼/清鱼/鱼灾救星/不会被封/更安全/平台允许/官方认可/蹭热点」等治理或效果承诺' },
  // ---- 大肥鱼 / 养鱼 ----
  { key: '大肥鱼（正向使用）', re: /大肥鱼/g,
    allowRe: [/不是[「“」]?大肥鱼/g, /非大肥鱼/g, /任何[「“]大肥鱼[」”]角色/g, /[「“]大肥鱼[」”]角色\/项目/g, /不是「大肥鱼」/g, /[「“]大肥鱼[」”]角色/],
    why: '「大肥鱼」只允许出现在否定/免责声明中（不是大肥鱼、非大肥鱼、与任何「大肥鱼」角色/项目无隶属…）；不得称插件为大肥鱼' },
  { key: '养鱼工具/养鱼神器/养鱼', re: /养鱼/g,
    allowRe: [/(不|非|不是|并非|无|没有)[^。；\n]{0,8}养鱼/g, /不替你养鱼/g],
    why: '不得把插件称为养鱼工具；仅允许「不替你养鱼」等否定表述' },
  // ---- 实时 / 全自动 / 已发布 ----
  { key: '实时（正向）', re: /实时/g,
    allowRe: [/(不是|非|无|不|不做|不支持|不提供)[^。；\n]{0,8}实时/g, /实时[^。；\n]{0,8}(不|非|不是)/g],
    why: '不得宣称实时字幕/实时总结/实时通知；仅允许「不做实时…」「不是实时…」' },
  { key: '全自动/自动追更/自动抓取/自动总结/自动转写/自动订阅', re: /全自动|自动追更|自动抓取|自动总结|自动转写|自动订阅|自动生成日报/g,
    allowRe: [/(没有|无|不|非|并非|不是|不做|不支持)[^。；\n]{0,12}(全自动|自动追更|自动抓取|自动总结|自动转写|自动订阅|自动生成日报)/g],
    why: '不得宣称全自动追更/抓取/总结；仅允许「没有全自动抓取或总结」等否定表述' },
  { key: '发布/上架（正向）', re: /已发布|已上架|已上线|已开放下载|正式发布|npm install live-subscriber/g,
    allowRe: [/(未|不|非|尚未|没有|并未)[^。；\n]{0,8}(已发布|已上架|已上线|已开放下载|正式发布|npm install)/g],
    why: '不得宣称已发布 npm/官方市场；实测 npm 未发布' },
  { key: '绝对化/口碑', re: /永久免费|零成本|100%\s*准确|不会漏|永不失败|好评如潮|媒体推荐|官方认证|用户数突破/g,
    allowRe: [/(不|非|无|没有|并非|不是|未)[^。；\n]{0,8}(永久免费|零成本|100%\s*准确|不会漏|永不失败|好评如潮|媒体推荐|官方认证|用户数突破)/g],
    why: '不得使用绝对化/口碑/认证类表述' },
  { key: '平台/渠道引流', re: /加微信|进群|扫码关注|关注公众号|二维码/g,
    allowRe: [/不得|禁止|不加|无|不含|不出现|不做/g],
    why: 'CTA 只引导 GitHub / README / Issue，不加微信/进群/扫码关注' },
];

export function scanForbidden(text, source) {
  const hits = [];
  if (!text) return hits;
  const flat = text.replace(/\r/g, '');
  for (const r of ZERO) for (const m of flat.matchAll(r.re)) hits.push({ source, key: r.key, match: m[0], why: r.why, ctx: flat.slice(Math.max(0, m.index - 26), m.index + m[0].length + 26).replace(/\s+/g, ' ') });
  for (const r of RULES) {
    for (const m of flat.matchAll(r.re)) {
      const idx = m.index;
      const tail = flat.slice(idx, idx + 90);
      const allowed = (r.allowRe || []).some(a => { a.lastIndex = 0; const mm = a.exec(flat.slice(Math.max(0, idx - 14), idx + 90)); return !!mm && (idx - 14 + mm.index) <= idx && (idx - 14 + mm.index + mm[0].length) >= idx + m[0].length - 1; });
      // simpler & robust: accept if any allowRe matches a window around the hit
      const win = flat.slice(Math.max(0, idx - 30), idx + 100);
      const allowed2 = (r.allowRe || []).some(a => { a.lastIndex = 0; const g = new RegExp(a.source, 'g'); for (const mm of win.matchAll(g)) { const abs = idx - 30 + mm.index; if (abs <= idx && abs + mm[0].length >= idx + m[0].length) return true; } return false; });
      if (allowed || allowed2) continue;
      if (negatedBefore(flat, idx)) continue;
      hits.push({ source, key: r.key, match: m[0], why: r.why, ctx: flat.slice(Math.max(0, idx - 30), idx + m[0].length + 30).replace(/\s+/g, ' ') });
    }
  }
  return hits;
}
