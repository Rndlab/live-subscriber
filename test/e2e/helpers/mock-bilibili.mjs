// Hermetic Bilibili API mock for end-to-end tests.
// It replaces globalThis.fetch while a test harness is active and answers only
// the endpoints the Live Subscriber client uses. No real network is touched.

const JSON_TYPE = 'application/json; charset=utf-8';

function jsonResponse(body, { status = 200, setCookies = [] } = {}) {
  const headers = new Headers();
  headers.set('content-type', JSON_TYPE);
  for (const cookie of setCookies) headers.append('set-cookie', cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

export function formatLength(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

let aidCounter = 90000;

/**
 * Build a raw Bilibili dynamic feed item (as returned by feed/space).
 */
export function makeDynamic({ id, mid = 0, authorName, pubdate, text = '', title = '', images = [], type = 'DYNAMIC_TYPE_DRAW', pinned = false, orig = null, face = '' }) {
  const author = { name: authorName ?? `UP${mid}`, face: face || `https://i0.hdslb.com/bfs/face/${mid || 1}.jpg`, pub_ts: pubdate };
  if (pinned) author.is_top = true;
  let major;
  if (type === 'DYNAMIC_TYPE_FORWARD') {
    major = { type: 'MAJOR_TYPE_NONE', none: { tips: '转发动态' } };
  } else if (type === 'DYNAMIC_TYPE_OPUS') {
    major = { type: 'MAJOR_TYPE_OPUS', opus: { title, summary: { text }, pics: images.map((src) => ({ url: src })), jump_url: `//www.bilibili.com/opus/${id}` } };
  } else {
    major = { type: 'MAJOR_TYPE_DRAW', draw: { desc: { text }, items: images.map((src) => ({ src })), jump_url: `//www.bilibili.com/opus/${id}` } };
  }
  const raw = {
    id_str: String(id),
    type,
    modules: {
      module_author: author,
      module_dynamic: { desc: text ? { text } : null, major },
    },
  };
  if (pinned) raw.module_tag = { text: '置顶' };
  if (orig) raw.orig = orig;
  return raw;
}

export class BiliMock {
  constructor({ now = () => Date.now() } = {}) {
    this.now = now;
    this.calls = [];
    this.users = new Map(); // mid -> {mid,name,face,fans,sign,officialDesc}
    this.uploads = new Map(); // mid -> vlist entries
    this.videoMeta = new Map(); // bvid -> detail
    this.dynamics = new Map(); // mid -> raw items
    this.dirs = new Map(); // mid -> {seasons:[meta], series:[meta]}
    this.seasons = new Map(); // id -> {mid, archives:[bvid]}
    this.series = new Map();
    this.subtitleMetas = new Map(); // bvid -> [{lan,lan_doc,subtitle_url}]
    this.subtitleBodies = new Map(); // subtitle_url -> lines
    this.live = new Map(); // mid -> raw info
    this.searchRows = [];
    this.failures = [];
    this.session = null;
    this.expired = false;
    this.refreshMode = 'ok';
    this.refreshCount = 0;
    this.cookieInfoCount = 0;
    this.qrSteps = ['waiting', 'scanned', 'confirmed'];
    this.qrPollCount = 0;
    this.qrExpiredAfter = null; // optional: force 86038 after N polls
    this.qrGenerateCount = 0;
    this.qrUrl = 'https://example.invalid/qr/e2e';
    this.account = { mid: 90001, uname: '测试观众', face: 'https://i0.hdslb.com/bfs/face/90001.jpg' };
    this.subtitleRequestCount = 0;
    this.cookieValue = {
      SESSDATA: 'sessdata-secret-e2e-9f3a',
      bili_jct: 'csrf-secret-e2e-7b2c',
      DedeUserID: '90001',
      refresh_token: 'refresh-token-secret-e2e-4d1e',
      refresh_csrf: 'refresh-csrf-secret-e2e-6a0f',
    };
    this.refreshedCookie = {
      SESSDATA: 'refreshed-sessdata-e2e-a1b2',
      bili_jct: 'refreshed-csrf-e2e-c3d4',
      DedeUserID: '90001',
      refresh_token: 'refreshed-refresh-token-e2e-e5f6',
      refresh_csrf: 'refreshed-refresh-csrf-e2e-0718',
    };
  }

  // ---------- fixture builders ----------

  addUser(spec) {
    const mid = Number(spec.mid);
    const user = {
      mid,
      name: spec.name ?? `UP${mid}`,
      face: spec.face ?? `https://i0.hdslb.com/bfs/face/${mid}.jpg`,
      fans: spec.fans ?? 12000,
      videos: spec.videos ?? 0,
      sign: spec.sign ?? '',
      officialDesc: spec.officialDesc ?? '',
    };
    this.users.set(mid, user);
    this.uploads.set(mid, this.uploads.get(mid) ?? []);
    this.dynamics.set(mid, this.dynamics.get(mid) ?? []);
    if (spec.search !== false) {
      this.searchRows.push({ mid, uname: spec.searchName ?? user.name, fans: user.fans, videos: user.videos, sign: user.sign, officialDesc: user.officialDesc, face: user.face });
    }
    if (spec.directory) this.setDirectory(mid, spec.directory);
    return user;
  }

  registerVideo(mid, u) {
    const owner = this.users.get(Number(mid));
    const duration = Number(u.duration ?? u.durationSec ?? 1860);
    const bvid = u.bvid;
    const meta = {
      aid: u.aid ?? ++aidCounter,
      cid: u.cid ?? 800000 + aidCounter,
      bvid,
      title: u.title,
      description: u.description ?? u.desc ?? '',
      pic: u.pic ?? u.cover ?? `https://i0.hdslb.com/bfs/archive/${bvid}.jpg`,
      duration,
      length: u.length ?? formatLength(duration),
      pubdate: Number(u.pubdate ?? 0),
      tname: u.tname ?? '直播',
      owner: { mid: Number(mid), name: owner?.name ?? `UP${mid}`, face: owner?.face ?? '' },
      tags: u.tags ?? [],
      seasonId: u.seasonId ?? null,
    };
    this.videoMeta.set(bvid, meta);
    return meta;
  }

  addUpload(mid, u) {
    const meta = this.registerVideo(mid, u);
    this.uploads.get(Number(mid)).push({
      bvid: meta.bvid,
      title: meta.title,
      description: meta.description,
      pic: meta.pic,
      length: meta.length,
      pubdate: meta.pubdate,
      tname: meta.tname,
      season_id: meta.seasonId,
    });
    return meta;
  }

  /** A standalone livestream-replay collection ("合集") that does NOT appear in uploads. */
  addReplaySeason(mid, { id, name = '直播回放合集', archives = [], description = '' }) {
    const sid = String(id);
    this.seasons.set(sid, { mid: Number(mid), archives: [] });
    if (!this.dirs.has(Number(mid))) this.dirs.set(Number(mid), { seasons: [], series: [] });
    for (const a of archives) {
      const meta = this.registerVideo(mid, a);
      this.seasons.get(sid).archives.push(meta.bvid);
    }
    this.dirs.get(Number(mid)).seasons.push({ season_id: sid, name, description, total: archives.length });
    return this.seasons.get(sid);
  }

  /** A standalone replay series ("列表"). */
  addReplaySeries(mid, { id, name = '直播回放列表', archives = [], description = '' }) {
    const sid = String(id);
    this.series.set(sid, { mid: Number(mid), archives: [] });
    if (!this.dirs.has(Number(mid))) this.dirs.set(Number(mid), { seasons: [], series: [] });
    for (const a of archives) {
      const meta = this.registerVideo(mid, a);
      this.series.get(sid).archives.push(meta.bvid);
    }
    this.dirs.get(Number(mid)).series.push({ series_id: sid, name, description, total: archives.length });
    return this.series.get(sid);
  }

  setDirectory(mid, { seasons = [], series = [] }) {
    this.dirs.set(Number(mid), {
      seasons: seasons.map((s) => ({ season_id: String(s.id ?? s.season_id), name: s.name ?? '直播回放合集', description: s.description ?? '', total: s.total ?? 0 })),
      series: series.map((s) => ({ series_id: String(s.id ?? s.series_id), name: s.name ?? '直播回放列表', description: s.description ?? '', total: s.total ?? 0 })),
    });
  }

  addDynamic(mid, rawOrSpec) {
    const raw = rawOrSpec?.modules ? rawOrSpec : makeDynamic({ mid, ...rawOrSpec });
    this.dynamics.get(Number(mid)).push(raw);
    return raw;
  }

  /** Provide a Chinese subtitle for a video. `url` defaults to a mock CDN URL. */
  grantSubtitle(bvid, { lines, lan = 'ai-zh', lanDoc, url, extra = [] } = {}) {
    const subtitleUrl = url ?? `//i0.hdslb.com/bfs/subtitle/${bvid}-${lan}.json`;
    const doc = lanDoc ?? (lan === 'ai-zh' ? '中文（自动生成）' : '中文（中国）');
    const list = this.subtitleMetas.get(bvid) ?? [];
    list.push({ lan, lan_doc: doc, subtitle_url: subtitleUrl, ...(extra.length ? {} : {}) });
    // `extra` lets a test provide additional candidate entries verbatim.
    for (const e of extra) list.push(e);
    this.subtitleMetas.set(bvid, list);
    if (lines !== undefined) this.subtitleBodies.set(subtitleUrl, lines);
    return subtitleUrl;
  }

  setSubtitleBody(url, lines) {
    this.subtitleBodies.set(url, lines);
  }

  setLive(mid, { roomId = 700000 + Number(mid), liveStatus = 1, title = '', liveTime = '', uname, face, areaName = '游戏' } = {}) {
    this.live.set(Number(mid), {
      room_id: roomId,
      uname: uname ?? this.users.get(Number(mid))?.name ?? `UP${mid}`,
      face: face ?? this.users.get(Number(mid))?.face ?? '',
      title,
      area_v2_name: areaName,
      live_status: liveStatus,
      live_time: liveTime,
    });
  }

  removeLive(mid) {
    this.live.delete(Number(mid));
  }

  /** Queue a one-shot (or N-shot) failure. `match` is a URL substring or RegExp. */
  fail(match, { status = 200, code = -500, message = '模拟的 B 站接口故障', times = 1 } = {}) {
    this.failures.push({ match, status, code, message, remaining: times });
  }

  failAlways(match, options = {}) {
    this.fail(match, { ...options, times: Infinity });
  }

  clearFailures() {
    this.failures = [];
  }

  // ---------- assertions helpers ----------

  resetCalls() {
    this.calls = [];
  }

  callsMatching(match) {
    return this.calls.filter((c) => (match instanceof RegExp ? match.test(c.url) : c.url.includes(match)));
  }

  count(match) {
    return this.callsMatching(match).length;
  }

  // ---------- routing ----------

  protected() {
    if (!this.session) return jsonResponse({ code: -101, message: '账号未登录' });
    if (this.expired) return jsonResponse({ code: -101, message: '账号未登录' });
    return null;
  }

  handle(urlString, init = {}) {
    const url = new URL(urlString);
    const headers = init.headers instanceof Headers ? init.headers : new Headers(init.headers ?? {});
    const record = {
      method: init.method ?? 'GET',
      url: urlString,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams.entries()),
      cookie: headers.get('cookie') ?? '',
      referer: headers.get('referer') ?? '',
    };
    this.calls.push(record);

    for (const failure of this.failures) {
      if (failure.remaining <= 0) continue;
      const hit = failure.match instanceof RegExp ? failure.match.test(urlString) : urlString.includes(failure.match);
      if (!hit) continue;
      failure.remaining -= 1;
      return jsonResponse({ code: failure.code, message: failure.message }, { status: failure.status });
    }

    switch (url.pathname) {
      case '/x/web-interface/nav': return this.nav();
      case '/x/web-interface/wbi/search/type': return this.search(url);
      case '/x/web-interface/card': return this.card(url);
      case '/x/space/wbi/arc/search': return this.arcSearch(url);
      case '/x/polymer/web-dynamic/v1/feed/space': return this.dynamicFeed(url);
      case '/x/polymer/web-space/seasons_series_list': return this.directory(url);
      case '/x/polymer/web-space/seasons_archives_list': return this.seasonArchives(url);
      case '/x/series/archives': return this.seriesArchives(url);
      case '/x/web-interface/view': return this.view(url);
      case '/x/tag/archive/tags': return this.tags(url);
      case '/x/player/wbi/v2': return this.player(url);
      case '/x/passport-login/web/qrcode/generate': return this.qrGenerate();
      case '/x/passport-login/web/qrcode/poll': return this.qrPoll(url);
      case '/x/passport-login/web/cookie/info': return this.cookieInfo();
      case '/x/passport-login/web/cookie/refresh': return this.cookieRefresh(url, init);
      case '/x/passport-login/web/confirm/refresh': return this.confirmRefresh();
      default:
        if (url.hostname === 'api.live.bilibili.com' && url.pathname === '/room/v1/Room/get_status_info_by_uids') return this.liveStatus(url);
        if (url.hostname === 'i0.hdslb.com' && url.pathname.startsWith('/bfs/subtitle/')) return this.subtitleBody(url);
        return jsonResponse({ code: -404, message: `e2e mock: 未模拟的接口 ${url.pathname}` }, { status: 404 });
    }
  }

  nav() {
    const loggedIn = Boolean(this.session);
    return jsonResponse({
      code: 0,
      data: {
        isLogin: loggedIn,
        ...(loggedIn ? { mid: this.session.mid, uname: this.session.uname, face: this.session.face } : {}),
        wbi_img: { img_url: 'https://i0.hdslb.com/bfs/wbi/7cd084941338484aae1ad9425b84077c.png', sub_url: 'https://i0.hdslb.com/bfs/wbi/4932caff0ff746eab6f01bf08b70ac45.png' },
      },
    });
  }

  search(url) {
    const blocked = this.protected();
    if (blocked) return blocked;
    const keyword = url.searchParams.get('keyword') ?? '';
    const page = Number(url.searchParams.get('page') ?? 1);
    const pageSize = Number(url.searchParams.get('page_size') ?? 10);
    // B 站用户搜索按关键词做不区分大小写的包含匹配；测试 mock 对齐该行为。
    const needle = keyword.toLowerCase();
    const rows = this.searchRows.filter((row) => row.uname.toLowerCase().includes(needle));
    const pageRows = rows.slice((page - 1) * pageSize, page * pageSize);
    return jsonResponse({
      code: 0,
      data: {
        result: pageRows.map((r) => ({ mid: r.mid, uname: r.uname, upic: r.face, fans: r.fans, videos: r.videos, usign: r.sign, official_verify: { desc: r.officialDesc } })),
        numResults: rows.length,
        numPages: Math.ceil(rows.length / pageSize),
      },
    });
  }

  card(url) {
    const mid = Number(url.searchParams.get('mid'));
    const user = this.users.get(mid);
    if (!user) return jsonResponse({ code: -404, message: '用户不存在' });
    return jsonResponse({ code: 0, data: { card: { mid, name: user.name, face: user.face, fans: user.fans } } });
  }

  arcSearch(url) {
    const blocked = this.protected();
    if (blocked) return blocked;
    const mid = Number(url.searchParams.get('mid'));
    const page = Number(url.searchParams.get('pn') ?? 1);
    const pageSize = Number(url.searchParams.get('ps') ?? 30);
    const all = this.uploads.get(mid) ?? [];
    const vlist = all.slice((page - 1) * pageSize, page * pageSize);
    return jsonResponse({ code: 0, data: { list: { vlist } } });
  }

  dynamicFeed(url) {
    const blocked = this.protected();
    if (blocked) return blocked;
    const mid = Number(url.searchParams.get('host_mid'));
    const items = this.dynamics.get(mid) ?? [];
    return jsonResponse({ code: 0, data: { items, offset: '', has_more: false } });
  }

  directory(url) {
    const blocked = this.protected();
    if (blocked) return blocked;
    const mid = Number(url.searchParams.get('mid'));
    const dir = this.dirs.get(mid) ?? { seasons: [], series: [] };
    const page = Number(url.searchParams.get('page_num') ?? 1);
    return jsonResponse({
      code: 0,
      data: {
        items_lists: {
          seasons_list: dir.seasons.map((s) => ({ meta: s })),
          series_list: dir.series.map((s) => ({ meta: s })),
          page: { page_num: page, page_size: 20, total: dir.seasons.length + dir.series.length },
        },
      },
    });
  }

  seasonArchives(url) {
    const blocked = this.protected();
    if (blocked) return blocked;
    const sid = String(url.searchParams.get('season_id'));
    const season = this.seasons.get(sid);
    if (!season) return jsonResponse({ code: 0, data: { archives: [] } });
    const archives = season.archives.map((bvid) => {
      const v = this.videoMeta.get(bvid);
      return { bvid: v.bvid, title: v.title, desc: v.description, pic: v.pic, duration: v.duration, pubdate: v.pubdate, ctime: v.pubdate };
    });
    return jsonResponse({ code: 0, data: { archives } });
  }

  seriesArchives(url) {
    const blocked = this.protected();
    if (blocked) return blocked;
    const sid = String(url.searchParams.get('series_id'));
    const series = this.series.get(sid);
    if (!series) return jsonResponse({ code: 0, data: { archives: [] } });
    const archives = series.archives.map((bvid) => {
      const v = this.videoMeta.get(bvid);
      return { bvid: v.bvid, title: v.title, desc: v.description, pic: v.pic, duration: v.duration, pubdate: v.pubdate, ctime: v.pubdate };
    });
    return jsonResponse({ code: 0, data: { archives } });
  }

  view(url) {
    const bvid = url.searchParams.get('bvid');
    const v = this.videoMeta.get(bvid);
    if (!v) return jsonResponse({ code: -404, message: '稿件不存在' });
    return jsonResponse({
      code: 0,
      data: { aid: v.aid, cid: v.cid, title: v.title, desc: v.description, pic: v.pic, pubdate: v.pubdate, duration: v.duration, tname: v.tname, owner: v.owner },
    });
  }

  tags(url) {
    const bvid = url.searchParams.get('bvid');
    const v = this.videoMeta.get(bvid);
    return jsonResponse({ code: 0, data: (v?.tags ?? []).map((tag_name) => ({ tag_name })) });
  }

  player(url) {
    this.subtitleRequestCount += 1;
    const bvid = url.searchParams.get('bvid');
    const subtitles = this.subtitleMetas.get(bvid) ?? [];
    return jsonResponse({ code: 0, data: { subtitle: { subtitles } } });
  }

  subtitleBody(url) {
    this.subtitleRequestCount += 1;
    const key = `//${url.host}${url.pathname}`;
    const lines = this.subtitleBodies.get(key) ?? this.subtitleBodies.get(url.href);
    if (lines === undefined) return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain' } });
    if (lines === 'http500') return new Response('server error', { status: 500, headers: { 'content-type': 'text/plain' } });
    return jsonResponse({ body: lines });
  }

  liveStatus(url) {
    const mids = url.searchParams.getAll('uids[]').map(Number);
    const data = {};
    for (const mid of mids) {
      const info = this.live.get(mid);
      if (info) data[String(mid)] = info;
    }
    return jsonResponse({ code: 0, data });
  }

  qrGenerate() {
    this.qrGenerateCount += 1;
    this.qrPollCount = 0;
    return jsonResponse({ code: 0, data: { url: this.qrUrl, qrcode_key: 'qrkey-e2e-0001' } });
  }

  qrPoll() {
    this.qrPollCount += 1;
    if (this.qrExpiredAfter !== null && this.qrPollCount > this.qrExpiredAfter) {
      return jsonResponse({ code: 0, data: { code: 86038, message: '二维码已失效', url: '' } });
    }
    const step = this.qrSteps[Math.min(this.qrPollCount - 1, this.qrSteps.length - 1)];
    if (step === 'expired') return jsonResponse({ code: 0, data: { code: 86038, message: '二维码已失效', url: '' } });
    if (step === 'waiting') return jsonResponse({ code: 0, data: { code: 86101, message: '未扫码', url: '' } });
    if (step === 'scanned') return jsonResponse({ code: 0, data: { code: 86090, message: '二维码已扫码未确认', url: '' } });
    // confirmed: establish the mock session and issue cookies
    const acc = this.account;
    this.session = { mid: acc.mid, uname: acc.uname, face: acc.face };
    this.expired = false;
    const c = this.cookieValue;
    const setCookies = [
      `SESSDATA=${c.SESSDATA}; Path=/; Domain=.bilibili.com; HttpOnly; Secure`,
      `bili_jct=${c.bili_jct}; Path=/; Domain=.bilibili.com`,
      `DedeUserID=${c.DedeUserID}; Path=/; Domain=.bilibili.com`,
      `refresh_token=${c.refresh_token}; Path=/; Domain=.bilibili.com; HttpOnly; Secure`,
      `refresh_csrf=${c.refresh_csrf}; Path=/; Domain=.bilibili.com; HttpOnly; Secure`,
    ];
    return jsonResponse({ code: 0, data: { code: 0, message: '', refresh_token: c.refresh_token, url: '' } }, { setCookies });
  }

  cookieInfo() {
    this.cookieInfoCount += 1;
    if (this.refreshMode === 'info-fail') return jsonResponse({ code: -1, message: 'cookie info failed' });
    return jsonResponse({ code: 0, data: { refresh: true, timestamp: 1790000000 } });
  }

  cookieRefresh() {
    this.refreshCount += 1;
    if (this.refreshMode !== 'ok') return jsonResponse({ code: -1, message: 'refresh failed: 模拟刷新登录失败' });
    const c = this.refreshedCookie;
    this.expired = false;
    const setCookies = [
      `SESSDATA=${c.SESSDATA}; Path=/; Domain=.bilibili.com; HttpOnly; Secure`,
      `bili_jct=${c.bili_jct}; Path=/; Domain=.bilibili.com`,
      `DedeUserID=${c.DedeUserID}; Path=/; Domain=.bilibili.com`,
      `refresh_token=${c.refresh_token}; Path=/; Domain=.bilibili.com; HttpOnly; Secure`,
      `refresh_csrf=${c.refresh_csrf}; Path=/; Domain=.bilibili.com; HttpOnly; Secure`,
    ];
    return jsonResponse({ code: 0, data: { refresh_token: c.refresh_token } }, { setCookies });
  }

  confirmRefresh() {
    return jsonResponse({ code: 0, data: {} });
  }
}

/** Start a mock fetch router for the given BiliMock; returns a restore function. */
export function installBiliMock(mock) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    return mock.handle(url, init);
  };
  return () => { globalThis.fetch = realFetch; };
}
