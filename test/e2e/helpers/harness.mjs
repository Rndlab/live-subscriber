// End-to-end harness: boots the real Live Subscriber host plugin inside a
// hermetic context (temp LIVE_SUBSCRIBER_HOME, in-memory credentials, mocked
// Bilibili fetch, mocked DSH model stream, captured timers/tools/skills/RPC).
import { mkdtempSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BiliMock, installBiliMock } from './mock-bilibili.mjs';

export const HOUR = 3600 * 1000;
export const MINUTE = 60 * 1000;
export const DAY = 24 * HOUR;

// 2026-12-18 12:00:00 Asia/Shanghai (a Friday)
export const DEFAULT_NOW = Date.parse('2026-12-18T04:00:00.000Z');

/**
 * Deterministic stand-in for DSH's default model (`ctx.llm.stream`).
 * Responses are keyed by the system prompt category, which is part of the
 * host's model contract.
 */
export class MockLLM {
  constructor() {
    this.calls = [];
    this.failures = [];
    this.overrides = {};
  }

  classify(system) {
    const s = String(system ?? '');
    if (s.includes('中文周期内容编辑')) return 'aggregate';
    if (s.includes('中文日报编辑')) return 'overview';
    if (s.includes('自然、轻松的中文内容编辑')) return 'brief';
    if (s.includes('严谨的中文内容编辑')) return 'summary';
    return 'unknown';
  }

  fail(kind, times = 1) {
    this.failures.push({ kind, remaining: times });
  }

  override(kind, response) {
    this.overrides[kind] = response;
  }

  count(kind) {
    return this.calls.filter((c) => c.kind === kind).length;
  }

  reset() {
    this.calls = [];
    this.failures = [];
  }

  build(kind, user, system) {
    if (this.overrides[kind] !== undefined) {
      const value = this.overrides[kind];
      return typeof value === 'function' ? value({ user, system }) : value;
    }
    if (kind === 'summary') {
      const title = /标题：(.+)/.exec(user)?.[1]?.trim() ?? '视频';
      return {
        summary: `这份字幕摘要围绕《${title}》展开：主播先是和观众聊了近况，随后进入游戏环节，分享了玩法思路与几段有趣的互动，并在结尾回答了弹幕问题。整体节奏轻松，适合回看。`,
        points: ['开场聊了近况与本期安排', '进入游戏环节并分享玩法思路', '结尾回答弹幕问题'],
        highlights: [{ time: '01:05', note: '进入游戏环节' }],
      };
    }
    if (kind === 'brief') {
      const title = /标题：(.+)/.exec(user)?.[1]?.trim() ?? '直播回放';
      const duration = /时长：(.+)/.exec(user)?.[1]?.trim() ?? '约 31 分钟';
      return { summary: `直播了${duration.replace(/^约\s*/, '约 ')}, 内容为${title.includes('游戏') ? '聊天和玩游戏' : '聊天分享'}。`.replace('约约', '约') };
    }
    if (kind === 'overview') {
      return { points: ['今日新增内容以聊天与游戏直播为主', 'UP 主发布了新的动态与日常分享'] };
    }
    if (kind === 'aggregate') {
      return {
        summary: '本周期内 UP 主更新稳定，视频内容以聊天与游戏直播为主，并有多条动态分享日常。整体更新节奏平稳，适合按主题回看。',
        points: ['本周期视频以聊天与游戏直播为主', 'UP 主动态持续更新', '整体更新节奏平稳'],
      };
    }
    throw new Error(`MockLLM: 未知的模型调用类别 ${kind}`);
  }

  async *stream(req) {
    const system = req?.system ?? '';
    const user = req?.messages?.[0]?.content?.[0]?.text ?? '';
    const kind = this.classify(system);
    this.calls.push({ kind, model: req?.model, provider: req?.provider, system, user });
    const failure = this.failures.find((f) => f.kind === kind && f.remaining > 0);
    if (failure) {
      failure.remaining -= 1;
      throw new Error(`上游模型暂时不可用（e2e 模拟 ${kind} 故障）`);
    }
    const payload = this.build(kind, user, system);
    const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
    // Stream in two deltas to exercise the chunk concatenation path.
    const cut = Math.max(1, Math.floor(text.length / 2));
    yield { type: 'text-delta', text: text.slice(0, cut) };
    yield { type: 'text-delta', text: text.slice(cut) };
    yield { type: 'finish', reason: { kind: 'stop' } };
  }
}

