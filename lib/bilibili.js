/**
 * Small, dependency-free Bilibili web API client used by the Host half.
 * It only talks to official Bilibili endpoints and never logs cookies.
 */
import { createHash } from 'node:crypto';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const DYNAMIC_FEATURES = 'itemOpusStyle,listOnlyfans,opusBigCover,onlyfansVote,decorationCard,onlyfansAssetsV2,forwardListHidden,ugcDelete,onlyfansQaCard';
const MIXIN_TAB = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
  27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
  37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
  22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
];
const md5 = (value) => createHash('md5').update(value).digest('hex');

export class BiliError extends Error {
  constructor(message, code = 'BILI_ERROR', details = {}) {
    super(message);
    this.name = 'BiliError';
    this.code = String(code);
    this.details = details;
  }
}

/** Mix the two WBI image keys into the 32-character signing key. */
export function getMixinKey(imgKey, subKey) {
  const raw = `${imgKey}${subKey}`;
  return MIXIN_TAB.map((index) => raw[index] ?? '').join('').slice(0, 32);
}

/** Build a WBI-signed query string. `wts` can be pinned by tests. */
export function signWbi(params, imgKey, subKey, now = Date.now()) {
  const mixinKey = getMixinKey(imgKey, subKey);
  const wts = Math.floor(now / 1000);
  const all = { ...params, wts };
  const query = Object.keys(all).sort().map((key) => {
    const value = String(all[key]).replace(/[!'()*]/g, '');
    return `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
  }).join('&');
  return `${query}&w_rid=${md5(query + mixinKey)}`;
}

/** Parse Set-Cookie headers into a mutable cookie jar. */
export function absorbSetCookie(jar, headers) {
  let values = [];
  if (typeof headers?.getSetCookie === 'function') values = headers.getSetCookie();
  else if (typeof headers?.get === 'function' && headers.get('set-cookie')) values = [headers.get('set-cookie')];
  else if (Array.isArray(headers)) values = headers;
  for (const raw of values) {
    const pair = String(raw).split(';', 1)[0];
    const at = pair.indexOf('=');
    if (at <= 0) continue;
    const name = pair.slice(0, at).trim();
    const value = pair.slice(at + 1).trim();
    if (!value) delete jar[name];
    else jar[name] = value;
  }
  return jar;
}

function decodeEntities(text) {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, body) => {
    const lower = body.toLowerCase();
    if (Object.hasOwn(named, lower)) return named[lower];
    const code = lower.startsWith('#x') ? Number.parseInt(lower.slice(2), 16) : Number.parseInt(lower.slice(1), 10);
    return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });
}

function cleanText(value) {
  return decodeEntities(String(value ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function cleanMultiline(value) {
  const raw = decodeEntities(String(value ?? '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '));
  return raw.split(/\r?\n/).map((line) => line.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function absoluteBiliUrl(value) {
  const text = String(value ?? '').trim();
  if (!text) return '';
  if (text.startsWith('//')) return `https:${text}`;
  if (/^http:\/\//i.test(text)) return `https://${text.slice(7)}`;
  return text;
}

function absolutePictures(list) {
  return (Array.isArray(list) ? list : [])
    .map((item) => absoluteBiliUrl(typeof item === 'string' ? item : (item?.url ?? item?.src ?? '')))
    .filter(Boolean).slice(0, 9);
}

function describeDynamicMajor(major, basic = {}) {
  const result = { title: '', text: '', images: [], url: '', video: null };
  const kind = String(major?.type ?? '');
  if (kind === 'MAJOR_TYPE_OPUS' && major.opus) {
    const opus = major.opus;
    result.title = cleanText(opus.title ?? '');
    result.text = cleanMultiline(opus.summary?.text ?? opus.text ?? '');
    result.images = absolutePictures(opus.pics);
    result.url = absoluteBiliUrl(opus.jump_url ?? basic.jump_url);
  } else if (kind === 'MAJOR_TYPE_ARCHIVE' && major.archive) {
    const archive = major.archive;
    result.title = cleanText(archive.title ?? '');
    result.text = cleanMultiline(archive.desc ?? '');
    result.images = absolutePictures([archive.cover]);
    result.url = absoluteBiliUrl(archive.jump_url ?? basic.jump_url) || (archive.bvid ? `https://www.bilibili.com/video/${archive.bvid}` : '');
    if (archive.bvid) {
      result.video = {
        bvid: String(archive.bvid), title: result.title, cover: absoluteBiliUrl(archive.cover ?? ''),
        durationSec: parseLength(archive.duration_text ?? archive.duration ?? 0),
      };
    }
  } else if (kind === 'MAJOR_TYPE_DRAW' && major.draw) {
    result.text = cleanMultiline(major.draw.desc?.text ?? '');
    result.images = absolutePictures(major.draw.items?.map((item) => item?.src ?? item?.url));
    result.url = absoluteBiliUrl(major.draw.jump_url ?? basic.jump_url);
  } else if (kind === 'MAJOR_TYPE_ARTICLE' && major.article) {
    result.title = cleanText(major.article.title ?? '');
    result.text = cleanMultiline(major.article.desc ?? '');
    result.images = absolutePictures(major.article.covers);
    result.url = absoluteBiliUrl(major.article.jump_url ?? basic.jump_url);
  } else if (kind === 'MAJOR_TYPE_LIVE' && major.live) {
    result.title = cleanText(major.live.title ?? '');
    result.text = cleanMultiline(major.live.desc ?? '');
    result.images = absolutePictures([major.live.cover]);
    result.url = absoluteBiliUrl(major.live.jump_url ?? basic.jump_url);
  }
  return result;
}

/**
 * Convert a Bilibili space dynamic item into the small shape stored for daily
 * reports. The endpoint returns several unrelated major content types (opus
 * notes, uploads, forwards, …); unknown types still keep their text and link.
 */
export function normalizeDynamicItem(item) {
  if (!item || typeof item !== 'object' || !item.id_str) return null;
  const type = String(item.type ?? '');
  const modules = item.modules ?? {};
  const author = modules.module_author ?? {};
  const dynamic = modules.module_dynamic ?? {};
  const major = describeDynamicMajor(dynamic.major ?? {}, item.basic ?? {});
  const typeText = cleanMultiline(dynamic.desc?.text ?? '');
  const textParts = [];
  const addText = (value) => {
    const text = cleanMultiline(value);
    if (text && !textParts.includes(text)) textParts.push(text);
  };
  addText(typeText);
  if (major.text && major.text !== typeText) addText(major.text);

  let title = major.title;
  let images = major.images;
  let url = major.url;
  let origin = null;

  if (type === 'DYNAMIC_TYPE_FORWARD' && item.orig) {
    const source = item.orig;
    const sourceAuthor = source.modules?.module_author ?? {};
    const sourceDynamic = source.modules?.module_dynamic ?? {};
    const sourceMajor = describeDynamicMajor(sourceDynamic.major ?? {}, source.basic ?? {});
    const sourceText = cleanMultiline(sourceDynamic.desc?.text ?? '');
    const sourceParts = [sourceText, sourceMajor.text].filter((part, index, list) => part && list.indexOf(part) === index);
    origin = {
      id: String(source.id_str ?? ''),
      type: String(source.type ?? ''),
      authorName: cleanText(sourceAuthor.name ?? sourceAuthor.uname ?? ''),
      title: (sourceMajor.title || sourceText.split('\n')[0] || '原动态').slice(0, 120),
      text: sourceParts.join('\n\n').slice(0, 3000),
      images: sourceMajor.images,
      url: sourceMajor.url || (source.id_str ? `https://www.bilibili.com/opus/${source.id_str}` : ''),
      ...(sourceMajor.video ? { video: sourceMajor.video } : {}),
    };
    if (!title) title = `转发 @${origin.authorName || 'B站用户'} 的${sourceMajor.title ? `动态「${sourceMajor.title.slice(0, 40)}」` : '动态'}`;
  }

  if (!title) {
    title = (textParts[0] || 'B 站动态').replace(/\n/g, ' ').slice(0, 80);
  }
  if (!url) url = absoluteBiliUrl(item.basic?.jump_url) || `https://www.bilibili.com/opus/${item.id_str}`;
  if (!images.length && origin?.images?.length) images = origin.images;

  return {
    id: String(item.id_str),
    type,
    pinned: modules.module_tag?.text === '置顶' || author.is_top === true,
    pubdate: Number(author.pub_ts ?? item.pub_ts ?? 0) || 0,
    authorName: cleanText(author.name ?? ''),
    title: cleanMultiline(title).replace(/\n+/g, ' ').slice(0, 160),
    text: textParts.join('\n\n').slice(0, 4000),
    images: images.slice(0, 9),
    url,
    ...(major.video ? { video: major.video } : {}),
    ...(origin ? { origin } : {}),
  };
}

function parseLength(value) {
  if (typeof value === 'number') return value;
  const parts = String(value ?? '').split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}

function buildUrl(base, params) {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  return url;
}

export class BiliClient {
  constructor(credential = {}, options = {}) {
    this.cookies = { ...(credential.cookies ?? {}) };
    this.refreshToken = credential.refreshToken;
    this.acTimeValue = credential.acTimeValue;
    this.credentialUpdatedAt = credential.updatedAt;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch;
    this.timeoutMs = options.timeoutMs ?? 20000;
    this._wbi = null;
  }

  /** Credential payload safe to persist in DSH's credential store. */
  snapshot() {
    const cookies = {};
    for (const [name, value] of Object.entries(this.cookies)) {
      if (value !== undefined && value !== null) cookies[name] = String(value);
    }
    // credentials-local rejects nested `undefined` (JSON cannot represent it).
    // These optional fields are absent until the first successful refresh, so
    // only include them when they actually hold a usable value.
    const payload = { cookies, updatedAt: Date.now() };
    if (typeof this.refreshToken === 'string' && this.refreshToken) payload.refreshToken = this.refreshToken;
    if (typeof this.acTimeValue === 'number' && Number.isFinite(this.acTimeValue)) payload.acTimeValue = this.acTimeValue;
    return payload;
  }

  cookieHeader() {
    return Object.entries(this.cookies).map(([key, value]) => `${key}=${value}`).join('; ');
  }

  async _fetch(url, init = {}, signal) {
    const timeout = AbortSignal.timeout(this.timeoutMs);
    const merged = signal ? AbortSignal.any([signal, timeout]) : timeout;
    let response;
    try {
      response = await this.fetchImpl(url, { ...init, signal: merged });
    } catch (error) {
      if (error?.name === 'AbortError' || error?.name === 'TimeoutError') {
        throw new BiliError('访问 B 站超时，请稍后重试', 'BILI_TIMEOUT');
      }
      throw new BiliError(`无法连接 B 站：${error?.message ?? error}`, 'BILI_NETWORK');
    }
    return response;
  }

  setCookieString(values) {
    for (const raw of values) {
      const at = raw.indexOf('=');
      if (at > 0) this.cookies[raw.slice(0, at).trim()] = raw.slice(at + 1).trim();
    }
  }

  async _request(url, { method = 'GET', params, body, withCookies = true, headers = {}, signal, redirect = 'follow' } = {}) {
    const target = params ? buildUrl(url, params) : new URL(url);
    const requestHeaders = {
      'User-Agent': UA,
      Accept: 'application/json, text/plain, */*',
      Referer: 'https://www.bilibili.com/',
      ...headers,
    };
    if (withCookies) requestHeaders.Cookie = this.cookieHeader();
    let payload = body;
    if (body !== undefined && typeof body !== 'string') {
      requestHeaders['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    const response = await this._fetch(target, { method, headers: requestHeaders, body: payload, redirect }, signal);
    absorbSetCookie(this.cookies, response.headers);
    return response;
  }

  async getJson(url, options = {}) {
    const response = await this._request(url, options);
    const text = await response.text();
    let json;
    try { json = JSON.parse(text); } catch { throw new BiliError('B 站返回了无法解析的数据', 'BILI_BAD_RESPONSE', { status: response.status }); }
    if (!response.ok) throw new BiliError(json?.message || `B 站请求失败（HTTP ${response.status}）`, 'BILI_HTTP', { status: response.status });
    return { json, response };
  }

  async api(url, options = {}) {
    let signed = options.params ?? {};
    let requestOptions = options;
    if (options.wbi) {
      const keys = await this.wbiKeys(options.signal);
      const query = signWbi(signed, keys.imgKey, keys.subKey);
      const sep = url.includes('?') ? '&' : '?';
      const { wbi: _wbi, ...rest } = options;
      return this.apiRaw(`${url}${sep}${query}`, { ...rest, params: undefined });
    }
    const { json } = await this.getJson(url, requestOptions);
    if (json.code === -101 || json.code === -4) throw new BiliError('B 站登录已失效，请重新扫码登录', 'AUTH_REQUIRED');
    if (json.code !== 0) throw new BiliError(json.message || `B 站接口错误（${json.code}）`, `BILI_${json.code}`, { apiCode: json.code });
    return json.data;
  }

  async apiRaw(url, options = {}) {
    const { json } = await this.getJson(url, options);
    if (json.code === -101 || json.code === -4) throw new BiliError('B 站登录已失效，请重新扫码登录', 'AUTH_REQUIRED');
    if (json.code !== 0) throw new BiliError(json.message || `B 站接口错误（${json.code}）`, `BILI_${json.code}`, { apiCode: json.code });
    return json.data;
  }

  async wbiKeys(signal) {
    if (this._wbi && Date.now() - this._wbi.at < 10 * 60 * 1000) return this._wbi;
    const { json } = await this.getJson('https://api.bilibili.com/x/web-interface/nav', { signal });
    const imgUrl = json?.data?.wbi_img?.img_url;
    const subUrl = json?.data?.wbi_img?.sub_url;
    if (!imgUrl || !subUrl) throw new BiliError('B 站没有返回 WBI 签名密钥', 'BILI_NO_WBI');
    const imgKey = imgUrl.slice(imgUrl.lastIndexOf('/') + 1).split('.')[0];
    const subKey = subUrl.slice(subUrl.lastIndexOf('/') + 1).split('.')[0];
    this._wbi = { imgKey, subKey, at: Date.now() };
    return this._wbi;
  }

  async nav(signal) {
    const { json } = await this.getJson('https://api.bilibili.com/x/web-interface/nav', { signal });
    return json.data ?? {};
  }

  async qrGenerate(signal) {
    return this.api('https://passport.bilibili.com/x/passport-login/web/qrcode/generate', { params: { source: 'main-fe-header' }, signal });
  }

  /** Returns Bilibili's raw poll response after absorbing any new cookies. */
  async qrPoll(qrcodeKey, signal) {
    const { json } = await this.getJson('https://passport.bilibili.com/x/passport-login/web/qrcode/poll', {
      params: { qrcode_key: qrcodeKey, source: 'main-fe-header' }, signal, redirect: 'manual',
    });
    if (json.code === 0) this.refreshToken = json.data?.refresh_token ?? this.refreshToken;
    return json;
  }

  async cookieInfo(signal) {
    const csrf = this.cookies.bili_jct;
    if (!csrf) return { refresh: false, timestamp: 0 };
    const { json } = await this.getJson('https://passport.bilibili.com/x/passport-login/web/cookie/info', { params: { csrf }, signal });
    if (json.code !== 0) throw new BiliError(json.message || '无法检查登录状态', 'BILI_COOKIE_INFO');
    return json.data ?? {};
  }

  /** Attempt Bilibili's official web cookie refresh flow. Returns new snapshot. */
  async refreshCookie(signal) {
    if (!this.refreshToken || !this.cookies.bili_jct) throw new BiliError('需要重新扫码登录', 'AUTH_REQUIRED');
    const info = await this.cookieInfo(signal);
    const timestamp = info.timestamp;
    const refreshCsrf = this.cookies.refresh_csrf;
    if (!timestamp || !refreshCsrf) throw new BiliError('需要重新扫码登录', 'AUTH_REQUIRED');
    const { json: refreshed } = await this.getJson('https://passport.bilibili.com/x/passport-login/web/cookie/refresh', {
      params: { csrf: this.cookies.bili_jct, refresh_csrf: refreshCsrf, source: 'main_web', refresh_token: this.refreshToken, timestamp }, signal,
    });
    if (refreshed.code !== 0) throw new BiliError(refreshed.message || '刷新登录失败，请重新扫码', 'AUTH_REQUIRED');
    const newToken = refreshed.data?.refresh_token ?? this.refreshToken;
    const newCsrf = this.cookies.bili_jct;
    if (!newCsrf) throw new BiliError('刷新登录失败，请重新扫码', 'AUTH_REQUIRED');
    const { json: confirmed } = await this.getJson('https://passport.bilibili.com/x/passport-login/web/confirm/refresh', {
      params: { csrf: newCsrf, refresh_token: newToken }, signal,
    });
    if (confirmed.code !== 0) throw new BiliError(confirmed.message || '确认登录刷新失败，请重新扫码', 'AUTH_REQUIRED');
    this.refreshToken = newToken;
    this.acTimeValue = timestamp;
    return this.snapshot();
  }

  async userCard(mid, signal) {
    const data = await this.api('https://api.bilibili.com/x/web-interface/card', { params: { mid }, signal });
    const card = data?.card ?? {};
    return { mid: Number(card.mid ?? mid), uname: card.name ?? String(mid), face: card.face ?? '', fans: card.fans ?? 0 };
  }

  /**
   * Search Bilibili creators by username or a nickname keyword. The HTML
   * highlight tags around matched names are stripped before returning results.
   */
  async searchUsers(keyword, page = 1, pageSize = 10, signal) {
    const query = String(keyword ?? '').trim();
    if (!query) throw new BiliError('请输入要搜索的 B 站用户名', 'BAD_KEYWORD');
    const safePage = Math.max(1, Math.floor(Number(page) || 1));
    const safeSize = Math.min(20, Math.max(1, Math.floor(Number(pageSize) || 10)));
    let data;
    try {
      data = await this.api('https://api.bilibili.com/x/web-interface/wbi/search/type', {
        wbi: true,
        params: { search_type: 'bili_user', keyword: query, page: safePage, page_size: safeSize },
        signal,
      });
    } catch (error) {
      if (error instanceof BiliError && (error.details?.status === 412 || error.code === 'BILI_-412')) {
        throw new BiliError('B 站用户搜索被暂时限流，请稍后再试', 'BILI_SEARCH_BLOCKED');
      }
      throw error;
    }
    const rows = Array.isArray(data?.result) ? data.result : [];
    const seenMids = new Set();
    const items = rows.map((item) => {
      const mid = Number(item?.mid);
      const uname = cleanText(item?.uname ?? '');
      if (!Number.isInteger(mid) || mid <= 0 || !uname) return null;
      return {
        mid,
        uname,
        face: absoluteBiliUrl(item?.upic ?? item?.face ?? ''),
        fans: Math.max(0, Number(item?.fans ?? 0) || 0),
        videos: Math.max(0, Number(item?.videos ?? 0) || 0),
        sign: cleanText(item?.usign ?? ''),
        officialDesc: cleanText(item?.official_verify?.desc ?? ''),
      };
    }).filter(Boolean).filter((item) => {
      // Bilibili's search occasionally repeats a creator across result blocks;
      // keep the first occurrence so the UI never lists or offers the same UID
      // twice (and mid always stays a numeric ID).
      if (seenMids.has(item.mid)) return false;
      seenMids.add(item.mid);
      return true;
    });
    return {
      keyword: query,
      page: safePage,
      pageSize: safeSize,
      total: Math.max(0, Number(data?.numResults ?? items.length) || 0),
      totalPages: Math.max(0, Number(data?.numPages ?? 0) || 0),
      items,
    };
  }

  async uploadsPage(mid, page = 1, pageSize = 30, signal) {
    const data = await this.api('https://api.bilibili.com/x/space/wbi/arc/search', {
      wbi: true, params: { mid: Number(mid), ps: pageSize, pn: page, order: 'pubdate', tid: 0, keyword: '' }, signal,
    });
    return (data?.list?.vlist ?? []).map((item) => ({
      bvid: item.bvid,
      title: cleanText(item.title),
      description: cleanText(item.description),
      cover: item.pic ?? '',
      durationSec: parseLength(item.length),
      pubdate: Number(item.pubdate ?? item.created ?? item.senddate ?? 0),
      tname: item.tname ?? '',
      seasonId: item.season_id ?? null,
    }));
  }

  /**
   * The creator's space feed (Bilibili calls it "dynamic" / 动态). It includes
   * text/image posts, uploads and forwards. The endpoint requires a signed
   * query and a logged-in cookie; plain anonymous requests get anti-bot 412.
   */
  async dynamicsPage(mid, offset = '', signal) {
    const data = await this.api('https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space', {
      wbi: true,
      headers: {
        Referer: `https://space.bilibili.com/${Number(mid)}/dynamic`,
        Origin: 'https://space.bilibili.com',
      },
      params: {
        host_mid: Number(mid),
        offset: String(offset ?? ''),
        timezone_offset: -480,
        features: DYNAMIC_FEATURES,
      },
      signal,
    });
    const rawItems = Array.isArray(data?.items) ? data.items : [];
    return {
      items: rawItems.map((item) => normalizeDynamicItem(item)).filter(Boolean),
      offset: String(data?.offset ?? ''),
      hasMore: Boolean(data?.has_more),
    };
  }

  async collectionPage(mid, seasonId, page = 1, pageSize = 30, signal) {
    const data = await this.api('https://api.bilibili.com/x/polymer/web-space/seasons_archives_list', {
      wbi: true,
      params: { mid: Number(mid), season_id: seasonId, sort_reverse: 'false', page_num: page, page_size: pageSize }, signal,
    });
    return (data?.archives ?? []).map((item) => ({
      bvid: item.bvid, title: cleanText(item.title), description: cleanText(item.desc ?? ''),
      cover: item.pic ?? '', durationSec: parseLength(item.duration),
      pubdate: Number(item.pubdate ?? item.ctime ?? 0), tname: '', seasonId,
    }));
  }

  /**
   * Bilibili's per-creator collection directory. Some livestream replays are
   * kept in a standalone "直播回放" series/season and never show up in the
   * regular upload list, so sync checks this directory as well.
   * Bilibili rejects directory page_size values above 20.
   */
  async collectionDirectory(mid, page = 1, pageSize = 20, signal) {
    const data = await this.api('https://api.bilibili.com/x/polymer/web-space/seasons_series_list', {
      wbi: true,
      params: {
        mid: Number(mid),
        page_num: Math.max(1, Math.trunc(Number(page) || 1)),
        page_size: Math.min(20, Math.max(1, Math.trunc(Number(pageSize) || 20))),
        web_location: '333.999',
      },
      signal,
    });
    const lists = data?.items_lists ?? {};
    const readEntry = (entry, kind) => {
      const meta = entry?.meta ?? {};
      const id = kind === 'season' ? meta.season_id : meta.series_id;
      if (id === undefined || id === null || id === '') return null;
      return {
        kind,
        id: String(id),
        title: cleanText(meta.name ?? meta.title ?? ''),
        description: cleanText(meta.description ?? ''),
        total: Number(meta.total ?? 0) || 0,
      };
    };
    const items = [
      ...(Array.isArray(lists.seasons_list) ? lists.seasons_list : []).map((entry) => readEntry(entry, 'season')),
      ...(Array.isArray(lists.series_list) ? lists.series_list : []).map((entry) => readEntry(entry, 'series')),
    ].filter(Boolean);
    const directoryPage = lists.page ?? {};
    return {
      items,
      page: {
        num: Number(directoryPage.page_num ?? page ?? 1) || 1,
        size: Number(directoryPage.page_size ?? pageSize ?? 20) || 20,
        total: Number(directoryPage.total ?? items.length) || 0,
      },
    };
  }

  /** Uploads in a standalone series/list such as a creator's "直播回放" list. */
  async seriesPage(mid, seriesId, page = 1, pageSize = 30, signal) {
    const data = await this.api('https://api.bilibili.com/x/series/archives', {
      wbi: true,
      params: { mid: Number(mid), series_id: seriesId, pn: page, ps: pageSize, sort: 'desc' },
      signal,
    });
    return (data?.archives ?? []).map((item) => ({
      bvid: item.bvid, title: cleanText(item.title), description: cleanText(item.desc ?? ''),
      cover: item.pic ?? '', durationSec: parseLength(item.duration),
      pubdate: Number(item.pubdate ?? item.ctime ?? 0), tname: '', seriesId,
    }));
  }

  async videoDetail(bvid, signal) {
    const data = await this.api('https://api.bilibili.com/x/web-interface/view', { params: { bvid }, signal });
    return {
      bvid, aid: data.aid, cid: data.cid, title: cleanText(data.title), desc: cleanText(data.desc),
      cover: data.pic ?? '', pubdate: Number(data.pubdate ?? data.ctime ?? 0), durationSec: Number(data.duration ?? 0),
      tname: data.tname ?? '', owner: { mid: Number(data.owner?.mid), name: data.owner?.name ?? '', face: data.owner?.face ?? '' },
    };
  }

  async videoTags(bvid, signal) {
    try {
      const { json } = await this.getJson('https://api.bilibili.com/x/tag/archive/tags', { params: { bvid }, signal });
      if (json.code !== 0) return [];
      return (json.data ?? []).map((tag) => cleanText(tag.tag_name)).filter(Boolean);
    } catch { return []; }
  }

  async subtitleMeta(bvid, cid, signal) {
    const data = await this.api('https://api.bilibili.com/x/player/wbi/v2', { wbi: true, params: { bvid, cid }, signal });
    return data?.subtitle?.subtitles ?? [];
  }

  /** Fetch the JSON body of a Bilibili subtitle URL (no cookies sent cross-origin). */
  async subtitleBody(subtitleUrl, signal) {
    const url = subtitleUrl.startsWith('//') ? `https:${subtitleUrl}` : subtitleUrl;
    const response = await this._request(url, { withCookies: false, signal });
    if (!response.ok) throw new BiliError(`字幕下载失败（HTTP ${response.status}）`, 'SUBTITLE_HTTP');
    const raw = await response.json();
    const lines = (raw?.body ?? []).map((line) => ({ from: Number(line.from ?? 0), to: Number(line.to ?? 0), text: cleanText(line.content) })).filter((line) => line.text);
    return lines;
  }

  /** Public live-room summary for a handful of creator UIDs (no cookies required). */
  async liveStatuses(mids, signal) {
    const ids = [...new Set((Array.isArray(mids) ? mids : []).map((mid) => Number(mid)).filter((mid) => Number.isInteger(mid) && mid > 0))];
    if (!ids.length) return {};
    const url = new URL('https://api.live.bilibili.com/room/v1/Room/get_status_info_by_uids');
    for (const mid of ids) url.searchParams.append('uids[]', String(mid));
    const data = await this.apiRaw(url.toString(), { signal, withCookies: false });
    const result = {};
    for (const mid of ids) {
      const item = data?.[String(mid)] ?? data?.[mid];
      if (!item) continue;
      const roomId = Number(item.room_id) || 0;
      result[String(mid)] = {
        mid,
        uname: cleanText(item.uname ?? ''),
        face: absoluteBiliUrl(item.face ?? ''),
        title: cleanText(item.title ?? ''),
        areaName: cleanText(item.area_v2_name ?? ''),
        roomId,
        liveStatus: Number(item.live_status) || 0,
        liveTime: Number(item.live_time) || 0,
        url: roomId ? `https://live.bilibili.com/${roomId}` : '',
      };
    }
    return result;
  }
}
