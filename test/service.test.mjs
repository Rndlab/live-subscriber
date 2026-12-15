import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { BiliError } from '../lib/bilibili.js';
import {
  CREDENTIAL_KEY, DEFAULT_KEYWORDS, LiveSubscriberService, isReplayCollection, normalizeFilters, normalizeReportDate,
  parseSummaryOutput, shanghaiDate, todayShanghai, transcriptForModel, yesterdayShanghai,
} from '../lib/service.js';

const DAY = 86400;
const NOW = Date.UTC(2026, 11, 15, 4, 0, 0); // 2026-12-15 12:00 in Asia/Shanghai
const NOW_SEC = Math.floor(NOW / 1000);
const YESTERDAY = '2026-12-14';
const YESTERDAY_PUB = Date.UTC(2026, 11, 14, 12, 0, 0) / 1000; // 2026-12-14 20:00 in Asia/Shanghai
const TODAY_PUB = Date.UTC(2026, 11, 15, 1, 0, 0) / 1000; // 2026-12-15 09:00 in Asia/Shanghai

async function makeDir(t) {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'live-subscriber-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

function assertJsonValue(value, where, seen = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    if (Number.isFinite(value)) return;
    throw new TypeError(`credentials-local: ${where} holds a non-finite number`);
  }
  if (typeof value === 'object') {
    if (seen.has(value)) throw new TypeError(`credentials-local: ${where} is cyclic`);
    if (Object.getPrototypeOf(value) === Object.prototype || Array.isArray(value)) {
      seen.add(value);
      for (const nested of Object.values(value)) assertJsonValue(nested, where, seen);
      seen.delete(value);
      return;
    }
  }
  throw new TypeError(`credentials-local: ${where} holds a value JSON cannot represent`);
}

function makeCredentials(initial = {}) {
  const records = new Map(Object.entries(initial));
  const calls = { reads: 0, writes: 0, deletes: 0 };
  return {
    records, calls,
    async readRecord(key) { calls.reads++; return records.get(key); },
    async modifyRecord(key, mutate) {
      calls.writes++;
      const next = await mutate(records.get(key));
      if (next !== undefined) {
        // Match the real credentials-local store: nested undefined and other
        // non-JSON values must be rejected before the record is persisted.
        assertJsonValue(next.payload, `record "${key}" payload`);
        records.set(key, next);
      }
      return records.get(key);
    },
    async deleteRecord(key) { calls.deletes++; records.delete(key); },
  };
}

function fakeLlm(responder) {
  const calls = [];
  return {
    calls,
    async stream(options) {
      calls.push(options);
      const output = responder(options, calls.length - 1);
      return (async function* generate() {
        if (Array.isArray(output)) {
          for (const chunk of output) yield chunk;
        } else if (typeof output === 'string') {
          yield { type: 'text-delta', text: output };
          yield { type: 'finish', reason: { kind: 'stop' } };
        }
      })();
    },
  };
}

function makeCtx({ credentials = makeCredentials(), llm, selection = null } = {}) {
  return {
    credentials,
    llm: llm ?? { stream: async () => { throw new Error('model must not be called'); } },
    agentDefaultModel: { currentSelection: () => selection },
  };
}

function subscription(overrides = {}) {
  return {
    mid: 42, name: '测试主播', face: '', filters: { mode: 'all', keywords: [], seasonId: null },
    baselineAt: NOW_SEC, createdAt: NOW - 100000, lastSyncAt: null, lastError: null, ...overrides,
  };
}

function video(bvid = 'BV1', overrides = {}) {
  return {
    bvid, title: '直播回放：测试直播', description: '', cover: 'https://i0.hdslb.com/cover.jpg',
    durationSec: 3600, pubdate: YESTERDAY_PUB, tname: '直播', ownerMid: 42, ownerName: '测试主播',
    url: `https://www.bilibili.com/video/${bvid}`, discoveredAt: NOW,
    subtitle: { status: 'ready', lan: 'ai-zh', lanDoc: 'AI 字幕', lines: [{ from: 65, to: 70, text: '今天我们聊了三件事。' }] },
    summary: null, ...overrides,
  };
}

