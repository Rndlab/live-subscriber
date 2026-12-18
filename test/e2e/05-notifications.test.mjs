// E2E journey 5: DSH in-app bottom-dock notifications. Baseline on first poll,
// live-start / new-video / new-dynamic ticker items, 30s auto-advance, no
// duplicate alerts, background boundaries (no subtitles / no LLM / no reports),
// toggle off/on semantics, dismiss, and persistence across plugin restart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHarness, loginWithQr, containsSecret, secretsOf, MINUTE } from './helpers/harness.mjs';

const ts = (iso) => Math.floor(Date.parse(iso) / 1000);
const T0 = Date.parse('2026-12-18T12:00:00+08:00');
const LIVE_KEY_1 = 1797566760; // 12:06:00 CST
const LIVE_KEY_2 = 1797567000; // 12:10:00 CST
const LIVE_KEY_3 = 1797567600; // 12:20:00 CST
const LIVE_PATH = '/room/v1/Room/get_status_info_by_uids';
const PLAYER_PATH = '/x/player/wbi/v2';

async function seed(t, options = {}) {
  const h = await createHarness(t, options);
  h.mock.addUser({ mid: 1001, name: '端到端测试主播', fans: 12000, videos: 10 });
  h.mock.setLive(1001, { liveStatus: 0 });
  await loginWithQr(h);
  await h.call('subscriptions.add', { mid: 1001, mode: 'all', includeDynamics: true });
  return h;
}

/** Exercise the background boundary assertions common to notification polls. */
function assertNoBackgroundSideEffects(h, { llmAllowed = false } = {}) {
  assert.equal(h.llm.calls.length, llmAllowed ? h.llm.calls.length : 0, '通知轮询不得调用模型');
  assert.equal(h.mock.callsMatching(PLAYER_PATH).length, 0, '通知轮询不得请求字幕元数据');
  assert.equal(h.mock.callsMatching('i0.hdslb.com/bfs/subtitle').length, 0, '通知轮询不得下载字幕');
  assert.deepEqual(h.listReports(), [], '通知轮询不得生成日报文件');
  assert.deepEqual(h.readState().reports, {}, '通知轮询不得写入日报索引');
}

