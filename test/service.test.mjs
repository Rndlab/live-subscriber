import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { BiliError } from '../lib/bilibili.js';
import {
  CREDENTIAL_KEY, DEFAULT_KEYWORDS, LiveSubscriberService, NOTIFICATION_TTL_MS, SUBTITLE_RETRY_DELAYS_MS, TITLE_BRIEF_PROMPT_VERSION, isReplayCollection,
  normalizeFilters, normalizeReportDate, parseAggregateOutput, parseBriefOutput, parseSummaryOutput, replayDateFromTitle,
  reportDateForVideo, reportPeriodRange, shanghaiDate, todayShanghai, transcriptForModel, yesterdayShanghai,
} from '../lib/service.js';
import { JsonStore, emptyState } from '../lib/store.js';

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
    mid: 42, name: '测试主播', face: '', filters: { mode: 'all', keywords: [], seasonId: null, includeDynamics: true },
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

function dynamic(id = 'dyn-1', overrides = {}) {
  return {
    id, type: 'DYNAMIC_TYPE_WORD', pinned: false, pubdate: YESTERDAY_PUB, authorName: '测试主播',
    title: '一条测试动态', text: '今天的动态正文', images: ['https://i0.hdslb.com/dynamic.jpg'],
    url: `https://www.bilibili.com/opus/${id}`, ...overrides,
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

  assert.deepEqual(normalizeFilters({}), { mode: 'keywords', keywords: DEFAULT_KEYWORDS, seasonId: null, includeDynamics: true });
  assert.deepEqual(
    normalizeFilters({ keywords: ' 直播回放, 录播，直播回放、 字幕版 ' }),
    { mode: 'keywords', keywords: ['直播回放', '录播', '字幕版'], seasonId: null, includeDynamics: true },
  );
  assert.deepEqual(normalizeFilters({ keywords: [] }), { mode: 'keywords', keywords: DEFAULT_KEYWORDS, seasonId: null, includeDynamics: true });
  assert.deepEqual(normalizeFilters({ mode: 'all', keywords: ['ignored'] }), { mode: 'all', keywords: [], seasonId: null, includeDynamics: true });
  assert.deepEqual(normalizeFilters({ mode: 'collection', seasonId: 123 }), { mode: 'collection', keywords: [], seasonId: '123', includeDynamics: true });
  assert.equal(normalizeFilters({ includeDynamics: false }).includeDynamics, false);
  assert.throws(() => normalizeFilters({ mode: 'collection' }), (error) => error.code === 'BAD_FILTER');
  assert.deepEqual(
    normalizeFilters({}, { mode: 'keywords', keywords: ['旧关键词'], seasonId: null, includeDynamics: false }),
    { mode: 'keywords', keywords: ['旧关键词'], seasonId: null, includeDynamics: false },
  );
  assert.deepEqual(
    normalizeFilters({}, { mode: 'collection', keywords: [], seasonId: '88' }),
    { mode: 'collection', keywords: [], seasonId: '88', includeDynamics: true },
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
  assert.deepEqual(parseBriefOutput('```json\n{"summary":" 仅依据标题的简要提示。 "}\n```'), { summary: '仅依据标题的简要提示。' });
  assert.throws(() => parseBriefOutput('{"summary":"   "}'), (error) => error.code === 'MODEL_BAD_OUTPUT');
  assert.throws(() => parseBriefOutput('这不是 JSON'), (error) => error.code === 'MODEL_BAD_OUTPUT');

  assert.deepEqual(reportPeriodRange('week', '2026-12-15', NOW), { from: '2026-12-14', to: '2026-12-15' });
  assert.deepEqual(reportPeriodRange('week', '2026-12-10', NOW), { from: '2026-12-07', to: '2026-12-13' });
  assert.deepEqual(reportPeriodRange('month', '2026-12-15', NOW), { from: '2026-12-01', to: '2026-12-15' });
  assert.deepEqual(reportPeriodRange('month', '2026-11-05', NOW), { from: '2026-11-01', to: '2026-11-30' });
  assert.throws(() => reportPeriodRange('year', '2026-12-15', NOW), (error) => error.code === 'BAD_PERIOD');
  assert.deepEqual(parseAggregateOutput('```json\n{"summary":" 周期摘要 ","points":["要点一","要点二"]}\n```'), { summary: '周期摘要', points: ['要点一', '要点二'] });
  assert.throws(() => parseAggregateOutput('{"summary":""}'), (error) => error.code === 'MODEL_BAD_OUTPUT');
});

test('replay titles use the livestream date while regular uploads keep their publication date', () => {
  const replayPub = Date.UTC(2026, 11, 17, 16, 49, 0) / 1000; // 2026-12-18 00:49 in Asia/Shanghai
  const replayCollection = { kind: 'series', id: '336577', title: '直播回放' };
  assert.equal(replayDateFromTitle('【直播回放】泰拉瑞亚final 再见了 所有的泰拉瑞亚 2026年12月17日20点场', replayPub), '2026-12-17');
  assert.equal(replayDateFromTitle('【直播回放】圣诞大餐 2026年12月25日20点场', Date.UTC(2026, 11, 26, 1, 0, 0) / 1000), '2026-12-25');
  assert.equal(replayDateFromTitle('【直播回放】跨年场 12月31日20点场', Date.UTC(2026, 0, 1, 1, 0, 0) / 1000), '2025-12-31');
  assert.equal(replayDateFromTitle('【直播回放】2026-12-17 20:00', replayPub), '2026-12-17');
  assert.equal(replayDateFromTitle('【直播回放】2026/12/17 20:00', replayPub), '2026-12-17');
  assert.equal(replayDateFromTitle('【直播回放】12月17日20点场', replayPub), '2026-12-17');
  assert.equal(replayDateFromTitle('【直播回放】2026年12月17日20点场（下次12月24日）', replayPub), '2026-12-17');
  assert.equal(replayDateFromTitle('【直播回放】2026年12月10日回顾与2026年12月17日20点场', replayPub), '2026-12-17');
  assert.equal(replayDateFromTitle('【直播回放】2026年2月30日20点场', replayPub), null);
  assert.equal(replayDateFromTitle('【直播回放】没有日期', replayPub), null);
  assert.equal(replayDateFromTitle('【直播回放】2026年12月17日20点场', 0), null);

  const replay = { title: '【直播回放】泰拉瑞亚final 再见了 所有的泰拉瑞亚 2026年12月17日20点场', pubdate: replayPub, replayCollection };
  assert.equal(reportDateForVideo(replay), '2026-12-17');
  assert.equal(reportDateForVideo({ ...replay, replayCollection: undefined }), '2026-12-17', 'a clear replay title is enough without collection metadata');
  assert.equal(reportDateForVideo({ title: '普通投稿：2026年12月17日回顾', pubdate: replayPub }), '2026-12-18');
  assert.equal(reportDateForVideo({ ...replay, title: '【直播回放】没有日期' }), '2026-12-18');
  assert.equal(reportDateForVideo({ ...replay, pubdate: 0 }), null);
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
  const persisted = await readFile(path.join(service.home, 'state.json'), 'utf8');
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
  await assert.rejects(service.dispatch('subscriptions.search', { keyword: '露蒂丝' }), (error) => error.code === 'AUTH_REQUIRED');
  await assert.rejects(service.dispatch('does.not.exist', {}), (error) => error.code === 'UNKNOWN_ENDPOINT');
});

test('username search marks subscribed creators and addSubscription accepts only a unique exact match', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const ctx = makeCtx({ credentials });
  const service = new LiveSubscriberService(ctx, { dataDir: await makeDir(t), now: () => NOW });
  let candidates = [];
  const searches = [];
  const cards = [];
  const candidate = (mid, uname) => ({ mid, uname, face: '', fans: 0, videos: 0, sign: '', officialDesc: '' });
  service._newClient = () => ({
    async searchUsers(keyword, page, pageSize) {
      searches.push({ keyword, page, pageSize });
      return { keyword, page, pageSize, total: candidates.length, totalPages: 1, items: candidates.map((item) => ({ ...item })) };
    },
    async userCard(mid) {
      cards.push(mid);
      return { mid, uname: `UP ${mid}`, face: `https://i0.hdslb.com/face/${mid}.jpg`, fans: 12 };
    },
  });

  candidates = [candidate(52522, '露蒂丝'), candidate(777, '露蒂丝二号')];
  const found = await service.dispatch('subscriptions.search', { keyword: '  露蒂丝  ', page: 2, pageSize: 50 });
  assert.deepEqual(searches.at(-1), { keyword: '露蒂丝', page: 2, pageSize: 20 });
  assert.deepEqual(found.items.map((item) => [item.mid, item.subscribed]), [[52522, false], [777, false]]);

  const added = await service.addSubscription({ username: ' 露蒂丝 ', mode: 'all' });
  assert.equal(added.mid, 52522);
  assert.equal(added.name, 'UP 52522');
  assert.deepEqual(cards, [52522]);
  const foundAfterAdd = await service.searchUsers({ keyword: '露蒂丝' });
  assert.deepEqual(foundAfterAdd.items.map((item) => [item.mid, item.subscribed]), [[52522, true], [777, false]]);

  candidates = [candidate(888, '露蒂丝'), candidate(999, '露蒂丝')];
  await assert.rejects(service.addSubscription({ username: '露蒂丝' }), (error) => error.code === 'USER_AMBIGUOUS');
  candidates = [candidate(999, '露蒂丝官方'), candidate(101, 'louis')];
  await assert.rejects(service.addSubscription({ username: '露蒂丝' }), (error) => error.code === 'USER_NOT_FOUND');
  await assert.rejects(service.addSubscription({ mid: 0, username: '   ' }), (error) => error.code === 'BAD_UID');
  await assert.rejects(service.searchUsers({ keyword: 'a'.repeat(51) }), (error) => error.code === 'BAD_KEYWORD');
  assert.equal(service.state.subscriptions.length, 1);

  candidates = [candidate(102, 'Ｌｕｃｋｙ')];
  const normalized = await service.addSubscription({ username: '  lucky  ' });
  assert.equal(normalized.mid, 102);
  assert.equal(service.state.subscriptions.length, 2);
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
    async dynamicsPage() { return { items: [], offset: '', hasMore: false }; },
  };
  service._newClient = () => fake;

  const first = await service.addSubscription({ mid: 42, mode: 'all' });
  assert.equal(first.name, 'UP 42');
  assert.deepEqual(first.filters, { mode: 'all', keywords: [], seasonId: null, includeDynamics: true });
  assert.equal(first.baselineAt, NOW_SEC);
  await assert.rejects(service.addSubscription({ mid: 42, mode: 'all' }), (error) => error.code === 'ALREADY_SUBSCRIBED');
  await assert.rejects(service.addSubscription({ mid: 'abc' }), (error) => error.code === 'BAD_UID');

  const updated = await service.updateSubscription({ mid: 42, mode: 'collection', seasonId: '123' });
  assert.deepEqual(updated.filters, { mode: 'collection', keywords: [], seasonId: '123', includeDynamics: true });
  // Editing only keywords on an existing collection subscription keeps its seasonId.
  assert.deepEqual((await service.updateSubscription({ mid: 42, mode: 'collection' })).filters.seasonId, '123');
  const keywordSub = await service.updateSubscription({ mid: 42, mode: 'keywords', keywords: ['直播回放', '录播'] });
  assert.deepEqual(keywordSub.filters, { mode: 'keywords', keywords: ['直播回放', '录播'], seasonId: null, includeDynamics: true });
  await assert.rejects(service.updateSubscription({ mid: 42, mode: 'collection' }), (error) => error.code === 'BAD_FILTER');
  const allAgain = await service.updateSubscription({ mid: 42, mode: 'all' });
  assert.deepEqual(allAgain.filters, { mode: 'all', keywords: [], seasonId: null, includeDynamics: true });

  uploads = [
    { bvid: 'BVOLD', title: '旧录像', description: '', tname: '直播', pubdate: NOW_SEC - 100, durationSec: 60, cover: '' },
    { bvid: 'BVNEW', title: '新录像', description: '', tname: '直播', pubdate: NOW_SEC + 100, durationSec: 60, cover: '' },
    { bvid: 'BVFUTURE', title: '未来录像', description: '', tname: '直播', pubdate: NOW_SEC + 7200, durationSec: 60, cover: '' },
  ];
  const synced = await service.sync({ mid: 42 });
  assert.equal(synced.mode, 'new');
  assert.equal(synced.added, 1);
  assert.equal(synced.checked, 3);
  assert.equal(synced.dynamicsAdded, 0);
  assert.equal(synced.dynamicsChecked, 0);
  // A newly added video is immediately eligible for the first subtitle attempt.
  assert.deepEqual(synced.subtitleRetry, { checked: 1, ready: 1, none: 0, error: 0, readyDates: ['2026-12-15'] });
  assert.deepEqual(synced.results[0], {
    mid: 42, ok: true, checked: 3, added: 1, skipped: 1, duplicates: 0, pages: 1, replayCollections: [], warnings: [],
    dynamics: { checked: 0, added: 0, skipped: 0, duplicates: 0, pages: 1 },
  });
  assert.ok(service.state.videos.BVNEW);
  assert.equal(service.state.videos.BVNEW.subtitle.status, 'ready');
  assert.equal(service.state.videos.BVNEW.subtitle.attempts, undefined);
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
  assert.deepEqual(keywords.filters, { mode: 'keywords', keywords: DEFAULT_KEYWORDS, seasonId: null, includeDynamics: true });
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
  const persisted = JSON.parse(await readFile(path.join(failed.home, 'state.json'), 'utf8'));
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
  const emptyRetry = { checked: 0, ready: 0, none: 0, error: 0, readyDates: [] };
  const syncResult = {
    mode: 'new', days: 3, added: 0, checked: 0, dynamicsAdded: 0, dynamicsChecked: 0, results: [], subtitleRetry: emptyRetry,
  };
  service._syncInternal = async () => syncResult;

  const result = await service.generateReport({});
  assert.equal(result.report.date, YESTERDAY);
  assert.deepEqual(result.sync, { added: 0, checked: 0, dynamicsAdded: 0, results: [], subtitleRetry: emptyRetry });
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

  const persisted = JSON.parse(await readFile(path.join(dir, 'state.json'), 'utf8'));
  const persistedReport = JSON.parse(await readFile(path.join(dir, 'reports', `${YESTERDAY}.json`), 'utf8'));
  assert.equal(persistedReport.items.length, 1);
  assert.equal(persisted.reports[YESTERDAY].newVideos, 1);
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

test('generateReport files a replay by its livestream title date while preserving its publication time', async (t) => {
  const selection = { provider: 'deepseek', model: 'deepseek-chat' };
  const llm = fakeLlm(() => JSON.stringify({ points: ['回放按直播日期归档', '普通投稿按发布日期归档'] }));
  const cached = { summary: '已有摘要', points: ['要点一'], highlights: [], model: null };
  const state = {
    version: 1, account: null, subscriptions: [subscription()], reports: {},
    videos: {
      BVREPLAY: video('BVREPLAY', {
        title: '【直播回放】泰拉瑞亚final 再见了 所有的泰拉瑞亚 2026年12月14日20点场',
        pubdate: TODAY_PUB, summary: cached,
        replayCollection: { kind: 'series', id: '336577', title: '直播回放' },
      }),
      BVREGULAR: video('BVREGULAR', { title: '普通投稿：2026年12月13日回顾', pubdate: YESTERDAY_PUB, summary: cached }),
      BVTODAYREGULAR: video('BVTODAYREGULAR', { title: '普通投稿：2026年12月14日回顾', pubdate: TODAY_PUB, summary: cached }),
    },
  };
  const service = new LiveSubscriberService(makeCtx({ llm, selection }), { dataDir: await makeDir(t), now: () => NOW, initialState: state });
  service._syncInternal = async () => ({
    mode: 'new', days: 3, added: 0, checked: 0, dynamicsAdded: 0, dynamicsChecked: 0, results: [],
    subtitleRetry: { checked: 0, ready: 0, none: 0, error: 0, readyDates: [] },
  });

  const yesterday = await service.generateReport({ date: YESTERDAY });
  assert.deepEqual(yesterday.report.items.map((item) => item.bvid).sort(), ['BVREGULAR', 'BVREPLAY']);
  const replayItem = yesterday.report.items.find((item) => item.bvid === 'BVREPLAY');
  assert.equal(replayItem.title, '【直播回放】泰拉瑞亚final 再见了 所有的泰拉瑞亚 2026年12月14日20点场');
  assert.equal(replayItem.pubdate, TODAY_PUB, 'the real publication timestamp remains available for display');
  assert.equal(replayItem.summaryStatus, 'ok');
  assert.match(llm.calls[0].messages[0].content[0].text, /下面是 2026-12-14/);

  const today = await service.generateReport({ date: '2026-12-15' });
  assert.deepEqual(today.report.items.map((item) => item.bvid), ['BVTODAYREGULAR'], 'a regular upload is not filed by a date written in its title');
  assert.equal(today.report.items[0].pubdate, TODAY_PUB);
  assert.equal(service.state.reports[YESTERDAY].items.find((item) => item.bvid === 'BVREPLAY').pubdate, TODAY_PUB);
});

test('backfill creates a next-day replay report on its livestream date', async (t) => {
  const llm = fakeLlm(() => JSON.stringify({ points: ['回放速览'] }));
  const cached = { summary: '回放已有摘要', points: ['要点一'], highlights: [], model: null };
  const state = {
    version: 1, account: null, subscriptions: [subscription()], reports: {},
    videos: {
      BVREPLAY: video('BVREPLAY', {
        title: '【直播回放】泰拉瑞亚final 再见了 所有的泰拉瑞亚 2026年12月14日20点场',
        pubdate: TODAY_PUB, summary: cached,
        replayCollection: { kind: 'series', id: '336577', title: '直播回放' },
      }),
    },
  };
  const service = new LiveSubscriberService(makeCtx({ llm }), { dataDir: await makeDir(t), now: () => NOW, initialState: state });
  service._syncInternal = async (input) => ({
    mode: input?.mode ?? 'backfill', days: input?.days ?? 3, added: 0, checked: 0, skipped: 1,
    results: [{ mid: 42, ok: true, added: 0, checked: 0, pages: 1, replayCollections: [], warnings: [] }],
  });

  const result = await service.sync({ mid: 42, mode: 'backfill', days: 3 });
  assert.equal(result.added, 0);
  assert.deepEqual(result.reports.map((report) => [report.date, report.ok, report.newVideos]), [[YESTERDAY, true, 1]]);
  assert.deepEqual(Object.keys(service.state.reports), [YESTERDAY], 'the replay is not also filed under its upload day');
  assert.equal(service.state.reports[YESTERDAY].items[0].bvid, 'BVREPLAY');
  assert.equal(service.state.reports[YESTERDAY].items[0].pubdate, TODAY_PUB);
  assert.equal(service.state.reports['2026-12-15'], undefined);
});

test('backfill generates or refreshes reports even when no new uploads were added', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const llm = fakeLlm((options) => {
    const prompt = options.messages?.[0]?.content?.[0]?.text ?? '';
    if (prompt.includes('请为下面这条')) {
      return JSON.stringify({ summary: '回填自动生成的直播回放摘要。', points: ['回填要点一', '回填要点二'], highlights: [] });
    }
    if (prompt.includes('暂无可用字幕')) {
      return JSON.stringify({ summary: '标题速览：仅据标题与时长推测这是一段测试直播回放。' });
    }
    return JSON.stringify({ points: ['回填速览一', '回填速览二'] });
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
  assert.equal(service.state.videos.BVNOSUB.summary, null, 'a title brief must never become a subtitle summary');
  assert.equal(service.state.videos.BVNOSUB.brief.summary, '标题速览：仅据标题与时长推测这是一段测试直播回放。');
  assert.equal(service.state.reports[YESTERDAY].items[0].brief.summary, '标题速览：仅据标题与时长推测这是一段测试直播回放。');
  assert.equal(service.state.reports[YESTERDAY].items[0].summary, undefined);
  assert.equal(llm.calls.length, 4, 'title brief + overview for yesterday, subtitle summary + overview for today');
  assert.match(llm.calls[0].messages[0].content[0].text, /直播回放：测试直播/);
  assert.match(llm.calls[0].messages[0].content[0].text, /时长：约 1 小时/);
  assert.match(llm.calls[1].messages[0].content[0].text, /视频标题速览（只含标题、UP 主与时长所显示的信息）/);
  assert.match(llm.calls[1].messages[0].content[0].text, /不要写“仅据标题可知”/);
  assert.deepEqual(sealed, [['BVNOSUB', 999]]);

  const again = await service.sync({ mid: 42, mode: 'backfill', days: 3 });
  assert.deepEqual(again.reports.map((report) => report.date), [YESTERDAY, '2026-12-15']);
  assert.equal(llm.calls.length, 4, 'a repeated backfill must reuse the cached brief, summaries and overviews');
  assert.equal(service.state.reports[YESTERDAY].items[0].summaryStatus, 'no_subtitle');
  assert.equal(service.state.reports[YESTERDAY].items[0].brief.summary, '标题速览：仅据标题与时长推测这是一段测试直播回放。');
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

test('a video without Bilibili subtitles gets a cached title brief and still retries subtitles', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const selection = { provider: 'deepseek', model: 'deepseek-chat' };
  const llm = fakeLlm((options) => {
    const prompt = options.messages?.[0]?.content?.[0]?.text ?? '';
    return prompt.includes('暂无可用字幕')
      ? JSON.stringify({ summary: '标题速览：仅据标题与时长推测，这可能是一段周末杂谈直播回放。' })
      : JSON.stringify({ points: ['速览：无字幕视频提供了标题速览'] });
  });
  const ctx = makeCtx({ credentials, llm, selection });
  const noSubtitleVideo = video('BVNOSUB', {
    cid: 999, title: '【直播回放】周末杂谈', durationSec: 3665, summary: null, subtitle: { status: 'pending' },
  });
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
  assert.equal(llm.calls.length, 2, 'one title brief plus one model-written overview');
  assert.equal(result.report.items.length, 1);
  const item = result.report.items[0];
  assert.equal(item.summaryStatus, 'no_subtitle');
  assert.match(item.message, /暂未提供可用中文字幕/);
  assert.equal(item.summary, undefined);
  assert.equal(item.brief.summary, '标题速览：仅据标题与时长推测，这可能是一段周末杂谈直播回放。');
  assert.equal(item.brief.basis, 'title-duration');
  assert.equal(item.brief.promptVersion, TITLE_BRIEF_PROMPT_VERSION);
  assert.deepEqual(item.brief.model, selection);
  assert.equal(item.briefError, undefined);
  assert.equal(service.state.videos.BVNOSUB.summary, null, 'a title brief must not be stored as a subtitle summary');
  const briefPrompt = llm.calls[0].messages[0].content[0].text;
  assert.match(briefPrompt, /【直播回放】周末杂谈/);
  assert.match(briefPrompt, /UP 主：测试主播/);
  assert.match(briefPrompt, /时长：约 1 小时 1 分钟/);
  assert.doesNotMatch(briefPrompt, /今天我们聊了三件事/, 'the title brief must not contain subtitles or pretend to know actual content');
  assert.match(briefPrompt, /不要写“仅据标题可知”/);
  assert.match(llm.calls[1].messages[0].content[0].text, /视频标题速览（只含标题、UP 主与时长所显示的信息）/);
  assert.match(llm.calls[1].messages[0].content[0].text, /不要写“仅据标题可知”/);
  assert.match(llm.calls[1].messages[0].content[0].text, /这可能是一段周末杂谈直播回放/);
  assert.equal(result.report.overview.newVideos, 1);
  assert.equal(result.report.overview.streamers, 1);
  assert.deepEqual(result.report.overview.points, ['速览：无字幕视频提供了标题速览']);
  assert.deepEqual(result.report.model, selection);
  const savedSubtitle = service.state.videos.BVNOSUB.subtitle;
  assert.equal(savedSubtitle.status, 'none');
  assert.equal(savedSubtitle.attempts, 1);
  assert.equal(savedSubtitle.nextRetryAt, NOW + SUBTITLE_RETRY_DELAYS_MS[0]);
  assert.equal(item.retryAt, savedSubtitle.nextRetryAt);
  const exported = await service.exportReport({ date: YESTERDAY });
  assert.match(exported.markdown, /\*\*标题速览（根据标题与时长整理）\*\*：标题速览：仅据标题与时长推测/);
  assert.match(exported.markdown, /> 标题速览模型：deepseek\/deepseek-chat/);
  assert.match(exported.markdown, /> 无可用字幕：B 站暂未提供这条视频的中文字幕；字幕可用后会自动重试并生成完整总结。/);

  const again = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 2, 'cached title brief and overview must not call the model again');
  assert.equal(again.report.items[0].summaryStatus, 'no_subtitle');
  assert.equal(again.report.items[0].brief.summary, item.brief.summary);
  assert.equal(again.report.items[0].brief.generatedAt, item.brief.generatedAt);
  assert.equal(again.report.overview.points[0], '速览：无字幕视频提供了标题速览');
  assert.equal(service.state.videos.BVNOSUB.subtitle.attempts, 2, 'retitle caching must not stop subtitle retries');
  assert.equal(sealed.length, 2);
});

test('an older cached title brief is regenerated after the prompt version changes', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const selection = { provider: 'deepseek', model: 'deepseek-chat' };
  const llm = fakeLlm((options) => {
    const prompt = options.messages[0].content[0].text;
    return prompt.includes('暂无可用字幕')
      ? JSON.stringify({ summary: '直播了 5 个多小时，内容是玩 Galgame。' })
      : JSON.stringify({ points: ['直播间玩了 5 个多小时 Galgame。'] });
  });
  const staleBrief = {
    summary: '具体内容无法从现有信息判断。', model: selection, generatedAt: 1, basis: 'title-duration',
    title: '【直播回放】玩 Galgame！2026年12月14日19点场', durationSec: 18640,
  };
  const staleVideo = video('BVOLD', {
    cid: 999, title: staleBrief.title, durationSec: staleBrief.durationSec, summary: null,
    subtitle: { status: 'pending' }, brief: staleBrief,
  });
  const service = new LiveSubscriberService(makeCtx({ credentials, llm, selection }), {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: {
      version: 2, account: null, subscriptions: [subscription()], videos: { BVOLD: staleVideo }, dynamics: {},
      reports: {
        [YESTERDAY]: {
          date: YESTERDAY, model: selection, overview: { newVideos: 1, newDynamics: 0, streamers: 1, points: ['旧版速览。'] },
          items: [{ kind: 'video', bvid: 'BVOLD', brief: { summary: staleBrief.summary, model: selection, generatedAt: 1, basis: 'title-duration' } }],
        },
      },
    },
  });
  service._syncInternal = async () => ({ mode: 'new', days: 3, added: 0, checked: 0, results: [] });
  service._prepareSubtitle = async () => 'none';

  const result = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 2, 'stale brief plus its stale overview are both regenerated');
  assert.equal(result.report.items[0].brief.summary, '直播了 5 个多小时，内容是玩 Galgame。');
  assert.equal(result.report.items[0].brief.promptVersion, TITLE_BRIEF_PROMPT_VERSION);
  assert.equal(service.state.videos.BVOLD.brief.promptVersion, TITLE_BRIEF_PROMPT_VERSION);
  assert.deepEqual(result.report.overview.points, ['直播间玩了 5 个多小时 Galgame。']);

  await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 2, 'the refreshed brief and overview are cached on the next run');
});