test('date, filter, transcript and summary parsing helpers follow the documented rules', () => {
  assert.equal(shanghaiDate(NOW_SEC), '2026-12-15');
  assert.equal(shanghaiDate(Date.UTC(2026, 11, 14, 16, 0, 0) / 1000), '2026-12-15');
  assert.equal(yesterdayShanghai(NOW), YESTERDAY);
  assert.equal(todayShanghai(NOW), '2026-12-15');
  assert.equal(todayShanghai(Date.UTC(2026, 11, 14, 15, 59, 59)), '2026-12-14');
  assert.equal(normalizeReportDate(undefined, NOW), YESTERDAY);
  assert.equal(normalizeReportDate('2026-12-13', NOW), '2026-12-13');
  assert.equal(normalizeReportDate('2026-12-15', NOW), '2026-12-15');
  assert.equal(normalizeReportDate('2024-02-29', NOW), '2024-02-29');
  for (const invalid of ['2026-2-1', '2026-02-30', '2026-12-16', '2026-12-20', 'not-a-date']) {
    assert.throws(() => normalizeReportDate(invalid, NOW), (error) => error.code === 'BAD_DATE', invalid);
  }

  assert.deepEqual(normalizeFilters({}), { mode: 'keywords', keywords: DEFAULT_KEYWORDS, seasonId: null });
  assert.deepEqual(
    normalizeFilters({ keywords: ' 直播回放, 录播，直播回放、 字幕版 ' }),
    { mode: 'keywords', keywords: ['直播回放', '录播', '字幕版'], seasonId: null },
  );
  assert.deepEqual(normalizeFilters({ keywords: [] }), { mode: 'keywords', keywords: DEFAULT_KEYWORDS, seasonId: null });
  assert.deepEqual(normalizeFilters({ mode: 'all', keywords: ['ignored'] }), { mode: 'all', keywords: [], seasonId: null });
  assert.deepEqual(normalizeFilters({ mode: 'collection', seasonId: 123 }), { mode: 'collection', keywords: [], seasonId: '123' });
  assert.throws(() => normalizeFilters({ mode: 'collection' }), (error) => error.code === 'BAD_FILTER');
  assert.deepEqual(
    normalizeFilters({}, { mode: 'keywords', keywords: ['旧关键词'], seasonId: null }),
    { mode: 'keywords', keywords: ['旧关键词'], seasonId: null },
  );
  assert.deepEqual(
    normalizeFilters({}, { mode: 'collection', keywords: [], seasonId: '88' }),
    { mode: 'collection', keywords: [], seasonId: '88' },
  );

  assert.equal(
    transcriptForModel([{ from: 65.9, to: 70, text: '今天我们聊了三件事。' }, { from: 3605, to: 3610, text: '第二句' }]),
    '[01:05] 今天我们聊了三件事。\n[1:00:05] 第二句',
  );
  const long = Array.from({ length: 600 }, (_, index) => ({ from: index * 3, text: `第${index}行字幕内容` }));
  const compact = transcriptForModel(long, 5000);
  assert.ok(compact.includes('[中间内容因篇幅省略]'));
  assert.ok(compact.length < long.map((line) => line.text).join('\n').length);
  assert.ok(compact.startsWith('[00:00] 第0行字幕内容'));
  assert.ok(compact.endsWith('[29:57] 第599行字幕内容'));

  const raw = `\`\`\`json\n${JSON.stringify({
    summary: ' 这是摘要。 ', points: ['一', '二', '三', '四', '五', '六'],
    highlights: [
      { time: '01:05', note: '亮点一' }, { time: 'bad', note: '无效' }, { time: '1:00:05', note: '亮点二' },
      { time: '12:30', note: '亮点三' }, { time: '02:00', note: '亮点四' }, { time: '03:00', note: '' },
    ],
  })}\n\`\`\``;
  assert.deepEqual(parseSummaryOutput(raw), {
    summary: '这是摘要。', points: ['一', '二', '三', '四', '五'],
    highlights: [{ time: '01:05', note: '亮点一' }, { time: '1:00:05', note: '亮点二' }, { time: '12:30', note: '亮点三' }],
  });
  assert.throws(() => parseSummaryOutput('这不是 JSON'), (error) => error.code === 'MODEL_BAD_OUTPUT');
  assert.throws(() => parseSummaryOutput('{"summary":""}'), (error) => error.code === 'MODEL_BAD_OUTPUT');
});

test('QR login stores only the grant in credentials and logout removes it', async (t) => {
  const credentials = makeCredentials();
  const ctx = makeCtx({ credentials });
  const service = new LiveSubscriberService(ctx, { dataDir: await makeDir(t), now: () => NOW });
  let pollCode = 86101;
  const fake = {
    async qrGenerate() { return { url: 'https://example.test/qr', qrcode_key: 'qr-key-1' }; },
    async qrPoll(key) { assert.equal(key, 'qr-key-1'); return { data: { code: pollCode, message: '' } }; },
    async nav() { return { mid: 1001, uname: '测试UP主', face: 'https://face.example/x.jpg' }; },
    snapshot() { return { cookies: { SESSDATA: 'session-secret', bili_jct: 'csrf' }, refreshToken: 'refresh-token' }; },
  };
  service._newClient = () => fake;

  const started = await service.loginStart();
  assert.equal(started.qrcodeKey, 'qr-key-1');
  assert.equal(started.url, 'https://example.test/qr');
  assert.match(started.image, /^data:image\/png;base64,/);
  assert.ok(started.image.length > 100);
  await assert.rejects(service.loginPoll({ qrcodeKey: 'unknown-key' }), (error) => error.code === 'QR_EXPIRED');
  assert.equal((await service.loginPoll({ qrcodeKey: 'qr-key-1' })).status, 'waiting');
  pollCode = 86090;
  assert.equal((await service.loginPoll({ qrcodeKey: 'qr-key-1' })).status, 'scanned');

  pollCode = 0;
  const confirmed = await service.loginPoll({ qrcodeKey: 'qr-key-1' });
  assert.equal(confirmed.status, 'confirmed');
  assert.equal(confirmed.account.mid, 1001);
  assert.equal(confirmed.account.uname, '测试UP主');
  assert.equal(confirmed.account.needsRelogin, false);
  assert.deepEqual(credentials.records.get(CREDENTIAL_KEY), {
    kind: 'grant',
    payload: { cookies: { SESSDATA: 'session-secret', bili_jct: 'csrf' }, refreshToken: 'refresh-token' },
  });
  await assert.rejects(service.loginPoll({ qrcodeKey: 'qr-key-1' }), (error) => error.code === 'QR_EXPIRED');

  const status = await service.getStatus();
  assert.equal(status.hasCredential, true);
  assert.equal(status.account.hasCredential, true);
  assert.equal(status.account.mid, 1001);
  assert.equal(status.yesterday, YESTERDAY);
  const persisted = await readFile(path.join(service.home, 'data.json'), 'utf8');
  assert.ok(!persisted.includes('session-secret'));
  assert.ok(!persisted.includes('refresh-token'));
  assert.ok(!persisted.includes('SESSDATA'));

  pollCode = 86038;
  await service.loginStart();
  const expired = await service.loginPoll({ qrcodeKey: 'qr-key-1' });
  assert.equal(expired.status, 'expired');
  await assert.rejects(service.loginPoll({ qrcodeKey: 'qr-key-1' }), (error) => error.code === 'QR_EXPIRED');

  await service.logout();
  assert.equal(credentials.records.has(CREDENTIAL_KEY), false);
  assert.equal(credentials.calls.deletes, 1);
  const after = await service.getStatus();
  assert.equal(after.hasCredential, false);
  assert.equal(after.account, null);
});

