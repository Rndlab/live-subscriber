/** Live Subscriber domain service: Bilibili login/subscriptions, subtitles and daily reports. */
import os from 'node:os';
import path from 'node:path';
import QRCode from 'qrcode';
import { BiliClient, BiliError } from './bilibili.js';
import { JsonStore, emptyState, normalizeState } from './store.js';

export const CREDENTIAL_KEY = 'live-subscriber/bilibili';
export const DEFAULT_KEYWORDS = ['直播回放', '录播', '直播录像', '直播实录', '字幕版', '全程回放'];
const DAY = 86400;
const SHANGHAI_OFFSET = 8 * 3600;
const REPLAY_DIRECTORY_PAGE_SIZE = 20;
const MAX_REPLAY_DIRECTORY_PAGES = 10;
const REPLAY_HINT = /(?:直播回放|直播录像|直播实录|直播录播|录播|全程回放|回放)/;
const REPLAY_EXCLUDE = /(?:切片|歌切|切条|混剪|剪辑|高光|集锦|精选|精华|精彩|二创|预告|花絮)/;
const REPLAY_STRONG_TITLE = /(?:直播回放|直播录像|直播实录|录播|全程回放)/;

export function shanghaiDate(seconds) {
  return new Date((Number(seconds) + SHANGHAI_OFFSET) * 1000).toISOString().slice(0, 10);
}

export function yesterdayShanghai(nowMs = Date.now()) {
  return new Date(nowMs + SHANGHAI_OFFSET * 1000 - DAY * 1000).toISOString().slice(0, 10);
}

export function todayShanghai(nowMs = Date.now()) {
  return new Date(nowMs + SHANGHAI_OFFSET * 1000).toISOString().slice(0, 10);
}

export function normalizeReportDate(input, nowMs = Date.now()) {
  const date = input ? String(input) : yesterdayShanghai(nowMs);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new BiliError('日期格式应为 YYYY-MM-DD', 'BAD_DATE');
  const parsed = Date.parse(`${date}T00:00:00+08:00`);
  if (!Number.isFinite(parsed) || shanghaiDate(parsed / 1000) !== date) throw new BiliError('这是一个无效日期', 'BAD_DATE');
  if (date > todayShanghai(nowMs)) throw new BiliError('只能生成今天或更早的日报，不能选择未来日期', 'BAD_DATE');
  return date;
}

function parseKeywords(value, fallback = []) {
  let list = value;
  if (typeof value === 'string') list = value.split(/[\n,，、;；]+/);
  if (!Array.isArray(list)) list = fallback;
  return [...new Set(list.map((item) => String(item).trim()).filter(Boolean).map((item) => item.slice(0, 30)))].slice(0, 30);
}

/** Normalize the per-subscription upload filter. */
export function normalizeFilters(input = {}, previous = null) {
  const mode = ['keywords', 'all', 'collection'].includes(input.mode) ? input.mode : (previous?.mode ?? 'keywords');
  if (mode === 'all') return { mode, keywords: [], seasonId: null };
  if (mode === 'keywords') {
    const hasKeywords = input.keywords !== undefined;
    const keywords = parseKeywords(hasKeywords ? input.keywords : previous?.keywords, DEFAULT_KEYWORDS);
    return { mode, keywords: keywords.length ? keywords : DEFAULT_KEYWORDS, seasonId: null };
  }
  const seasonId = input.seasonId ?? previous?.seasonId ?? null;
  if (seasonId === null || seasonId === '' || !/^\d+$/.test(String(seasonId))) {
    throw new BiliError('合集订阅需要填写数字合集 ID', 'BAD_FILTER');
  }
  return { mode, keywords: [], seasonId: String(seasonId) };
}

/**
 * Bilibili creators often keep livestream replays outside the visible upload
 * list, in a "直播回放" / "录播" season (合集) or series (列表). Only scan
 * entries whose own title/description clearly describes replays; clips and
 * highlight compilations are intentionally left alone.
 */
export function isReplayCollection(entry) {
  const title = String(entry?.title ?? '').toLowerCase();
  const description = String(entry?.description ?? '').toLowerCase();
  const text = `${title} ${description}`;
  if (!REPLAY_HINT.test(text)) return false;
  if (REPLAY_EXCLUDE.test(title)) return false;
  if (REPLAY_EXCLUDE.test(description) && !REPLAY_STRONG_TITLE.test(title)) return false;
  return true;
}

