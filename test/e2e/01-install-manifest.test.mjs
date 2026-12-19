// E2E journey 1: install / manifest / plugin load contract.
// Runs against the real package surface (package.json, exports, index.js apply)
// in an isolated LIVE_SUBSCRIBER_HOME with mocked Bilibili + model.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHarness, secretsOf } from './helpers/harness.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const pkg = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

const TOOL_NAMES = ['live_subscriber_status', 'live_subscriber_subscriptions', 'live_subscriber_sync', 'live_subscriber_report'];

test('manifest: 包元数据、导出入口与随包文件可被 DSH 安装加载', () => {
  assert.equal(pkg.name, 'live-subscriber');
  assert.equal(pkg.type, 'module');
  assert.match(pkg.version, /^\d+\.\d+\.\d+(-[a-z0-9.]+)?$/);
  assert.notEqual(pkg.private, true, '正式发布包不应标记 private，避免阻塞发布');
  assert.equal(pkg.exports['.'], './index.js');
  assert.equal(pkg.exports['./client'], './client.js');
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh?.client?.platform, 'web');
  for (const rel of ['index.js', 'client.js', 'cordis.patch.yml', 'icon.svg', 'skills/live-subscriber/SKILL.md', 'locale/zh.json', 'locale/en.json']) {
    assert.ok(existsSync(path.join(ROOT, rel)), `随包文件缺失：${rel}`);
  }
  // `files` 列表必须覆盖运行时需要的全部顶层条目。
  for (const needed of ['index.js', 'client.js', 'lib', 'skills', 'cordis.patch.yml', 'icon.svg']) {
    assert.ok(pkg.files.includes(needed), `files 白名单缺少 ${needed}`);
  }
  // 根 npm test 继续使用内置 node:test，不引入第三方测试框架；单测清单显式列出
  // 5 个既有单测文件，不把 test/e2e/** 或 helpers 算进单测基线。
  assert.match(pkg.scripts.test, /^node --test /, 'npm test 应继续使用内置 node:test');
  for (const unit of ['bilibili', 'client', 'host', 'manifest', 'service']) {
    assert.ok(pkg.scripts.test.includes(`test/${unit}.test.mjs`), `npm test 应显式包含 test/${unit}.test.mjs`);
  }
  assert.ok(!pkg.scripts.test.includes('test/e2e'), 'npm test 不应混入 e2e 测试');
  assert.match(String(pkg.scripts['test:e2e'] ?? ''), /^node --test .*test\/e2e\/\*\.test\.mjs/, '应提供只收集 e2e 用例的 test:e2e 脚本');
  assert.ok(!String(pkg.scripts['test:e2e']).includes('helpers'), 'test:e2e 不应把 helpers 当测试收集');
  assert.deepEqual(Object.keys(pkg.dependencies ?? {}), ['qrcode'], '运行时仅依赖 qrcode，e2e 不新增依赖');
  assert.deepEqual(Object.keys(pkg.devDependencies ?? {}), [], 'e2e 不引入额外开发依赖');
});

test('manifest: cordis patch 注册插件与客户端入口', () => {
  const patch = readFileSync(path.join(ROOT, 'cordis.patch.yml'), 'utf8');
  assert.match(patch, /id:\s*live-subscriber/, 'patch 应以 live-subscriber 为插件 id 注入');
  assert.match(patch, /name:\s*live-subscriber/);
  // 客户端入口由 package.json 的 dsh.client 声明，patch 只负责插入插件本体。
  assert.equal(pkg.dsh.client.immediately, true);
  assert.ok(Array.isArray(pkg.dsh.client.inject) && pkg.dsh.client.inject.length > 0);
});

test('load: apply(ctx) 注册 1 个私有 RPC、4 个工具、1 个 skill、2 个通知定时器', async (t) => {
  const h = await createHarness(t);
  assert.equal(typeof h.rpcHandler, 'function', 'RPC /live-subscriber 应已注册');
  assert.deepEqual([...h.tools.keys()].sort(), [...TOOL_NAMES].sort());

  const subs = h.tools.get('live_subscriber_subscriptions');
  assert.deepEqual(subs.parameters.properties.action.enum, ['list', 'search', 'add', 'update', 'remove']);
  assert.equal(subs.parameters.required[0], 'action');
  const sync = h.tools.get('live_subscriber_sync');
  assert.deepEqual(sync.parameters.properties.mode.enum, ['new', 'backfill']);
  assert.equal(sync.parameters.properties.days.minimum, 1);
  assert.equal(sync.parameters.properties.days.maximum, 30);
  const report = h.tools.get('live_subscriber_report');
  assert.deepEqual(report.parameters.properties.action.enum, ['generate', 'get', 'export', 'aggregate']);
  assert.deepEqual(report.parameters.properties.period.enum, ['week', 'month']);
  for (const name of TOOL_NAMES) {
    const tool = h.tools.get(name);
    assert.equal(typeof tool.description, 'string');
    assert.ok(tool.description.length > 20, `${name} 缺少给模型的使用说明`);
    assert.equal(tool.output?.schema?.type, 'string');
    assert.equal(typeof tool.output?.render, 'function');
    const rendered = tool.output.render({}, '示例输出');
    assert.deepEqual(rendered, [{ type: 'text', text: '示例输出' }]);
  }

  const skills = [...h.skills.values()];
  assert.equal(skills.length, 1);
  const skill = skills[0];
  assert.equal(skill.name, 'live-subscriber');
  assert.equal(skill.source, 'runtime');
  assert.ok(skill.content.length > 500, 'skill 应包含可执行的完整说明');
  for (const toolName of TOOL_NAMES) assert.ok(skill.content.includes(toolName), `SKILL.md 未提及 ${toolName}`);
  assert.match(skill.content, /live-subscriber|cookie|Cookie/i, 'skill 应说明登录/凭据边界');

  assert.equal(h.timers.length, 2);
  assert.deepEqual(h.timers.map((x) => x.ms).sort((a, b) => a - b), [60000, 180000], '通知轮询间隔应为 60s 与 180s');
  assert.match(h.tools.get('live_subscriber_status').description, /不要向用户索要密码或 Cookie/);
  assert.match(subs.description, /先向用户确认/);
});