test('a failed title brief is contained and does not block the report or subtitle retry', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const llm = fakeLlm(() => JSON.stringify({ summary: '', points: [] }));
  const ctx = makeCtx({ credentials, llm, selection: { provider: 'deepseek', model: 'deepseek-chat' } });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: {
      version: 1, account: null, subscriptions: [subscription()],
      videos: { BVNOSUB: video('BVNOSUB', { cid: 999, subtitle: { status: 'pending' }, summary: null }) }, reports: {},
    },
  });
  service._syncInternal = async () => ({ mode: 'new', days: 3, added: 0, checked: 0, results: [] });
  service._newClient = () => ({ async subtitleMeta() { return []; } });

  const result = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 1);
  const item = result.report.items[0];
  assert.equal(item.summaryStatus, 'no_subtitle');
  assert.equal(item.brief, undefined);
  assert.match(item.briefError, /标题速览为空/);
  assert.equal(result.report.model, undefined, 'a failed title brief must not claim a model-written report');
  assert.deepEqual(result.report.overview.points, []);
  assert.equal(service.state.videos.BVNOSUB.summary, null);
  assert.equal(service.state.videos.BVNOSUB.brief, undefined);
  assert.equal(service.state.videos.BVNOSUB.briefError.code, 'MODEL_BAD_OUTPUT');
  assert.equal(service.state.videos.BVNOSUB.subtitle.status, 'none');
  assert.ok(service.state.videos.BVNOSUB.subtitle.nextRetryAt > NOW);
  const exported = await service.exportReport({ date: YESTERDAY });
  assert.match(exported.markdown, /> 标题速览生成失败：默认模型返回的标题速览为空/);
  assert.doesNotMatch(exported.markdown, /\*\*标题速览（/);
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
    async dynamicsPage() { return { items: [], offset: '', hasMore: false }; },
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
  // The first automatic subtitle attempt is due immediately; this fake has no
  // videoDetail(), so it records an error with the first backoff.
  assert.equal(service.state.videos.BVREPLAYNEW.subtitle.status, 'error');
  assert.equal(service.state.videos.BVREPLAYNEW.subtitle.attempts, 1);
  assert.equal(service.state.videos.BVREPLAYNEW.subtitle.nextRetryAt, NOW + SUBTITLE_RETRY_DELAYS_MS[0]);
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
    async dynamicsPage() { return { items: [], offset: '', hasMore: false }; },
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
    async dynamicsPage() { return { items: [], offset: '', hasMore: false }; },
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

