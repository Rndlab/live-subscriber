// E2E journey 2: login gate, QR sign-in, expiry, restart persistence,
// UID / username search / candidate confirmation subscriptions, filter rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHarness, loginWithQr, secretsOf } from './helpers/harness.mjs';

const CREDENTIAL_KEY = 'live-subscriber/bilibili';

function seedCreators(mock) {
  mock.addUser({ mid: 1001, name: '测试主播甲', fans: 52000, videos: 18, sign: '每晚直播聊天和游戏', officialDesc: 'bilibili 直播UP主' });
  mock.addUser({ mid: 2001, name: '小明的游戏日常', fans: 8100, videos: 30, sign: '游戏直播回放' });
  mock.addUser({ mid: 2002, name: '小明', fans: 320, videos: 2, sign: '同名短名' });
  mock.addUser({ mid: 2003, name: '同名UP', fans: 120, videos: 1 });
  mock.addUser({ mid: 2004, name: '同名UP', fans: 450, videos: 3 });
  mock.addUser({ mid: 2005, name: 'Alice', fans: 9900, videos: 8, sign: 'English name creator' });
}

test('未登录门禁：搜索与添加订阅被拒绝，不访问 B 站、不写凭据', async (t) => {
  const h = await createHarness(t);
  seedCreators(h.mock);

  const searched = await h.error('subscriptions.search', { keyword: '小明' });
  assert.equal(searched.code, 'AUTH_REQUIRED');
  assert.equal(searched.message, '请先在 Live Subscriber 中扫码登录 B 站');

  const added = await h.error('subscriptions.add', { mid: 1001, mode: 'all' });
  assert.equal(added.code, 'AUTH_REQUIRED');

  const byName = await h.error('subscriptions.add', { username: '小明', mode: 'all' });
  assert.equal(byName.code, 'AUTH_REQUIRED');

  assert.equal(h.mock.calls.length, 0, '未登录时不应发出任何 B 站请求');
  assert.equal(h.credentials.writes, 0, '未登录时不应写凭据');
  assert.equal((await h.call('status')).subscriptions.length, 0);

  // 未登录也可以执行不涉及 B 站的只读/本地操作：空订阅的同步不会崩。
  const sync = await h.call('sync', { mode: 'new' });
  assert.equal(sync.results.length, 0);
  assert.equal(sync.added, 0);
  assert.equal(h.mock.calls.length, 0);
});