test('load: 首次启动保持静默，不访问 B 站、不调用模型、不写真实用户目录', async (t) => {
  const h = await createHarness(t);
  assert.ok(h.home.includes('live-subscriber-e2e-'), '必须使用临时 LIVE_SUBSCRIBER_HOME');
  assert.equal(h.mock.calls.length, 0, '加载阶段不应请求 B 站');
  assert.equal(h.llm.calls.length, 0, '加载阶段不应调用模型');
  assert.equal(h.credentials.writes, 0, '未登录时不应写入凭据');

  const status = await h.call('status');
  assert.equal(status.account, null);
  assert.equal(status.hasCredential, false);
  assert.equal(status.subscriptions.length, 0);
  assert.equal(status.reports.length, 0);
  assert.equal(status.notifications.enabled, true);
  assert.equal(status.notifications.pending, 0);
  assert.deepEqual(status.defaultModel, { provider: 'deepseek', model: 'deepseek-chat' });
  assert.equal(status.yesterday, '2026-12-17');
  assert.equal(status.today, '2026-12-18');
  assert.deepEqual(status.retryQueue, { total: 0, due: 0, waiting: 0, exhausted: 0 });
  // 只读查询不应产生任何网络/模型调用或凭据写入。
  assert.equal(h.mock.calls.length, 0);
  assert.equal(h.llm.calls.length, 0);
  assert.equal(h.credentials.writes, 0);

  const text = await h.tool('live_subscriber_status');
  assert.match(text, /B 站账号：未登录/);
  assert.match(text, /默认模型：deepseek\/deepseek-chat/);
  assert.match(text, /已订阅 0 位 UP 主/);
  assert.match(text, /DSH 底部栏通知：已开启/);
  assert.match(text, /默认日报日期：2026-12-17（昨天，Asia\/Shanghai）/);
  assert.match(text, /今天 2026-12-18 也可以生成/);
  assert.doesNotMatch(text, /SESSDATA|bili_jct|refresh_token/);
});

test('load: 未配置默认模型时 status 与工具明确提示，不崩溃', async (t) => {
  const h = await createHarness(t, { noDefaultModel: true });
  const status = await h.call('status');
  assert.equal(status.defaultModel, null);
  const text = await h.tool('live_subscriber_status');
  assert.match(text, /默认模型：未配置/);
});

test('unload: 插件卸载时释放 RPC、工具、skill、定时器与登录会话', async (t) => {
  const h = await createHarness(t);
  const rpc = h.rpcHandler;
  assert.equal(typeof rpc, 'function');
  await h.stop();
  assert.equal(h.rpcHandler, null, '卸载后 RPC handler 应被注销');
  assert.deepEqual([...h.tools.keys()], [], '卸载后工具应被注销');
  assert.deepEqual([...h.skills.keys()], [], '卸载后 skill 应被注销');
  assert.ok(h.timers.every((timer) => timer.active === false), '卸载后定时器应停止');
  assert.equal(process.env.LIVE_SUBSCRIBER_HOME, undefined, '卸载后应恢复环境变量');
});

test('status: 真实账号信息只来自模拟登录，不含任何凭据字段', async (t) => {
  const h = await createHarness(t);
  h.mock.addUser({ mid: 1001, name: '测试主播甲' });
  const started = await h.call('login.start');
  assert.equal(started.qrcodeKey, 'qrkey-e2e-0001');
  assert.match(started.image, /^data:image\/png;base64,/);
  const first = await h.call('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.equal(first.status, 'waiting');
  const second = await h.call('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.equal(second.status, 'scanned');
  const confirmed = await h.call('login.poll', { qrcodeKey: started.qrcodeKey });
  assert.equal(confirmed.status, 'confirmed');
  assert.equal(confirmed.account.mid, 90001);
  assert.equal(confirmed.account.uname, '测试观众');
  const status = await h.call('status');
  assert.equal(status.hasCredential, true);
  assert.equal(status.account.uname, '测试观众');
  assert.equal(status.account.needsRelogin, false);
  const serialized = JSON.stringify(status);
  for (const secret of secretsOf(h.mock)) assert.ok(!serialized.includes(secret), 'status 不得回传 Cookie/token');
  const text = await h.tool('live_subscriber_status');
  assert.match(text, /B 站账号：测试观众（UID 90001）/);
  for (const secret of secretsOf(h.mock)) assert.ok(!text.includes(secret), '工具输出不得回传 Cookie/token');
});