test('subtitle retry backoff resumes when due and refreshes an existing daily report', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const selection = { provider: 'deepseek-account', model: 'deepseek-flash' };
  let now = NOW;
  const llm = fakeLlm((options) => {
    const prompt = options.messages?.[0]?.content?.[0]?.text ?? '';
    if (prompt.includes('暂无可用字幕')) {
      return JSON.stringify({ summary: '标题速览：仅据标题与时长推测这是一段等待字幕的直播回放。' });
    }
    if (prompt.includes('请为下面这条')) {
      return JSON.stringify({
        summary: '恢复字幕后生成的摘要。', points: ['要点一', '要点二', '要点三'], highlights: [],
      });
    }
    return JSON.stringify({ points: ['恢复字幕后更新速览'] });
  });
  const ctx = makeCtx({ credentials, llm, selection });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => now,
    initialState: {
      version: 1, account: null, subscriptions: [subscription({ baselineAt: NOW_SEC - DAY })],
      videos: { BVWAIT: video('BVWAIT', { cid: 777, subtitle: { status: 'pending' }, summary: null }) },
      reports: {},
    },
  });
  let metaCalls = 0;
  let subtitlesAvailable = false;
  service._newClient = () => ({
    async uploadsPage() { return []; },
    async collectionDirectory() { return { items: [], page: { total: 0 } }; },
    async dynamicsPage() { return { items: [], offset: '', hasMore: false }; },
    async subtitleMeta() {
      metaCalls++;
      return subtitlesAvailable
        ? [{ lan: 'ai-zh', lan_doc: 'AI 字幕', subtitle_url: 'https://example.test/sub.json' }]
        : [];
    },
    async subtitleBody() { return [{ from: 1, to: 2, text: '直播里聊了测试话题。' }]; },
  });

  // Syncing retries once, then the forced retry from "generate report" gets
  // the second attempt. Without subtitles the report may only use the
  // explicitly labelled title-and-duration brief, never a fabricated summary.
  const first = await service.generateReport({ date: YESTERDAY });
  assert.equal(first.report.items[0].summaryStatus, 'no_subtitle');
  assert.equal(first.report.items[0].brief.summary, '标题速览：仅据标题与时长推测这是一段等待字幕的直播回放。');
  assert.equal(first.sync.subtitleRetry.checked, 1);
  assert.equal(first.sync.subtitleRetry.none, 1);
  const savedSubtitle = service.state.videos.BVWAIT.subtitle;
  assert.equal(savedSubtitle.status, 'none');
  assert.equal(savedSubtitle.attempts, 2);
  assert.equal(savedSubtitle.nextRetryAt, NOW + SUBTITLE_RETRY_DELAYS_MS[1]);
  assert.equal(metaCalls, 2);
  assert.equal(llm.calls.length, 2, 'one title brief and one overview while the subtitle is still unavailable');
  assert.match(llm.calls[0].messages[0].content[0].text, /暂无可用字幕/);
  assert.deepEqual((await service.getStatus()).retryQueue, { total: 1, due: 0, waiting: 1, exhausted: 0 });

  now += 1000;
  const early = await service.sync({ mode: 'new' });
  assert.equal(early.subtitleRetry.checked, 0, 'a retry before nextRetryAt must be skipped');
  assert.equal(metaCalls, 2);
  assert.equal(llm.calls.length, 2);

  now = savedSubtitle.nextRetryAt;
  subtitlesAvailable = true;
  const resumed = await service.sync({ mode: 'new' });
  assert.equal(resumed.subtitleRetry.checked, 1);
  assert.equal(resumed.subtitleRetry.ready, 1);
  assert.deepEqual(resumed.subtitleRetry.readyDates, [YESTERDAY]);
  assert.equal(resumed.retryReports?.length, 1);
  assert.equal(resumed.retryReports[0].ok, true);
  assert.equal(resumed.retryReports[0].newVideos, 1);
  const refreshed = (await service.getReport({ date: YESTERDAY })).report;
  assert.equal(refreshed.items[0].summaryStatus, 'ok');
  assert.equal(refreshed.items[0].summary, '恢复字幕后生成的摘要。');
  assert.equal(refreshed.items[0].model.model, selection.model);
  assert.ok(refreshed.overview.points.length > 0);
  assert.equal(service.state.videos.BVWAIT.subtitle.status, 'ready');
  assert.equal(service.state.videos.BVWAIT.subtitle.attempts, undefined);
  assert.equal(refreshed.items[0].brief, undefined, 'the full subtitle summary replaces the title brief in the report');
  assert.equal(llm.calls.length, 4, 'title brief + overview, then subtitle summary + refreshed overview');
  assert.match(llm.calls[2].messages[0].content[0].text, /请为下面这条/);
  assert.doesNotMatch(llm.calls[2].messages[0].content[0].text, /暂无可用字幕/);
  assert.equal((await service.getStatus()).retryQueue.total, 0);
});