test('扫码登录：waiting→scanned→confirmed，凭据只存 credentials，重启后仍保持登录', async (t) => {
  const h1 = await createHarness(t, { keepHome: true });
  const { mock, llm, credentials } = h1;
  seedCreators(mock);

  const started = await h1.call('login.start');
  assert.match(started.image, /^data:image\/png;base64,/);
  assert.equal(started.url, 'https://example.invalid/qr/e2e');
  const waiting = await h1.call('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.deepEqual({ status: waiting.status, message: waiting.message }, { status: 'waiting', message: '等待扫码' });
  const scanned = await h1.call('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.deepEqual({ status: scanned.status, message: scanned.message }, { status: 'scanned', message: '已扫码，请在手机上确认' });
  const confirmed = await h1.call('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.equal(confirmed.status, 'confirmed');
  assert.equal(confirmed.account.mid, 90001);
  assert.equal(confirmed.account.uname, '测试观众');
  assert.equal(confirmed.account.needsRelogin, false);

  // 凭据只落在 credentials store 的 grant；业务 state 只保留账号摘要。
  assert.equal(credentials.writes, 1);
  assert.equal(credentials.has(CREDENTIAL_KEY), true);
  const grant = credentials.peek(CREDENTIAL_KEY);
  assert.equal(grant.kind, 'grant');
  assert.equal(grant.payload.cookies.SESSDATA, mock.cookieValue.SESSDATA);
  assert.equal(grant.payload.cookies.bili_jct, mock.cookieValue.bili_jct);
  assert.equal(grant.payload.refreshToken, mock.cookieValue.refresh_token);
  assert.equal(typeof grant.payload.updatedAt, 'number');

  const stateFile = h1.readHomeFile('state.json');
  assert.ok(stateFile, '登录后应写 state.json');
  const state = h1.readState();
  assert.equal(state.account.uname, '测试观众');
  assert.equal(state.account.mid, 90001);
  assert.equal(state.hasCredential, undefined);
  for (const secret of secretsOf(mock)) assert.ok(!stateFile.includes(secret), `state.json 不应包含凭据 ${secret.slice(0, 8)}…`);

  // 已消费的二维码不能再次确认。
  const reused = await h1.error('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.equal(reused.code, 'QR_EXPIRED');

  // 重启插件进程（同 home、同 credentials、同 mock）：登录态保留且不再触发扫码。
  const rpcCountBefore = h1.mock.calls.length;
  await h1.stop();
  const h2 = await createHarness(t, { home: h1.home, mock, llm, credentials, cleanupHome: true });
  const status = await h2.call('status');
  assert.equal(status.hasCredential, true);
  assert.equal(status.account.uname, '测试观众');
  assert.equal(status.account.needsRelogin, false);
  assert.equal(mock.calls.length, rpcCountBefore, '重启后仅查状态不应访问 B 站');
  // 重启后可以继续用保存的 Cookie 搜索。
  const found = await h2.call('subscriptions.search', { keyword: '小明' });
  assert.equal(found.items.length, 2);
  const searchCall = mock.calls.at(-1);
  assert.match(searchCall.cookie, new RegExp(`SESSDATA=${mock.cookieValue.SESSDATA}`));
});

test('二维码过期/未扫码：过期后可重新获取，不会写入凭据', async (t) => {
  const h = await createHarness(t);
  h.mock.qrSteps = ['expired'];
  const started = await h.call('login.start');
  const expired = await h.call('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.deepEqual({ status: expired.status, message: expired.message }, { status: 'expired', message: '二维码已过期，请刷新' });
  assert.equal(h.credentials.has(CREDENTIAL_KEY), false);
  const again = await h.error('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.equal(again.code, 'QR_EXPIRED');
  assert.equal((await h.call('status')).account, null);
  // 不存在的 key 同样被拒绝。
  const bogus = await h.error('login.poll', { qrcodeKey: 'not-a-real-key' });
  assert.equal(bogus.code, 'QR_EXPIRED');

  // 重新获取二维码（mock 回到正常 waiting->scanned->confirmed）后可完成登录。
  h.mock.qrSteps = ['waiting', 'scanned', 'confirmed'];
  const retry = await loginWithQr(h);
  assert.equal(retry.result.status, 'confirmed');
  assert.equal((await h.call('status')).account.uname, '测试观众');
});

test('UID 直接订阅、重复订阅与筛选规则更新/取消', async (t) => {
  const h = await createHarness(t);
  seedCreators(h.mock);
  await loginWithQr(h);

  // 非法 UID 输入。
  for (const payload of [{}, { mid: 0 }, { mid: -5 }, { mid: 'abc' }]) {
    const err = await h.error('subscriptions.add', payload);
    assert.equal(err.code, 'BAD_UID', `payload=${JSON.stringify(payload)}`);
  }
  assert.equal(h.credentials.peek(CREDENTIAL_KEY).kind, 'grant');

  // 数字 UID 直接订阅，默认关键词模式 + 收录动态。
  const sub = await h.call('subscriptions.add', { mid: 1001, mode: 'keywords' });
  assert.equal(sub.mid, 1001);
  assert.equal(sub.name, '测试主播甲');
  assert.equal(sub.face, 'https://i0.hdslb.com/bfs/face/1001.jpg');
  assert.deepEqual(sub.filters, { mode: 'keywords', keywords: ['直播回放', '录播', '直播录像', '直播实录', '字幕版', '全程回放'], seasonId: null, includeDynamics: true });
  assert.equal(sub.baselineAt, Math.floor(h.clock.now / 1000), '基线应记录订阅时刻');
  assert.equal(sub.lastSyncAt, null);
  assert.equal(sub.lastError, null);
  assert.equal(h.mock.count('/x/web-interface/card'), 1);
  assert.equal(h.stateVersion, undefined);

  // 重复订阅被拒绝。
  const dup = await h.error('subscriptions.add', { mid: 1001, mode: 'all' });
  assert.equal(dup.code, 'ALREADY_SUBSCRIBED');

  // 更新为全部投稿、关闭动态。
  const updated = await h.call('subscriptions.update', { mid: 1001, mode: 'all', includeDynamics: false });
  assert.deepEqual(updated.filters, { mode: 'all', keywords: [], seasonId: null, includeDynamics: false });
  // 更新为自定义关键词（中英文逗号、顿号、换行、分号混合）。
  const updated2 = await h.call('subscriptions.update', { mid: 1001, mode: 'keywords', keywords: '杂谈, 游戏\n直播回放；评测、日常', includeDynamics: true });
  assert.deepEqual(updated2.filters, { mode: 'keywords', keywords: ['杂谈', '游戏', '直播回放', '评测', '日常'], seasonId: null, includeDynamics: true });
  // 空关键词回退默认关键词。
  const updated3 = await h.call('subscriptions.update', { mid: 1001, mode: 'keywords', keywords: '' });
  assert.deepEqual(updated3.filters.keywords, ['直播回放', '录播', '直播录像', '直播实录', '字幕版', '全程回放']);
  // 合集模式必须提供数字 seasonId。
  const badFilter = await h.error('subscriptions.update', { mid: 1001, mode: 'collection', seasonId: 'abc' });
  assert.equal(badFilter.code, 'BAD_FILTER');
  assert.equal(badFilter.message, '合集订阅需要填写数字合集 ID');
  const noSeason = await h.error('subscriptions.add', { mid: 2001, mode: 'collection' });
  assert.equal(noSeason.code, 'BAD_FILTER');
  const goodCollection = await h.call('subscriptions.update', { mid: 1001, mode: 'collection', seasonId: '501' });
  assert.deepEqual(goodCollection.filters, { mode: 'collection', keywords: [], seasonId: '501', includeDynamics: true });
  // 更新不存在的订阅。
  const missing = await h.error('subscriptions.update', { mid: 99999, mode: 'all' });
  assert.equal(missing.code, 'NOT_FOUND');

  // 更新不访问 B 站；订阅已持久化。
  assert.equal(h.mock.count('/x/web-interface/card'), 1, '更新订阅不应重新请求 B 站');
  assert.equal(h.readState().subscriptions[0].filters.mode, 'collection');
  assert.equal(h.readState().subscriptions[0].filters.seasonId, '501');

  // 取消订阅：本地删除并持久化。
  const removed = await h.call('subscriptions.remove', { mid: 1001 });
  assert.deepEqual(removed, { ok: true });
  assert.equal((await h.call('status')).subscriptions.length, 0);
  assert.equal(h.readState().subscriptions.length, 0);
  const removedAgain = await h.call('subscriptions.remove', { mid: 1001 });
  assert.deepEqual(removedAgain, { ok: true }, '重复取消应幂等');
});

test('用户名搜索候选：展示候选、标记已订阅、分页/空结果/限流与本地校验', async (t) => {
  const h = await createHarness(t);
  seedCreators(h.mock);
  await loginWithQr(h);

  // 关键词搜索返回多个候选，未订阅时标记 false。
  const found = await h.call('subscriptions.search', { keyword: '小明' });
  assert.equal(found.keyword, '小明');
  assert.equal(found.page, 1);
  assert.equal(found.total, 2);
  assert.deepEqual(found.items.map((item) => item.mid).sort(), [2001, 2002]);
  assert.ok(found.items.every((item) => item.subscribed === false));
  const candidate = found.items.find((item) => item.mid === 2001);
  assert.equal(candidate.uname, '小明的游戏日常');
  assert.equal(candidate.face, 'https://i0.hdslb.com/bfs/face/2001.jpg');
  assert.equal(candidate.fans, 8100);
  assert.equal(candidate.videos, 30);
  assert.equal(candidate.sign, '游戏直播回放');

  // 用候选中的 UID 订阅后，再搜索应标记为已订阅。
  await h.call('subscriptions.add', { mid: 2001, mode: 'all' });
  const again = await h.call('subscriptions.search', { keyword: '小明' });
  assert.equal(again.items.find((item) => item.mid === 2001).subscribed, true);
  assert.equal(again.items.find((item) => item.mid === 2002).subscribed, false);

  // 无结果：返回空数组，不抛错。
  const none = await h.call('subscriptions.search', { keyword: '完全不存在的人' });
  assert.equal(none.items.length, 0);
  assert.equal(none.total, 0);

  // 分页参数：pageSize 1 时第一页只返回 1 条，total 仍为 2。
  const paged = await h.call('subscriptions.search', { keyword: '小明', page: 1, pageSize: 1 });
  assert.equal(paged.items.length, 1);
  assert.equal(paged.total, 2);
  assert.equal(paged.totalPages, 2);
  const page2 = await h.call('subscriptions.search', { keyword: '小明', page: 2, pageSize: 1 });
  assert.equal(page2.items.length, 1);
  assert.notEqual(page2.items[0].mid, paged.items[0].mid);

  // 本地校验：空关键词、超长关键词均在网络请求前拒绝。
  const callsBefore = h.mock.calls.length;
  const empty = await h.error('subscriptions.search', { keyword: '   ' });
  assert.equal(empty.code, 'BAD_KEYWORD');
  assert.equal(empty.message, '请输入要搜索的 B 站用户名');
  const tooLong = await h.error('subscriptions.search', { keyword: '长'.repeat(51) });
  assert.equal(tooLong.code, 'BAD_KEYWORD');
  assert.equal(tooLong.message, '用户名搜索关键词最多 50 个字');
  assert.equal(h.mock.calls.length, callsBefore, '本地校验失败不应访问 B 站');

  // B 站风控限流（HTTP 412）：给出可理解提示，且不破坏已有状态。
  h.mock.fail('/x/web-interface/wbi/search/type', { status: 412, code: -412, message: '请求被拦截', times: 1 });
  const blocked = await h.error('subscriptions.search', { keyword: '小明' });
  assert.equal(blocked.code, 'BILI_SEARCH_BLOCKED');
  assert.match(blocked.message, /限流|稍后再试/);
  // 限流是一次性的，随后恢复可用。
  const recovered = await h.call('subscriptions.search', { keyword: '小明' });
  assert.equal(recovered.items.length, 2);
  assert.equal((await h.call('status')).subscriptions.length, 1, '搜索失败不应改动订阅');
});

test('按用户名精确订阅：唯一同名可订阅，多同名/无同名被拒且提示搜索确认', async (t) => {
  const h = await createHarness(t);
  seedCreators(h.mock);
  await loginWithQr(h);

  // 同名两个候选：拒绝自动订阅，提示先确认 UID。
  const ambiguous = await h.error('subscriptions.add', { username: '同名UP', mode: 'all' });
  assert.equal(ambiguous.code, 'USER_AMBIGUOUS');
  assert.match(ambiguous.message, /多个同名 UP 主/);
  assert.equal(h.readState().subscriptions.length, 0);

  // 不存在同名：拒绝并提示搜索确认。
  const notFound = await h.error('subscriptions.add', { username: '查无此人', mode: 'all' });
  assert.equal(notFound.code, 'USER_NOT_FOUND');
  assert.match(notFound.message, /没有找到用户名完全匹配“查无此人”的 UP 主/);
  assert.equal(h.readState().subscriptions.length, 0, '失败不应留下半个订阅');

  // 唯一完全同名（大小写不敏感）可订阅：'alice' 匹配 'Alice'，取正确 UID。
  const alice = await h.call('subscriptions.add', { username: 'alice', mode: 'all' });
  assert.equal(alice.mid, 2005);
  assert.equal(alice.name, 'Alice');
  // 部分匹配不算精确同名。
  const partial = await h.error('subscriptions.add', { username: '小明的游戏', mode: 'all' });
  assert.equal(partial.code, 'USER_NOT_FOUND');
  // 已订阅的情况下再次按用户名添加：返回 ALREADY_SUBSCRIBED，不产生重复订阅。
  const duplicateByName = await h.error('subscriptions.add', { username: 'Alice', mode: 'all' });
  assert.equal(duplicateByName.code, 'ALREADY_SUBSCRIBED');
  assert.equal(h.readState().subscriptions.length, 1);

  // 多个同名时，用搜索候选里的 UID 直接订阅成功，证明候选确认路径可用。
  const candidates = await h.call('subscriptions.search', { keyword: '同名UP' });
  assert.equal(candidates.items.length, 2);
  const chosen = candidates.items.find((item) => item.mid === 2004);
  assert.ok(chosen);
  const picked = await h.call('subscriptions.add', { mid: chosen.mid, mode: 'all' });
  assert.equal(picked.mid, 2004);
  assert.equal(picked.name, '同名UP');
  const status = await h.call('status');
  assert.deepEqual(status.subscriptions.map((s) => s.mid).sort(), [2004, 2005]);
});

test('登出：删除凭据、账号与通知，保留订阅与已有业务数据', async (t) => {
  const h = await createHarness(t);
  seedCreators(h.mock);
  await loginWithQr(h);
  await h.call('subscriptions.add', { mid: 1001, mode: 'all' });
  assert.equal(h.credentials.has(CREDENTIAL_KEY), true);

  const out = await h.call('login.logout');
  assert.deepEqual(out, { ok: true });
  assert.equal(h.credentials.has(CREDENTIAL_KEY), false, '登出必须删除凭据记录');
  const status = await h.call('status');
  assert.equal(status.account, null);
  assert.equal(status.hasCredential, false);
  assert.equal(status.subscriptions.length, 1, '登出不应删除订阅');
  assert.equal(h.readState().subscriptions[0].mid, 1001);
  // 登出后需要重新登录才能搜索/添加。
  const searched = await h.error('subscriptions.search', { keyword: '小明' });
  assert.equal(searched.code, 'AUTH_REQUIRED');
  // 重新登录后订阅仍在且登录恢复正常。
  await loginWithQr(h);
  const after = await h.call('status');
  assert.equal(after.account.uname, '测试观众');
  assert.equal(after.subscriptions.length, 1);
});