test('without a saved credential, status is usable and protected operations return AUTH_REQUIRED', async (t) => {
  const ctx = makeCtx({ credentials: makeCredentials(), selection: { provider: 'deepseek', model: 'deepseek-chat' } });
  const service = new LiveSubscriberService(ctx, { dataDir: await makeDir(t), now: () => NOW });
  const status = await service.dispatch('status', {});
  assert.equal(status.hasCredential, false);
  assert.equal(status.account, null);
  assert.deepEqual(status.defaultModel, { provider: 'deepseek', model: 'deepseek-chat' });
  await assert.rejects(service.addSubscription({ mid: 42, mode: 'all' }), (error) => error.code === 'AUTH_REQUIRED');
  await assert.rejects(service.dispatch('does.not.exist', {}), (error) => error.code === 'UNKNOWN_ENDPOINT');
});

test('subscriptions normalize filters and sync only adds new matching uploads unless backfilling', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const llm = fakeLlm((options) => {
    const prompt = options.messages?.[0]?.content?.[0]?.text ?? '';
    return prompt.includes('请为下面这条')
      ? JSON.stringify({ summary: '这是一段测试直播回放的中文摘要。', points: ['测试要点一', '测试要点二'], highlights: [] })
      : JSON.stringify({ points: ['测试速览一', '测试速览二'] });
  });
  const ctx = makeCtx({ credentials, llm, selection: { provider: 'deepseek', model: 'deepseek-chat' } });
  const service = new LiveSubscriberService(ctx, { dataDir: await makeDir(t), now: () => NOW });
  let uploads = [];
  let detailCalls = 0;
  const fake = {
    async userCard(mid) { return { mid, uname: `UP ${mid}`, face: '', fans: 10 }; },
    async uploadsPage(mid, page, pageSize) {
      assert.equal(page, 1);
      assert.equal(pageSize, 30);
      if (mid === 77) {
        return [{ bvid: 'BVKW', title: '周末聊天', description: '', tname: '生活', pubdate: NOW_SEC + 200, durationSec: 100, cover: '' }];
      }
      return uploads;
    },
    async videoDetail(bvid) {
      if (bvid === 'BVKW') {
        detailCalls++;
        return { aid: 7, cid: 8, desc: '普通直播，带字幕版回顾', tname: '生活', durationSec: 100, pubdate: NOW_SEC + 200, cover: '' };
      }
      const stored = service.state.videos[bvid];
      return { aid: 100, cid: 200 + Object.keys(service.state.videos).indexOf(bvid), desc: '', tname: '直播', durationSec: 60, pubdate: stored?.pubdate ?? NOW_SEC, cover: '' };
    },
    async subtitleMeta() { return [{ lan: 'ai-zh', lan_doc: 'AI 字幕', subtitle_url: 'https://example.test/subtitle.json' }]; },
    async subtitleBody() { return [{ from: 5, to: 10, text: '这是一段用于测试的直播字幕。' }]; },
    async videoTags(bvid) { assert.equal(bvid, 'BVKW'); return ['聊天', '日常']; },
    async collectionPage() { throw new Error('collectionPage should not be called'); },
    async collectionDirectory() { return { items: [], page: { num: 1, size: 20, total: 0 } }; },
    async seriesPage() { throw new Error('seriesPage should not be called'); },
  };
  service._newClient = () => fake;

  const first = await service.addSubscription({ mid: 42, mode: 'all' });
  assert.equal(first.name, 'UP 42');
  assert.deepEqual(first.filters, { mode: 'all', keywords: [], seasonId: null });
  assert.equal(first.baselineAt, NOW_SEC);
  await assert.rejects(service.addSubscription({ mid: 42, mode: 'all' }), (error) => error.code === 'ALREADY_SUBSCRIBED');
  await assert.rejects(service.addSubscription({ mid: 'abc' }), (error) => error.code === 'BAD_UID');

  const updated = await service.updateSubscription({ mid: 42, mode: 'collection', seasonId: '123' });
  assert.deepEqual(updated.filters, { mode: 'collection', keywords: [], seasonId: '123' });
  // Editing only keywords on an existing collection subscription keeps its seasonId.
  assert.deepEqual((await service.updateSubscription({ mid: 42, mode: 'collection' })).filters.seasonId, '123');
  const keywordSub = await service.updateSubscription({ mid: 42, mode: 'keywords', keywords: ['直播回放', '录播'] });
  assert.deepEqual(keywordSub.filters, { mode: 'keywords', keywords: ['直播回放', '录播'], seasonId: null });
  await assert.rejects(service.updateSubscription({ mid: 42, mode: 'collection' }), (error) => error.code === 'BAD_FILTER');
  const allAgain = await service.updateSubscription({ mid: 42, mode: 'all' });
  assert.deepEqual(allAgain.filters, { mode: 'all', keywords: [], seasonId: null });

  uploads = [
    { bvid: 'BVOLD', title: '旧录像', description: '', tname: '直播', pubdate: NOW_SEC - 100, durationSec: 60, cover: '' },
    { bvid: 'BVNEW', title: '新录像', description: '', tname: '直播', pubdate: NOW_SEC + 100, durationSec: 60, cover: '' },
    { bvid: 'BVFUTURE', title: '未来录像', description: '', tname: '直播', pubdate: NOW_SEC + 7200, durationSec: 60, cover: '' },
  ];
  const synced = await service.sync({ mid: 42 });
  assert.equal(synced.mode, 'new');
  assert.equal(synced.added, 1);
  assert.equal(synced.checked, 3);
  assert.deepEqual(synced.results[0], {
    mid: 42, ok: true, checked: 3, added: 1, skipped: 1, duplicates: 0, pages: 1, replayCollections: [], warnings: [],
  });
  assert.ok(service.state.videos.BVNEW);
  assert.equal(service.state.videos.BVNEW.subtitle.status, 'pending');
  assert.equal(service.state.videos.BVNEW.url, 'https://www.bilibili.com/video/BVNEW');
  assert.equal(service.state.videos.BVOLD, undefined);
  assert.equal(service.state.videos.BVFUTURE, undefined);
  assert.ok(service.state.subscriptions[0].lastSyncAt > 0);
  assert.equal(service.state.subscriptions[0].lastError, null);

  const repeat = await service.sync({ mid: 42 });
  assert.equal(repeat.added, 0);
  assert.equal(repeat.results[0].duplicates, 1);
  assert.equal(repeat.results[0].skipped, 1);

  uploads = [
    { bvid: 'BVH1', title: '一天前', description: '', tname: '直播', pubdate: NOW_SEC - DAY, durationSec: 60, cover: '' },
    { bvid: 'BVH2', title: '两天前', description: '', tname: '直播', pubdate: NOW_SEC - 2 * DAY, durationSec: 60, cover: '' },
    { bvid: 'BVHOLD', title: '四天前', description: '', tname: '直播', pubdate: NOW_SEC - 4 * DAY, durationSec: 60, cover: '' },
  ];
  const backfilled = await service.sync({ mid: 42, mode: 'backfill', days: 3 });
  assert.equal(backfilled.mode, 'backfill');
  assert.equal(backfilled.days, 3);
  assert.equal(backfilled.added, 2);
  assert.equal(backfilled.results[0].added, 2);
  assert.equal(backfilled.results[0].skipped, 1);
  assert.ok(service.state.videos.BVH1);
  assert.ok(service.state.videos.BVH2);
  assert.equal(service.state.videos.BVHOLD, undefined);
  assert.deepEqual(backfilled.reports.map((report) => [report.date, report.ok, report.newVideos]), [
    ['2026-12-13', true, 1], [YESTERDAY, true, 1], ['2026-12-15', true, 1],
  ]);
  assert.equal(service.state.reports[YESTERDAY].items[0].bvid, 'BVH1');
  assert.equal(service.state.reports[YESTERDAY].items[0].summaryStatus, 'ok');
  assert.equal(service.state.videos.BVH2.summary.summary, '这是一段测试直播回放的中文摘要。');
  await assert.rejects(service.sync({ mid: 42, mode: 'bad' }), (error) => error.code === 'BAD_MODE');
  await assert.rejects(service.sync({ mid: 999 }), (error) => error.code === 'NOT_FOUND');

  const keywords = await service.addSubscription({ mid: 77 });
  assert.deepEqual(keywords.filters, { mode: 'keywords', keywords: DEFAULT_KEYWORDS, seasonId: null });
  const kwResult = await service.sync({ mid: 77 });
  assert.equal(kwResult.added, 1);
  assert.equal(detailCalls, 1);
  assert.equal(service.state.videos.BVKW.description, '普通直播，带字幕版回顾');
  assert.equal(service.state.videos.BVKW.cid, 8);
  assert.equal(service.state.videos.BVKW.aid, 7);

  const removed = await service.removeSubscription({ mid: 77 });
  assert.deepEqual(removed, { ok: true });
  assert.equal(service.state.subscriptions.some((sub) => sub.mid === 77), false);
});