test('subtitle retry resolves and refreshes the livestream-date report for a next-day replay', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const nowMs = Date.UTC(2026, 11, 18, 4, 0, 0); // 2026-12-18 12:00 in Asia/Shanghai
  const liveDate = '2026-12-17';
  const replayPub = Date.UTC(2026, 11, 17, 16, 49, 0) / 1000; // 2026-12-18 00:49 in Asia/Shanghai
  const selection = { provider: 'deepseek-account', model: 'deepseek-flash' };
  const llm = fakeLlm((options) => {
    const prompt = options.messages?.[0]?.content?.[0]?.text ?? '';
    if (prompt.includes('请为下面这条')) {
      return JSON.stringify({ summary: '恢复字幕后生成的直播回放摘要。', points: ['要点一', '要点二'], highlights: [] });
    }
    return JSON.stringify({ points: ['恢复字幕后更新的速览'] });
  });
  const service = new LiveSubscriberService(makeCtx({ credentials, llm, selection }), {
    dataDir: await makeDir(t), now: () => nowMs,
    initialState: {
      version: 1, account: null, subscriptions: [subscription({ baselineAt: Math.floor(nowMs / 1000) - 2 * DAY })],
      videos: {
        BVWAIT: video('BVWAIT', {
          title: '【直播回放】泰拉瑞亚final 再见了 所有的泰拉瑞亚 2026年12月17日20点场',
          pubdate: replayPub, cid: 777,
          replayCollection: { kind: 'series', id: '336577', title: '直播回放' },
          subtitle: { status: 'pending' }, summary: null,
        }),
      },
      reports: {
        [liveDate]: { date: liveDate, generatedAt: 1, overview: { newVideos: 0, newDynamics: 0, streamers: 0, points: ['旧速览'] }, items: [] },
      },
    },
  });
  service._newClient = () => ({
    async uploadsPage() { return []; },
    async collectionDirectory() { return { items: [], page: { total: 0 } }; },
    async dynamicsPage() { return { items: [], offset: '', hasMore: false }; },
    async subtitleMeta() { return [{ lan: 'ai-zh', lan_doc: 'AI 字幕', subtitle_url: 'https://example.test/sub.json' }]; },
    async subtitleBody() { return [{ from: 1, to: 2, text: '直播里聊了测试话题。' }]; },
  });
  service._syncInternal = async () => ({
    mode: 'new', days: 1, added: 0, checked: 0, dynamicsAdded: 0, dynamicsChecked: 0, results: [],
    subtitleRetry: await service._retryDueSubtitles(),
  });

  const result = await service.sync({ mode: 'new' });
  assert.equal(result.subtitleRetry.ready, 1);
  assert.deepEqual(result.subtitleRetry.readyDates, [liveDate], 'a recovered subtitle must refresh the livestream-date report');
  assert.equal(result.retryReports?.length, 1);
  assert.equal(result.retryReports[0].date, liveDate);
  assert.equal(result.retryReports[0].ok, true);
  assert.equal(result.retryReports[0].newVideos, 1);
  const refreshed = (await service.getReport({ date: liveDate })).report;
  assert.equal(refreshed.items.length, 1);
  assert.equal(refreshed.items[0].bvid, 'BVWAIT');
  assert.equal(refreshed.items[0].summaryStatus, 'ok');
  assert.equal(refreshed.items[0].summary, '恢复字幕后生成的直播回放摘要。');
  assert.equal(refreshed.items[0].pubdate, replayPub);
  assert.equal(service.state.videos.BVWAIT.subtitle.status, 'ready');
  assert.equal(service.state.reports['2026-12-18'], undefined, 'the retry must not create an upload-date report');
});