function formatClock(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (value) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${pad(minutes)}:${pad(secs)}`;
}

/** Include each subtitle line's start time so highlights can cite reliable timestamps. */
export function transcriptForModel(lines, maxChars = 16000) {
  const text = lines.map((line) => `[${formatClock(line.from)}] ${line.text}`).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (text.length <= maxChars) return text;
  const head = Math.max(1000, maxChars - 4500);
  return `${text.slice(0, head)}\n\n[中间内容因篇幅省略]\n\n${text.slice(-4000)}`;
}

function parseModelJson(raw) {
  let text = String(raw ?? '').trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new BiliError('默认模型没有返回 JSON 格式的摘要', 'MODEL_BAD_OUTPUT');
  try { return JSON.parse(text.slice(start, end + 1)); }
  catch { throw new BiliError('默认模型返回的摘要不是有效的 JSON', 'MODEL_BAD_OUTPUT'); }
}

export function parseSummaryOutput(raw) {
  const data = parseModelJson(raw);
  const summary = String(data.summary ?? '').trim();
  if (!summary) throw new BiliError('默认模型返回的摘要为空', 'MODEL_BAD_OUTPUT');
  const points = (Array.isArray(data.points) ? data.points : [])
    .map((item) => String(item).trim()).filter(Boolean).slice(0, 5);
  const highlights = (Array.isArray(data.highlights) ? data.highlights : [])
    .map((item) => ({ time: String(item?.time ?? '').trim(), note: String(item?.note ?? '').trim() }))
    .filter((item) => /^\d{1,2}:\d{2}(?::\d{2})?$/.test(item.time) && item.note).slice(0, 3);
  return { summary, points, highlights };
}

function subtitleRank(item) {
  const lan = String(item?.lan ?? '').toLowerCase();
  const doc = String(item?.lan_doc ?? '').toLowerCase();
  if (lan === 'ai-zh' || lan.startsWith('ai-zh')) return 0;
  if (lan === 'zh-cn' || lan === 'zh-hans') return 1;
  if (lan === 'zh-hant' || lan === 'zh-hk' || lan === 'zh-tw') return 2;
  if (lan.startsWith('zh') || lan.includes('zh-') || doc.includes('中文')) return 3;
  return 99;
}

function isChineseSubtitle(item) {
  return subtitleRank(item) < 99;
}

function toErrorPayload(error) {
  const code = typeof error?.code === 'string' && error.code ? error.code : 'INTERNAL';
  const message = error instanceof BiliError || (error?.name === 'BiliError') ? error.message : (error?.message || '操作失败');
  const details = error?.details && typeof error.details === 'object' && !Array.isArray(error.details) ? error.details : {};
  return { code, message: String(message).slice(0, 500), details };
}

export class LiveSubscriberService {
  constructor(ctx, options = {}) {
    this.ctx = ctx;
    this.logger = options.logger;
    this.biliOptions = options.biliOptions ?? {};
    this.now = options.now ?? (() => Date.now());
    this.home = options.dataDir
      ?? path.join(process.env.LIVE_SUBSCRIBER_HOME || path.join(process.env.DSH_HOME || path.join(os.homedir(), '.dsh'), 'live-subscriber'));
    this.store = new JsonStore(path.join(this.home, 'data.json'));
    this.state = options.initialState ? normalizeState(options.initialState) : emptyState();
    this._loaded = Boolean(options.initialState);
    this.loginSessions = new Map();
    this.tail = Promise.resolve();
  }

  async _ensureState() {
    if (this._loaded) return;
    this.state = await this.store.load();
    this._loaded = true;
  }

  _save() {
    return this.store.save(this.state);
  }

  _enqueue(task) {
    const run = this.tail.catch(() => {}).then(async () => {
      await this._ensureState();
      return task();
    });
    this.tail = run.catch(() => {});
    return run;
  }

  _newClient(credential = {}) {
    return new BiliClient(credential, this.biliOptions);
  }

  async _readGrant() {
    const record = await this.ctx.credentials.readRecord(CREDENTIAL_KEY);
    return record?.kind === 'grant' && record.payload && typeof record.payload === 'object' ? record.payload : undefined;
  }

  async _writeGrant(client) {
    // Defensive JSON round-trip: the credential store only accepts values JSON
    // can represent, and omits optional fields that are currently unavailable.
    const payload = JSON.parse(JSON.stringify(client.snapshot()));
    await this.ctx.credentials.modifyRecord(CREDENTIAL_KEY, async () => ({ kind: 'grant', payload }));
  }

  async _markNeedsRelogin() {
    if (this.state.account && !this.state.account.needsRelogin) {
      this.state.account.needsRelogin = true;
      try { await this._save(); } catch { /* the next operation will report the real error */ }
    }
  }

  /** Run with Bilibili credentials, transparently refreshing the cookie once when Bilibili asks. */
  async _withAuth(fn) {
    const grant = await this._readGrant();
    if (!grant?.cookies?.SESSDATA) throw new BiliError('请先在 Live Subscriber 中扫码登录 B 站', 'AUTH_REQUIRED');
    const client = this._newClient(grant);
    try {
      return await fn(client);
    } catch (error) {
      if (!(error instanceof BiliError) || error.code !== 'AUTH_REQUIRED') throw error;
      try {
        await client.refreshCookie();
        await this._writeGrant(client);
      } catch {
        await this._markNeedsRelogin();
        throw new BiliError('B 站登录已失效，请重新扫码登录', 'AUTH_REQUIRED');
      }
      try {
        return await fn(client);
      } catch (retryError) {
        if (retryError instanceof BiliError && retryError.code === 'AUTH_REQUIRED') await this._markNeedsRelogin();
        throw retryError;
      }
    }
  }

  _currentSelection() {
    try {
      const model = this.ctx.agentDefaultModel;
      const value = typeof model?.currentSelection === 'function' ? model.currentSelection() : undefined;
      if (value?.provider && value?.model) {
        return { provider: value.provider, model: value.model, ...(value.reasoningEffort ? { reasoningEffort: value.reasoningEffort } : {}) };
      }
    } catch { /* treated as no default model */ }
    return null;
  }

  async getStatus() {
    await this._ensureState();
    let hasCredential = false;
    try { hasCredential = Boolean((await this._readGrant())?.cookies?.SESSDATA); } catch { /* status remains usable */ }
    const reports = Object.values(this.state.reports)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map((report) => ({ date: report.date, generatedAt: report.generatedAt, newVideos: report.overview?.newVideos ?? 0, streamers: report.overview?.streamers ?? 0, ok: (report.items ?? []).filter((item) => item.summaryStatus === 'ok').length }));
    return {
      account: this.state.account ? { ...this.state.account, hasCredential } : null,
      hasCredential,
      subscriptions: this.state.subscriptions,
      reports,
      yesterday: yesterdayShanghai(this.now()),
      today: todayShanghai(this.now()),
      defaultModel: this._currentSelection(),
    };
  }

  async loginStart() {
    await this._ensureState();
    const now = Date.now();
    for (const [key, session] of this.loginSessions) if (now - session.createdAt > 10 * 60 * 1000) this.loginSessions.delete(key);
    const client = this._newClient();
    const data = await client.qrGenerate();
    const image = await QRCode.toDataURL(data.url, { width: 220, margin: 1, errorCorrectionLevel: 'M' });
    this.loginSessions.set(data.qrcode_key, { client, createdAt: now });
    return { qrcodeKey: data.qrcode_key, url: data.url, image };
  }

  async loginPoll(input = {}) {
    await this._ensureState();
    const key = String(input.qrcodeKey ?? '');
    const session = this.loginSessions.get(key);
    if (!session) throw new BiliError('二维码已失效，请重新获取', 'QR_EXPIRED');
    const json = await session.client.qrPoll(key);
    const data = json?.data ?? {};
    const code = Number(data.code);
    if (code === 0) {
      const nav = await session.client.nav().catch(() => ({}));
      const account = { mid: Number(nav.mid ?? 0), uname: nav.uname ?? '', face: nav.face ?? '', needsRelogin: false, updatedAt: Date.now() };
      session.client.snapshot();
      await this._writeGrant(session.client);
      this.state.account = account;
      await this._save();
      this.loginSessions.delete(key);
      return { status: 'confirmed', message: '登录成功', account };
    }
    if (code === 86101) return { status: 'waiting', message: '等待扫码' };
    if (code === 86090) return { status: 'scanned', message: '已扫码，请在手机上确认' };
    if (code === 86038) {
      this.loginSessions.delete(key);
      return { status: 'expired', message: '二维码已过期，请刷新' };
    }
    return { status: 'error', message: data.message || json?.message || '扫码登录失败' };
  }

  async logout() {
    return this._enqueue(async () => {
      await this.ctx.credentials.deleteRecord(CREDENTIAL_KEY);
      this.state.account = null;
      this.loginSessions.clear();
      await this._save();
      return { ok: true };
    });
  }

  async addSubscription(input = {}) {
    return this._enqueue(async () => {
      const mid = Number(input.mid);
      if (!Number.isInteger(mid) || mid <= 0) throw new BiliError('请输入有效的 B 站 UID', 'BAD_UID');
      if (this.state.subscriptions.some((sub) => Number(sub.mid) === mid)) throw new BiliError('已经订阅过这个 UP 主', 'ALREADY_SUBSCRIBED');
      const filters = normalizeFilters(input);
      const card = await this._withAuth((client) => client.userCard(mid));
      const subscription = {
        mid, name: card.uname, face: card.face, filters,
        baselineAt: Math.floor(this.now() / 1000), createdAt: Date.now(), lastSyncAt: null, lastError: null,
      };
      this.state.subscriptions.push(subscription);
      await this._save();
      return subscription;
    });
  }

  async updateSubscription(input = {}) {
    return this._enqueue(async () => {
      const mid = Number(input.mid);
      const subscription = this.state.subscriptions.find((sub) => Number(sub.mid) === mid);
      if (!subscription) throw new BiliError('找不到这个订阅', 'NOT_FOUND');
      subscription.filters = normalizeFilters({ ...input, keywords: input.keywords !== undefined ? input.keywords : subscription.filters.keywords, seasonId: input.seasonId !== undefined ? input.seasonId : subscription.filters.seasonId }, subscription.filters);
      await this._save();
      return subscription;
    });
  }

  async removeSubscription(input = {}) {
    return this._enqueue(async () => {
      const mid = Number(input.mid);
      this.state.subscriptions = this.state.subscriptions.filter((sub) => Number(sub.mid) !== mid);
      await this._save();
      return { ok: true };
    });
  }

  async _keywordMatch(subscription, item, client, signal) {
    const keywords = (subscription.filters.keywords ?? []).map((word) => word.toLowerCase());
    if (!keywords.length) return false;
    const basic = [item.title, item.description, item.tname].filter(Boolean).join(' ').toLowerCase();
    if (keywords.some((word) => basic.includes(word))) return true;
    try {
      const [detail, tags] = await Promise.all([client.videoDetail(item.bvid, signal), client.videoTags(item.bvid, signal)]);
      item.aid = detail.aid;
      item.cid = detail.cid;
      item.description = detail.desc || item.description || '';
      item.tname = detail.tname || item.tname || '';
      item.cover = item.cover || detail.cover || '';
      item.durationSec = item.durationSec || detail.durationSec || 0;
      item.pubdate = item.pubdate || detail.pubdate || 0;
      const haystack = [item.title, item.description, item.tname, tags.join(' ')].join(' ').toLowerCase();
      return keywords.some((word) => haystack.includes(word));
    } catch (error) {
      if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
      return false;
    }
  }

  async _discoverReplayCollections(client, mid, signal, warnings) {
    if (typeof client.collectionDirectory !== 'function') return [];
    const entries = [];
    const seen = new Set();
    let fetched = 0;
    let total = null;
    let stopped = false;
    for (let page = 1; page <= MAX_REPLAY_DIRECTORY_PAGES; page++) {
      signal?.throwIfAborted?.();
      let result;
      try {
        result = await client.collectionDirectory(mid, page, REPLAY_DIRECTORY_PAGE_SIZE, signal);
      } catch (error) {
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
        warnings.push(`读取回放合集目录失败：${String(error?.message || error).slice(0, 120)}`);
        return entries;
      }
      const items = Array.isArray(result?.items) ? result.items : [];
      if (total === null) total = Math.max(0, Number(result?.page?.total) || 0);
      if (!items.length) { stopped = true; break; }
      fetched += items.length;
      for (const entry of items) {
        const kind = entry?.kind === 'season' ? 'season' : 'series';
        const id = String(entry?.id ?? '');
        if (!id) continue;
        const key = `${kind}:${id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        if (!isReplayCollection(entry)) continue;
        entries.push({ kind, id, title: String(entry.title || `回放${kind === 'season' ? '合集' : '列表'} ${id}`).slice(0, 120) });
      }
      if (items.length < REPLAY_DIRECTORY_PAGE_SIZE || (total > 0 && fetched >= total)) { stopped = true; break; }
    }
    if (!stopped && total !== null && total > fetched) warnings.push(`回放合集目录超过 ${MAX_REPLAY_DIRECTORY_PAGES} 页，本次只检查了前 ${fetched} 个条目`);
    return entries;
  }

  async _syncOne(subscription, { mode = 'new', days = 3, signal } = {}) {
    const nowSec = Math.floor(this.now() / 1000);
    const dayCount = Math.min(30, Math.max(1, Math.trunc(Number(days) || 3)));
    const threshold = mode === 'backfill' ? nowSec - dayCount * DAY : Number(subscription.baselineAt ?? Math.floor((subscription.createdAt ?? this.now()) / 1000));
    try {
      const result = await this._withAuth(async (client) => {
        let checked = 0, added = 0, skipped = 0, duplicates = 0, pages = 0;
        const replayCollections = [];
        const warnings = [];
        const filters = subscription.filters ?? {};
        if (filters.mode === 'collection' && !filters.seasonId) throw new BiliError('合集订阅需要填写数字合集 ID', 'BAD_FILTER');
        const pageSize = 30;
        const maxPages = mode === 'backfill' ? 10 : 5;
        const addPage = async (list, replayCollection = null) => {
          let oldest = Infinity;
          for (const item of list) {
            if (!item.bvid) continue;
            const published = Number(item.pubdate) || 0;
            if (published > 0) oldest = Math.min(oldest, published);
            checked++;
            if (published > nowSec + 3600) continue;
            if (this.state.videos[item.bvid]) { duplicates++; continue; }
            if (published > 0 && published <= threshold) { skipped++; continue; }
            let matched = true;
            // Items found in a dedicated replay collection/list are already
            // identified by that collection; don't require title keywords.
            if (filters.mode === 'keywords' && !replayCollection) matched = await this._keywordMatch(subscription, item, client, signal);
            if (!matched) { skipped++; continue; }
            this.state.videos[item.bvid] = {
              ...item, ownerMid: subscription.mid, ownerName: subscription.name,
              url: `https://www.bilibili.com/video/${item.bvid}`, discoveredAt: Date.now(), subtitle: { status: 'pending' }, summary: null,
              ...(replayCollection ? { replayCollection: { ...replayCollection } } : {}),
            };
            added++;
          }
          return oldest;
        };
        if (filters.mode === 'collection') {
          for (let page = 1; page <= maxPages; page++) {
            signal?.throwIfAborted?.();
            const list = await client.collectionPage(subscription.mid, filters.seasonId, page, pageSize, signal);
            pages++;
            if (!list.length) break;
            const oldest = await addPage(list);
            if (oldest <= threshold || list.length < pageSize) break;
          }
        } else {
          for (let page = 1; page <= maxPages; page++) {
            signal?.throwIfAborted?.();
            const list = await client.uploadsPage(subscription.mid, page, pageSize, signal);
            pages++;
            if (!list.length) break;
            const oldest = await addPage(list);
            if (oldest <= threshold || list.length < pageSize) break;
          }
          const entries = await this._discoverReplayCollections(client, subscription.mid, signal, warnings);
          for (const entry of entries) {
            const before = { checked, added, skipped, duplicates, pages };
            const summary = { ...entry, checked: 0, added: 0, skipped: 0, duplicates: 0, pages: 0 };
            try {
              for (let page = 1; page <= maxPages; page++) {
                signal?.throwIfAborted?.();
                const list = entry.kind === 'season'
                  ? await client.collectionPage(subscription.mid, entry.id, page, pageSize, signal)
                  : await client.seriesPage(subscription.mid, entry.id, page, pageSize, signal);
                pages++;
                summary.pages++;
                if (!list.length) break;
                const oldest = await addPage(list, entry);
                if (oldest <= threshold || list.length < pageSize) break;
              }
            } catch (error) {
              if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
              summary.error = String(error?.message || '同步失败').slice(0, 200);
              warnings.push(`回放合集「${entry.title}」同步失败：${summary.error}`);
            }
            summary.checked = checked - before.checked;
            summary.added = added - before.added;
            summary.skipped = skipped - before.skipped;
            summary.duplicates = duplicates - before.duplicates;
            summary.pages = pages - before.pages;
            replayCollections.push(summary);
          }
        }
        return { checked, added, skipped, duplicates, pages, replayCollections, warnings };
      });
      subscription.lastSyncAt = Date.now();
      subscription.lastError = null;
      await this._save();
      return result;
    } catch (error) {
      subscription.lastError = String(error?.message || '同步失败').slice(0, 240);
      await this._save().catch(() => {});
      throw error;
    }
  }

  async _syncInternal({ mid, mode = 'new', days = 3, signal } = {}) {
    if (!['new', 'backfill'].includes(mode)) throw new BiliError('不支持的同步方式', 'BAD_MODE');
    const targets = mid ? this.state.subscriptions.filter((sub) => Number(sub.mid) === Number(mid)) : [...this.state.subscriptions];
    if (mid && !targets.length) throw new BiliError('找不到这个订阅', 'NOT_FOUND');
    const results = [];
    let added = 0, checked = 0;
    for (const subscription of targets) {
      try {
        const result = await this._syncOne(subscription, { mode, days, signal });
        added += result.added; checked += result.checked;
        results.push({ mid: subscription.mid, ok: true, ...result });
      } catch (error) {
        results.push({ mid: subscription.mid, ok: false, ...toErrorPayload(error) });
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
      }
    }
    return { mode, days: Math.min(30, Math.max(1, Math.trunc(Number(days) || 3))), added, checked, results };
  }

  /**
   * A backfill's newly collected videos belong to their publication day, which
   * may be today. Build or refresh those reports automatically after the
   * sync, even if a previous backfill had already saved the same videos.
   */
  async _buildBackfillReports(result, signal) {
    const nowMs = this.now();
    const nowSec = Math.floor(nowMs / 1000);
    const threshold = nowSec - result.days * DAY;
    const today = todayShanghai(nowMs);
    const targetMids = new Set(result.results.filter((item) => item.ok).map((item) => Number(item.mid)));
    const dates = [...new Set(Object.values(this.state.videos)
      .filter((video) => targetMids.has(Number(video.ownerMid)) && video.pubdate > threshold && video.pubdate <= nowSec + 3600 && shanghaiDate(video.pubdate) <= today)
      .map((video) => shanghaiDate(video.pubdate)))]
      .sort();
    const reports = [];
    for (const date of dates) {
      signal?.throwIfAborted?.();
      try {
        const report = await this._buildReport(date, signal);
        reports.push({
          date, ok: true, newVideos: report.overview.newVideos,
          streamers: report.overview.streamers, generatedAt: report.generatedAt,
        });
      } catch (error) {
        const info = toErrorPayload(error);
        reports.push({ date, ok: false, code: info.code, message: info.message });
        if (signal?.aborted || info.code === 'AUTH_REQUIRED') break;
      }
    }
    return reports;
  }

  async sync(input = {}) {
    return this._enqueue(async () => {
      const result = await this._syncInternal({ mid: input.mid, mode: input.mode ?? 'new', days: input.days, signal: input.signal });
      const failed = result.results.filter((item) => !item.ok);
      if (!result.added && failed.length && failed.length === result.results.length) {
        const first = failed[0];
        throw new BiliError(first.message, first.code, first.details);
      }
      if (result.mode === 'backfill') result.reports = await this._buildBackfillReports(result, input.signal);
      return result;
    });
  }

  async _callModel(selection, system, user, signal) {
    if (!this.ctx.llm || !selection) throw new BiliError('DSH 尚未配置默认模型，无法生成摘要', 'MODEL_UNAVAILABLE');
    let stream;
    try {
      stream = await this.ctx.llm.stream({
        provider: selection.provider, model: selection.model,
        ...(selection.reasoningEffort ? { reasoningEffort: selection.reasoningEffort } : {}),
        system, messages: [{ role: 'user', content: [{ type: 'text', text: user }] }],
        ...(signal ? { signal } : {}),
      });
    } catch (error) {
      throw new BiliError(`默认模型调用失败：${error?.message || '未知错误'}`, 'MODEL_ERROR');
    }
    let text = '';
    try {
      for await (const chunk of stream) {
        if (typeof chunk?.text === 'string' && (chunk.type === 'text-delta' || chunk.type === 'text' || chunk.type === 'text_delta')) text += chunk.text;
        if (chunk?.type === 'finish') {
          const kind = chunk.reason?.kind;
          if (kind === 'error') throw new BiliError('默认模型调用失败，请检查模型设置', 'MODEL_ERROR');
          if (kind === 'aborted') throw new BiliError('模型调用已取消', 'ABORTED');
        }
      }
    } catch (error) {
      if (error instanceof BiliError) throw error;
      if (error?.name === 'AbortError') throw new BiliError('模型调用已取消', 'ABORTED');
      throw new BiliError(`默认模型调用失败：${error?.message || '未知错误'}`, 'MODEL_ERROR');
    }
    if (!text.trim()) throw new BiliError('默认模型没有返回任何内容', 'MODEL_EMPTY');
    return text.trim();
  }

  async _prepareSubtitle(video, signal) {
    if (video.subtitle?.status === 'ready' && Array.isArray(video.subtitle.lines) && video.subtitle.lines.length) return 'ready';
    return this._withAuth(async (client) => {
      if (!video.cid) {
        const detail = await client.videoDetail(video.bvid, signal);
        video.aid = detail.aid;
        video.cid = detail.cid;
        video.durationSec = video.durationSec || detail.durationSec;
        video.pubdate = video.pubdate || detail.pubdate;
        video.ownerName = video.ownerName || detail.owner?.name;
      }
      let metas;
      try { metas = await client.subtitleMeta(video.bvid, video.cid, signal); }
      catch (error) {
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
        video.subtitle = { status: 'error', error: String(error?.message || '无法获取字幕信息').slice(0, 160) };
        return 'error';
      }
      const candidates = (Array.isArray(metas) ? metas : []).filter(isChineseSubtitle).sort((a, b) => subtitleRank(a) - subtitleRank(b));
      if (!candidates.length) {
        video.subtitle = { status: 'none' };
        return 'none';
      }
      let lastError = null;
      for (const candidate of candidates) {
        if (!candidate.subtitle_url) continue;
        try {
          const lines = await client.subtitleBody(candidate.subtitle_url, signal);
          if (lines.length) {
            video.subtitle = { status: 'ready', lan: candidate.lan ?? '', lanDoc: candidate.lan_doc ?? '', lines };
            return 'ready';
          }
        } catch (error) {
          lastError = error;
          if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
        }
      }
      if (lastError) {
        video.subtitle = { status: 'error', error: String(lastError?.message || '字幕下载失败').slice(0, 160) };
        return 'error';
      }
      video.subtitle = { status: 'none' };
      return 'none';
    });
  }

  async _summarizeVideo(video, lines, selection, signal) {
    const transcript = transcriptForModel(lines);
    if (!transcript) throw new BiliError('字幕内容为空', 'NO_SUBTITLE');
    const system = '你是一名严谨的中文直播内容编辑。你只根据提供的字幕总结，不编造字幕里没有发生的事。';
    const user = [
      `请为下面这条 B 站直播回放视频生成中文日报条目。`,
      `标题：${video.title}`,
      `主播：${video.ownerName || ''}`,
      `分区：${video.tname || '未知'}`,
      '输出严格的 JSON（不要 Markdown 代码围栏），字段如下：',
      '{"summary":"150-300字的中文摘要","points":["3到5条要点，每条一句话"],"highlights":[{"time":"mm:ss 或 hh:mm:ss","note":"可选的时间戳亮点，最多3条"}]}',
      '要求：摘要按主题概括直播内容；points 具体、有信息量，不要重复标题；字幕每行开头的 [mm:ss] 或 [hh:mm:ss] 是可靠的视频时间点，highlights 只引用这些时间点，没有合适内容则返回空数组。',
      '', '字幕：', transcript,
    ].join('\n');
    const raw = await this._callModel(selection, system, user, signal);
    return parseSummaryOutput(raw);
  }

  async _overviewPoints(date, items, selection, signal) {
    const fallback = items.slice(0, 4).map((item) => item.points?.[0] || item.summary?.slice(0, 64) || item.title);
    try {
      const body = items.map((item, index) => `${index + 1}. ${item.title}（主播：${item.ownerName}）\n摘要：${item.summary}\n要点：${(item.points ?? []).join('；')}`).join('\n\n');
      const user = [
        `下面是 ${date}（Asia/Shanghai）新增直播回放的中文摘要。`,
        '请写出 3–5 条今日速览要点，概括今天直播内容的共同主题或重要动态，每条一句话、具体、不编造。',
        '只输出严格 JSON：{"points":["..."]}',
        '', body,
      ].join('\n');
      const raw = await this._callModel(selection, '你是一名中文直播日报编辑，只根据给定摘要写今日速览。', user, signal);
      const data = parseModelJson(raw);
      const points = (Array.isArray(data.points) ? data.points : []).map((item) => String(item).trim()).filter(Boolean).slice(0, 5);
      if (points.length) return points;
    } catch { /* a failed overview should not discard the per-video summaries */ }
    return fallback;
  }

  async _buildReport(date, signal) {
    const subscriptions = new Map(this.state.subscriptions.map((sub) => [Number(sub.mid), sub]));
    const videos = Object.values(this.state.videos)
      .filter((video) => subscriptions.has(Number(video.ownerMid)) && video.pubdate > 0 && shanghaiDate(video.pubdate) === date)
      .sort((a, b) => b.pubdate - a.pubdate);
    const selection = this._currentSelection();
    const items = [];
    for (const video of videos) {
      signal?.throwIfAborted?.();
      const sub = subscriptions.get(Number(video.ownerMid));
      const base = {
        bvid: video.bvid, title: video.title, ownerName: video.ownerName || sub?.name || '', ownerMid: video.ownerMid,
        pubdate: video.pubdate, durationSec: video.durationSec || 0, cover: video.cover || '', url: video.url, tname: video.tname || '',
      };
      if (video.summary) {
        items.push({ ...base, summaryStatus: 'ok', summary: video.summary.summary, points: video.summary.points ?? [], highlights: video.summary.highlights ?? [], subtitle: { lan: video.subtitle?.lan || '', lanDoc: video.subtitle?.lanDoc || '' }, model: video.summary.model || null });
        continue;
      }
      try {
        const subtitleState = await this._prepareSubtitle(video, signal);
        if (subtitleState === 'ready') {
          const summary = await this._summarizeVideo(video, video.subtitle.lines, selection, signal);
          video.summary = { ...summary, model: selection, generatedAt: Date.now() };
          video.summaryError = null;
          items.push({ ...base, summaryStatus: 'ok', summary: summary.summary, points: summary.points, highlights: summary.highlights, subtitle: { lan: video.subtitle.lan || '', lanDoc: video.subtitle.lanDoc || '' }, model: selection });
        } else if (subtitleState === 'none') {
          items.push({ ...base, summaryStatus: 'no_subtitle', message: 'B 站暂未提供可用中文字幕，稍后重试' });
        } else {
          items.push({ ...base, summaryStatus: 'error', message: video.subtitle.error || '字幕获取失败' });
        }
      } catch (error) {
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') { await this._save().catch(() => {}); throw error; }
        const message = String(error?.message || '处理失败').slice(0, 240);
        video.summaryError = { message, code: error?.code || 'ERROR', at: Date.now() };
        items.push({ ...base, summaryStatus: 'error', message });
      }
      await this._save();
    }
    const okItems = items.filter((item) => item.summaryStatus === 'ok');
    // Re-generating a date is idempotent: unchanged summaries also reuse the
    // previously generated overview instead of paying for another model call.
    const previous = this.state.reports[date];
    const signature = (list) => list.map((item) => `${item.bvid}:${item.summary}`).join('\n');
    const points = !okItems.length ? []
      : previous?.overview?.points?.length && signature(previous.items?.filter((item) => item.summaryStatus === 'ok') ?? []) === signature(okItems)
        ? previous.overview.points
        : await this._overviewPoints(date, okItems, selection, signal);
    const report = {
      date, generatedAt: Date.now(),
      // Only attribute a model when the report actually has a model-written
      // summary. Empty days and subtitle-less videos never call the model.
      ...(okItems.length ? { model: selection } : {}),
      overview: { newVideos: items.length, streamers: new Set(items.map((item) => item.ownerMid)).size, points },
      items,
    };
    this.state.reports[date] = report;
    await this._save();
    return report;
  }

  async generateReport(input = {}) {
    return this._enqueue(async () => {
      const date = normalizeReportDate(input.date, this.now());
      const signal = input.signal;
      const syncResult = await this._syncInternal({ mode: 'new', signal });
      const report = await this._buildReport(date, signal);
      return { report, sync: { added: syncResult.added, checked: syncResult.checked, results: syncResult.results } };
    });
  }

  async getReport(input = {}) {
    await this._ensureState();
    const date = input.date ? normalizeReportDate(input.date, this.now()) : yesterdayShanghai(this.now());
    return { date, report: this.state.reports[date] ?? null };
  }

  async dispatch(endpoint, payload = {}, signal) {
    const args = { ...(payload && typeof payload === 'object' ? payload : {}), signal };
    switch (endpoint) {
      case 'status': return this.getStatus();
      case 'login.start': return this.loginStart();
      case 'login.poll': return this.loginPoll(payload ?? {});
      case 'login.logout': return this.logout();
      case 'subscriptions.add': return this.addSubscription(payload ?? {});
      case 'subscriptions.update': return this.updateSubscription(payload ?? {});
      case 'subscriptions.remove': return this.removeSubscription(payload ?? {});
      case 'sync': return this.sync(args);
      case 'report.generate': return this.generateReport(args);
      case 'report.get': return this.getReport(payload ?? {});
      default: throw new BiliError(`未知的接口：${endpoint}`, 'UNKNOWN_ENDPOINT');
    }
  }
}

export { toErrorPayload };