test('an expired cookie is refreshed once and saved; failed refresh marks the account for re-login', async (t) => {
  const grant = { cookies: { SESSDATA: 'old-session' }, bili_jct: 'csrf', refreshToken: 'rt-1' };
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: grant } });
  const ctx = makeCtx({ credentials });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: { mid: 7, uname: 'UP', face: '', needsRelogin: false, updatedAt: NOW }, subscriptions: [], videos: {}, reports: {} },
  });
  let attempts = 0;
  let refreshCalls = 0;
  service._newClient = () => ({
    async userCard(mid) {
      attempts++;
      if (attempts === 1) throw new BiliError('账号未登录', 'AUTH_REQUIRED');
      return { mid, uname: 'UP', face: '', fans: 9 };
    },
    async refreshCookie() {
      refreshCalls++;
      const payload = credentials.records.get(CREDENTIAL_KEY).payload;
      payload.cookies.SESSDATA = 'new-session';
      payload.refreshToken = 'rt-2';
      payload.acTimeValue = 999;
      return payload;
    },
    snapshot() { return credentials.records.get(CREDENTIAL_KEY).payload; },
  });
  const added = await service.addSubscription({ mid: 42, mode: 'all' });
  assert.equal(added.name, 'UP');
  assert.equal(attempts, 2);
  assert.equal(refreshCalls, 1);
  assert.equal(credentials.records.get(CREDENTIAL_KEY).payload.cookies.SESSDATA, 'new-session');
  assert.equal(credentials.records.get(CREDENTIAL_KEY).payload.refreshToken, 'rt-2');
  assert.equal(service.state.account.needsRelogin, false);

  const failedCtx = makeCtx({ credentials: makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'old' } } } }) });
  const failed = new LiveSubscriberService(failedCtx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: { mid: 7, uname: 'UP', face: '', needsRelogin: false, updatedAt: NOW }, subscriptions: [], videos: {}, reports: {} },
  });
  failed._newClient = () => ({
    async userCard() { throw new BiliError('账号未登录', 'AUTH_REQUIRED'); },
    async refreshCookie() { throw new BiliError('refresh token 已失效', 'AUTH_REQUIRED'); },
    snapshot() { return { cookies: {} }; },
  });
  await assert.rejects(failed.addSubscription({ mid: 42, mode: 'all' }), (error) => error.code === 'AUTH_REQUIRED' && /重新扫码登录/.test(error.message));
  assert.equal(failed.state.account.needsRelogin, true);
  const persisted = JSON.parse(await readFile(path.join(failed.home, 'data.json'), 'utf8'));
  assert.equal(persisted.account.needsRelogin, true);
  assert.equal(persisted.subscriptions.length, 0);
});