test('subtitle retry backs off exponentially, stops after the final delay and can be forced manually', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  let now = NOW;
  const service = new LiveSubscriberService(makeCtx({ credentials }), {
    dataDir: await makeDir(t), now: () => now,
    initialState: {
      version: 1, account: null, subscriptions: [subscription({ baselineAt: NOW_SEC - DAY })],
      videos: { BVWAIT: video('BVWAIT', { cid: 777, subtitle: { status: 'pending' }, summary: null }) },
      reports: {},
    },
  });
  let metaCalls = 0;
  service._newClient = () => ({
    async uploadsPage() { return []; },
    async collectionDirectory() { return { items: [], page: { total: 0 } }; },
    async dynamicsPage() { return { items: [], offset: '', hasMore: false }; },
    async subtitleMeta() { metaCalls++; return []; },
  });

  await service.sync({ mode: 'new' });
  for (let attempt = 2; attempt <= SUBTITLE_RETRY_DELAYS_MS.length; attempt++) {
    const previousNext = service.state.videos.BVWAIT.subtitle.nextRetryAt;
    now = previousNext;
    const result = await service.sync({ mode: 'new' });
    assert.equal(result.subtitleRetry.none, 1, `attempt ${attempt}`);
    assert.equal(service.state.videos.BVWAIT.subtitle.attempts, attempt);
    assert.equal(service.state.videos.BVWAIT.subtitle.nextRetryAt, now + SUBTITLE_RETRY_DELAYS_MS[attempt - 1]);
  }
  now = service.state.videos.BVWAIT.subtitle.nextRetryAt;
  const finalAttempt = await service.sync({ mode: 'new' });
  assert.equal(finalAttempt.subtitleRetry.none, 1);
  assert.equal(service.state.videos.BVWAIT.subtitle.attempts, SUBTITLE_RETRY_DELAYS_MS.length + 1);
  assert.equal(service.state.videos.BVWAIT.subtitle.nextRetryAt, null);
  assert.deepEqual((await service.getStatus()).retryQueue, { total: 1, due: 0, waiting: 0, exhausted: 1 });

  const callsAtExhaustion = metaCalls;
  now += 30 * DAY;
  const paused = await service.sync({ mode: 'new' });
  assert.equal(paused.subtitleRetry.checked, 0, 'exhausted videos pause automatic retries');
  assert.equal(metaCalls, callsAtExhaustion);

  const forced = await service.generateReport({ date: YESTERDAY });
  assert.equal(forced.report.items[0].summaryStatus, 'no_subtitle');
  assert.equal(forced.report.items[0].attempts, SUBTITLE_RETRY_DELAYS_MS.length + 2);
  assert.equal(metaCalls, callsAtExhaustion + 1, 'manual report generation still forces one subtitle retry');
  assert.equal(service.state.videos.BVWAIT.subtitle.nextRetryAt, null);
});

test('dynamics are synced into state and daily reports, respect the baseline, and can be disabled', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const selection = { provider: 'deepseek-account', model: 'deepseek-flash' };
  const llm = fakeLlm(() => JSON.stringify({ points: ['今天主播发布了一条新动态'] }));
  const ctx = makeCtx({ credentials, llm, selection });
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: {
      version: 1, account: null, subscriptions: [subscription({ baselineAt: NOW_SEC - DAY })],
      videos: {}, reports: {},
    },
  });
  let dynamicsCalls = 0;
  service._newClient = () => ({
    async uploadsPage() { return []; },
    async collectionDirectory() { return { items: [], page: { total: 0 } }; },
    async dynamicsPage(mid) {
      dynamicsCalls++;
      assert.equal(mid, 42);
      return {
        offset: 'next-offset', hasMore: true,
        items: [
          dynamic('dyn-new', { title: '今天的新动态', text: '今天的新内容', pubdate: YESTERDAY_PUB, ownerName: '测试主播' }),
          dynamic('dyn-old', { pubdate: NOW_SEC - DAY - 100 }),
          dynamic('dyn-future', { pubdate: NOW_SEC + 7200 }),
        ],
      };
    },
  });

  const synced = await service.sync({ mid: 42 });
  assert.equal(synced.added, 0);
  assert.equal(synced.dynamicsAdded, 1);
  assert.equal(synced.dynamicsChecked, 3);
  assert.deepEqual(synced.results[0].dynamics, { checked: 3, added: 1, skipped: 1, duplicates: 0, pages: 1 });
  assert.equal(service.state.dynamics['dyn-new'].ownerMid, 42);
  assert.equal(service.state.dynamics['dyn-new'].ownerName, '测试主播');
  assert.equal(service.state.dynamics['dyn-old'], undefined);
  assert.equal(service.state.dynamics['dyn-future'], undefined);

  const generated = await service.generateReport({ date: YESTERDAY });
  assert.equal(generated.report.overview.newVideos, 0);
  assert.equal(generated.report.overview.newDynamics, 1);
  assert.equal(generated.report.overview.streamers, 1);
  assert.equal(generated.report.items.length, 1);
  assert.equal(generated.report.items[0].kind, 'dynamic');
  assert.equal(generated.report.items[0].id, 'dyn-new');
  assert.equal(generated.report.items[0].summaryStatus, 'dynamic');
  assert.equal(generated.report.model.model, selection.model);
  assert.equal(llm.calls.length, 1, 'a day with only dynamics still gets a model-written overview');
  assert.match(llm.calls[0].messages[0].content[0].text, /UP 主动态/);
  assert.match(llm.calls[0].messages[0].content[0].text, /今天的新内容/);

  const repeated = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 1, 'an unchanged report reuses its overview without another model call');
  assert.deepEqual(repeated.report.overview.points, ['今天主播发布了一条新动态']);

  await service.updateSubscription({ mid: 42, includeDynamics: false });
  assert.equal(service.state.subscriptions[0].filters.includeDynamics, false);
  const callsBeforeDisabled = dynamicsCalls;
  service._newClient = () => ({
    async uploadsPage() { return []; },
    async collectionDirectory() { return { items: [], page: { total: 0 } }; },
    async dynamicsPage() { throw new Error('disabled dynamics must not be fetched'); },
  });
  const disabled = await service.generateReport({ date: YESTERDAY });
  assert.equal(dynamicsCalls, callsBeforeDisabled);
  assert.equal(disabled.report.overview.newDynamics, 0);
  assert.equal(disabled.report.items.length, 0);
  assert.equal(disabled.sync.dynamicsAdded, 0);
  assert.equal(llm.calls.length, 1);
});

test('legacy data.json migrates to version 2 state and per-date report shards', async (t) => {
  const dir = await makeDir(t);
  const oldReport = {
    date: YESTERDAY, generatedAt: NOW - 10, model: { provider: 'old', model: 'old-model' },
    overview: { newVideos: 1, newDynamics: 0, streamers: 1, points: ['旧速览'] },
    items: [{
      kind: 'video', bvid: 'BVOLD', title: '旧日报条目', ownerName: '测试主播', ownerMid: 42,
      summaryStatus: 'ok', summary: '旧总结', points: ['旧要点'], pubdate: YESTERDAY_PUB,
      url: 'https://www.bilibili.com/video/BVOLD',
    }],
  };
  const legacy = {
    version: 1, account: null, subscriptions: [subscription()], videos: { BVOLD: video('BVOLD') },
    reports: { [YESTERDAY]: oldReport },
  };
  await writeFile(path.join(dir, 'data.json'), JSON.stringify(legacy), 'utf8');

  const service = new LiveSubscriberService(makeCtx(), { dataDir: dir, now: () => NOW });
  const loaded = await service.getReport({ date: YESTERDAY });
  assert.equal(loaded.report.items[0].summary, '旧总结');
  const index = JSON.parse(await readFile(path.join(dir, 'state.json'), 'utf8'));
  assert.equal(index.version, 2);
  assert.equal(index.videos.BVOLD.bvid, 'BVOLD');
  assert.deepEqual(index.dynamics, {});
  assert.deepEqual(index.aggregates, {});
  assert.deepEqual(index.reports[YESTERDAY], {
    date: YESTERDAY, generatedAt: NOW - 10, newVideos: 1, newDynamics: 0, streamers: 1, ok: 1,
  });
  assert.equal(index.reports[YESTERDAY].items, undefined, 'full report bodies stay out of the state index');
  const shard = JSON.parse(await readFile(path.join(dir, 'reports', `${YESTERDAY}.json`), 'utf8'));
  assert.equal(shard.items[0].summary, '旧总结');
  const backup = JSON.parse(await readFile(path.join(dir, 'data.v1.json.bak'), 'utf8'));
  assert.equal(backup.version, 1);
  assert.equal(backup.reports[YESTERDAY].items[0].summary, '旧总结');
  await assert.rejects(readFile(path.join(dir, 'data.json'), 'utf8'), (error) => error.code === 'ENOENT');

  const again = new LiveSubscriberService(makeCtx(), { dataDir: dir, now: () => NOW });
  assert.equal((await again.getReport({ date: YESTERDAY })).report.items[0].summary, '旧总结');
  assert.equal(again.state.version, 2);
});

