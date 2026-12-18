import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { apply, inject, name } from '../index.js';
import { LiveSubscriberService, todayShanghai, yesterdayShanghai } from '../lib/service.js';

async function invokeTool(tool, args = {}, signal = new AbortController().signal) {
  const value = await tool.execute(args, { signal });
  const blocks = tool.output.render(args, value);
  assert.ok(Array.isArray(blocks) && blocks.length > 0);
  assert.equal(blocks[0].type, 'text');
  assert.equal(blocks[0].text, value);
  return value;
}

test('host registers private RPC, four tools and one runtime skill, then cleans them up', async (t) => {
  assert.equal(name, 'live-subscriber');
  for (const service of ['connection', 'credentials', 'tools', 'skills', 'llm', 'agentDefaultModel']) {
    assert.ok(inject.includes(service), `missing injected service ${service}`);
  }

  const dir = await mkdtemp(path.join(os.tmpdir(), 'live-subscriber-host-'));
  const previousHome = process.env.LIVE_SUBSCRIBER_HOME;
  process.env.LIVE_SUBSCRIBER_HOME = dir;
  t.after(async () => {
    if (previousHome === undefined) delete process.env.LIVE_SUBSCRIBER_HOME;
    else process.env.LIVE_SUBSCRIBER_HOME = previousHome;
    await rm(dir, { recursive: true, force: true });
  });

  let rpcHandler;
  let rpcChannel;
  let unhandled = false;
  const tools = new Map();
  const removedTools = new Set();
  const skills = [];
  let removedSkill = false;
  const cleanups = [];
  const records = new Map();
  const timers = [];
  const ctx = {
    logger: { info() {}, warn() {}, error() {}, debug() {} },
    connection: {
      rpc: {
        handle(channel, handler) {
          rpcChannel = channel;
          rpcHandler = handler;
          return async () => { unhandled = true; };
        },
      },
    },
    credentials: {
      async readRecord(key) { return records.get(key); },
      async modifyRecord(key, mutate) { const next = await mutate(records.get(key)); if (next !== undefined) records.set(key, next); return records.get(key); },
      async deleteRecord(key) { records.delete(key); },
    },
    tools: {
      register(tool) {
        assert.equal(tools.has(tool.name), false, `tool registered twice: ${tool.name}`);
        tools.set(tool.name, tool);
        return () => { removedTools.add(tool.name); };
      },
    },
    skills: {
      register(skill) {
        skills.push(skill);
        return () => { removedSkill = true; };
      },
    },
    llm: {
      stream: async () => { throw new Error('the model must not be called without any collected videos'); },
    },
    agentDefaultModel: { currentSelection: () => ({ provider: 'deepseek', model: 'deepseek-chat' }) },
    timer: {
      interval(fn, delay) {
        const entry = { fn, delay, cleared: false };
        timers.push(entry);
        return () => { entry.cleared = true; };
      },
    },
    effect(factory) {
      const cleanup = factory();
      if (typeof cleanup === 'function') cleanups.push(cleanup);
      return cleanup;
    },
  };

  apply(ctx);

  assert.equal(rpcChannel, '/live-subscriber');
  assert.equal(typeof rpcHandler, 'function');
  assert.equal(cleanups.length, 9, 'RPC, login cleanup, 4 tools, 1 skill and 2 notification timers should have disposers');
  assert.deepEqual(timers.map((timer) => timer.delay), [60000, 180000]);
  assert.equal(typeof timers[0].fn, 'function');
  assert.equal(typeof timers[1].fn, 'function');

  // Private UI RPC: success and stable error envelopes.
  const status = await rpcHandler('status', {}, new AbortController().signal);
  assert.equal(status.ok, true);
  assert.equal(status.value.hasCredential, false);
  assert.equal(status.value.yesterday, yesterdayShanghai(Date.now()));
  assert.equal(status.value.today, todayShanghai(Date.now()));
  assert.deepEqual(status.value.defaultModel, { provider: 'deepseek', model: 'deepseek-chat' });
  assert.deepEqual(status.value.subscriptions, []);
  assert.deepEqual(status.value.notifications, { enabled: true, pending: 0 });
  const nextNotification = await rpcHandler('notifications.next', {}, new AbortController().signal);
  assert.deepEqual(nextNotification.value, {
    enabled: true, notification: null,
    auth: { hasCredential: false, needsRelogin: false, signedIn: false },
  });
  const disabled = await rpcHandler('notifications.config', { enabled: false }, new AbortController().signal);
  assert.deepEqual(disabled.value, { enabled: false, changed: true });
  assert.equal((await rpcHandler('status', {}, new AbortController().signal)).value.notifications.enabled, false);
  const badConfig = await rpcHandler('notifications.config', { enabled: 'false' }, new AbortController().signal);
  assert.equal(badConfig.ok, false);
  assert.equal(badConfig.error.code, 'BAD_INPUT');
  const enabled = await rpcHandler('notifications.config', { enabled: true }, new AbortController().signal);
  assert.deepEqual(enabled.value, { enabled: true, changed: true });
  const idleNotification = await rpcHandler('notifications.next', {}, new AbortController().signal);
  assert.deepEqual(idleNotification.value, {
    enabled: true, notification: null,
    auth: { hasCredential: false, needsRelogin: false, signedIn: false },
  });
  // A saved credential without an account is an expired sign-in, so the dock
  // badge can prompt a re-scan without waiting for a protected action to fail.
  records.set('live-subscriber/bilibili', { kind: 'grant', payload: { cookies: { SESSDATA: 'test' } } });
  const staleNotification = await rpcHandler('notifications.next', {}, new AbortController().signal);
  assert.deepEqual(staleNotification.value, {
    enabled: true, notification: null,
    auth: { hasCredential: true, needsRelogin: true, signedIn: false },
  });
  records.delete('live-subscriber/bilibili');
  const unknown = await rpcHandler('not.an.endpoint', {}, new AbortController().signal);
  assert.equal(unknown.ok, false);
  assert.equal(unknown.error.code, 'UNKNOWN_ENDPOINT');
  assert.match(unknown.error.message, /未知的接口/);
  assert.equal(typeof unknown.error.details, 'object');
  const missingQr = await rpcHandler('login.poll', { qrcodeKey: 'missing' }, new AbortController().signal);
  assert.equal(missingQr.ok, false);
  assert.equal(missingQr.error.code, 'QR_EXPIRED');

  // Tool metadata and read-only tool calls.
  assert.deepEqual([...tools.keys()].sort(), [
    'live_subscriber_report', 'live_subscriber_status', 'live_subscriber_subscriptions', 'live_subscriber_sync',
  ]);
  for (const tool of tools.values()) {
    assert.equal(typeof tool.description, 'string');
    assert.ok(tool.description.length > 20);
    assert.equal(tool.parameters.type, 'object');
    assert.equal(typeof tool.execute, 'function');
    assert.equal(typeof tool.output.render, 'function');
    assert.equal(tool.output.schema.type, 'string');
  }
  for (const tool of tools.values()) {
    if (tool.name === 'live_subscriber_report') continue;
    const text = await invokeTool(tool, tool.name === 'live_subscriber_subscriptions' ? { action: 'list' } : {});
    assert.equal(typeof text, 'string');
    assert.ok(text.length > 0);
    assert.ok(!text.includes('SESSDATA'));
  }
  const statusText = await invokeTool(tools.get('live_subscriber_status'));
  assert.match(statusText, /B 站账号：未登录/);
  assert.match(statusText, /deepseek\/deepseek-chat/);
  assert.match(statusText, /已订阅 0 位 UP 主/);
  assert.match(statusText, /今天 \d{4}-\d{2}-\d{2} 也可以生成/);
  assert.match(statusText, /DSH 底部栏通知：已开启/);
  const reportTool = tools.get('live_subscriber_report');
  assert.match(reportTool.description, /今天/);
  assert.match(reportTool.description, /未来日期/);
  assert.doesNotMatch(reportTool.description, /只能生成昨天或更早/);
  const syncTool = tools.get('live_subscriber_sync');
  assert.match(syncTool.description, /回填/);
  assert.match(syncTool.description, /自动生成/);
  const syncText = await invokeTool(tools.get('live_subscriber_sync'), {});
  assert.match(syncText, /检查 0 条投稿、0 条动态，新收录 0 条视频、0 条动态/);
  assert.match(syncText, /还没有订阅任何 UP 主/);
  await assert.rejects(invokeTool(tools.get('live_subscriber_report'), { action: 'get', date: '2026-13-99' }), (error) => error.code === 'BAD_DATE');

  // Generating a report for an empty day should not need credentials or a model call.
  const generated = await invokeTool(tools.get('live_subscriber_report'), { action: 'generate' });
  assert.match(generated, /日报/);
  assert.match(generated, /新增已收录视频 0 条、UP 主动态 0 条，来自 0 位 UP 主/);
  assert.match(generated, /当天没有已收录的新增视频或动态/);
  const fetched = await invokeTool(tools.get('live_subscriber_report'), { action: 'get' });
  assert.match(fetched, /当天没有已收录的新增视频或动态/);
  const exported = await invokeTool(reportTool, { action: 'export' });
  assert.match(exported, /^# \d{4}-\d{2}-\d{2} Live Subscriber 日报/m);
  assert.match(exported, /新增已收录视频 0 条，UP 主动态 0 条/);
  assert.match(exported, /当天没有已收录的新增内容/);
  const today = todayShanghai(Date.now());
  const generatedToday = await invokeTool(reportTool, { action: 'generate', date: today });
  assert.match(generatedToday, /日报/);
  assert.match(generatedToday, /新增已收录视频 0 条、UP 主动态 0 条，来自 0 位 UP 主/);
  const fetchedToday = await invokeTool(reportTool, { action: 'get', date: today });
  assert.match(fetchedToday, /当天没有已收录的新增视频或动态/);
  const persisted = JSON.parse(await readFile(path.join(dir, 'state.json'), 'utf8'));
  assert.equal(persisted.version, 2);
  assert.equal(Object.keys(persisted.reports).length, 2);
  assert.equal(persisted.reports[yesterdayShanghai(Date.now())].newVideos, 0);
  assert.equal(persisted.reports[yesterdayShanghai(Date.now())].newDynamics, 0);
  assert.equal(persisted.reports[today].newVideos, 0);
  const yesterdayReport = JSON.parse(await readFile(path.join(dir, 'reports', `${yesterdayShanghai(Date.now())}.json`), 'utf8'));
  assert.equal(yesterdayReport.overview.newVideos, 0);
  assert.equal(yesterdayReport.overview.newDynamics, 0);
  assert.equal(yesterdayReport.model, undefined);

  // Bundled skill.
  assert.equal(skills.length, 1);
  const skill = skills[0];
  assert.equal(skill.name, 'live-subscriber');
  assert.equal(skill.source, 'runtime');
  assert.match(skill.description, /Live Subscriber/);
  assert.match(skill.whenToUse, /日报或周报月报/);
  // SKILL.md is read from disk verbatim. Accept LF or CRLF here so the check
  // does not depend on how the working tree was checked out; `.gitattributes`
  // pins repository text files (including SKILL.md) to LF when available.
  assert.match(skill.content, /^---\r?\nname: live-subscriber\r?\n/);
  assert.match(skill.content, /live_subscriber_report/);

  // Every registration is disposed through its ctx.effect disposer.
  for (const cleanup of cleanups.reverse()) await cleanup();
  assert.equal(unhandled, true);
  assert.equal(removedSkill, true);
  assert.deepEqual([...removedTools].sort(), [...tools.keys()].sort());
  assert.ok(timers.every((timer) => timer.cleared), 'background notification timers must be disposed');
});

test('badge poll auth summary mirrors signed-in, expired and signed-out states', async (t) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'live-subscriber-auth-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const credential = { kind: 'grant', payload: { cookies: { SESSDATA: 'test' } } };
  const makeCtx = (record) => ({
    credentials: {
      async readRecord(key) { return key === 'live-subscriber/bilibili' ? record : undefined; },
    },
  });
  const serviceWith = (record, account) => new LiveSubscriberService(makeCtx(record), {
    dataDir: dir,
    initialState: account ? { account } : {},
  });

  const signedIn = serviceWith(credential, { mid: 7, uname: 'tester', needsRelogin: false });
  assert.deepEqual(await signedIn.getAuthSummary(), { hasCredential: true, needsRelogin: false, signedIn: true });
  assert.deepEqual(await signedIn.dispatch('notifications.next', {}), {
    enabled: true, notification: null,
    auth: { hasCredential: true, needsRelogin: false, signedIn: true },
  });

  const expired = serviceWith(credential, { mid: 7, uname: 'tester', needsRelogin: true });
  assert.deepEqual(await expired.getAuthSummary(), { hasCredential: true, needsRelogin: true, signedIn: false });

  // Stored credential without an account row: require a scan rather than
  // letting the user assume protected actions will work.
  const noAccount = serviceWith(credential, null);
  assert.deepEqual(await noAccount.getAuthSummary(), { hasCredential: true, needsRelogin: true, signedIn: false });

  const signedOut = serviceWith(undefined, { mid: 7, uname: 'tester', needsRelogin: false });
  assert.deepEqual(await signedOut.getAuthSummary(), { hasCredential: false, needsRelogin: false, signedIn: false });
});