test('首次轮询只建基线；开播/新投稿/新动态入队且重复轮询不重复；30 秒到期切换、空闲停止；后台不抓字幕/不调模型/不写日报', async (t) => {
  const h = await seed(t);
  const { mock } = h;

  // Content published after subscription baseline but before the first content
  // poll belongs to the baseline: it is synced & stored, but must not alert.
  mock.addUpload(1001, { bvid: 'BV1BASE000001', title: '【直播回放】基线前已发布的回放', pubdate: ts('2026-12-18T12:02:00+08:00'), duration: 900, tname: '直播' });
  h.advance(5 * MINUTE); // 12:05:00

  assert.deepEqual(await h.runTimer(1), { skipped: false });
  let state = h.readState();
  assert.equal(state.notifications.since, T0 + 5 * MINUTE, '首次内容轮询把水位建立在当下');
  assert.ok(state.videos.BV1BASE000001, '基线内容仍会被同步收录');
  assert.equal(state.videos.BV1BASE000001.subtitle.status, 'pending', '后台不自动抓字幕');
  assert.equal(state.videos.BV1BASE000001.summary, null);
  assert.equal(state.notifications.current, null);
  assert.deepEqual(state.notifications.pending, []);
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 0 });

  await h.runTimer(0);
  state = h.readState();
  assert.deepEqual(state.notifications.live['1001'], { liveKey: null, liveStatus: 0 }, '首次直播轮询只记录基线');
  assert.equal(state.notifications.current, null);
  assert.deepEqual(state.notifications.pending, []);
  assert.equal(state.notifications.since, T0 + 5 * MINUTE, '直播轮询不改内容水位');
  assertNoBackgroundSideEffects(h);
  const liveCallsAfterBaseline = mock.callsMatching(LIVE_PATH);
  assert.equal(liveCallsAfterBaseline.length, 1);
  assert.equal(liveCallsAfterBaseline[0].cookie, '', '直播状态是公开接口，不发送 Cookie');
  const contentCallsAfterBaseline = mock.callsMatching('/x/space/wbi/arc/search');
  assert.equal(contentCallsAfterBaseline.length, 1);
  assert.ok(contentCallsAfterBaseline[0].cookie.includes('SESSDATA='), '内容轮询使用已登录凭据');

  // Now the creator goes live and publishes a new video + dynamic.
  mock.setLive(1001, { liveStatus: 1, roomId: 700001, title: '周末游戏直播', liveTime: LIVE_KEY_1 });
  mock.addUpload(1001, { bvid: 'BV1NEW0000001', title: '【直播回放】12月18日 新发布回放', pubdate: ts('2026-12-18T12:05:30+08:00'), duration: 1800, tname: '直播' });
  mock.addDynamic(1001, { id: 'dyn-new-1', pubdate: ts('2026-12-18T12:05:40+08:00'), text: '今天开播啦，快来直播间玩！' });
  h.advance(1 * MINUTE); // 12:06:00
  await h.runTimer(0);
  await h.runTimer(1);

  state = h.readState();
  assert.equal(state.notifications.since, T0 + 5 * MINUTE, '提醒后水位不前进（本轮只入队新内容）');
  assert.deepEqual(state.notifications.pending.map((n) => n.id), [
    `live:1001:700001:${LIVE_KEY_1}`,
    'video:BV1NEW0000001',
    'dynamic:dyn-new-1',
  ]);
  assert.equal(state.notifications.current, null);
  const [liveEvent, videoEvent, dynamicEvent] = state.notifications.pending;
  assert.equal(liveEvent.kind, 'live');
  assert.equal(liveEvent.ownerMid, 1001);
  assert.equal(liveEvent.text, '开播｜端到端测试主播：周末游戏直播');
  assert.equal(liveEvent.url, 'https://live.bilibili.com/700001');
  assert.equal(liveEvent.createdAt, T0 + 6 * MINUTE);
  assert.equal(videoEvent.kind, 'video');
  assert.equal(videoEvent.ownerMid, 1001);
  assert.equal(videoEvent.text, '新视频｜端到端测试主播：【直播回放】12月18日 新发布回放');
  assert.equal(videoEvent.url, 'https://www.bilibili.com/video/BV1NEW0000001');
  assert.equal(videoEvent.createdAt, T0 + 6 * MINUTE);
  assert.equal(dynamicEvent.kind, 'dynamic');
  assert.equal(dynamicEvent.ownerMid, 1001);
  assert.equal(dynamicEvent.text, '新动态｜端到端测试主播：今天开播啦，快来直播间玩！');
  assert.equal(dynamicEvent.createdAt, T0 + 6 * MINUTE);
  assert.deepEqual(state.notifications.live['1001'], { liveKey: `700001:${LIVE_KEY_1}`, liveStatus: 1 });
  assert.ok(state.videos.BV1NEW0000001, '新投稿在后台仅做元数据同步');
  assert.equal(state.videos.BV1NEW0000001.subtitle.status, 'pending', '后台轮询不抓字幕');
  assert.equal(state.videos.BV1NEW0000001.summary, null);
  assert.equal(state.dynamics['dyn-new-1'].text, '今天开播啦，快来直播间玩！');
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 3 });
  // No notifications while merely viewing status: pending notifications do not
  // get delivered until the badge polls notifications.next.
  assert.equal(h.rpcCalls > 0, true);

  // Repeating both polls must not duplicate alerts or re-add content.
  h.advance(1 * MINUTE); // 12:07:00
  await h.runTimer(0);
  await h.runTimer(1);
  state = h.readState();
  assert.deepEqual(state.notifications.pending.map((n) => n.id), [
    `live:1001:700001:${LIVE_KEY_1}`,
    'video:BV1NEW0000001',
    'dynamic:dyn-new-1',
  ], '重复轮询不得重复入队');
  assert.equal(state.notifications.current, null);
  assert.equal(mock.callsMatching(LIVE_PATH).length, 3, '直播轮询 12:05 基线 + 12:06 + 12:07');
  assertNoBackgroundSideEffects(h);
  assert.ok(h.readState().videos.BV1NEW0000001, '重复轮询后视频仍在');
  assert.equal(Object.keys(h.readState().videos).length, 2);

  // Delivering the first item starts its 30s window; repeated next() keeps it.
  const first = await h.call('notifications.next');
  assert.equal(first.enabled, true);
  assert.equal(first.notification.id, `live:1001:700001:${LIVE_KEY_1}`);
  assert.equal(first.notification.kind, 'live');
  assert.equal(first.notification.text, '开播｜端到端测试主播：周末游戏直播');
  assert.equal(first.notification.deliveredAt, T0 + 7 * MINUTE);
  assert.equal(first.notification.expiresAt, T0 + 7 * MINUTE + 30_000);
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 3 }, '当前项 + 排队 2 项');
  const again = await h.call('notifications.next');
  assert.equal(again.notification.id, first.notification.id, '未到期不切换');
  assert.equal(again.notification.expiresAt, first.notification.expiresAt, '重复查询不重新计时');

  h.advance(29_000); // 12:07:29
  const still = await h.call('notifications.next');
  assert.equal(still.notification.id, first.notification.id);
  h.advance(1_000); // 12:07:30, exactly at expiry
  const second = await h.call('notifications.next');
  assert.equal(second.notification.id, 'video:BV1NEW0000001');
  assert.equal(second.notification.kind, 'video');
  assert.equal(second.notification.text, '新视频｜端到端测试主播：【直播回放】12月18日 新发布回放');
  assert.equal(second.notification.deliveredAt, T0 + 7 * MINUTE + 30_000);
  assert.equal(second.notification.expiresAt, T0 + 8 * MINUTE);
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 2 });

  h.advance(30_000); // 12:08:00
  const third = await h.call('notifications.next');
  assert.equal(third.notification.id, 'dynamic:dyn-new-1');
  assert.equal(third.notification.kind, 'dynamic');
  assert.equal(third.notification.text, '新动态｜端到端测试主播：今天开播啦，快来直播间玩！');
  assert.equal(third.notification.deliveredAt, T0 + 8 * MINUTE);
  assert.equal(third.notification.expiresAt, T0 + 8 * MINUTE + 30_000);
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 1 });

  h.advance(30_000); // 12:08:30
  const idle = await h.call('notifications.next');
  assert.deepEqual(idle, { enabled: true, notification: null }, '最后一条到期后回到空闲');
  state = h.readState();
  assert.equal(state.notifications.current, null);
  assert.deepEqual(state.notifications.pending, []);
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 0 });

  // Still no background side effects after the whole notification cycle.
  assertNoBackgroundSideEffects(h);
  assert.equal(h.readState().notifications.since, T0 + 5 * MINUTE);
  // Privacy: notification state / status / pending texts must never contain credentials.
  const secrets = secretsOf(mock);
  assert.equal(containsSecret(h.readState(), secrets), false, 'state.json 不得包含 Cookie/token');
  assert.equal(containsSecret(await h.call('status'), secrets), false, 'status 不得包含凭据');
  assert.equal(containsSecret([liveEvent, videoEvent, dynamicEvent], secrets), false, '通知内容不得包含凭据');
});