test('daily report export and weekly aggregate use the persisted report data', async (t) => {
  const dir = await makeDir(t);
  const selection = { provider: 'deepseek-account', model: 'deepseek-flash' };
  const llm = fakeLlm((options) => {
    assert.match(options.messages[0].content[0].text, /周报聚合/);
    return JSON.stringify({ summary: '本周直播内容集中在测试话题。', points: ['本周新增了测试回放', '主播还发布了一条动态'] });
  });
  const ctx = makeCtx({ llm, selection });
  const report14 = {
    date: YESTERDAY, generatedAt: NOW - 1000, model: selection,
    overview: { newVideos: 1, newDynamics: 1, streamers: 1, points: ['昨日速览'] },
    items: [
      {
        kind: 'video', bvid: 'BVEXP', title: '测试回放', ownerName: '测试主播', ownerMid: 42,
        summaryStatus: 'ok', summary: '这是一段足够长的测试摘要。', points: ['测试要点'],
        highlights: [{ time: '00:01', note: '亮点' }], subtitle: { lan: 'ai-zh', lanDoc: 'AI 字幕' },
        model: selection, pubdate: YESTERDAY_PUB, url: 'https://www.bilibili.com/video/BVEXP',
      },
      {
        kind: 'dynamic', id: 'dyn-exp', title: '测试动态', text: '这是动态正文', ownerName: '测试主播',
        ownerMid: 42, pubdate: YESTERDAY_PUB, url: 'https://www.bilibili.com/opus/dyn-exp', images: [],
        summaryStatus: 'dynamic',
      },
    ],
  };
  const report15 = {
    date: '2026-12-15', generatedAt: NOW - 500,
    overview: { newVideos: 1, newDynamics: 0, streamers: 1, points: ['今日速览'] },
    items: [{
      kind: 'video', bvid: 'BVNS', title: '无字幕视频', ownerName: '测试主播', ownerMid: 42,
      summaryStatus: 'no_subtitle', message: '无字幕', pubdate: TODAY_PUB, url: 'https://www.bilibili.com/video/BVNS',
      brief: {
        summary: '这是仅依据标题与时长生成的简要提示。', model: selection, generatedAt: NOW - 500, basis: 'title-duration',
      },
    }],
  };
  const service = new LiveSubscriberService(ctx, {
    dataDir: dir, now: () => NOW,
    initialState: {
      version: 2, account: null, subscriptions: [subscription()], videos: {}, dynamics: {},
      reports: { [YESTERDAY]: report14, '2026-12-15': report15 }, aggregates: {},
    },
  });

  const exported = await service.exportReport({ date: YESTERDAY });
  assert.equal(exported.filename, `${YESTERDAY}-live-subscriber.md`);
  assert.equal(exported.mime, 'text/markdown;charset=utf-8');
  assert.match(exported.markdown, /# 2026-12-14 Live Subscriber 日报/);
  assert.match(exported.markdown, /## 收录视频/);
  assert.match(exported.markdown, /### 测试回放/);
  assert.match(exported.markdown, /这是一段足够长的测试摘要。/);
  assert.match(exported.markdown, /## UP 主动态/);
  assert.match(exported.markdown, /这是动态正文/);
  await assert.rejects(service.exportReport({ date: '2026-12-10' }), (error) => error.code === 'REPORT_NOT_FOUND');
  const exportedBrief = await service.exportReport({ date: '2026-12-15' });
  assert.match(exportedBrief.markdown, /\*\*标题速览（根据标题与时长整理）\*\*：这是仅依据标题与时长生成的简要提示。/);

  const aggregated = await service.aggregateReport({ period: 'week', date: '2026-12-15' });
  assert.equal(aggregated.filename, 'week-2026-12-14-2026-12-15-live-subscriber.md');
  assert.deepEqual(aggregated.aggregate.sourceDates, [YESTERDAY, '2026-12-15']);
  assert.deepEqual(aggregated.aggregate.stats, {
    days: 2, totalDays: 2, newVideos: 2, newDynamics: 1, okVideos: 1, noSubtitle: 1, briefVideos: 1, errors: 0, streamers: 1,
  });
  assert.equal(aggregated.aggregate.model.model, selection.model);
  assert.equal(aggregated.aggregate.summary, '本周直播内容集中在测试话题。');
  assert.deepEqual(aggregated.aggregate.points, ['本周新增了测试回放', '主播还发布了一条动态']);
  assert.match(aggregated.markdown, /2026-12-14 至 2026-12-15/);
  assert.match(aggregated.markdown, /本周直播内容集中在测试话题。/);
  assert.match(aggregated.markdown, /主播还发布了一条动态/);
  assert.match(aggregated.markdown, /其中标题速览 1 条/);
  assert.equal(llm.calls.length, 1);
  assert.match(llm.calls[0].messages[0].content[0].text, /测试回放/);
  assert.match(llm.calls[0].messages[0].content[0].text, /测试动态/);
  assert.match(llm.calls[0].messages[0].content[0].text, /标题速览：这是仅依据标题与时长生成的简要提示。/);

  await assert.rejects(service.aggregateReport({ period: 'week', date: '2026-12-08' }), (error) => error.code === 'NO_REPORTS');
  const reloaded = new LiveSubscriberService(ctx, { dataDir: dir, now: () => NOW });
  await reloaded.getStatus();
  assert.equal(reloaded.state.aggregates['week:2026-12-14'].summary, '本周直播内容集中在测试话题。');
  assert.deepEqual(reloaded.state.aggregates['week:2026-12-14'].sourceDates, [YESTERDAY, '2026-12-15']);
  assert.equal((await reloaded.getReport({ date: YESTERDAY })).report.items[0].summary, '这是一段足够长的测试摘要。');
});

test('notification settings default on, persist, and disabling clears the queue', async (t) => {
  let now = NOW;
  const dir = await makeDir(t);
  const service = new LiveSubscriberService(makeCtx(), { dataDir: dir, now: () => now });
  assert.deepEqual((await service.getStatus()).notifications, { enabled: true, pending: 0 });
  await assert.rejects(service.setNotificationsEnabled({ enabled: 'false' }), (error) => error.code === 'BAD_INPUT');

  const notifications = service._notificationState();
  notifications.since = NOW - 5000;
  notifications.live = { 42: { liveKey: '900:1', liveStatus: 1 } };
  assert.equal(service._queueNotification({ id: 'video:BV1', text: '新视频｜测试主播：测试直播', createdAt: NOW }), true);
  assert.equal(service._queueNotification({ id: 'video:BV1', text: '重复', createdAt: NOW }), false);
  await service.nextNotification();
  assert.deepEqual((await service.getStatus()).notifications, { enabled: true, pending: 1 });

  assert.deepEqual(await service.setNotificationsEnabled({ enabled: false }), { enabled: false, changed: true });
  assert.equal(service.state.notifications.current, null);
  assert.deepEqual(service.state.notifications.pending, []);
  assert.deepEqual((await service.getStatus()).notifications, { enabled: false, pending: 0 });
  assert.deepEqual(await service.nextNotification(), { enabled: false, notification: null });
  assert.deepEqual(await service.setNotificationsEnabled({ enabled: false }), { enabled: false, changed: false });

  const reloaded = new LiveSubscriberService(makeCtx(), { dataDir: dir, now: () => now });
  assert.equal((await reloaded.getStatus()).notifications.enabled, false);
  await reloaded.setNotificationsEnabled({ enabled: true });
  now = NOW + 5000;
  service.state.notifications.live = { 42: { liveKey: 'stale', liveStatus: 1 } };
  service.state.notifications.pending.push({ id: 'stale', text: '旧通知', createdAt: now });
  assert.deepEqual(await service.setNotificationsEnabled({ enabled: true }), { enabled: true, changed: true });
  assert.equal(service.state.notifications.since, now);
  assert.equal(service.state.notifications.current, null);
  assert.deepEqual(service.state.notifications.pending, []);
  assert.deepEqual(service.state.notifications.live, {});
  const persisted = JSON.parse(await readFile(path.join(dir, 'state.json'), 'utf8'));
  assert.equal(persisted.settings.notifications, true);
  assert.equal(persisted.notifications.since, now);

  const stopped = await service.dismissNotification();
  assert.deepEqual(stopped, { enabled: true, stopped: false, notification: null });
  await service.logout();
});

test('nextNotification delivers queued alerts for 30 seconds without extending or looping them', async (t) => {
  let now = NOW;
  const service = new LiveSubscriberService(makeCtx(), { dataDir: await makeDir(t), now: () => now });
  await service.getStatus();
  await service.setNotificationsEnabled({ enabled: false });
  await service.setNotificationsEnabled({ enabled: true });
  service._queueNotification({ id: 'video:BV1', kind: 'video', text: '新视频｜测试主播：第一条', ownerMid: 42, createdAt: NOW });
  service._queueNotification({ id: 'video:BV2', kind: 'video', text: '新视频｜测试主播：第二条', ownerMid: 42, createdAt: NOW });

  const first = await service.nextNotification();
  assert.equal(first.enabled, true);
  assert.equal(first.notification.id, 'video:BV1');
  assert.equal(first.notification.deliveredAt, now);
  assert.equal(first.notification.expiresAt, now + NOTIFICATION_TTL_MS);
  assert.equal(NOTIFICATION_TTL_MS, 30000);
  assert.deepEqual((await service.getStatus()).notifications, { enabled: true, pending: 2 });
  now += 10000;
  const same = await service.nextNotification();
  assert.equal(same.notification.id, 'video:BV1');
  assert.equal(same.notification.expiresAt, NOW + NOTIFICATION_TTL_MS);

  await service._queueNotification({ id: 'video:BV3', kind: 'video', text: '新视频｜测试主播：第三条', ownerMid: 42, createdAt: now });
  now = NOW + NOTIFICATION_TTL_MS;
  const second = await service.nextNotification();
  assert.equal(second.notification.id, 'video:BV2');
  assert.equal(second.notification.deliveredAt, now);
  assert.equal(second.notification.expiresAt, now + NOTIFICATION_TTL_MS);
  assert.equal(service.state.notifications.current.id, 'video:BV2');
  assert.deepEqual(service.state.notifications.pending.map((item) => item.id), ['video:BV3']);

  const stopped = await service.dismissNotification();
  assert.deepEqual(stopped, { enabled: true, stopped: true, notification: null });
  assert.equal(service.state.notifications.current, null);
  assert.deepEqual(service.state.notifications.pending, []);
  assert.deepEqual(await service.nextNotification(), { enabled: true, notification: null });

  service._queueNotification({ id: 'video:BV4', kind: 'video', text: '新视频｜测试主播：第四条', ownerMid: 42, createdAt: now });
  now += NOTIFICATION_TTL_MS + 1;
  const expired = await service.nextNotification();
  assert.equal(expired.notification.expiresAt, now + NOTIFICATION_TTL_MS);
  now += NOTIFICATION_TTL_MS;
  assert.deepEqual(await service.nextNotification(), { enabled: true, notification: null });
  assert.equal(service.state.notifications.current, null);
});

test('live notification polling baselines existing rooms and only announces a new live session', async (t) => {
  const service = new LiveSubscriberService(makeCtx(), { dataDir: await makeDir(t), now: () => NOW });
  await service.getStatus();
  service.state.subscriptions.push(subscription({ mid: 52522, name: '露蒂丝' }));
  let liveStatus = 1;
  let liveTime = 1790000000;
  let title = '第一次开播';
  const calls = [];
  const fakeClient = {
    async liveStatuses(mids, signal) {
      calls.push({ mids: [...mids], signal });
      return {
        52522: {
          mid: 52522, uname: '露蒂丝', title, roomId: 900, liveStatus, liveTime, url: 'https://live.bilibili.com/900',
        },
      };
    },
  };
  service._newClient = () => fakeClient;
  const controller = new AbortController();

  assert.deepEqual(await service.pollLiveNotifications(controller.signal), { enabled: true, checked: 1, started: 0 });
  assert.deepEqual(calls[0].mids, [52522]);
  assert.equal(calls[0].signal, controller.signal);
  assert.equal(service.state.notifications.since, NOW);
  assert.deepEqual(service.state.notifications.live['52522'], { liveKey: '900:1790000000', liveStatus: 1 });
  assert.deepEqual(await service.nextNotification(), { enabled: true, notification: null });

  title = '只改标题不算新开播';
  await service.pollLiveNotifications();
  assert.equal(service.state.notifications.pending.length, 0);

  liveStatus = 0;
  await service.pollLiveNotifications();
  assert.deepEqual(service.state.notifications.live['52522'], { liveKey: null, liveStatus: 0 });
  liveStatus = 1;
  liveTime = 1790003600;
  title = '第二次开播';
  assert.deepEqual(await service.pollLiveNotifications(), { enabled: true, checked: 1, started: 1 });
  assert.equal(service.state.notifications.pending.length, 1);
  assert.deepEqual(service.state.notifications.pending[0], {
    id: 'live:52522:900:1790003600', kind: 'live', ownerMid: 52522,
    text: '开播｜露蒂丝：第二次开播', url: 'https://live.bilibili.com/900', createdAt: NOW,
  });
  assert.equal((await service.nextNotification()).notification.text, '开播｜露蒂丝：第二次开播');
  assert.deepEqual(await service.pollLiveNotifications(), { enabled: true, checked: 1, started: 0 });
  assert.equal(service.state.notifications.current.id, 'live:52522:900:1790003600');
  assert.equal(service.state.notifications.pending.length, 0);

  await service.setNotificationsEnabled({ enabled: false });
  assert.deepEqual(await service.pollLiveNotifications(), { enabled: false, checked: 0, started: 0 });
  assert.equal(service.state.notifications.current, null);
});

test('background content polling queues new uploads once, without subtitles or reports, and stops when disabled', async (t) => {
  const credentials = makeCredentials({
    [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'session-secret' } } },
  });
  const ctx = makeCtx({ credentials, selection: { provider: 'deepseek', model: 'deepseek-chat' } });
  let clock = NOW;
  const service = new LiveSubscriberService(ctx, { dataDir: await makeDir(t), now: () => clock });
  let uploads = [];
  let dynamicItems = [];
  let subtitleCalls = 0;
  const fakeClient = {
    async userCard(mid) { return { mid, uname: '测试主播', face: '', fans: 10 }; },
    async uploadsPage(mid, page, pageSize) {
      return page === 1 ? uploads : [];
    },
    async videoDetail(bvid) {
      const stored = service.state.videos[bvid];
      return {
        aid: 100, cid: 200, desc: '', tname: '直播', durationSec: 60,
        pubdate: stored?.pubdate ?? NOW_SEC + 60, cover: '',
      };
    },
    async subtitleMeta() { subtitleCalls++; return []; },
    async subtitleBody() { subtitleCalls++; return []; },
    async videoTags() { return []; },
    async collectionPage() { throw new Error('collectionPage should not be called'); },
    async collectionDirectory() { return { items: [], page: { num: 1, size: 20, total: 0 } }; },
    async seriesPage() { throw new Error('seriesPage should not be called'); },
    async dynamicsPage() { return { items: dynamicItems, offset: '', hasMore: false }; },
  };
  service._newClient = () => fakeClient;
  await service.addSubscription({ mid: 42, mode: 'all' });

  // First successful poll is a baseline: existing uploads must not become notifications.
  uploads = [{ bvid: 'BVOLD', title: '旧视频', description: '', tname: '直播', pubdate: NOW_SEC - 100, durationSec: 60, cover: '' }];
  assert.deepEqual(await service.pollContentNotifications(), {
    enabled: true, authenticated: true, added: 0, dynamicsAdded: 0, queued: 0,
  });
  assert.equal(service.state.notifications.since, NOW);
  assert.equal(service.state.notifications.pending.length, 0);

  clock = NOW + 60_000;
  uploads = [
    { bvid: 'BVOLD', title: '旧视频', description: '', tname: '直播', pubdate: NOW_SEC - 100, durationSec: 60, cover: '' },
    { bvid: 'BVNEW', title: '新发布的直播回放', description: '', tname: '直播', pubdate: NOW_SEC + 60, durationSec: 60, cover: '' },
  ];

  const first = await service.pollContentNotifications();
  assert.deepEqual(first, { enabled: true, authenticated: true, added: 1, dynamicsAdded: 0, queued: 1 });
  assert.equal(service.state.notifications.since, NOW);
  assert.equal(service.state.notifications.pending.length, 1);
  assert.deepEqual(service.state.notifications.pending[0], {
    id: 'video:BVNEW', kind: 'video', ownerMid: 42,
    text: '新视频｜测试主播：新发布的直播回放', url: 'https://www.bilibili.com/video/BVNEW', createdAt: NOW + 60_000,
  });
  assert.equal(service.state.videos.BVNEW.subtitle.status, 'pending');
  assert.equal(subtitleCalls, 0);
  assert.equal(Object.keys(service.state.reports).length, 0);

  const second = await service.pollContentNotifications();
  assert.deepEqual(second, { enabled: true, authenticated: true, added: 0, dynamicsAdded: 0, queued: 0 });
  assert.equal(service.state.notifications.pending.length, 1);

  dynamicItems = [dynamic('dyn-new', { pubdate: NOW_SEC + 60, title: '主播发布了新动态' })];
  const withDynamic = await service.pollContentNotifications();
  assert.deepEqual(withDynamic, { enabled: true, authenticated: true, added: 0, dynamicsAdded: 1, queued: 1 });
  assert.equal(service.state.notifications.pending.length, 2);
  assert.deepEqual(service.state.notifications.pending[1], {
    id: 'dynamic:dyn-new', kind: 'dynamic', ownerMid: 42,
    text: '新动态｜测试主播：主播发布了新动态', url: 'https://www.bilibili.com/opus/dyn-new', createdAt: NOW + 60_000,
  });
  const repeated = await service.pollContentNotifications();
  assert.deepEqual(repeated, { enabled: true, authenticated: true, added: 0, dynamicsAdded: 0, queued: 0 });
  assert.equal(service.state.notifications.pending.length, 2);

  uploads = [...uploads, {
    bvid: 'BVOFF', title: '关闭通知后的新视频', description: '', tname: '直播', pubdate: NOW_SEC + 120, durationSec: 60, cover: '',
  }];
  await service.setNotificationsEnabled({ enabled: false });
  const off = await service.pollContentNotifications();
  assert.deepEqual(off, { enabled: false, authenticated: false, added: 0, dynamicsAdded: 0, queued: 0 });
  assert.equal(service.state.videos.BVOFF, undefined);
  assert.equal(service.state.notifications.pending.length, 0);
});

test('a fresh service loads persisted state before search or auth recovery touches it', async (t) => {
  const dir = await makeDir(t);
  const statePath = path.join(dir, 'data.json');
  const persisted = {
    ...emptyState(),
    account: { mid: 1000, uname: '测试账号', face: '' },
    subscriptions: [subscription({ mid: 52522, name: '露蒂丝' })],
  };
  await new JsonStore(statePath).save(persisted);

  // First call on a cold instance is a search: "already subscribed" must reflect the persisted subscription list.
  const searching = new LiveSubscriberService(makeCtx({ credentials: makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } }) }), { dataDir: dir, now: () => NOW });
  searching._newClient = () => ({
    async searchUsers() {
      return {
        keyword: '露蒂丝', page: 1, pageSize: 10, total: 2, totalPages: 1,
        items: [
          { mid: 52522, uname: '露蒂丝', face: '', fans: 1, videos: 1, sign: '', officialDesc: '' },
          { mid: 777, uname: '露蒂丝二号', face: '', fans: 1, videos: 1, sign: '', officialDesc: '' },
        ],
      };
    },
  });
  const found = await searching.searchUsers({ keyword: '露蒂丝' });
  assert.deepEqual(found.items.map((item) => [item.mid, item.subscribed]), [[52522, true], [777, false]]);

  // First call on another cold instance fails auth: the persisted account (not an empty memory state) must be marked.
  const failing = new LiveSubscriberService(makeCtx({ credentials: makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'expired' } } } }) }), { dataDir: dir, now: () => NOW });
  failing._newClient = () => ({
    async searchUsers() { throw new BiliError('账号未登录', 'AUTH_REQUIRED'); },
    async refreshCookie() { throw new BiliError('刷新失败', 'AUTH_REQUIRED'); },
  });
  await assert.rejects(() => failing.searchUsers({ keyword: '露蒂丝' }), (error) => error.code === 'AUTH_REQUIRED');

  const reloaded = await new JsonStore(statePath).load();
  assert.equal(reloaded.account.needsRelogin, true, 'the persisted account should record that login is needed');
  assert.equal(reloaded.account.mid, 1000);
  assert.deepEqual(reloaded.subscriptions.map((sub) => sub.mid), [52522], 'auth recovery must not wipe subscriptions');
  assert.equal((await failing.getStatus()).hasCredential, true);
});