/**
 * Create the in-memory DSH credential store. Only this map may hold the mock
 * Bilibili session; everything else is expected to stay free of secrets.
 */
export class MemoryCredentials {
  constructor() {
    this.records = new Map();
    this.writes = 0;
  }

  async readRecord(key) {
    const value = this.records.get(key);
    return value === undefined ? undefined : structuredClone(value);
  }

  async modifyRecord(key, updater) {
    const next = await updater(this.records.get(key));
    this.records.set(key, structuredClone(next));
    this.writes += 1;
    return structuredClone(next);
  }

  async deleteRecord(key) {
    this.records.delete(key);
  }

  has(key) {
    return this.records.has(key);
  }

  peek(key) {
    return this.records.get(key);
  }
}

/**
 * Boot the real plugin (`index.js` -> `apply(ctx)`). Returns a rich handle used
 * by the journey tests. Call once per test (or per independent environment).
 */
export async function createHarness(t, options = {}) {
  const now = options.now ?? DEFAULT_NOW;
  const ownedHome = !options.home;
  const home = options.home ?? mkdtempSync(path.join(tmpdir(), 'live-subscriber-e2e-'));
  const mock = options.mock ?? new BiliMock({ now: () => clock.now });
  const llm = options.llm ?? new MockLLM();
  const credentials = options.credentials ?? new MemoryCredentials();
  const logs = [];
  const disposers = [];
  const timers = [];
  const tools = new Map();
  const skills = new Map();
  let rpcHandler = null;
  let rpcCalls = 0;
  let active = true;
  let harness;

  const clock = { now };
  const realDateNow = Date.now;
  const prevHome = process.env.LIVE_SUBSCRIBER_HOME;
  const prevDshHome = process.env.DSH_HOME;
  const restoreFetch = installBiliMock(mock);
  Date.now = () => clock.now;
  process.env.LIVE_SUBSCRIBER_HOME = home;

  // Models/tools are stored as host modules; capture the live references.
  const ctx = {
    logger: {
      info: (...a) => logs.push(['info', a.map(String).join(' ')]),
      warn: (...a) => logs.push(['warn', a.map(String).join(' ')]),
      error: (...a) => logs.push(['error', a.map(String).join(' ')]),
      debug: (...a) => logs.push(['debug', a.map(String).join(' ')]),
    },
    credentials,
    llm,
    agentDefaultModel: {
      currentSelection: () => (options.noDefaultModel ? undefined : (options.defaultModel ?? { provider: 'deepseek', model: 'deepseek-chat' })),
    },
    connection: {
      rpc: {
        handle(channel, handler) {
          rpcHandler = handler;
          return () => { rpcHandler = null; };
        },
      },
    },
    tools: {
      register(tool) {
        tools.set(tool.name, tool);
        return () => { tools.delete(tool.name); };
      },
    },
    skills: {
      register(skill) {
        skills.set(skill.name, skill);
        return () => { skills.delete(skill.name); };
      },
    },
    timer: {
      interval(fn, ms) {
        const entry = { fn, ms, active: true, id: timers.length };
        timers.push(entry);
        return () => { entry.active = false; };
      },
    },
    effect(factory) {
      const dispose = factory();
      if (typeof dispose === 'function') disposers.push(dispose);
    },
  };

  async function settle(rounds = 4, ms = 6) {
    for (let i = 0; i < rounds; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, ms));
      await new Promise((resolve) => setImmediate(resolve));
    }
  }

  async function stop({ removeHome = false } = {}) {
    if (!active) return;
    active = false;
    for (const dispose of disposers.reverse()) {
      try { await dispose(); } catch { /* best effort */ }
    }
    restoreFetch();
    Date.now = realDateNow;
    if (prevHome === undefined) delete process.env.LIVE_SUBSCRIBER_HOME; else process.env.LIVE_SUBSCRIBER_HOME = prevHome;
    if (prevDshHome === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = prevDshHome;
    // Tests that reboot against the same home pass keepHome:true to the first
    // harness; the rebooting harness (no keepHome) removes it on teardown.
    if ((removeHome || ownedHome || options.cleanupHome) && !options.keepHome) rmSync(home, { recursive: true, force: true });
  }

  harness = {
    home, mock, llm, credentials, logs, timers, tools, skills, clock, ctx, options,
    get rpcHandler() { return rpcHandler; },
    get rpcCalls() { return rpcCalls; },
    settle, stop,
    advance(ms) { clock.now += ms; return clock.now; },
    setNow(ms) { clock.now = ms; return clock.now; },
    /** Raw envelope: {ok:true,value} | {ok:false,error}. */
    async rpc(endpoint, payload = {}) {
      if (!rpcHandler) throw new Error('RPC handler 未注册');
      rpcCalls += 1;
      return rpcHandler(endpoint, payload);
    },
    /** Unwraps success, throws a descriptive error on failure. */
    async call(endpoint, payload = {}) {
      const res = await harness.rpc(endpoint, payload);
      if (!res?.ok) {
        const err = new Error(`${endpoint} 失败：${res?.error?.code} ${res?.error?.message}`);
        err.code = res?.error?.code;
        err.details = res?.error?.details;
        throw err;
      }
      return res.value;
    },
    /** Returns the error envelope; fails the test if the call unexpectedly succeeded. */
    async error(endpoint, payload = {}) {
      const res = await harness.rpc(endpoint, payload);
      if (res?.ok) throw new Error(`${endpoint} 预期失败，但成功了`);
      return res.error;
    },
    async runTimer(index) {
      const timer = timers[index];
      if (!timer) throw new Error(`没有第 ${index} 个定时器`);
      if (!timer.active) return { skipped: true };
      await timer.fn();
      await settle();
      return { skipped: false };
    },
    async tool(name, args = {}) {
      const tool = tools.get(name);
      if (!tool) throw new Error(`工具未注册：${name}`);
      return tool.execute(args, {});
    },
    async toolError(name, args = {}) {
      try {
        await harness.tool(name, args);
      } catch (error) {
        return error;
      }
      throw new Error(`工具 ${name} 预期失败，但成功了`);
    },
    readState() {
      const file = path.join(home, 'state.json');
      return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    },
    readReport(date) {
      const file = path.join(home, 'reports', `${date}.json`);
      return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
    },
    listReports() {
      const dir = path.join(home, 'reports');
      return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : [];
    },
    readHomeFile(rel) {
      const file = path.join(home, rel);
      return existsSync(file) ? readFileSync(file, 'utf8') : null;
    },
    listHome() {
      return existsSync(home) ? readdirSync(home).sort() : [];
    },
    /** Writes a file under the temp home (fixtures for migration tests). */
    writeHomeFile(rel, content) {
      const file = path.join(home, rel);
      // dynamic import-free mkdir: only top-level and reports/ are needed
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, content, 'utf8');
    },
  };

  t.after(async () => { await stop(); });

  const index = await import('../../../index.js');
  index.apply(ctx);
  return harness;
}

/**
 * Select JSDOM-free UI helpers are provided separately (ui-harness.mjs).
 */
export function containsSecret(value, secrets) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return secrets.some((secret) => secret && text.includes(secret));
}

/** Drive the real QR login flow through waiting -> scanned -> confirmed. */
export async function loginWithQr(h) {
  const started = await h.call('login.start');
  const polls = [];
  for (let i = 0; i < 8; i += 1) {
    const result = await h.call('login.poll', { qrcodeKey: started.qrcodeKey });
    polls.push(result);
    if (result.status === 'confirmed' || result.status === 'expired') return { started, polls, result };
  }
  throw new Error('QR 登录未在预期轮询次数内完成');
}

/** Every secret string in the mock Bilibili cookies (used by privacy tests). */
export function secretsOf(mock) {
  // DedeUserID is the public numeric UID, not a secret; it legitimately shows up as account.mid.
  const values = (cookie) => Object.entries(cookie).filter(([key]) => key !== 'DedeUserID').map(([, value]) => value);
  return [...values(mock.cookieValue), ...values(mock.refreshedCookie), 'qrkey-e2e-0001'];
}
