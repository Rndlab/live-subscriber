/** Live Subscriber domain service: Bilibili login/subscriptions, subtitles and daily reports. */
import os from 'node:os';
import path from 'node:path';
import QRCode from 'qrcode';
import { BiliClient, BiliError } from './bilibili.js';
import { JsonStore, emptyState, normalizeState } from './store.js';

export const CREDENTIAL_KEY = 'live-subscriber/bilibili';
export const DEFAULT_KEYWORDS = ['直播回放', '录播', '直播录像', '直播实录', '字幕版', '全程回放'];
/** Bump whenever the title-brief prompt changes so older cached wording is refreshed. */
export const TITLE_BRIEF_PROMPT_VERSION = 2;
const DAY = 86400;
const SHANGHAI_OFFSET = 8 * 3600;
const REPLAY_DIRECTORY_PAGE_SIZE = 20;
const MAX_REPLAY_DIRECTORY_PAGES = 10;
const DYNAMIC_MAX_PAGES_NEW = 3;
const DYNAMIC_MAX_PAGES_BACKFILL = 10;
/** Delays before the next automatic subtitle check after a failed/empty check. */
export const SUBTITLE_RETRY_DELAYS_MS = [30 * 60_000, 2 * 60 * 60_000, 6 * 60 * 60_000, 24 * 60 * 60_000, 48 * 60 * 60_000];
/** A DSH-side ticker notification stays visible for at most 30 seconds. */
export const NOTIFICATION_TTL_MS = 30_000;
/** Live-room status is cheap, so check it once a minute; sync feeds less often. */
export const NOTIFICATION_POLL_INTERVAL_MS = 60_000;
export const NOTIFICATION_CONTENT_POLL_INTERVAL_MS = 3 * 60_000;
const MAX_PENDING_NOTIFICATIONS = 20;
const REPLAY_HINT = /(?:直播回放|直播录像|直播实录|直播录播|录播|全程回放|回放)/;
const REPLAY_EXCLUDE = /(?:切片|歌切|切条|混剪|剪辑|高光|集锦|精选|精华|精彩|二创|预告|花絮)/;
const REPLAY_STRONG_TITLE = /(?:直播回放|直播录像|直播实录|录播|全程回放)/;
const REPLAY_TITLE_FULL_DATE_PATTERNS = [
  /(?<!\d)(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/g,
  /(?<!\d)(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})(?!\d)/g,
];
const REPLAY_TITLE_MONTH_DAY_PATTERN = /(?<!\d)(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]/g;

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

function shanghaiDateFromParts(year, month, day) {
  if (![year, month, day].every(Number.isInteger)) return null;
  const date = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const parsed = Date.parse(`${date}T00:00:00+08:00`);
  return Number.isFinite(parsed) && shanghaiDate(parsed / 1000) === date ? date : null;
}

/**
 * Extract the actual livestream date written in a replay title.
 *
 * Replay uploads usually happen the next day, while titles keep the livestream
 * date such as "【直播回放】… 2026年12月17日20点场". Only candidates that are
 * valid calendar dates on or before the upload date are considered; when a
 * title contains more than one date, the latest valid one wins. A yearless
 * date uses the publication year, or the previous year when that would fall
 * after publication (for example a Dec 31 stream uploaded on Jan 1).
 */
export function replayDateFromTitle(title, pubdate) {
  const text = String(title ?? '');
  const publishedAt = Number(pubdate);
  if (!text || !Number.isFinite(publishedAt) || publishedAt <= 0) return null;
  const publishedDate = shanghaiDate(publishedAt);
  const publishedYear = Number(publishedDate.slice(0, 4));
  const candidates = [];
  for (const pattern of REPLAY_TITLE_FULL_DATE_PATTERNS) {
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
      candidates.push({
        date: shanghaiDateFromParts(Number(match[1]), Number(match[2]), Number(match[3])),
        index: match.index,
        length: match[0].length,
      });
    }
  }
  // A yearless `12月17日` is already part of a full date; don't parse it again.
  const fullSpans = candidates.map((item) => [item.index, item.index + item.length]);
  REPLAY_TITLE_MONTH_DAY_PATTERN.lastIndex = 0;
  for (const match of text.matchAll(REPLAY_TITLE_MONTH_DAY_PATTERN)) {
    if (fullSpans.some(([start, end]) => match.index >= start && match.index < end)) continue;
    let date = shanghaiDateFromParts(publishedYear, Number(match[1]), Number(match[2]));
    if (!date || date > publishedDate) date = shanghaiDateFromParts(publishedYear - 1, Number(match[1]), Number(match[2]));
    candidates.push({ date, index: match.index, length: match[0].length });
  }
  const valid = candidates.filter((item) => item.date && item.date <= publishedDate);
  if (!valid.length) return null;
  valid.sort((a, b) => (a.date === b.date ? a.index - b.index : a.date < b.date ? 1 : -1));
  return valid[0].date;
}

/**
 * The day a video belongs to in a daily report. Regular uploads keep their
 * Bilibili publication date (Asia/Shanghai). Replays use the livestream date
 * from the title when one is present, because publishing can happen after
 * midnight; if the title has no usable date, fall back to publication date.
 */