test('关闭通知：停止后台轮询并清空当前/排队提醒；重新开启只从此刻建立基线，不补发关闭期间的历史内容', async (t) => {
  const h = await seed(t);
  const { mock } = h;
  h.advance(5 * MINUTE); // 12:05
  await h.runTimer(1);
  await h.runTimer(0);
  assert.equal(h.readState().notifications.since, T0 + 5 * MINUTE);

  // Queue one of each kind, with the live item currently displayed.
  mock.setLive(1001, { liveStatus: 1, roomId: 700001, title: '第一场直播', liveTime: LIVE_KEY_1 });
  mock.addUpload(1001, { bvid: 'BV1LIVE000001', title: '【直播回放】第一场直播回放', pubdate: ts('2026-12-18T12:05:30+08:00'), duration: 1200, tname: '直播' });
  mock.addDynamic(1001, { id: 'dyn-live-1', pubdate: ts('2026-12-18T12:05:40+08:00'), text: '开播啦，今天玩新游戏' });
  h.advance(1 * MINUTE); // 12:06
  await h.runTimer(0);
  await h.runTimer(1);
  assert.deepEqual(h.readState().notifications.pending.map((n) => n.id), [
    `live:1001:700001:${LIVE_KEY_1}`, 'video:BV1LIVE000001', 'dynamic:dyn-live-1',
  ]);
  const displayed = await h.call('notifications.next');
  assert.equal(displayed.notification.kind, 'live');
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 3 });

  // Invalid toggle payloads are rejected without touching state.
  for (const bad of [{}, { enabled: 'false' }, { enabled: 0 }, { enabled: null }]) {
    const error = await h.error('notifications.config', bad);
    assert.equal(error.code, 'BAD_INPUT');
    assert.equal(error.message, '通知开关参数无效');
  }
  assert.equal(h.readState().settings.notifications, true);
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 3 });
  assert.equal((await h.call('notifications.next')).notification.kind, 'live', '非法请求不影响当前提醒');

  // Turn notifications off: current + queued are cleared immediately.
  const off = await h.call('notifications.config', { enabled: false });
  assert.deepEqual(off, { enabled: false, changed: true });
  let state = h.readState();
  assert.equal(state.settings.notifications, false, '开关持久化到 settings.notifications');
  assert.equal(state.notifications.current, null);
  assert.deepEqual(state.notifications.pending, []);
  assert.deepEqual((await h.call('status')).notifications, { enabled: false, pending: 0 });
  assert.deepEqual(await h.call('notifications.next'), { enabled: false, notification: null });

  // While disabled: timers and next() make zero network requests even though
  // new live/content events happen; nothing is synced or queued.
  const callsWhileDisabled = mock.calls.length;
  mock.setLive(1001, { liveStatus: 1, roomId: 700001, title: '关闭期间的新开播', liveTime: LIVE_KEY_2 });
  mock.addUpload(1001, { bvid: 'BV1OFF000001', title: '【直播回放】关闭期间发布的回放', pubdate: ts('2026-12-18T12:06:30+08:00'), duration: 600, tname: '直播' });
  mock.addDynamic(1001, { id: 'dyn-off-1', pubdate: ts('2026-12-18T12:06:40+08:00'), text: '关闭期间的新动态' });
  h.advance(1 * MINUTE); // 12:07
  await h.runTimer(0);
  await h.runTimer(1);
  h.advance(9 * MINUTE); // 12:16
  await h.runTimer(0);
  await h.runTimer(1);
  assert.equal(mock.calls.length, callsWhileDisabled, '通知关闭时直播/内容轮询都不发任何请求');
  assert.equal(h.readState().videos.BV1OFF000001, undefined, '关闭期间不做内容同步');
  assert.equal(h.readState().dynamics['dyn-off-1'], undefined);
  assert.equal(h.readState().notifications.since, T0 + 5 * MINUTE, '关闭期间不推进水位');
  assert.equal((await h.call('notifications.next')).notification, null);
  assert.equal(h.llm.calls.length, 0);
  assert.deepEqual(h.listReports(), []);

  // Re-enable at 12:16: new baseline from this moment, queue still empty.
  const on = await h.call('notifications.config', { enabled: true });
  assert.deepEqual(on, { enabled: true, changed: true });
  state = h.readState();
  assert.equal(state.settings.notifications, true);
  assert.equal(state.notifications.since, T0 + 16 * MINUTE, '重新开启从此刻建立新基线');
  assert.deepEqual(state.notifications.live, {}, '重新开启清空直播基线');
  assert.equal(state.notifications.current, null);
  assert.deepEqual(state.notifications.pending, []);
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 0 });
  assert.deepEqual(await h.call('notifications.next'), { enabled: true, notification: null }, '不补发关闭期间的排队提醒');
  // Same-value toggle is a no-op and must not reset the baseline.
  assert.deepEqual(await h.call('notifications.config', { enabled: true }), { enabled: true, changed: false });
  assert.equal(h.readState().notifications.since, T0 + 16 * MINUTE);

  // First polls after re-enable establish baselines only: the creator is
  // already live, and content from the disabled window is stored but silent.
  h.advance(1 * MINUTE); // 12:17
  await h.runTimer(0);
  await h.runTimer(1);
  state = h.readState();
  assert.deepEqual(state.notifications.live['1001'], { liveKey: `700001:${LIVE_KEY_2}`, liveStatus: 1 }, '重新开启后的首次直播轮询只建基线');
  assert.ok(state.videos.BV1OFF000001, '重新开启后的同步会补收订阅后的历史内容');
  assert.equal(state.videos.BV1OFF000001.subtitle.status, 'pending');
  assert.equal(state.dynamics['dyn-off-1'].text, '关闭期间的新动态');
  assert.equal(state.notifications.since, T0 + 16 * MINUTE, '补收历史内容不推进水位');
  assert.equal(state.notifications.current, null);
  assert.deepEqual(state.notifications.pending, [], '关闭期间的直播与内容不补发提醒');
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 0 });
  assert.deepEqual(await h.call('notifications.next'), { enabled: true, notification: null });
  assertNoBackgroundSideEffects(h);

  // Only events after re-enable alert again: new live session + new upload + new dynamic.
  mock.setLive(1001, { liveStatus: 1, roomId: 700001, title: '重新开启后的新开播', liveTime: LIVE_KEY_3 });
  mock.addUpload(1001, { bvid: 'BV1POST000001', title: '【直播回放】重新开启后的回放', pubdate: ts('2026-12-18T12:16:30+08:00'), duration: 1500, tname: '直播' });
  mock.addDynamic(1001, { id: 'dyn-post-1', pubdate: ts('2026-12-18T12:16:40+08:00'), text: '重新开启后的动态' });
  h.advance(1 * MINUTE); // 12:18
  await h.runTimer(0);
  await h.runTimer(1);
  state = h.readState();
  assert.deepEqual(state.notifications.pending.map((n) => n.id), [
    `live:1001:700001:${LIVE_KEY_3}`, 'video:BV1POST000001', 'dynamic:dyn-post-1',
  ], '只提醒重新开启之后发生的事件');
  assert.ok(!state.notifications.pending.some((n) => n.text.includes('关闭期间')), '不补发关闭期间事件');
  assert.deepEqual((await h.call('status')).notifications, { enabled: true, pending: 3 });
  const next = await h.call('notifications.next');
  assert.equal(next.notification.kind, 'live');
  assert.equal(next.notification.text, '开播｜端到端测试主播：重新开启后的新开播');
  assert.equal(next.notification.deliveredAt, T0 + 18 * MINUTE);
  assert.equal(next.notification.expiresAt, T0 + 18 * MINUTE + 30_000);
  assert.equal(h.llm.calls.length, 0);
  assert.deepEqual(h.listReports(), []);
});