test('a fully cached report keeps its original model attribution when the default model changes', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  let selection = { provider: 'deepseek', model: 'deepseek-chat' };
  const llm = fakeLlm((options) => {
    const prompt = String(options?.messages?.[0]?.content?.[0]?.text ?? '');
    if (prompt.includes('暂无可用字幕')) return JSON.stringify({ summary: '标题速览：这可能是一段周末杂谈直播回放。' });
    if (prompt.includes('请为下面这条')) return JSON.stringify({ summary: '这是一段测试直播回放的中文摘要。', points: ['测试要点一'], highlights: [] });
    return JSON.stringify({ points: ['今天有一条回放和一条无字幕视频'] });
  });
  const ctx = makeCtx({ credentials, llm, selection });
  ctx.agentDefaultModel.currentSelection = () => selection;
  const service = new LiveSubscriberService(ctx, {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: {
      version: 1, account: null, subscriptions: [subscription()],
      videos: {
        BVSUB: video('BVSUB'),
        BVNOSUB: video('BVNOSUB', { cid: 999, title: '【直播回放】周末杂谈', durationSec: 3665, summary: null, subtitle: { status: 'pending' } }),
      },
      reports: {},
    },
  });
  service._syncInternal = async () => ({ mode: 'new', days: 3, added: 0, checked: 0, results: [] });
  service._newClient = () => ({ async subtitleMeta() { return []; } });

  const first = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 3, 'one subtitle summary, one title brief and one overview');
  assert.deepEqual(first.report.model, selection);
  assert.deepEqual(first.report.items.find((item) => item.bvid === 'BVSUB').model, selection);
  assert.deepEqual(first.report.items.find((item) => item.bvid === 'BVNOSUB').brief.model, selection);

  const original = { ...selection };
  selection = { provider: 'deepseek', model: 'deepseek-reasoner' };
  const cached = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 3, 'every part of the report should come from cache');
  assert.deepEqual(cached.report.model, original, 'a switched default model must not be credited for cached work');
  assert.deepEqual(cached.report.items.find((item) => item.bvid === 'BVSUB').model, original);
  assert.deepEqual(cached.report.items.find((item) => item.bvid === 'BVNOSUB').brief.model, original);
  assert.deepEqual(service.state.reports[YESTERDAY].model, original);

  // Once the overview really is rewritten by the new default model, the report carries the new signature.
  delete service.state.reports[YESTERDAY];
  const rewritten = await service.generateReport({ date: YESTERDAY });
  assert.equal(llm.calls.length, 4, 'only the overview is regenerated');
  assert.deepEqual(rewritten.report.model, selection);
  assert.deepEqual(rewritten.report.items.find((item) => item.bvid === 'BVSUB').model, original);
  assert.deepEqual(rewritten.report.items.find((item) => item.bvid === 'BVNOSUB').brief.model, original);
});