test('generateReport summarizes yesterday videos through the default model, then reuses summaries on repeat', async (t) => {
  const dir = await makeDir(t);
  const selection = { provider: 'deepseek', model: 'deepseek-chat', reasoningEffort: 'high' };
  const llm = fakeLlm((options) => {
    const prompt = options.messages?.[0]?.content?.[0]?.text ?? '';
    if (prompt.includes('请为下面这条')) {
      return JSON.stringify({
      summary: '本期直播围绕测试主题展开，主播介绍了三个关键内容，并回答了观众的问题。',
      points: ['介绍了测试主题的背景', '演示了主要流程', '回答了观众提问'],
      highlights: [{ time: '01:05', note: '测试主题开场' }, { time: 'not-a-time', note: '无效时间不应该出现在这里' }],
      });
    }
    return JSON.stringify({ points: ['今日要点一', '今日要点二', '今日要点三'] });
  });
  const ctx = makeCtx({ llm, selection });
  const state = {
    version: 1, account: null,
    subscriptions: [subscription()],
    videos: { BV1: video(), BVTODAY: video('BVTODAY', { pubdate: TODAY_PUB }) },
    reports: {},
  };
  const service = new LiveSubscriberService(ctx, { dataDir: dir, now: () => NOW, initialState: state });
  const syncResult = { mode: 'new', days: 3, added: 0, checked: 0, results: [] };
  service._syncInternal = async () => syncResult;

  const result = await service.generateReport({});
  assert.equal(result.report.date, YESTERDAY);
  assert.deepEqual(result.sync, { added: 0, checked: 0, results: [] });
  assert.equal(result.report.overview.newVideos, 1);
  assert.equal(result.report.overview.streamers, 1);
  assert.deepEqual(result.report.overview.points, ['今日要点一', '今日要点二', '今日要点三']);
  assert.equal(result.report.items.length, 1);
  const item = result.report.items[0];
  assert.equal(item.bvid, 'BV1');
  assert.equal(item.summaryStatus, 'ok');
  assert.equal(item.summary, '本期直播围绕测试主题展开，主播介绍了三个关键内容，并回答了观众的问题。');
  assert.deepEqual(item.points, ['介绍了测试主题的背景', '演示了主要流程', '回答了观众提问']);
  assert.deepEqual(item.highlights, [{ time: '01:05', note: '测试主题开场' }]);
  assert.deepEqual(item.model, selection);
  assert.deepEqual(result.report.model, selection);
  assert.deepEqual(item.subtitle, { lan: 'ai-zh', lanDoc: 'AI 字幕' });

  assert.equal(llm.calls.length, 2);
  const summaryCall = llm.calls[0];
  assert.equal(summaryCall.provider, 'deepseek');
  assert.equal(summaryCall.model, 'deepseek-chat');
  assert.equal(summaryCall.reasoningEffort, 'high');
  assert.equal(summaryCall.messages[0].role, 'user');
  assert.equal(summaryCall.messages[0].content[0].type, 'text');
  assert.ok(summaryCall.messages[0].content[0].text.includes('[01:05] 今天我们聊了三件事。'));
  assert.ok(summaryCall.messages[0].content[0].text.includes('150-300字'));
  assert.match(llm.calls[1].messages[0].content[0].text, /下面是 2026-12-14/);

  const persisted = JSON.parse(await readFile(path.join(dir, 'data.json'), 'utf8'));
  assert.equal(persisted.reports[YESTERDAY].items.length, 1);
  assert.equal(persisted.videos.BV1.summary.summary, item.summary);
  assert.equal(persisted.videos.BVTODAY.summary, null);

  const again = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 2, 'unchanged summaries must reuse the previously generated overview');
  assert.deepEqual(again.report.overview.points, result.report.overview.points);
  assert.equal(again.report.items[0].summary, item.summary);

  const reloaded = new LiveSubscriberService(ctx, { dataDir: dir, now: () => NOW });
  const saved = await reloaded.getReport({ date: YESTERDAY });
  assert.equal(saved.date, YESTERDAY);
  assert.equal(saved.report.items[0].summaryStatus, 'ok');
  assert.deepEqual(saved.report.overview.points, result.report.overview.points);
  const defaultReport = await reloaded.getReport({});
  assert.equal(defaultReport.date, YESTERDAY);
  assert.equal(defaultReport.report.items.length, 1);
  await assert.rejects(service.generateReport({ date: '2026-12-16' }), (error) => error.code === 'BAD_DATE');

  // Today is allowed (not yet ended); it covers videos whose publication
  // timestamp falls in today's Shanghai natural day.
  const today = await service.generateReport({ date: '2026-12-15' });
  assert.equal(today.report.date, '2026-12-15');
  assert.equal(today.report.items.length, 1);
  assert.equal(today.report.items[0].bvid, 'BVTODAY');
  assert.equal(today.report.items[0].summaryStatus, 'ok');
  assert.equal(today.report.items[0].summary, item.summary);
  assert.equal(llm.calls.length, 4);
  assert.match(llm.calls[2].messages[0].content[0].text, /请为下面这条/);
  assert.match(llm.calls[3].messages[0].content[0].text, /下面是 2026-12-15/);
  assert.equal((await service.getReport({ date: '2026-12-15' })).report.items[0].bvid, 'BVTODAY');
  assert.equal((await service.getReport({ date: '2026-12-16' }).catch((error) => error.code)), 'BAD_DATE');
});