test('点击正在提醒的徽标（dismiss）立即停止并清空全部排队；插件重载后保留开关、当前/排队提醒与水位，不重复提醒', async (t) => {
  const h1 = await seed(t, { keepHome: true });
  h1.advance(5 * MINUTE); // 12:05
  await h1.runTimer(1);
  await h1.runTimer(0);

  // Round 1: queue 3 items, show the live one, then dismiss.
  h1.mock.setLive(1001, { liveStatus: 1, roomId: 700001, title: '第一场直播', liveTime: LIVE_KEY_1 });
  h1.mock.addUpload(1001, { bvid: 'BV1DISM000001', title: '【直播回放】第一场直播回放', pubdate: ts('2026-12-18T12:05:30+08:00'), duration: 900, tname: '直播' });
  h1.mock.addDynamic(1001, { id: 'dyn-dism-1', pubdate: ts('2026-12-18T12:05:40+08:00'), text: '第一场直播开始啦' });
  h1.advance(1 * MINUTE); // 12:06
  await h1.runTimer(0);
  await h1.runTimer(1);
  const shown = await h1.call('notifications.next');
  assert.equal(shown.notification.kind, 'live');
  assert.equal(shown.notification.text, '开播｜端到端测试主播：第一场直播');
  assert.deepEqual((await h1.call('status')).notifications, { enabled: true, pending: 3 });

  const dismissed = await h1.call('notifications.dismiss', { id: shown.notification.id });
  assert.deepEqual(dismissed, { enabled: true, stopped: true, notification: null }, '点击提醒立即停止并清空排队');
  let state = h1.readState();
  assert.equal(state.notifications.current, null);
  assert.deepEqual(state.notifications.pending, []);
  assert.deepEqual((await h1.call('status')).notifications, { enabled: true, pending: 0 });
  assert.deepEqual(await h1.call('notifications.next'), { enabled: true, notification: null }, '被清空的排队项不再出现');
  assert.deepEqual(await h1.call('notifications.dismiss', { id: 'anything' }), { enabled: true, stopped: false, notification: null }, '空闲时点击只打开页面，不报错');

  // Round 2: offline -> new live session, plus new content; queue again.
  h1.advance(1 * MINUTE); // 12:07
  h1.mock.setLive(1001, { liveStatus: 0 });
  await h1.runTimer(0); // records offline, no alert
  assert.equal(h1.readState().notifications.current, null);
  assert.deepEqual(h1.readState().notifications.pending, []);
  assert.deepEqual(h1.readState().notifications.live['1001'], { liveKey: null, liveStatus: 0 });

  h1.mock.setLive(1001, { liveStatus: 1, roomId: 700001, title: '第二场直播', liveTime: LIVE_KEY_2 });
  h1.mock.addUpload(1001, { bvid: 'BV1KEEP000001', title: '【直播回放】重启前发布的回放', pubdate: ts('2026-12-18T12:06:30+08:00'), duration: 1200, tname: '直播' });
  h1.mock.addDynamic(1001, { id: 'dyn-keep-1', pubdate: ts('2026-12-18T12:06:40+08:00'), text: '第二场直播开始啦' });
  h1.advance(1 * MINUTE); // 12:08
  await h1.runTimer(0);
  await h1.runTimer(1);
  state = h1.readState();
  assert.deepEqual(state.notifications.pending.map((n) => n.id), [
    `live:1001:700001:${LIVE_KEY_2}`, 'video:BV1KEEP000001', 'dynamic:dyn-keep-1',
  ], '下播后新场次重新提醒');
  assert.equal(state.notifications.since, T0 + 5 * MINUTE, '水位保持首次基线');
  const liveAgain = await h1.call('notifications.next');
  assert.equal(liveAgain.notification.id, `live:1001:700001:${LIVE_KEY_2}`);
  assert.equal(liveAgain.notification.deliveredAt, T0 + 8 * MINUTE);
  assert.equal(liveAgain.notification.expiresAt, T0 + 8 * MINUTE + 30_000);
  assert.deepEqual((await h1.call('status')).notifications, { enabled: true, pending: 3 });

  // Restart the plugin against the same home + credential store.
  await h1.stop();
  assert.ok(h1.listHome().includes('state.json'), 'keepHome 保留数据目录供重启验证');
  const h2 = await createHarness(t, { home: h1.home, now: h1.clock.now, mock: h1.mock, llm: h1.llm, credentials: h1.credentials });
  assert.equal(h2.clock.now, T0 + 8 * MINUTE);
  const status = await h2.call('status');
  assert.equal(status.account.uname, '测试观众', '重启后登录状态仍在');
  assert.equal(status.hasCredential, true);
  assert.deepEqual(status.notifications, { enabled: true, pending: 3 }, '重启后开关与当前/排队提醒保留');
  assert.deepEqual(status.subscriptions.map((s) => s.mid), [1001]);
  state = h2.readState();
  assert.equal(state.settings.notifications, true);
  assert.equal(state.notifications.since, T0 + 5 * MINUTE, '重启后内容水位保留');
  assert.equal(state.notifications.current.id, `live:1001:700001:${LIVE_KEY_2}`, '重启后当前提醒保留');
  assert.equal(state.notifications.current.expiresAt, T0 + 8 * MINUTE + 30_000);
  assert.deepEqual(state.notifications.pending.map((n) => n.id), ['video:BV1KEEP000001', 'dynamic:dyn-keep-1']);
  assert.deepEqual(state.notifications.live['1001'], { liveKey: `700001:${LIVE_KEY_2}`, liveStatus: 1 });
  assert.equal(h2.llm.calls.length, 0, '重启不触发模型调用');
  assert.deepEqual(h2.listReports(), [], '重启不生成日报');

  // The current ticker item continues its original 30s window after restart.
  const resumed = await h2.call('notifications.next');
  assert.equal(resumed.notification.id, liveAgain.notification.id);
  assert.equal(resumed.notification.expiresAt, liveAgain.notification.expiresAt, '重启不重置当前提醒计时');
  assert.deepEqual((await h2.call('status')).notifications, { enabled: true, pending: 3 });
  h2.advance(30_000); // 12:08:30
  const second = await h2.call('notifications.next');
  assert.equal(second.notification.id, 'video:BV1KEEP000001', '重启后到期自动切换到保留的排队项');
  assert.equal(second.notification.deliveredAt, T0 + 8 * MINUTE + 30_000);
  assert.equal(second.notification.expiresAt, T0 + 9 * MINUTE);
  assert.deepEqual((await h2.call('status')).notifications, { enabled: true, pending: 2 });

  // Restart must not re-alert existing live session / existing content.
  const liveCallsBefore = h2.mock.callsMatching(LIVE_PATH).length;
  await h2.runTimer(0);
  await h2.runTimer(1);
  assert.equal(h2.mock.callsMatching(LIVE_PATH).length, liveCallsBefore + 1, '重启后轮询继续但复用已保存基线');
  state = h2.readState();
  assert.deepEqual(state.notifications.pending.map((n) => n.id), ['dynamic:dyn-keep-1'], '重复轮询/重启不重复提醒旧内容');
  assert.equal(state.notifications.current.id, 'video:BV1KEEP000001');
  assert.equal(state.notifications.since, T0 + 5 * MINUTE);
  assert.deepEqual((await h2.call('status')).notifications, { enabled: true, pending: 2 });
  assertNoBackgroundSideEffects(h2);

  // New content after restart still alerts because the watermark survived.
  h2.mock.addUpload(1001, { bvid: 'BV1AFTR000001', title: '【直播回放】重启后新发布的回放', pubdate: ts('2026-12-18T12:09:10+08:00'), duration: 600, tname: '直播' });
  h2.mock.addDynamic(1001, { id: 'dyn-afr-1', pubdate: ts('2026-12-18T12:09:20+08:00'), text: '重启后的新动态' });
  h2.advance(1 * MINUTE + 30_000); // 12:10:00
  await h2.runTimer(1);
  state = h2.readState();
  assert.deepEqual(state.notifications.pending.map((n) => n.id), [
    'dynamic:dyn-keep-1', 'video:BV1AFTR000001', 'dynamic:dyn-afr-1',
  ], '重启后新内容继续入队');
  assert.equal(state.notifications.current.id, 'video:BV1KEEP000001', '当前项已过期但未查询前仍保留（等待下一次 next 收尾）');
  assert.deepEqual((await h2.call('status')).notifications, { enabled: true, pending: 4 });

  // next() at 12:10 retires the expired video and shows the retained dynamic.
  const third = await h2.call('notifications.next');
  assert.equal(third.notification.id, 'dynamic:dyn-keep-1');
  assert.equal(third.notification.deliveredAt, T0 + 10 * MINUTE);
  assert.equal(third.notification.expiresAt, T0 + 10 * MINUTE + 30_000);
  assert.deepEqual((await h2.call('status')).notifications, { enabled: true, pending: 3 });

  // Dismiss after restart clears current + all queued, including new items.
  assert.deepEqual(await h2.call('notifications.dismiss', { id: third.notification.id }), { enabled: true, stopped: true, notification: null });
  state = h2.readState();
  assert.equal(state.notifications.current, null);
  assert.deepEqual(state.notifications.pending, []);
  assert.deepEqual((await h2.call('status')).notifications, { enabled: true, pending: 0 });
  assert.deepEqual(await h2.call('notifications.next'), { enabled: true, notification: null });
  assert.equal(containsSecret(state, secretsOf(h2.mock)), false, '重启后的状态仍不含凭据');
});