export function reportDateForVideo(video) {
  const publishedAt = Number(video?.pubdate);
  if (!(publishedAt > 0)) return null;
  const publishedDate = shanghaiDate(publishedAt);
  const title = String(video?.title ?? '');
  const isReplay = Boolean(video?.replayCollection) || REPLAY_STRONG_TITLE.test(title);
  if (isReplay) {
    const liveDate = replayDateFromTitle(title, publishedAt);
    if (liveDate && liveDate <= publishedDate) return liveDate;
  }
  return publishedDate;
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
  const includeDynamics = input.includeDynamics !== undefined
    ? !(input.includeDynamics === false || input.includeDynamics === 'false')
    : (previous?.includeDynamics !== undefined ? previous.includeDynamics !== false : true);
  if (mode === 'all') return { mode, keywords: [], seasonId: null, includeDynamics };
  if (mode === 'keywords') {
    const hasKeywords = input.keywords !== undefined;
    const keywords = parseKeywords(hasKeywords ? input.keywords : previous?.keywords, DEFAULT_KEYWORDS);
    return { mode, keywords: keywords.length ? keywords : DEFAULT_KEYWORDS, seasonId: null, includeDynamics };
  }
  const seasonId = input.seasonId ?? previous?.seasonId ?? null;
  if (seasonId === null || seasonId === '' || !/^\d+$/.test(String(seasonId))) {
    throw new BiliError('合集订阅需要填写数字合集 ID', 'BAD_FILTER');
  }
  return { mode, keywords: [], seasonId: String(seasonId), includeDynamics };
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

/** Speak about a video's duration the way a person would in a short blurb. */
function formatBriefDuration(seconds) {
  const totalMinutes = Math.max(1, Math.floor((Number(seconds) || 0) / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (!hours) return `约 ${totalMinutes} 分钟`;
  return minutes ? `约 ${hours} 小时 ${minutes} 分钟` : `约 ${hours} 小时`;
}

function compactNotificationText(value, max = 72) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : text;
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

export function parseBriefOutput(raw) {
  const data = parseModelJson(raw);
  const summary = String(data.summary ?? '').trim();
  if (!summary) throw new BiliError('默认模型返回的标题速览为空', 'MODEL_BAD_OUTPUT');
  return { summary };
}

export function parseAggregateOutput(raw) {
  const data = parseModelJson(raw);
  const summary = String(data.summary ?? '').trim();
  if (!summary) throw new BiliError('默认模型返回的聚合摘要为空', 'MODEL_BAD_OUTPUT');
  const points = (Array.isArray(data.points) ? data.points : [])
    .map((item) => String(item).trim()).filter(Boolean).slice(0, 5);
  return { summary, points };
}

function compactPromptText(value, maxChars) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, maxChars);
}

function calendarUtc(date) {
  const [year, month, day] = String(date).split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function addCalendarDays(date, amount) {
  const value = calendarUtc(date);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}

/**
 * Resolve an aggregate period containing the anchor day. Weeks start on Monday
 * in Asia/Shanghai; months are natural calendar months. Future days are cut off
 * at today so an in-progress week/month can still be aggregated.
 */
export function reportPeriodRange(period, anchorDate, nowMs = Date.now()) {
  if (!['week', 'month'].includes(period)) throw new BiliError('聚合周期只能是 week 或 month', 'BAD_PERIOD');
  const today = todayShanghai(nowMs);
  if (anchorDate > today) throw new BiliError('只能生成今天或更早的聚合报告，不能选择未来日期', 'BAD_DATE');
  let from;
  let to;
  if (period === 'week') {
    const weekday = calendarUtc(anchorDate).getUTCDay();
    from = addCalendarDays(anchorDate, -((weekday + 6) % 7));
    to = addCalendarDays(from, 6);
  } else {
    const [year, month] = anchorDate.split('-').map(Number);
    from = `${year}-${String(month).padStart(2, '0')}-01`;
    to = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
  }
  if (to > today) to = today;
  return { from, to };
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

  _notificationState() {
    if (!this.state.settings || typeof this.state.settings !== 'object') this.state.settings = { notifications: true };
    if (typeof this.state.settings.notifications !== 'boolean') this.state.settings.notifications = true;
    if (!this.state.notifications || typeof this.state.notifications !== 'object') {
      this.state.notifications = { since: null, current: null, pending: [], live: {} };
    }
    const state = this.state.notifications;
    if (!Array.isArray(state.pending)) state.pending = [];
    if (!state.live || typeof state.live !== 'object' || Array.isArray(state.live)) state.live = {};
    if (!Object.prototype.hasOwnProperty.call(state, 'current')) state.current = null;
    return state;
  }

  _queueNotification(event) {
    const state = this._notificationState();
    if (state.current?.id === event.id || state.pending.some((item) => item.id === event.id)) return false;
    state.pending.push(event);
    if (state.pending.length > MAX_PENDING_NOTIFICATIONS) state.pending.splice(0, state.pending.length - MAX_PENDING_NOTIFICATIONS);
    return true;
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
    // Search and other read paths can be the very first call on a fresh
    // instance; load persisted state before reading subscriptions/account so
    // flags such as `subscribed` and relogin markers are not computed against
    // the empty initial state (and never overwrite the persisted file with it).
    await this._ensureState();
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

  _subtitleRetryQueueStatus() {
    const now = this.now();
    const activeMids = new Set(this.state.subscriptions.map((sub) => Number(sub.mid)));
    const queue = { total: 0, due: 0, waiting: 0, exhausted: 0 };
    for (const video of Object.values(this.state.videos)) {
      if (!activeMids.has(Number(video.ownerMid)) || video.summary) continue;
      const subtitle = video.subtitle ?? {};
      if (subtitle.status === 'ready') continue;
      if (!['pending', 'none', 'error'].includes(subtitle.status ?? 'pending')) continue;
      queue.total += 1;
      if (subtitle.nextRetryAt === null) queue.exhausted += 1;
      else if (typeof subtitle.nextRetryAt === 'number' && subtitle.nextRetryAt > now) queue.waiting += 1;
      else queue.due += 1;
    }
    return queue;
  }

  async getStatus() {
    await this._ensureState();
    const notificationState = this._notificationState();
    let hasCredential = false;
    try { hasCredential = Boolean((await this._readGrant())?.cookies?.SESSDATA); } catch { /* status remains usable */ }
    const reports = Object.values(this.state.reports)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)))
      .map((report) => ({
        date: report.date, generatedAt: report.generatedAt, newVideos: report.overview?.newVideos ?? 0,
        newDynamics: report.overview?.newDynamics ?? 0, streamers: report.overview?.streamers ?? 0,
        ok: (report.items ?? []).filter((item) => item.summaryStatus === 'ok').length,
      }));
    return {
      account: this.state.account ? { ...this.state.account, hasCredential } : null,
      hasCredential,
      subscriptions: this.state.subscriptions,
      reports,
      notifications: {
        enabled: this.state.settings.notifications !== false,
        pending: notificationState.pending.length + (notificationState.current ? 1 : 0),
      },
      yesterday: yesterdayShanghai(this.now()),
      today: todayShanghai(this.now()),
      defaultModel: this._currentSelection(),
      retryQueue: this._subtitleRetryQueueStatus(),
    };
  }

  /**
   * Compact sign-in state for lightweight UI polls such as the composer-dock
   * badge. Mirrors the fields of getStatus() that decide whether protected
   * actions are available, without loading subscriptions or reports.
   */
  async getAuthSummary() {
    await this._ensureState();
    let hasCredential = false;
    try { hasCredential = Boolean((await this._readGrant())?.cookies?.SESSDATA); } catch { /* badge polling stays best-effort */ }
    const account = this.state.account;
    const needsRelogin = Boolean(account?.needsRelogin) || Boolean(hasCredential && !account);
    return { hasCredential, needsRelogin, signedIn: Boolean(hasCredential && account && !account.needsRelogin) };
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
      const notifications = this._notificationState();
      notifications.current = null;
      notifications.pending = [];
      notifications.live = {};
      await this._save();
      return { ok: true };
    });
  }

  async searchUsers(input = {}) {
    const keyword = String(input.keyword ?? '').trim();
    if (!keyword) throw new BiliError('请输入要搜索的 B 站用户名', 'BAD_KEYWORD');
    if ([...keyword].length > 50) throw new BiliError('用户名搜索关键词最多 50 个字', 'BAD_KEYWORD');
    const page = Math.max(1, Math.floor(Number(input.page) || 1));
    const pageSize = Math.min(20, Math.max(1, Math.floor(Number(input.pageSize) || 10)));
    const found = await this._withAuth((client) => client.searchUsers(keyword, page, pageSize, input.signal));
    const subscribedMids = new Set(this.state.subscriptions.map((sub) => Number(sub.mid)));
    return {
      ...found,
      items: found.items.map((item) => ({ ...item, subscribed: subscribedMids.has(Number(item.mid)) })),
    };
  }

  async addSubscription(input = {}) {
    return this._enqueue(async () => {
      let mid = Number(input.mid);
      if (!Number.isInteger(mid) || mid <= 0) {
        const username = String(input.username ?? '').trim();
        if (!username) throw new BiliError('请输入有效的 B 站 UID 或用户名', 'BAD_UID');
        const wanted = username.normalize('NFKC').toLowerCase();
        const found = await this._withAuth((client) => client.searchUsers(username, 1, 10));
        const exact = found.items.filter((item) => item.uname.normalize('NFKC').toLowerCase() === wanted);
        if (exact.length !== 1) {
          if (exact.length > 1) throw new BiliError('搜索到多个同名 UP 主，请先搜索确认 UID 后再订阅', 'USER_AMBIGUOUS');
          throw new BiliError(`没有找到用户名完全匹配“${username}”的 UP 主，请先搜索用户名并确认候选后再订阅`, 'USER_NOT_FOUND');
        }
        mid = exact[0].mid;
      }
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
      const notifications = this._notificationState();
      delete notifications.live[String(mid)];
      const belongsToRemoved = (item) => Number(item.ownerMid) === mid;
      notifications.pending = notifications.pending.filter((item) => !belongsToRemoved(item));
      if (notifications.current && belongsToRemoved(notifications.current)) notifications.current = null;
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

  /**
   * Sync the creator's space dynamics (text/image posts, video shares and
   * forwards). This is a separate feed from uploads, so it is keyed by the
   * dynamic id and respects the same publication-time threshold as videos.
   */
  async _syncDynamics(subscription, client, { threshold, nowSec, maxPages, signal, warnings }) {
    const summary = { checked: 0, added: 0, skipped: 0, duplicates: 0, pages: 0 };
    if (subscription.filters?.includeDynamics === false) return summary;
    let offset = '';
    let oldestNonPinned = Infinity;
    let truncated = true;
    for (let page = 1; page <= maxPages; page++) {
      signal?.throwIfAborted?.();
      let result;
      try {
        result = await client.dynamicsPage(subscription.mid, offset, signal);
      } catch (error) {
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
        const message = String(error?.message || '读取动态失败').slice(0, 160);
        summary.error = message;
        warnings.push(`读取 ${subscription.name} 的动态失败：${message}`);
        break;
      }
      const list = Array.isArray(result?.items) ? result.items : [];
      summary.pages++;
      if (!list.length) { truncated = false; break; }
      for (const item of list) {
        if (!item?.id) continue;
        const id = String(item.id);
        const published = Number(item.pubdate) || 0;
        if (!item.pinned && published > 0) oldestNonPinned = Math.min(oldestNonPinned, published);
        summary.checked++;
        if (this.state.dynamics[id]) { summary.duplicates++; continue; }
        if (published > nowSec + 3600) continue;
        if (published > 0 && published <= threshold) { summary.skipped++; continue; }
        this.state.dynamics[id] = {
          ...item, ownerMid: subscription.mid, ownerName: subscription.name, discoveredAt: Date.now(),
        };
        summary.added++;
      }
      const nextOffset = String(result?.offset ?? '');
      if (!result?.hasMore || !nextOffset || nextOffset === offset) { truncated = false; break; }
      // Pinned posts can be very old even when the rest of the page is inside
      // the window, so only non-pinned timestamps decide when to stop paging.
      if (oldestNonPinned <= threshold) { truncated = false; break; }
      offset = nextOffset;
    }
    // Reaching the page cap while the feed may still hold in-window posts means
    // older items were not inspected this run (and a later run starts again
    // from the newest page, so it may never reach them). Surface the incomplete
    // scan so the user knows to backfill instead of trusting "new" as complete.
    if (truncated && !summary.error) {
      warnings.push(`动态列表超过 ${maxPages} 页仍未到达基线，本次只检查了前 ${summary.pages} 页，更早的动态可能未收录`);
    }
    return summary;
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
          let complete = false;
          for (let page = 1; page <= maxPages; page++) {
            signal?.throwIfAborted?.();
            const list = await client.collectionPage(subscription.mid, filters.seasonId, page, pageSize, signal);
            pages++;
            if (!list.length) { complete = true; break; }
            const oldest = await addPage(list);
            if (oldest <= threshold || list.length < pageSize) { complete = true; break; }
          }
          if (!complete) {
            warnings.push(`合集 ${filters.seasonId} 超过 ${maxPages} 页仍未到达基线，本次只检查了前 ${pages} 页（约 ${pages * pageSize} 条），更早的新内容可能未收录`);
          }
        } else {
          let complete = false;
          for (let page = 1; page <= maxPages; page++) {
            signal?.throwIfAborted?.();
            const list = await client.uploadsPage(subscription.mid, page, pageSize, signal);
            pages++;
            if (!list.length) { complete = true; break; }
            const oldest = await addPage(list);
            if (oldest <= threshold || list.length < pageSize) { complete = true; break; }
          }
          if (!complete) {
            warnings.push(`投稿列表超过 ${maxPages} 页仍未到达基线，本次只检查了前 ${pages} 页（约 ${pages * pageSize} 条），更早的新内容可能未收录`);
          }
          const entries = await this._discoverReplayCollections(client, subscription.mid, signal, warnings);
          for (const entry of entries) {
            const before = { checked, added, skipped, duplicates, pages };
            const summary = { ...entry, checked: 0, added: 0, skipped: 0, duplicates: 0, pages: 0 };
            let outcome = 'truncated';
            try {
              for (let page = 1; page <= maxPages; page++) {
                signal?.throwIfAborted?.();
                const list = entry.kind === 'season'
                  ? await client.collectionPage(subscription.mid, entry.id, page, pageSize, signal)
                  : await client.seriesPage(subscription.mid, entry.id, page, pageSize, signal);
                pages++;
                summary.pages++;
                if (!list.length) { outcome = 'complete'; break; }
                const oldest = await addPage(list, entry);
                if (oldest <= threshold || list.length < pageSize) { outcome = 'complete'; break; }
              }
            } catch (error) {
              if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
              summary.error = String(error?.message || '同步失败').slice(0, 200);
              outcome = 'error';
              warnings.push(`回放合集「${entry.title}」同步失败：${summary.error}`);
            }
            if (outcome === 'truncated') {
              warnings.push(`回放合集「${entry.title}」超过 ${maxPages} 页仍未到达基线，本次只检查了前 ${summary.pages} 页（约 ${summary.pages * pageSize} 条），更早的内容可能未收录`);
            }
            summary.checked = checked - before.checked;
            summary.added = added - before.added;
            summary.skipped = skipped - before.skipped;
            summary.duplicates = duplicates - before.duplicates;
            summary.pages = pages - before.pages;
            replayCollections.push(summary);
          }
        }
        const dynamics = await this._syncDynamics(subscription, client, {
          threshold, nowSec, signal, warnings,
          maxPages: mode === 'backfill' ? DYNAMIC_MAX_PAGES_BACKFILL : DYNAMIC_MAX_PAGES_NEW,
        });
        return { checked, added, skipped, duplicates, pages, replayCollections, warnings, dynamics };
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

  /** Retry videos whose subtitle is still pending/missing/failed and whose backoff is due. */
  async _retryDueSubtitles(signal) {
    const now = this.now();
    const activeMids = new Set(this.state.subscriptions.map((sub) => Number(sub.mid)));
    const due = [];
    for (const video of Object.values(this.state.videos)) {
      if (!activeMids.has(Number(video.ownerMid)) || video.summary) continue;
      const subtitle = video.subtitle ?? {};
      const status = subtitle.status ?? 'pending';
      if (status === 'ready' || !['pending', 'none', 'error'].includes(status)) continue;
      if (subtitle.nextRetryAt === null) continue;
      if (typeof subtitle.nextRetryAt === 'number' && subtitle.nextRetryAt > now) continue;
      due.push(video);
    }
    const summary = { checked: 0, ready: 0, none: 0, error: 0, readyDates: [] };
    for (const video of due) {
      signal?.throwIfAborted?.();
      summary.checked++;
      try {
        const status = await this._prepareSubtitle(video, signal, { force: false });
        if (status === 'ready') {
          summary.ready++;
          const date = reportDateForVideo(video);
          if (date && !summary.readyDates.includes(date)) summary.readyDates.push(date);
        } else if (status === 'none') summary.none++;
        else summary.error++;
      } catch (error) {
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
        summary.error++;
      }
      await this._save().catch(() => {});
    }
    summary.readyDates.sort();
    return summary;
  }

  _enqueueContentNotifications(videoIds, dynamicIds) {
    const result = { queued: 0, sinceChanged: false };
    if (this.state.settings.notifications === false) return result;
    const notifications = this._notificationState();
    if (!Number.isFinite(notifications.since)) {
      notifications.since = this.now();
      result.sinceChanged = true;
    }
    const since = notifications.since;
    const now = this.now();
    for (const bvid of videoIds) {
      const video = this.state.videos[bvid];
      if (!video) continue;
      const publishedAt = Math.max(0, Number(video.pubdate) || 0) * 1000;
      if ((publishedAt || now) < since) continue;
      const actor = video.ownerName || '订阅的 UP 主';
      const text = `新视频｜${actor}：${compactNotificationText(video.title || '发布了新视频', 64)}`;
      if (this._queueNotification({
        id: `video:${video.bvid}`, kind: 'video', ownerMid: Number(video.ownerMid) || null,
        text: compactNotificationText(text, 150), url: video.url || '', createdAt: now,
      })) result.queued++;
    }
    for (const id of dynamicIds) {
      const dynamic = this.state.dynamics[id];
      if (!dynamic) continue;
      const publishedAt = Math.max(0, Number(dynamic.pubdate) || 0) * 1000;
      if ((publishedAt || now) < since) continue;
      const actor = dynamic.ownerName || dynamic.authorName || '订阅的 UP 主';
      const detail = dynamic.title || dynamic.text || dynamic.origin?.title || '发布了新动态';
      const text = `新动态｜${actor}：${compactNotificationText(detail, 64)}`;
      if (this._queueNotification({
        id: `dynamic:${dynamic.id}`, kind: 'dynamic', ownerMid: Number(dynamic.ownerMid) || null,
        text: compactNotificationText(text, 150), url: dynamic.url || '', createdAt: now,
      })) result.queued++;
    }
    return result;
  }

  /**
   * Poll public live status. The first observation for a creator is only a
   * baseline; a ticker event is queued when a creator goes live afterwards.
   */
  async pollLiveNotifications(signal) {
    return this._enqueue(async () => {
      const notifications = this._notificationState();
      if (this.state.settings.notifications === false) return { enabled: false, checked: 0, started: 0 };
      const subscriptions = [...this.state.subscriptions];
      if (!subscriptions.length) return { enabled: true, checked: 0, started: 0 };
      if (!Number.isFinite(notifications.since)) notifications.since = this.now();
      const statuses = await this._newClient().liveStatuses(subscriptions.map((sub) => sub.mid), signal);
      let changed = false;
      let started = 0;
      for (const subscription of subscriptions) {
        const key = String(subscription.mid);
        const info = statuses[key];
        if (!info) continue;
        const liveKey = info.liveStatus === 1 ? `${info.roomId || 0}:${info.liveTime || 'live'}` : null;
        const previous = notifications.live[key];
        if (!previous || previous.liveKey !== liveKey || previous.liveStatus !== info.liveStatus) {
          notifications.live[key] = { liveKey, liveStatus: info.liveStatus };
          changed = true;
        }
        if (info.liveStatus === 1 && previous && previous.liveKey !== liveKey) {
          const actor = subscription.name || info.uname || `UID ${subscription.mid}`;
          const text = `开播｜${actor}：${compactNotificationText(info.title || '直播间已开播', 72)}`;
          if (this._queueNotification({
            id: `live:${subscription.mid}:${liveKey}`, kind: 'live', ownerMid: subscription.mid,
            text: compactNotificationText(text, 150), url: info.url || '', createdAt: this.now(),
          })) {
            started++;
            changed = true;
          }
        }
      }
      if (changed) await this._save();
      return { enabled: true, checked: subscriptions.length, started };
    });
  }

  /** Background sync for new uploads/dynamics; produces ticker items, never summaries. */
  async pollContentNotifications(signal) {
    return this._enqueue(async () => {
      const notifications = this._notificationState();
      if (this.state.settings.notifications === false) return { enabled: false, authenticated: false, added: 0, dynamicsAdded: 0, queued: 0 };
      if (!this.state.subscriptions.length) return { enabled: true, authenticated: false, added: 0, dynamicsAdded: 0, queued: 0 };
      let grant;
      try { grant = await this._readGrant(); } catch { grant = undefined; }
      if (!grant?.cookies?.SESSDATA) return { enabled: true, authenticated: false, added: 0, dynamicsAdded: 0, queued: 0 };
      // The first successful poll establishes the content watermark BEFORE
      // syncing, so uploads already present at that moment are baseline data
      // rather than notifications. Later polls compare against this watermark.
      if (!Number.isFinite(notifications.since)) {
        notifications.since = this.now();
        await this._save();
      }
      try {
        const sync = await this._syncInternal({ mode: 'new', signal, notify: true, retrySubtitles: false });
        return {
          enabled: true, authenticated: true, added: sync.added, dynamicsAdded: sync.dynamicsAdded,
          queued: sync.notificationsQueued ?? 0,
        };
      } catch (error) {
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') {
          return { enabled: true, authenticated: false, added: 0, dynamicsAdded: 0, queued: 0 };
        }
        throw error;
      }
    });
  }

  async pollNotifications({ signal } = {}) {
    const live = await this.pollLiveNotifications(signal);
    const content = await this.pollContentNotifications(signal);
    return { live, content };
  }

  async setNotificationsEnabled(input = {}) {
    return this._enqueue(async () => {
      if (typeof input.enabled !== 'boolean') throw new BiliError('通知开关参数无效', 'BAD_INPUT');
      const notifications = this._notificationState();
      const previous = this.state.settings.notifications !== false;
      if (previous === input.enabled) return { enabled: input.enabled, changed: false };
      this.state.settings.notifications = input.enabled;
      notifications.current = null;
      notifications.pending = [];
      if (input.enabled) {
        notifications.since = this.now();
        notifications.live = {};
      }
      await this._save();
      return { enabled: input.enabled, changed: true };
    });
  }

  /** Obtain the active ticker item; an expired item is stopped before the next one starts. */
  async nextNotification() {
    return this._enqueue(async () => {
      const notifications = this._notificationState();
      if (this.state.settings.notifications === false) return { enabled: false, notification: null };
      const now = this.now();
      let changed = false;
      if (notifications.current && !(Number(notifications.current.expiresAt) > now)) {
        notifications.current = null;
        changed = true;
      }
      if (!notifications.current && notifications.pending.length) {
        const next = notifications.pending.shift();
        notifications.current = { ...next, deliveredAt: now, expiresAt: now + NOTIFICATION_TTL_MS };
        changed = true;
      }
      if (changed) await this._save();
      return { enabled: true, notification: notifications.current ? { ...notifications.current } : null };
    });
  }

  /** User clicked the ticker: stop immediately and drop any queued alerts. */
  async dismissNotification() {
    return this._enqueue(async () => {
      const notifications = this._notificationState();
      const stopped = Boolean(notifications.current || notifications.pending.length);
      notifications.current = null;
      notifications.pending = [];
      if (stopped) await this._save();
      return { enabled: this.state.settings.notifications !== false, stopped, notification: null };
    });
  }

  async _syncInternal({ mid, mode = 'new', days = 3, signal, notify = false, retrySubtitles = true } = {}) {
    if (!['new', 'backfill'].includes(mode)) throw new BiliError('不支持的同步方式', 'BAD_MODE');
    const targets = mid ? this.state.subscriptions.filter((sub) => Number(sub.mid) === Number(mid)) : [...this.state.subscriptions];
    if (mid && !targets.length) throw new BiliError('找不到这个订阅', 'NOT_FOUND');
    const beforeVideoIds = new Set(Object.keys(this.state.videos));
    const beforeDynamicIds = new Set(Object.keys(this.state.dynamics ?? {}));
    const results = [];
    let added = 0, checked = 0, dynamicsAdded = 0, dynamicsChecked = 0;
    for (const subscription of targets) {
      try {
        const result = await this._syncOne(subscription, { mode, days, signal });
        added += result.added; checked += result.checked;
        dynamicsAdded += result.dynamics?.added ?? 0;
        dynamicsChecked += result.dynamics?.checked ?? 0;
        results.push({ mid: subscription.mid, ok: true, ...result });
      } catch (error) {
        results.push({ mid: subscription.mid, ok: false, ...toErrorPayload(error) });
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
      }
    }
    const subtitleRetry = retrySubtitles
      ? await this._retryDueSubtitles(signal)
      : { checked: 0, ready: 0, none: 0, error: 0, readyDates: [] };
    let notificationsQueued = 0;
    if (notify) {
      const notificationResult = this._enqueueContentNotifications(
        Object.keys(this.state.videos).filter((id) => !beforeVideoIds.has(id)),
        Object.keys(this.state.dynamics ?? {}).filter((id) => !beforeDynamicIds.has(id)),
      );
      if (notificationResult.queued || notificationResult.sinceChanged) await this._save();
      notificationsQueued = notificationResult.queued;
    }
    return {
      mode, days: Math.min(30, Math.max(1, Math.trunc(Number(days) || 3))),
      added, checked, dynamicsAdded, dynamicsChecked, results, subtitleRetry,
      ...(notify ? { notificationsQueued } : {}),
    };
  }

  /**
   * A backfill's newly collected videos belong to their report day, which may
   * be today. Replays use the livestream date in their title, while regular
   * uploads and dynamics use publication day. Build or refresh those reports
   * automatically after the sync, even if a previous backfill had already
   * saved the same videos.
   */
  async _buildBackfillReports(result, signal) {
    const nowMs = this.now();
    const nowSec = Math.floor(nowMs / 1000);
    const threshold = nowSec - result.days * DAY;
    const today = todayShanghai(nowMs);
    const targetMids = new Set(result.results.filter((item) => item.ok).map((item) => Number(item.mid)));
    const dateSet = new Set();
    for (const video of Object.values(this.state.videos)) {
      if (!targetMids.has(Number(video.ownerMid))) continue;
      if (!(video.pubdate > threshold && video.pubdate <= nowSec + 3600)) continue;
      const day = reportDateForVideo(video);
      if (day <= today) dateSet.add(day);
    }
    for (const dynamic of Object.values(this.state.dynamics ?? {})) {
      if (!targetMids.has(Number(dynamic.ownerMid))) continue;
      const subscription = this.state.subscriptions.find((sub) => Number(sub.mid) === Number(dynamic.ownerMid));
      if (subscription?.filters?.includeDynamics === false) continue;
      if (!(dynamic.pubdate > threshold && dynamic.pubdate <= nowSec + 3600)) continue;
      const day = shanghaiDate(dynamic.pubdate);
      if (day <= today) dateSet.add(day);
    }
    const dates = [...dateSet].sort();
    const reports = [];
    for (const date of dates) {
      signal?.throwIfAborted?.();
      try {
        const report = await this._buildReport(date, signal);
        reports.push({
          date, ok: true, newVideos: report.overview.newVideos, newDynamics: report.overview.newDynamics ?? 0,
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
      const handledDates = new Set();
      if (result.mode === 'backfill') {
        result.reports = await this._buildBackfillReports(result, input.signal);
        for (const report of result.reports) handledDates.add(report.date);
      }
      // A due subtitle retry may have made an older report's video summarizable.
      // Refresh only dates that already have a report; never create reports
      // merely because a retry ran.
      const retryReports = [];
      for (const date of result.subtitleRetry?.readyDates ?? []) {
        if (handledDates.has(date) || !this.state.reports[date]) continue;
        input.signal?.throwIfAborted?.();
        try {
          const report = await this._buildReport(date, input.signal);
          retryReports.push({
            date, ok: true, newVideos: report.overview.newVideos, newDynamics: report.overview.newDynamics ?? 0,
            streamers: report.overview.streamers, generatedAt: report.generatedAt,
          });
        } catch (error) {
          const info = toErrorPayload(error);
          retryReports.push({ date, ok: false, code: info.code, message: info.message });
          if (input.signal?.aborted || info.code === 'AUTH_REQUIRED') break;
        }
      }
      if (retryReports.length) result.retryReports = retryReports;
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

  async _prepareSubtitle(video, signal, { force = false } = {}) {
    const previous = video.subtitle && typeof video.subtitle === 'object' ? video.subtitle : {};
    if (previous.status === 'ready' && Array.isArray(previous.lines) && previous.lines.length) return 'ready';
    const failedBefore = previous.status === 'none' || previous.status === 'error';
    if (failedBefore && !force) {
      const now = this.now();
      if (previous.nextRetryAt === null) return previous.status;
      if (typeof previous.nextRetryAt === 'number' && previous.nextRetryAt > now) return previous.status;
    }
    return this._withAuth(async (client) => {
      const fail = (status, message) => {
        const now = this.now();
        const attempts = Math.max(0, Number(previous.attempts) || 0) + 1;
        const delay = SUBTITLE_RETRY_DELAYS_MS[Math.min(attempts - 1, SUBTITLE_RETRY_DELAYS_MS.length - 1)];
        const nextRetryAt = attempts > SUBTITLE_RETRY_DELAYS_MS.length ? null : now + delay;
        video.subtitle = {
          status, attempts, checkedAt: now, nextRetryAt,
          ...(message ? { error: String(message).slice(0, 160) } : {}),
        };
        return status;
      };
      let metas;
      try {
        if (!video.cid) {
          const detail = await client.videoDetail(video.bvid, signal);
          video.aid = detail.aid;
          video.cid = detail.cid;
          video.durationSec = video.durationSec || detail.durationSec;
          video.pubdate = video.pubdate || detail.pubdate;
          video.ownerName = video.ownerName || detail.owner?.name;
        }
        metas = await client.subtitleMeta(video.bvid, video.cid, signal);
      } catch (error) {
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
        return fail('error', error?.message || '无法获取字幕信息');
      }
      const candidates = (Array.isArray(metas) ? metas : []).filter(isChineseSubtitle).sort((a, b) => subtitleRank(a) - subtitleRank(b));
      if (!candidates.length) return fail('none');
      let lastError = null;
      for (const candidate of candidates) {
        if (!candidate.subtitle_url) continue;
        try {
          const lines = await client.subtitleBody(candidate.subtitle_url, signal);
          if (lines.length) {
            video.subtitle = { status: 'ready', lan: candidate.lan ?? '', lanDoc: candidate.lan_doc ?? '', lines, checkedAt: this.now() };
            return 'ready';
          }
        } catch (error) {
          lastError = error;
          if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
        }
      }
      if (lastError) return fail('error', lastError?.message || '字幕下载失败');
      return fail('none');
    });
  }

  /**
   * Build a deliberately small, clearly-labelled brief when Bilibili has no
   * usable subtitle. It is cached separately from video.summary so subtitle
   * retries keep running and a recovered subtitle replaces it with a full
   * subtitle-based summary.
   */
  async _titleBrief(video, selection, signal) {
    const durationSec = Math.max(0, Number(video.durationSec) || 0);
    const cached = video.brief;
    if (
      cached?.summary && cached.promptVersion === TITLE_BRIEF_PROMPT_VERSION
      && cached.title === video.title && Number(cached.durationSec) === durationSec
    ) {
      video.briefError = null;
      return { brief: cached, generated: false };
    }
    const system = '你是一名自然、轻松的中文内容编辑。你根据视频标题、UP 主和时长为无字幕视频写一句简短的标题速览。只概括标题明确传达的主题或类型，不补充标题之外的剧情、人物、事件或结论。';
    const user = [
      '下面这条 B 站视频暂无可用字幕。请根据标题、UP 主和时长，写一段 20–60 字的自然中文速览。读者看一眼就知道是谁、播了多久、标题显示是什么主题。',
      `标题：${video.title}`,
      `UP 主：${video.ownerName || ''}`,
      `时长：${formatBriefDuration(durationSec)}`,
      '要求：',
      '- 直接、口语化地概括主题和时长。比如标题写“直播回放：玩 Galgame”，就自然写成“直播了 5 个多小时，内容为玩 Galgame”，不必重复完整标题和开播日期。',
      '- 时长用小时/分钟自然表达，如“5 个多小时”“约 5 小时 10 分”；不要照搬秒表格式，也不要换算成总分钟数。',
      '- 可以合理转述标题已经写明的主题、类型或玩法，但不得补充标题里没有的剧情、人物、事件、结果或评价，不得声称看过视频。',
      '- 不要写“仅据标题可知”“无法判断/确认”“无法从现有信息判断”“暂无字幕”“不代表实际内容”等说明或保留意见；界面和导出已有统一标注。直接写正文。',
      '只输出严格 JSON（不要 Markdown 代码围栏）：{"summary":"20-60字的自然中文速览"}',
    ].join('\n');
    const raw = await this._callModel(selection, system, user, signal);
    const parsed = parseBriefOutput(raw);
    const brief = {
      summary: parsed.summary, model: selection, generatedAt: Date.now(),
      basis: 'title-duration', promptVersion: TITLE_BRIEF_PROMPT_VERSION, title: video.title, durationSec,
    };
    video.brief = brief;
    video.briefError = null;
    return { brief, generated: true };
  }

  async _summarizeVideo(video, lines, selection, signal) {
    const transcript = transcriptForModel(lines);
    if (!transcript) throw new BiliError('字幕内容为空', 'NO_SUBTITLE');
    const system = '你是一名严谨的中文内容编辑。你只根据提供的字幕总结，不编造字幕里没有发生的事。';
    const user = [
      `请为下面这条 B 站投稿视频（可能是直播回放，也可能是普通投稿）生成中文日报条目。`,
      `标题：${video.title}`,
      `UP 主：${video.ownerName || ''}`,
      `分区：${video.tname || '未知'}`,
      '输出严格的 JSON（不要 Markdown 代码围栏），字段如下：',
      '{"summary":"150-300字的中文摘要","points":["3到5条要点，每条一句话"],"highlights":[{"time":"mm:ss 或 hh:mm:ss","note":"可选的时间戳亮点，最多3条"}]}',
      '要求：摘要按主题概括视频内容；points 具体、有信息量，不要重复标题；字幕每行开头的 [mm:ss] 或 [hh:mm:ss] 是可靠的视频时间点，highlights 只引用这些时间点，没有合适内容则返回空数组。',
      '', '字幕：', transcript,
    ].join('\n');
    const raw = await this._callModel(selection, system, user, signal);
    return parseSummaryOutput(raw);
  }

  async _overviewPoints(date, okItems, dynamicItems, selection, signal, briefItems = []) {
    const fallbackVideos = okItems.slice(0, 3).map((item) => item.points?.[0] || item.summary?.slice(0, 64) || item.title);
    const fallbackBriefs = briefItems.slice(0, 4).map((item) => `${item.ownerName}：${item.brief?.summary?.slice(0, 64) || item.title}`);
    const fallbackDynamics = dynamicItems.slice(0, 3).map((item) => `@${item.ownerName}：${compactPromptText(item.text || item.title, 64)}`);
    const fallback = [...fallbackVideos, ...fallbackBriefs, ...fallbackDynamics].slice(0, 5);
    try {
      const parts = [];
      if (okItems.length) {
        parts.push('视频摘要：');
        for (const [index, item] of okItems.entries()) {
          parts.push(`${index + 1}. ${item.title}（UP 主：${item.ownerName}）\n摘要：${item.summary}\n要点：${(item.points ?? []).join('；')}`);
        }
      }
      if (briefItems.length) {
        parts.push('', '视频标题速览（只含标题、UP 主与时长所显示的信息）：');
        for (const [index, item] of briefItems.entries()) {
          parts.push(`${index + 1}. ${item.title}（UP 主：${item.ownerName}，时长：${formatBriefDuration(item.durationSec || 0)}）\n标题速览：${item.brief.summary}`);
        }
      }
      if (dynamicItems.length) {
        parts.push('', 'UP 主动态：');
        for (const [index, item] of dynamicItems.entries()) {
          parts.push(`${index + 1}. ${item.title}（UP 主：${item.ownerName}）\n${compactPromptText(item.text || item.title, 500)}`);
        }
      }
      const user = [
        `下面是 ${date}（Asia/Shanghai）UP 主新增内容（视频字幕摘要、标题速览与动态原文）的中文资料。`,
        '请写出 3–5 条今日速览要点，概括这些内容的共同主题或重要动态。每条一句话，具体、自然，像日报编辑写给读者看的。',
        '视频标题速览已说明标题所显示的主题和时长，请直接自然地概括它们，例如“直播了 5 个多小时，内容为玩 Galgame”，不要把标题、日期和秒表时长原样串成一句。',
        '不要写“仅据标题可知”“具体内容无法从现有信息判断/确认”“暂无字幕/无字幕”“无法判断”等保守说明，也不要在每条要点重复视频的完整标题；界面和导出自带标注。不要编造资料里没有的剧情、人物、评价或结果。',
        '只输出严格 JSON：{"points":["..."]}',
        '', parts.join('\n').slice(0, 18000),
      ].join('\n');
      const raw = await this._callModel(selection, '你是一名自然、简洁的中文日报编辑，根据给定的字幕摘要、标题速览和动态原文写今日速览，不编造资料里没有的内容。', user, signal);
      const data = parseModelJson(raw);
      const points = (Array.isArray(data.points) ? data.points : []).map((item) => String(item).trim()).filter(Boolean).slice(0, 5);
      if (points.length) return { points, usedModel: true };
    } catch { /* a failed overview should not discard the per-item summaries */ }
    return { points: fallback, usedModel: false };
  }

  async _buildReport(date, signal, { forceSubtitleRetry = false } = {}) {
    const subscriptions = new Map(this.state.subscriptions.map((sub) => [Number(sub.mid), sub]));
    const videos = Object.values(this.state.videos)
      .filter((video) => subscriptions.has(Number(video.ownerMid)) && reportDateForVideo(video) === date)
      .sort((a, b) => b.pubdate - a.pubdate);
    const selection = this._currentSelection();
    const previous = this.state.reports[date];
    const itemSignature = (list) => (list ?? []).map((item) => (item.kind === 'dynamic'
      ? `d:${item.id}:${item.text ?? ''}`
      : `v:${item.bvid}:${item.summary ?? (item.brief?.summary ? `brief:${item.brief.promptVersion ?? 1}:${item.brief.summary}` : '')}`)).join('\n');
    const items = [];
    let summaryUsedModel = false;
    let briefUsedModel = false;
    for (const video of videos) {
      signal?.throwIfAborted?.();
      const sub = subscriptions.get(Number(video.ownerMid));
      const base = {
        kind: 'video',
        bvid: video.bvid, title: video.title, ownerName: video.ownerName || sub?.name || '', ownerMid: video.ownerMid,
        pubdate: video.pubdate, durationSec: video.durationSec || 0, cover: video.cover || '', url: video.url, tname: video.tname || '',
      };
      if (video.summary) {
        items.push({ ...base, summaryStatus: 'ok', summary: video.summary.summary, points: video.summary.points ?? [], highlights: video.summary.highlights ?? [], subtitle: { lan: video.subtitle?.lan || '', lanDoc: video.subtitle?.lanDoc || '' }, model: video.summary.model || null });
        continue;
      }
      try {
        const subtitleState = await this._prepareSubtitle(video, signal, { force: forceSubtitleRetry });
        if (subtitleState === 'ready') {
          const summary = await this._summarizeVideo(video, video.subtitle.lines, selection, signal);
          video.summary = { ...summary, model: selection, generatedAt: Date.now() };
          video.summaryError = null;
          summaryUsedModel = true;
          items.push({ ...base, summaryStatus: 'ok', summary: summary.summary, points: summary.points, highlights: summary.highlights, subtitle: { lan: video.subtitle.lan || '', lanDoc: video.subtitle.lanDoc || '' }, model: selection });
        } else if (subtitleState === 'none') {
          let brief = null;
          try {
            const titleBrief = await this._titleBrief(video, selection, signal);
            brief = titleBrief.brief;
            if (titleBrief.generated) briefUsedModel = true;
          } catch (error) {
            if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') throw error;
            video.briefError = {
              message: String(error?.message || '标题速览生成失败').slice(0, 240),
              code: error?.code || 'ERROR', at: Date.now(),
            };
          }
          const item = {
            ...base, summaryStatus: 'no_subtitle', message: 'B 站暂未提供可用中文字幕，稍后重试',
            retryAt: video.subtitle?.nextRetryAt ?? null, attempts: video.subtitle?.attempts ?? 0,
          };
          if (brief) {
            item.brief = {
              summary: brief.summary, model: brief.model || null, generatedAt: brief.generatedAt || null,
              basis: 'title-duration', promptVersion: brief.promptVersion,
            };
          }
          if (video.briefError?.message) item.briefError = video.briefError.message;
          items.push(item);
        } else {
          items.push({ ...base, summaryStatus: 'error', message: video.subtitle.error || '字幕获取失败', retryAt: video.subtitle?.nextRetryAt ?? null, attempts: video.subtitle?.attempts ?? 0 });
        }
      } catch (error) {
        if (error instanceof BiliError && error.code === 'AUTH_REQUIRED') { await this._save().catch(() => {}); throw error; }
        const message = String(error?.message || '处理失败').slice(0, 240);
        video.summaryError = { message, code: error?.code || 'ERROR', at: Date.now() };
        items.push({ ...base, summaryStatus: 'error', message });
      }
      await this._save();
    }

    const dynamicItems = [];
    for (const dynamic of Object.values(this.state.dynamics ?? {})) {
      if (!subscriptions.has(Number(dynamic.ownerMid)) || !(Number(dynamic.pubdate) > 0)) continue;
      if (subscriptions.get(Number(dynamic.ownerMid))?.filters?.includeDynamics === false) continue;
      if (shanghaiDate(dynamic.pubdate) !== date) continue;
      dynamicItems.push(dynamic);
    }
    dynamicItems.sort((a, b) => b.pubdate - a.pubdate);
    for (const dynamic of dynamicItems) {
      const sub = subscriptions.get(Number(dynamic.ownerMid));
      items.push({
        kind: 'dynamic', id: dynamic.id, type: dynamic.type, pinned: Boolean(dynamic.pinned),
        title: dynamic.title || 'B 站动态', text: dynamic.text || '', images: dynamic.images ?? [],
        ownerName: dynamic.ownerName || sub?.name || '', ownerMid: dynamic.ownerMid,
        pubdate: dynamic.pubdate, url: dynamic.url || `https://www.bilibili.com/opus/${dynamic.id}`,
        ...(dynamic.video ? { video: dynamic.video } : {}),
        ...(dynamic.origin ? { origin: dynamic.origin } : {}),
        summaryStatus: 'dynamic',
      });
    }
    items.sort((a, b) => Number(b.pubdate) - Number(a.pubdate));

    const videoItems = items.filter((item) => item.kind !== 'dynamic');
    const okItems = videoItems.filter((item) => item.summaryStatus === 'ok');
    const briefItems = videoItems.filter((item) => item.summaryStatus === 'no_subtitle' && item.brief?.summary);
    const dynamicReportItems = items.filter((item) => item.kind === 'dynamic');
    let points = [];
    let overviewUsedModel = false;
    let reusedOverview = false;
    if (okItems.length || briefItems.length || dynamicReportItems.length) {
      if (previous?.overview?.points?.length && itemSignature(previous.items) === itemSignature(items)) {
        points = previous.overview.points;
        reusedOverview = true;
      } else {
        const overview = await this._overviewPoints(date, okItems, dynamicReportItems, selection, signal, briefItems);
        points = overview.points;
        overviewUsedModel = overview.usedModel;
      }
    }
    // Attribute a model only when the model actually wrote something this run
    // (a new subtitle summary, a new title brief or a new overview), or when a
    // previously model-written overview is being reused verbatim. Cached
    // summaries/briefs alone must not be re-attributed to the current default
    // model: switching the default model and regenerating with everything
    // cached performs zero model calls and should keep the original signature.
    const modelWrittenThisRun = summaryUsedModel || briefUsedModel || overviewUsedModel;
    let reportModel = null;
    if (modelWrittenThisRun) {
      reportModel = selection
        || okItems.find((item) => item.model)?.model
        || briefItems.find((item) => item.brief?.model)?.brief.model
        || null;
    } else if (reusedOverview && previous?.model) {
      reportModel = previous.model;
    } else {
      reportModel = okItems.find((item) => item.model)?.model
        || briefItems.find((item) => item.brief?.model)?.brief.model
        || null;
    }
    const report = {
      date, generatedAt: Date.now(),
      ...(reportModel ? { model: reportModel } : {}),
      overview: {
        newVideos: videoItems.length, newDynamics: dynamicReportItems.length,
        streamers: new Set(items.map((item) => item.ownerMid)).size, points,
      },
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
      const report = await this._buildReport(date, signal, { forceSubtitleRetry: true });
      return {
        report,
        sync: {
          added: syncResult.added, checked: syncResult.checked, dynamicsAdded: syncResult.dynamicsAdded,
          results: syncResult.results, subtitleRetry: syncResult.subtitleRetry,
        },
      };
    });
  }

  async getReport(input = {}) {
    await this._ensureState();
    const date = input.date ? normalizeReportDate(input.date, this.now()) : yesterdayShanghai(this.now());
    return { date, report: this.state.reports[date] ?? null };
  }

  _reportMarkdown(report) {
    const stamp = (seconds) => new Date((Number(seconds) + SHANGHAI_OFFSET) * 1000).toISOString().slice(0, 19).replace('T', ' ');
    const lines = [`# ${report.date} Live Subscriber 日报`, ''];
    const meta = [`生成时间：${stamp(report.generatedAt / 1000)}（Asia/Shanghai）`];
    if (report.model?.provider && report.model?.model) meta.push(`模型：${report.model.provider}/${report.model.model}`);
    lines.push(`> ${meta.join(' ｜ ')}`, '');
    lines.push(`新增已收录视频 ${report.overview?.newVideos ?? 0} 条，UP 主动态 ${report.overview?.newDynamics ?? 0} 条，来自 ${report.overview?.streamers ?? 0} 位 UP 主。`, '');
    if (report.overview?.points?.length) {
      lines.push('## 今日速览', '');
      for (const point of report.overview.points) lines.push(`- ${point}`);
      lines.push('');
    }
    const videoItems = (report.items ?? []).filter((item) => item.kind !== 'dynamic');
    const dynamicItems = (report.items ?? []).filter((item) => item.kind === 'dynamic');
    if (!videoItems.length && !dynamicItems.length) lines.push('当天没有已收录的新增内容。', '');
    if (videoItems.length) {
      lines.push('## 收录视频', '');
      for (const item of videoItems) {
        lines.push(`### ${item.title}`, '');
        lines.push(`UP 主：${item.ownerName} ｜ 发布时间：${stamp(item.pubdate)} ｜ [原视频](${item.url})`, '');
        if (item.summaryStatus === 'ok') {
          lines.push(item.summary, '');
          for (const point of item.points ?? []) lines.push(`- ${point}`);
          if (item.points?.length) lines.push('');
          for (const highlight of item.highlights ?? []) lines.push(`- [${highlight.time}] ${highlight.note}`);
          if (item.highlights?.length) lines.push('');
          lines.push(`字幕：${item.subtitle?.lanDoc || item.subtitle?.lan || 'B 站中文字幕'} ｜ 模型：${item.model?.provider && item.model?.model ? `${item.model.provider}/${item.model.model}` : '未记录'}`, '');
        } else if (item.summaryStatus === 'no_subtitle') {
          if (item.brief?.summary) {
            lines.push(`**标题速览（根据标题与时长整理）**：${item.brief.summary}`, '');
            const briefModel = item.brief.model?.provider && item.brief.model?.model
              ? `${item.brief.model.provider}/${item.brief.model.model}` : '';
            if (briefModel) lines.push(`> 标题速览模型：${briefModel}`, '');
          }
          if (item.briefError) lines.push(`> 标题速览生成失败：${item.briefError}`, '');
          lines.push('> 无可用字幕：B 站暂未提供这条视频的中文字幕；字幕可用后会自动重试并生成完整总结。', '');
        } else {
          lines.push(`> 生成失败：${item.message || '未知错误'}`, '');
        }
      }
    }
    if (dynamicItems.length) {
      lines.push('## UP 主动态', '');
      for (const item of dynamicItems) {
        lines.push(`### ${item.title || 'B 站动态'}`, '');
        lines.push(`UP 主：${item.ownerName} ｜ 发布时间：${stamp(item.pubdate)} ｜ [查看动态](${item.url})`, '');
        if (item.text) lines.push(item.text, '');
        if (item.images?.length) {
          lines.push(item.images.map((url, index) => `![配图 ${index + 1}](${url})`).join('\n'), '');
        }
        if (item.origin) {
          lines.push(`> 转发自 @${item.origin.authorName || 'B站用户'}：${item.origin.title || ''}`, '');
          if (item.origin.text) lines.push(...item.origin.text.split('\n').map((line) => `> ${line}`), '');
          if (item.origin.images?.length) {
            lines.push('', item.origin.images.map((url, index) => `![转发配图 ${index + 1}](${url})`).join('\n'));
          }
          lines.push('');
        }
      }
    }
    return `${lines.join('\n').trimEnd()}\n`;
  }

  async exportReport(input = {}) {
    await this._ensureState();
    const date = input.date ? normalizeReportDate(input.date, this.now()) : yesterdayShanghai(this.now());
    const report = this.state.reports[date];
    if (!report) throw new BiliError('这个日期还没有日报，无法导出', 'REPORT_NOT_FOUND');
    return {
      date, filename: `${date}-live-subscriber.md`, mime: 'text/markdown;charset=utf-8',
      markdown: this._reportMarkdown(report), report,
    };
  }

  _aggregateMarkdown(aggregate) {
    const label = aggregate.period === 'week' ? '周报' : '月报';
    const range = aggregate.from === aggregate.to ? aggregate.from : `${aggregate.from} 至 ${aggregate.to}`;
    const lines = [`# ${range} Live Subscriber ${label}`, ''];
    lines.push(`> 生成时间：${new Date(aggregate.generatedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })} ｜ 模型：${aggregate.model ? `${aggregate.model.provider}/${aggregate.model.model}` : '未记录'}`, '');
    lines.push('## 周期统计', '');
    lines.push(`- 已生成日报：${aggregate.stats.days} / ${aggregate.stats.totalDays} 天`);
    lines.push(`- 新增已收录视频：${aggregate.stats.newVideos} 条（字幕总结 ${aggregate.stats.okVideos}，无字幕 ${aggregate.stats.noSubtitle} 条，其中标题速览 ${aggregate.stats.briefVideos ?? 0} 条，失败 ${aggregate.stats.errors}）`);
    lines.push(`- UP 主动态：${aggregate.stats.newDynamics} 条`);
    lines.push(`- 涉及 UP 主：${aggregate.stats.streamers} 位`, '');
    lines.push('## 周期摘要', '', aggregate.summary, '');
    if (aggregate.points?.length) {
      lines.push('## 周期要点', '');
      for (const point of aggregate.points) lines.push(`- ${point}`);
      lines.push('');
    }
    lines.push('## 来源日报', '');
    for (const date of aggregate.sourceDates) lines.push(`- ${date}`);
    return `${lines.join('\n').trimEnd()}\n`;
  }

  /**
   * Aggregate existing daily reports for one Asia/Shanghai natural week or
   * month. The overview is written by the current default model and the last
   * aggregate per period is persisted alongside the report index.
   */
  async aggregateReport(input = {}) {
    return this._enqueue(async () => {
      const period = input.period ?? 'week';
      if (!['week', 'month'].includes(period)) throw new BiliError('聚合周期只能是 week 或 month', 'BAD_PERIOD');
      const anchor = input.date ? normalizeReportDate(input.date, this.now()) : todayShanghai(this.now());
      const { from, to } = reportPeriodRange(period, anchor, this.now());
      const sourceDates = Object.keys(this.state.reports).filter((date) => date >= from && date <= to).sort();
      if (!sourceDates.length) throw new BiliError('所选周期内还没有日报，请先生成或回填日报', 'NO_REPORTS');
      const reports = sourceDates.map((date) => this.state.reports[date]);
      const items = reports.flatMap((report) => Array.isArray(report.items) ? report.items : []);
      const videos = items.filter((item) => item.kind !== 'dynamic');
      const dynamics = items.filter((item) => item.kind === 'dynamic');
      const stats = {
        days: reports.length,
        totalDays: Math.round((calendarUtc(to) - calendarUtc(from)) / 86400000) + 1,
        newVideos: videos.length,
        newDynamics: dynamics.length,
        okVideos: videos.filter((item) => item.summaryStatus === 'ok').length,
        noSubtitle: videos.filter((item) => item.summaryStatus === 'no_subtitle').length,
        briefVideos: videos.filter((item) => item.summaryStatus === 'no_subtitle' && item.brief?.summary).length,
        errors: videos.filter((item) => item.summaryStatus === 'error').length,
        streamers: new Set(items.map((item) => Number(item.ownerMid))).size,
      };
      const selection = this._currentSelection();
      const digest = [];
      for (const report of reports) {
        digest.push(`## ${report.date}`);
        if (report.overview?.points?.length) digest.push(`速览：${report.overview.points.join('；')}`);
        for (const item of report.items ?? []) {
          if (item.kind === 'dynamic') {
            digest.push(`动态 @${item.ownerName}《${item.title}》：${compactPromptText(item.text || item.title, 220)}`);
          } else if (item.summaryStatus === 'ok') {
            digest.push(`视频《${item.title}》（${item.ownerName}）：${compactPromptText(item.summary, 260)}`);
          } else if (item.summaryStatus === 'no_subtitle') {
            const brief = compactPromptText(item.brief?.summary || '', 220);
            digest.push(`视频《${item.title}》（${item.ownerName}）：${brief ? `标题速览：${brief}` : '标题速览尚未生成'}`);
          } else {
            digest.push(`视频《${item.title}》（${item.ownerName}）：生成失败`);
          }
        }
      }
      const user = [
        `请根据下面 ${from} 至 ${to}（Asia/Shanghai）的 Live Subscriber 日报，写一份中文${period === 'week' ? '周报' : '月报'}聚合。`,
        `统计：已生成 ${stats.days}/${stats.totalDays} 天日报，视频 ${stats.newVideos} 条（字幕总结 ${stats.okVideos} 条，标题速览 ${stats.briefVideos} 条），UP 主动态 ${stats.newDynamics} 条，涉及 ${stats.streamers} 位 UP 主。`,
        '输出严格 JSON（不要 Markdown 围栏）：{"summary":"200-400字的中文周期摘要","points":["3到5条周期要点，每条一句话"]}。',
        '只根据资料中实际出现的内容概括，不要编造；没有内容的日期不能当作有更新。标题速览给出的是标题所显示的主题和时长，请自然概括（如“直播了5个多小时，内容为Galgame”），不要补充标题之外的剧情、人物或评价，也不要写“仅据标题可知/无法判断/无可用字幕”等免责声明或保留措辞。',
        '', digest.join('\n').slice(0, 16000),
      ].join('\n');
      const raw = await this._callModel(selection, '你是一名自然、简洁的中文周期内容编辑，根据给定日报资料写聚合，不编造未出现的内容。', user, input.signal);
      const parsed = parseAggregateOutput(raw);
      const generatedAt = Date.now();
      const aggregate = {
        key: `${period}:${from}`, period, from, to, generatedAt, model: selection,
        sourceDates, stats, summary: parsed.summary, points: parsed.points,
      };
      this.state.aggregates[`${period}:${from}`] = aggregate;
      await this._save();
      return {
        aggregate, filename: `${period}-${from}-${to}-live-subscriber.md`, mime: 'text/markdown;charset=utf-8',
        markdown: this._aggregateMarkdown(aggregate),
      };
    });
  }

  async dispatch(endpoint, payload = {}, signal) {
    const args = { ...(payload && typeof payload === 'object' ? payload : {}), signal };
    switch (endpoint) {
      case 'status': return this.getStatus();
      case 'login.start': return this.loginStart();
      case 'login.poll': return this.loginPoll(payload ?? {});
      case 'login.logout': return this.logout();
      case 'subscriptions.search': return this.searchUsers(args);
      case 'subscriptions.add': return this.addSubscription(payload ?? {});
      case 'subscriptions.update': return this.updateSubscription(payload ?? {});
      case 'subscriptions.remove': return this.removeSubscription(payload ?? {});
      case 'sync': return this.sync(args);
      case 'report.generate': return this.generateReport(args);
      case 'report.get': return this.getReport(payload ?? {});
      case 'report.export': return this.exportReport(payload ?? {});
      case 'report.aggregate': return this.aggregateReport(args);
      case 'notifications.config': return this.setNotificationsEnabled(payload ?? {});
      case 'notifications.next': {
        // The dock badge polls this endpoint every two seconds. Piggyback a tiny
        // auth summary so the badge can hint "not signed in / sign-in expired"
        // without a second RPC; nextNotification() keeps its documented shape.
        const result = await this.nextNotification();
        return { ...result, auth: await this.getAuthSummary() };
      }
      case 'notifications.dismiss': return this.dismissNotification(payload ?? {});
      default: throw new BiliError(`未知的接口：${endpoint}`, 'UNKNOWN_ENDPOINT');
    }
  }
}

export { toErrorPayload };