test('backfill generates or refreshes reports even when no new uploads were added', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const llm = fakeLlm((options) => {
    const prompt = options.messages?.[0]?.content?.[0]?.text ?? '';
    return prompt.includes('请为下面这条')
      ? JSON.stringify({ summary: '回填自动生成的直播回放摘要。', points: ['回填要点一', '回填要点二'], highlights: [] })
      : JSON.stringify({ points: ['回填速览一', '回填速览二'] });
  });
  const ctx = makeCtx({ credentials, llm, selection: { provider: 'deepseek', model: 'deepseek-chat' } });
  const state = {
    version: 1, account: null, subscriptions: [subscription()],
    videos: {
      BVTODAY: video('BVTODAY', { pubdate: TODAY_PUB }),
      BVNOSUB: video('BVNOSUB', { pubdate: YESTERDAY_PUB, cid: 999, subtitle: { status: 'pending' } }),
    },
    reports: {},
  };
  const service = new LiveSubscriberService(ctx, { dataDir: await makeDir(t), now: () => NOW, initialState: state });
  service._syncInternal = async (input) => ({
    mode: input?.mode ?? 'backfill', days: input?.days ?? 3, added: 0, checked: 0, skipped: 2,
    results: [{ mid: 42, ok: true, added: 0, checked: 0, pages: 1, replayCollections: [], warnings: [] }],
  });
  const sealed = [];
  service._newClient = () => ({
    async subtitleMeta(bvid, cid) { sealed.push([bvid, cid]); return []; },
  });

  const result = await service.sync({ mid: 42, mode: 'backfill', days: 3 });
  assert.equal(result.added, 0);
  assert.deepEqual(result.reports.map((report) => [report.date, report.ok, report.newVideos]), [
    [YESTERDAY, true, 1], ['2026-12-15', true, 1],
  ]);
  assert.equal(service.state.reports[YESTERDAY].items[0].bvid, 'BVNOSUB');
  assert.equal(service.state.reports[YESTERDAY].items[0].summaryStatus, 'no_subtitle');
  assert.equal(service.state.reports['2026-12-15'].items[0].bvid, 'BVTODAY');
  assert.equal(service.state.reports['2026-12-15'].items[0].summaryStatus, 'ok');
  assert.equal(service.state.videos.BVTODAY.summary.summary, '回填自动生成的直播回放摘要。');
  assert.equal(llm.calls.length, 2, 'only the video with subtitles should call the model and overview');
  assert.deepEqual(sealed, [['BVNOSUB', 999]]);

  const again = await service.sync({ mid: 42, mode: 'backfill', days: 3 });
  assert.deepEqual(again.reports.map((report) => report.date), [YESTERDAY, '2026-12-15']);
  assert.equal(llm.calls.length, 2, 'a repeated backfill must reuse summaries and the cached overview');
  assert.equal(service.state.reports[YESTERDAY].items[0].summaryStatus, 'no_subtitle');
});

test('backfill report generation reports failures per date and keeps successful dates', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const llm = fakeLlm((options) => {
    const prompt = options.messages?.[0]?.content?.[0]?.text ?? '';
    return prompt.includes('请为下面这条')
      ? JSON.stringify({ summary: '本日直播回放中文摘要。', points: ['要点一'], highlights: [] })
      : JSON.stringify({ points: ['速览一'] });
  });
  const ctx = makeCtx({ credentials, llm, selection: { provider: 'deepseek', model: 'deepseek-chat' } });
  const state = {
    version: 1, account: null, subscriptions: [subscription()],
    videos: {
      BVOK: video('BVOK', { pubdate: YESTERDAY_PUB }),
      BVFAIL: video('BVFAIL', { pubdate: TODAY_PUB }),
    },
    reports: {},
  };
  const service = new LiveSubscriberService(ctx, { dataDir: await makeDir(t), now: () => NOW, initialState: state });
  service._syncInternal = async () => ({
    mode: 'backfill', days: 3, added: 0, checked: 0, results: [{ mid: 42, ok: true, added: 0, checked: 0, pages: 1, replayCollections: [], warnings: [] }],
  });
  const realBuildReport = service._buildReport.bind(service);
  service._buildReport = async (date, signal) => {
    if (date === '2026-12-15') throw new BiliError('今天的概览生成失败', 'OVERVIEW_FAILED');
    return realBuildReport(date, signal);
  };

  const result = await service.sync({ mode: 'backfill', days: 3 });
  assert.equal(result.added, 0);
  assert.deepEqual(result.reports.map((report) => [report.date, report.ok]), [[YESTERDAY, true], ['2026-12-15', false]]);
  const failure = result.reports[1];
  assert.equal(failure.code, 'OVERVIEW_FAILED');
  assert.match(failure.message, /今天的概览生成失败/);
  assert.equal(service.state.reports[YESTERDAY].items[0].summaryStatus, 'ok');
  assert.equal(service.state.reports['2026-12-15'], undefined);
  assert.equal(service.state.videos.BVFAIL.summary, null);
});