test('关闭状态跨重启保留：重启后仍不轮询、不取通知；重新开启从重启时刻建立新基线', async (t) => {
  const h1 = await seed(t, { keepHome: true });
  h1.advance(5 * MINUTE);
  await h1.runTimer(1);
  await h1.runTimer(0);
  assert.deepEqual(await h1.call('notifications.config', { enabled: false }), { enabled: false, changed: true });
  assert.equal(h1.readState().settings.notifications, false);
  await h1.stop();

  const h2 = await createHarness(t, { home: h1.home, now: h1.clock.now, mock: h1.mock, llm: h1.llm, credentials: h1.credentials });
  let state = h2.readState();
  assert.equal(state.settings.notifications, false, '关闭开关持久化');
  assert.deepEqual((await h2.call('status')).notifications, { enabled: false, pending: 0 });
  assert.deepEqual(await h2.call('notifications.next'), { enabled: false, notification: null }, '重启后仍保持关闭');

  // New live event and content happen while disabled; timers must stay silent.
  const callsBefore = h2.mock.calls.length;
  h2.mock.setLive(1001, { liveStatus: 1, roomId: 700001, title: '关闭期间的新开播', liveTime: LIVE_KEY_1 });
  h2.mock.addUpload(1001, { bvid: 'BV1OFFR00001', title: '【直播回放】关闭期间发布的回放', pubdate: ts('2026-12-18T12:06:00+08:00'), duration: 600, tname: '直播' });
  h2.mock.addDynamic(1001, { id: 'dyn-offr-1', pubdate: ts('2026-12-18T12:06:10+08:00'), text: '关闭期间的新动态' });
  h2.advance(5 * MINUTE); // 12:10
  await h2.runTimer(0);
  await h2.runTimer(1);
  h2.advance(5 * MINUTE); // 12:15
  await h2.runTimer(0);
  await h2.runTimer(1);
  assert.equal(h2.mock.calls.length, callsBefore, '重启后通知关闭时定时器仍不发起任何请求');
  assert.equal(h2.readState().videos.BV1OFFR00001, undefined);
  assert.equal(h2.llm.calls.length, 0);
  assert.deepEqual(h2.listReports(), []);

  // Re-enable: new baseline at 12:15; first polls only establish baselines.
  assert.deepEqual(await h2.call('notifications.config', { enabled: true }), { enabled: true, changed: true });
  state = h2.readState();
  assert.equal(state.settings.notifications, true);
  assert.equal(state.notifications.since, T0 + 15 * MINUTE);
  assert.deepEqual(state.notifications.live, {});
  assert.deepEqual(state.notifications.pending, []);
  assert.deepEqual(await h2.call('notifications.next'), { enabled: true, notification: null });

  h2.advance(1 * MINUTE); // 12:16
  await h2.runTimer(0);
  await h2.runTimer(1);
  state = h2.readState();
  assert.deepEqual(state.notifications.live['1001'], { liveKey: `700001:${LIVE_KEY_1}`, liveStatus: 1 }, '重新开启后的首次直播轮询只建基线');
  assert.ok(state.videos.BV1OFFR00001, '重新开启后同步补收历史内容');
  assert.equal(state.dynamics['dyn-offr-1'].text, '关闭期间的新动态');
  assert.equal(state.notifications.since, T0 + 15 * MINUTE, '补收历史不推进水位');
  assert.deepEqual(state.notifications.pending, [], '不补发关闭期间的历史内容');
  assert.deepEqual(await h2.call('notifications.next'), { enabled: true, notification: null });
  assert.equal(h2.llm.calls.length, 0);
  assert.deepEqual(h2.listReports(), []);
});