test('a feed that reaches the page cap before its baseline warns instead of silently dropping older items', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const baseline = NOW_SEC - 30 * DAY;
  const pageSize = 30;
  const makeUploads = () => (page) => Array.from({ length: pageSize }, (_, index) => {
    const n = (page - 1) * pageSize + index;
    return { bvid: `BVFEED${n}`, title: `直播回放 第 ${n} 期`, description: '', tname: '直播', pubdate: NOW_SEC - 60 - n * 60, durationSec: 120, cover: '' };
  });
  const uploadPage = makeUploads();

  const service = new LiveSubscriberService(makeCtx({ credentials }), {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: null, subscriptions: [subscription({ baselineAt: baseline })], videos: {}, reports: {} },
  });
  let uploadCalls = 0;
  let dynamicCalls = 0;
  service._newClient = () => ({
    async uploadsPage(mid, page, size) {
      uploadCalls++;
      assert.equal(size, pageSize);
      return uploadPage(page);
    },
    async collectionDirectory() { return { items: [], page: { num: 1, size: 20, total: 0 } }; },
    async subtitleMeta() { return []; },
    async dynamicsPage() {
      dynamicCalls++;
      return { offset: `next-${dynamicCalls}`, hasMore: true, items: [dynamic(`dyn-feed-${dynamicCalls}`, { pubdate: NOW_SEC - 30 * dynamicCalls })] };
    },
  });

  const synced = await service.sync({ mid: 42 });
  assert.equal(uploadCalls, 5, 'new-mode sync checks at most 5 upload pages');
  assert.equal(dynamicCalls, 3, 'new-mode sync checks at most 3 dynamic pages');
  assert.equal(synced.results[0].pages, 5);
  assert.equal(synced.results[0].dynamics.pages, 3);
  assert.ok(synced.results[0].warnings.includes('投稿列表超过 5 页仍未到达基线，本次只检查了前 5 页（约 150 条），更早的新内容可能未收录'), synced.results[0].warnings.join(' | '));
  assert.ok(synced.results[0].warnings.includes('动态列表超过 3 页仍未到达基线，本次只检查了前 3 页，更早的动态可能未收录'), synced.results[0].warnings.join(' | '));
  assert.equal(typeof service.state.subscriptions[0].lastSyncAt, 'number');
  assert.ok(service.state.subscriptions[0].lastSyncAt > 0);
});

test('a collection or replay collection that hits the page cap reports which list may be incomplete', async (t) => {
  const credentials = makeCredentials({ [CREDENTIAL_KEY]: { kind: 'grant', payload: { cookies: { SESSDATA: 'secret' } } } });
  const pageSize = 30;
  let serial = 0;
  const pageOf = () => Array.from({ length: pageSize }, () => {
    serial++;
    return { bvid: `BVCOLL${serial}`, title: `合集回放 第 ${serial} 期`, description: '', tname: '直播', pubdate: NOW_SEC - 60 - serial * 60, durationSec: 120, cover: '', cid: 100000 + serial };
  });

  // A manually configured collection subscription.
  const collectionService = new LiveSubscriberService(makeCtx({ credentials }), {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: {
      version: 1, account: null,
      subscriptions: [subscription({ baselineAt: NOW_SEC - 30 * DAY, filters: { mode: 'collection', keywords: [], seasonId: '501', includeDynamics: false } })],
      videos: {}, reports: {},
    },
  });
  let collectionCalls = 0;
  collectionService._newClient = () => ({
    async uploadsPage() { throw new Error('collection mode must not scan uploads'); },
    async collectionPage(mid, seasonId, page, size) { collectionCalls++; assert.equal(seasonId, '501'); assert.equal(size, pageSize); return pageOf(); },
    async subtitleMeta() { return []; },
  });
  const collected = await collectionService.sync({ mid: 42 });
  assert.equal(collectionCalls, 5);
  assert.equal(collected.results[0].pages, 5);
  assert.ok(collected.results[0].warnings.includes('合集 501 超过 5 页仍未到达基线，本次只检查了前 5 页（约 150 条），更早的新内容可能未收录'), collected.results[0].warnings.join(' | '));

  // A replay collection discovered from the uploader's collection directory.
  const replayService = new LiveSubscriberService(makeCtx({ credentials }), {
    dataDir: await makeDir(t), now: () => NOW,
    initialState: { version: 1, account: null, subscriptions: [subscription({ baselineAt: NOW_SEC - 30 * DAY, filters: { mode: 'all', keywords: [], seasonId: null, includeDynamics: false } })], videos: {}, reports: {} },
  });
  let replayCalls = 0;
  replayService._newClient = () => ({
    async uploadsPage() { return []; },
    async collectionDirectory(mid, page) {
      if (page > 1) return { items: [], page: { num: page, size: 20, total: 1 } };
      return { items: [{ kind: 'season', id: '777', title: '直播回放合集', description: '直播回放', total: 3 }], page: { num: 1, size: 20, total: 1 } };
    },
    async collectionPage(mid, seasonId, page, size) { replayCalls++; assert.equal(seasonId, '777'); return pageOf(); },
    async subtitleMeta() { return []; },
  });
  const replayed = await replayService.sync({ mid: 42 });
  assert.equal(replayCalls, 5);
  assert.equal(replayed.results[0].replayCollections[0].pages, 5);
  assert.ok(replayed.results[0].warnings.includes('回放合集「直播回放合集」超过 5 页仍未到达基线，本次只检查了前 5 页（约 150 条），更早的内容可能未收录'), replayed.results[0].warnings.join(' | '));
});

test('overlapping saves on one store are serialized, and a failed save does not poison the queue', async (t) => {
  const dir = await makeDir(t);
  const store = new JsonStore(path.join(dir, 'data.json'));
  // Observe concurrency around the real writer: the first save is held open
  // while two more saves are requested, so any lost serialization is visible.
  const original = store._saveNow.bind(store);
  const events = [];
  let releaseFirst;
  const firstGate = new Promise((resolve) => { releaseFirst = resolve; });
  let calls = 0;
  store._saveNow = async (state) => {
    calls += 1;
    const n = calls;
    events.push(`start${n}`);
    if (n === 1) await firstGate;
    if (n === 2) throw new Error('simulated disk failure');
    await original(state);
    events.push(`end${n}`);
  };

  const first = store.save({ ...emptyState(), settings: { notifications: false } });
  const second = store.save({ ...emptyState(), settings: { notifications: true } });
  const third = store.save({ ...emptyState(), settings: { notifications: false } });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(events, ['start1'], 'later saves must wait for the in-flight save instead of overlapping it');
  releaseFirst();
  await first;
  await assert.rejects(second, /simulated disk failure/);
  await third;
  assert.deepEqual(events, ['start1', 'end1', 'start2', 'start3', 'end3'], 'a rejected save must not block the saves queued after it');
  const persisted = JSON.parse(await readFile(path.join(dir, 'state.json'), 'utf8'));
  assert.equal(persisted.settings.notifications, false);
});