test('a video without Bilibili subtitles is marked no_subtitle and never calls the model', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const llm = fakeLlm(() => { throw new Error('model must not be called for videos without subtitles'); });
  const ctx = makeCtx({ credentials, llm, selection: { provider: 'deepseek', model: 'deepseek-chat' } });
  const noSubtitleVideo = video('BVNOSUB', { cid: 999, subtitle: { status: 'pending' } });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: null, subscriptions: [subscription()], videos: { BVNOSUB: noSubtitleVideo }, reports: {} },
  });
  const sealed = [];
  service._syncInternal = async () => ({ mode: 'new', days: 3, added: 0, checked: 0, results: [] });
  service._newClient = () => ({
    async subtitleMeta(bvid, cid) { sealed.push([bvid, cid]); return []; },
  });

  const result = await service.generateReport({ date: YESTERDAY });
  assert.deepEqual(sealed, [['BVNOSUB', 999]]);
  assert.equal(llm.calls.length, 0);
  assert.equal(result.report.items.length, 1);
  assert.equal(result.report.items[0].summaryStatus, 'no_subtitle');
  assert.match(result.report.items[0].message, /暂未提供可用中文字幕/);
  assert.equal(result.report.overview.newVideos, 1);
  assert.equal(result.report.overview.streamers, 1);
  assert.deepEqual(result.report.overview.points, []);
  assert.equal(result.report.items[0].summary, undefined);
  assert.equal(result.report.model, undefined);

  const again = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 0);
  assert.equal(again.report.items[0].summaryStatus, 'no_subtitle');
  assert.equal(sealed.length, 2);
});

test('readiness errors are contained per video when the default model is missing', async (t) => {
  const ctx = makeCtx({ selection: null });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: null, subscriptions: [subscription()], videos: { BV1: video() }, reports: {} },
  });
  service._syncInternal = async () => ({ mode: 'new', days: 3, added: 0, checked: 0, results: [] });
  const result = await service.generateReport({ date: YESTERDAY });
  assert.equal(result.report.items[0].summaryStatus, 'error');
  assert.match(result.report.items[0].message, /尚未配置默认模型/);
  assert.equal(result.report.overview.newVideos, 1);
  assert.deepEqual(result.report.overview.points, []);
  assert.equal(service.state.videos.BV1.summary, null);
  assert.equal(result.report.model, undefined);
});

test('replay collection detection keeps replay-focused entries and ignores clips and compilations', () => {
  assert.equal(isReplayCollection({ title: '直播回放', description: '直播回放' }), true);
  assert.equal(isReplayCollection({ title: '往期录播', description: '' }), true);
  assert.equal(isReplayCollection({ title: '深夜电台', description: '完整直播录像都在这里' }), true);
  assert.equal(isReplayCollection({ title: '咕咕切片', description: '直播回放中的精彩片段' }), false);
  assert.equal(isReplayCollection({ title: '直播回放精选', description: '' }), false);
  assert.equal(isReplayCollection({ title: '日常杂谈', description: '杂谈与闲聊' }), false);
});

test('sync auto-discovers livestream-replay collections/lists and applies the normal baseline rules', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const ctx = makeCtx({ credentials });
  const sub = subscription({
    filters: { mode: 'keywords', keywords: ['绝不会出现的关键词'], seasonId: null },
    baselineAt: NOW_SEC - DAY,
  });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: { mid: 7, uname: 'UP', face: '', needsRelogin: false, updatedAt: NOW }, subscriptions: [sub], videos: {}, reports: {} },
  });
  const calls = { directory: [], seasons: [], series: [] };
  service._newClient = () => ({
    async uploadsPage() { return []; },
    async collectionDirectory(mid, page, pageSize) {
      calls.directory.push([mid, page, pageSize]);
      assert.equal(mid, 42);
      assert.equal(pageSize, 20);
      assert.equal(page, 1);
      return {
        items: [
          { kind: 'season', id: '1340362', title: '咕咕切片', description: '直播回放中的精彩片段', total: 57 },
          { kind: 'season', id: '517323', title: '咕咕音乐放送♪', description: '歌单', total: 55 },
          { kind: 'season', id: '6331503', title: '往期录播', description: '完整直播录像', total: 6 },
          { kind: 'season', id: '777', title: '直播回放精选', description: '', total: 1 },
          { kind: 'series', id: '214408', title: '直播回放', description: '直播回放', total: 1267 },
        ],
        page: { num: 1, size: 20, total: 5 },
      };
    },
    async collectionPage(mid, id, page) {
      calls.seasons.push([id, page]);
      assert.equal(mid, 42);
      assert.equal(id, '6331503');
      return [{ bvid: 'BVSEASON', title: '日常杂谈', description: '', tname: '', pubdate: NOW_SEC - 3600, durationSec: 60, cover: '', seasonId: id }];
    },
    async seriesPage(mid, id, page) {
      calls.series.push([id, page]);
      assert.equal(mid, 42);
      assert.equal(id, '214408');
      return [
        { bvid: 'BVREPLAYNEW', title: '【直播回放】昨晚聊天', description: '', tname: '', pubdate: NOW_SEC - 1800, durationSec: 60, cover: '', seriesId: id },
        { bvid: 'BVREPLAYOLD', title: '【直播回放】一周前', description: '', tname: '', pubdate: NOW_SEC - 7 * DAY, durationSec: 60, cover: '', seriesId: id },
      ];
    },
    async videoDetail() { throw new Error('replay collection items must not need keyword lookup'); },
    async videoTags() { throw new Error('replay collection items must not need keyword lookup'); },
  });

  const result = await service.sync({ mid: 42 });
  assert.equal(result.added, 2);
  assert.equal(result.checked, 3);
  assert.equal(result.results[0].ok, true);
  assert.equal(result.results[0].skipped, 1);
  assert.equal(result.results[0].duplicates, 0);
  assert.equal(result.results[0].pages, 3, 'one uploads page plus one page for each matching replay collection');
  assert.deepEqual(result.results[0].warnings, []);
  assert.deepEqual(calls.directory, [[42, 1, 20]]);
  assert.deepEqual(calls.seasons, [['6331503', 1]]);
  assert.deepEqual(calls.series, [['214408', 1]]);
  assert.deepEqual(result.results[0].replayCollections, [
    { kind: 'season', id: '6331503', title: '往期录播', checked: 1, added: 1, skipped: 0, duplicates: 0, pages: 1 },
    { kind: 'series', id: '214408', title: '直播回放', checked: 2, added: 1, skipped: 1, duplicates: 0, pages: 1 },
  ]);
  assert.deepEqual(service.state.videos.BVREPLAYNEW.replayCollection, { kind: 'series', id: '214408', title: '直播回放' });
  assert.deepEqual(service.state.videos.BVSEASON.replayCollection, { kind: 'season', id: '6331503', title: '往期录播' });
  assert.equal(service.state.videos.BVREPLAYNEW.ownerMid, 42);
  assert.equal(service.state.videos.BVREPLAYNEW.subtitle.status, 'pending');
  assert.equal(service.state.videos.BVREPLAYOLD, undefined, 'baseline still applies outside backfill');
});

test('a failed replay list or directory is a warning and does not discard normal uploads', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const ctx = makeCtx({ credentials });
  const sub = subscription({ baselineAt: NOW_SEC - DAY });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: { mid: 7, uname: 'UP', face: '', needsRelogin: false, updatedAt: NOW }, subscriptions: [sub], videos: {}, reports: {} },
  });
  let uploads = [{ bvid: 'BVUPLOAD', title: '今天的直播录像', description: '', tname: '直播', pubdate: NOW_SEC - 100, durationSec: 60, cover: '' }];
  let directoryFails = false;
  service._newClient = () => ({
    async uploadsPage() { return uploads; },
    async collectionDirectory() {
      if (directoryFails) throw new Error('目录暂时不可用');
      return {
        items: [
          { kind: 'season', id: '6331503', title: '往期录播', description: '', total: 1 },
          { kind: 'series', id: '214408', title: '直播回放', description: '', total: 1 },
        ],
        page: { num: 1, size: 20, total: 2 },
      };
    },
    async collectionPage() { return [{ bvid: 'BVSEASON', title: '杂谈', description: '', tname: '', pubdate: NOW_SEC - 200, durationSec: 60, cover: '', seasonId: '6331503' }]; },
    async seriesPage() { throw new Error('列表接口暂时不可用'); },
  });

  const first = await service.sync({ mid: 42 });
  assert.equal(first.added, 2);
  assert.equal(first.results[0].ok, true);
  const failedSeries = first.results[0].replayCollections.find((item) => item.kind === 'series');
  assert.equal(failedSeries.error, '列表接口暂时不可用');
  assert.equal(failedSeries.added, 0);
  assert.match(first.results[0].warnings.join('\n'), /回放合集「直播回放」同步失败：列表接口暂时不可用/);
  assert.ok(service.state.videos.BVUPLOAD);
  assert.ok(service.state.videos.BVSEASON);
  assert.equal(service.state.subscriptions[0].lastError, null);

  uploads = [{ bvid: 'BVUPLOAD2', title: '今天的直播录像 2', description: '', tname: '直播', pubdate: NOW_SEC - 50, durationSec: 60, cover: '' }];
  directoryFails = true;
  const second = await service.sync({ mid: 42 });
  assert.equal(second.added, 1);
  assert.equal(second.results[0].ok, true);
  assert.deepEqual(second.results[0].replayCollections, []);
  assert.match(second.results[0].warnings.join('\n'), /读取回放合集目录失败：目录暂时不可用/);
  assert.ok(service.state.videos.BVUPLOAD2);
});

test('manual collection mode reads only its chosen season and never auto-discovers other collections', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const ctx = makeCtx({ credentials });
  const sub = subscription({ filters: { mode: 'collection', keywords: [], seasonId: '6331503' }, baselineAt: NOW_SEC - DAY });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: { mid: 7, uname: 'UP', face: '', needsRelogin: false, updatedAt: NOW }, subscriptions: [sub], videos: {}, reports: {} },
  });
  let directoryCalls = 0;
  service._newClient = () => ({
    async uploadsPage() { throw new Error('uploads must not be read in manual collection mode'); },
    async collectionDirectory() { directoryCalls++; return { items: [], page: { total: 0 } }; },
    async seriesPage() { throw new Error('series must not be read in manual collection mode'); },
    async collectionPage(mid, seasonId, page, pageSize) {
      assert.equal(mid, 42);
      assert.equal(seasonId, '6331503');
      assert.equal(page, 1);
      assert.equal(pageSize, 30);
      return [{ bvid: 'BVCHOSEN', title: '只属于这个合集的录像', description: '', tname: '', pubdate: NOW_SEC - 100, durationSec: 60, cover: '', seasonId }];
    },
  });
  const result = await service.sync({ mid: 42 });
  assert.equal(result.added, 1);
  assert.equal(result.checked, 1);
  assert.deepEqual(result.results[0].replayCollections, []);
  assert.deepEqual(result.results[0].warnings, []);
  assert.equal(directoryCalls, 0);
  assert.ok(service.state.videos.BVCHOSEN);
  assert.equal(service.state.videos.BVCHOSEN.replayCollection, undefined);
});
