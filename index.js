/** Host half of Live Subscriber: private RPC for the UI, Agent tools and a bundled skill. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LiveSubscriberService, toErrorPayload } from './lib/service.js';

export const name = 'live-subscriber';
export const inject = ['connection', 'credentials', 'tools', 'skills', 'llm', 'agentDefaultModel'];

const RPC_CHANNEL = '/live-subscriber';

function formatStatus(status) {
  const lines = [];
  if (status.account) lines.push(`B 站账号：${status.account.uname || '（未知昵称）'}（UID ${status.account.mid || '未知'}）${status.account.needsRelogin ? '，登录已失效，需要重新扫码' : ''}`);
  else lines.push('B 站账号：未登录（需要在 Live Subscriber 侧栏页面扫码登录，工具不会索取或返回密码、Cookie）');
  lines.push(`默认模型：${status.defaultModel ? `${status.defaultModel.provider}/${status.defaultModel.model}` : '未配置'}`);
  lines.push(`已订阅 ${status.subscriptions.length} 位 UP 主：`);
  for (const sub of status.subscriptions) {
    const filters = sub.filters.mode === 'all' ? '全部投稿' : sub.filters.mode === 'collection' ? `合集 ${sub.filters.seasonId}` : `关键词 ${sub.filters.keywords.join('、')}`;
    lines.push(`- ${sub.name}（UID ${sub.mid}）｜${filters}｜上次同步：${sub.lastSyncAt ? new Date(sub.lastSyncAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '还没同步'}${sub.lastError ? `｜上次错误：${sub.lastError}` : ''}`);
  }
  if (!status.subscriptions.length) lines.push('- 暂无');
  lines.push(`默认日报日期：${status.yesterday}（昨天，Asia/Shanghai）`);
  lines.push(`今天 ${status.today} 也可以生成：今天尚未结束，日报覆盖 00:00 到生成时刻，稍后可重新生成。`);
  if (status.reports.length) lines.push(`已有日报：${status.reports.map((report) => report.date).join('、')}`);
  return lines.join('\n');
}

function formatReport(report) {
  if (!report) return '这个日期还没有日报。';
  const lines = [`# ${report.date} 直播日报`, `新增已收录录像 ${report.overview.newVideos} 条，来自 ${report.overview.streamers} 位主播。`];
  if (report.overview.points?.length) {
    lines.push('', '今日速览：');
    for (const point of report.overview.points) lines.push(`- ${point}`);
  }
  if (!report.items.length) lines.push('', '当天没有已收录的新增录像。');
  for (const item of report.items) {
    lines.push('', `## ${item.title}`, `主播：${item.ownerName}｜${new Date(item.pubdate * 1000).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}｜${item.url}`);
    if (item.summaryStatus === 'ok') {
      lines.push(item.summary);
      for (const point of item.points ?? []) lines.push(`- ${point}`);
      for (const highlight of item.highlights ?? []) lines.push(`- ${highlight.time} ${highlight.note}`);
      lines.push(`（字幕：${item.subtitle?.lanDoc || item.subtitle?.lan || 'B 站中文字幕'}；模型：${item.model ? `${item.model.provider}/${item.model.model}` : '未记录'}）`);
    } else if (item.summaryStatus === 'no_subtitle') lines.push('无可用字幕：B 站暂未提供这条录像的中文字幕，本次不生成摘要，稍后可以重试。');
    else lines.push(`生成失败：${item.message || '未知错误'}`);
  }
  return lines.join('\n');
}

function formatSync(result) {
  const lines = [`同步完成（${result.mode === 'backfill' ? `回填最近 ${result.days} 天` : '只追新增'}）：检查 ${result.checked} 条投稿，新收录 ${result.added} 条。`];
  for (const item of result.results) {
    if (item.ok) lines.push(`- ${item.mid}：检查 ${item.checked}，新收录 ${item.added}，未命中或被跳过 ${item.skipped}，已存在 ${item.duplicates}`);
    else lines.push(`- ${item.mid}：失败（${item.code}）${item.message}`);
  }
  const collections = [];
  for (const item of result.results) {
    if (!item.ok) continue;
    for (const collection of item.replayCollections ?? []) collections.push({ mid: item.mid, ...collection });
  }
  if (collections.length) {
    lines.push('', `已自动检查回放合集/列表 ${collections.length} 个：`);
    for (const collection of collections) {
      const label = collection.kind === 'season' ? '合集' : '列表';
      lines.push(`- UID ${collection.mid}「${collection.title}」（${label} ${collection.id}）：检查 ${collection.checked}，新收录 ${collection.added}，跳过 ${collection.skipped}，已存在 ${collection.duplicates}${collection.error ? `，失败：${collection.error}` : ''}`);
    }
  }
  const warnings = result.results.flatMap((item) => item.ok ? (item.warnings ?? []) : []);
  if (warnings.length) {
    lines.push('', '同步提示：');
    for (const warning of warnings) lines.push(`- ${warning}`);
  }
  if (result.mode === 'backfill') {
    const reports = result.reports ?? [];
    const succeeded = reports.filter((report) => report.ok);
    const failed = reports.filter((report) => !report.ok);
    lines.push('');
    if (!reports.length) {
      lines.push('回填窗口内没有可归入日报的已收录录像，本次没有生成日报。');
    } else if (succeeded.length) {
      lines.push(`已按投稿发布日期生成或更新日报：${succeeded.map((report) => `${report.date}（${report.newVideos} 条录像）`).join('、')}`);
    }
    if (failed.length) {
      lines.push('以下日期的日报生成失败：');
      for (const report of failed) lines.push(`- ${report.date}：${report.code} ${report.message}`);
    }
  }
  if (!result.results.length) lines.push('还没有订阅任何 UP 主。');
  return lines.join('\n');
}

export function apply(ctx) {
  const service = new LiveSubscriberService(ctx, { logger: ctx.logger });
  let disposed = false;

  const unhandle = ctx.connection.rpc.handle(RPC_CHANNEL, async (endpoint, payload, signal) => {
    try {
      const value = await service.dispatch(String(endpoint), payload, signal);
      return { ok: true, value };
    } catch (error) {
      return { ok: false, error: toErrorPayload(error) };
    }
  });
  ctx.effect(() => () => { disposed = true; void Promise.resolve(unhandle()).catch(() => {}); });
  ctx.effect(() => () => { service.loginSessions.clear(); });

  const tools = [
    {
      name: 'live_subscriber_status',
      description: '查看 Live Subscriber 的 B 站登录状态、订阅列表、默认模型和已有日报日期。登录或重新扫码只能在 DSH 的 Live Subscriber 侧栏页面完成，不要向用户索要密码或 Cookie。',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
      async execute() { return formatStatus(await service.getStatus()); },
    },
    {
      name: 'live_subscriber_subscriptions',
      description: '管理 Live Subscriber 的 B 站 UP 主订阅：list 查看，add 添加 UID，update 修改筛选规则（关键词 keywords / 全部 all / 合集 collection + seasonId），remove 取消。keywords 和 all 还会自动检查该 UP 主单独存放直播回放的合集/列表，即使回放不在普通投稿列表里；collection 只检查填写的 seasonId 合集。添加或修改订阅前确认用户意图；关键词未指定时默认使用直播回放类关键词；添加后只追新投稿，不自动回填历史。',
      parameters: {
        type: 'object', additionalProperties: false,
        properties: {
          action: { type: 'string', enum: ['list', 'add', 'update', 'remove'] },
          mid: { type: 'integer', minimum: 1, description: 'B 站 UP 主 UID' },
          mode: { type: 'string', enum: ['keywords', 'all', 'collection'], description: 'keywords/all 同时自动检查直播回放合集与列表；collection 只检查 seasonId 指定的合集' },
          keywords: { type: 'string', description: '关键词用逗号或换行分隔；传空字符串表示使用默认关键词' },
          seasonId: { type: 'string', description: '合集订阅的合集 ID（与 mode=collection 一起用）' },
        }, required: ['action'],
      },
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
      async execute(args) {
        if (args.action === 'list') return formatStatus(await service.getStatus());
        if (args.action === 'add') {
          const sub = await service.addSubscription({ mid: args.mid, mode: args.mode ?? 'keywords', keywords: args.keywords, seasonId: args.seasonId });
          let syncLine = '';
          try { syncLine = `\n${formatSync(await service.sync({ mid: sub.mid, mode: 'new' }))}`; }
          catch (error) { syncLine = `\n订阅已保存，但首次追新失败：${error.message}`; }
          return `已订阅 ${sub.name}（UID ${sub.mid}）。\n${JSON.stringify(sub.filters)}${syncLine}`;
        }
        if (args.action === 'update') {
          const sub = await service.updateSubscription({ mid: args.mid, ...(args.mode !== undefined ? { mode: args.mode } : {}), ...(args.keywords !== undefined ? { keywords: args.keywords } : {}), ...(args.seasonId !== undefined ? { seasonId: args.seasonId } : {}) });
          return `已更新 ${sub.name}（UID ${sub.mid}）的筛选规则：${JSON.stringify(sub.filters)}`;
        }
        if (args.action === 'remove') {
          await service.removeSubscription({ mid: args.mid });
          return `已取消订阅 UID ${args.mid}。已有历史日报仍保留。`;
        }
        throw new Error('不支持的订阅操作');
      },
    },
    {
      name: 'live_subscriber_sync',
      description: '立即检查已订阅 UP 主的新投稿及单独存放的直播回放合集/列表：mode=new 只追最近一次基线之后的新投稿；mode=backfill 才回填最近 days 天（默认 3 天，仅用户明确要求回填时使用）。可按 mid 限定单个订阅。keywords/all 会先同步普通投稿，再自动扫描名称含直播回放/录播等的小合集或列表；不下载视频或音频，不做本地 ASR。回填完成后会按投稿发布日（Asia/Shanghai）自动生成或更新对应自然日的日报（包括今天截至生成时刻的版本），并在结果中列出实际日期；日报中的每条录像仍须有 B 站字幕才会调用模型总结。',
      parameters: {
        type: 'object', additionalProperties: false,
        properties: {
          mid: { type: 'integer', minimum: 1, description: '可选：只同步这个 UID' },
          mode: { type: 'string', enum: ['new', 'backfill'] },
          days: { type: 'integer', minimum: 1, maximum: 30, description: '仅 mode=backfill：回填最近多少天，默认 3' },
        },
      },
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
      async execute(args, exec) { return formatSync(await service.sync({ mid: args.mid, mode: args.mode ?? 'new', days: args.days ?? 3, signal: exec?.signal })); },
    },
    {
      name: 'live_subscriber_report',
      description: '生成或读取 Live Subscriber 的直播日报。action=generate 会先追新，再用 B 站自身字幕（优先中文 AI/ASR，其次已有中文 CC）和 DSH 当前默认模型总结；action=get 读取已有日报。date 用 YYYY-MM-DD，默认昨天（Asia/Shanghai）；可以选择今天或过去的日期，今天为 00:00 至生成时刻的当日版本，尚未结束且可重新生成，不能选择未来日期。没有字幕的视频不会调用模型，稍后重新生成即可重试。',
      parameters: {
        type: 'object', additionalProperties: false,
        properties: {
          action: { type: 'string', enum: ['generate', 'get'] },
          date: { type: 'string', description: 'YYYY-MM-DD，省略为昨天（Asia/Shanghai）' },
        },
        required: ['action'],
      },
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
      async execute(args, exec) {
        if (args.action === 'get') return formatReport((await service.getReport({ date: args.date })).report);
        const result = await service.generateReport({ date: args.date, signal: exec?.signal });
        return formatReport(result.report);
      },
    },
  ];

  for (const tool of tools) ctx.effect(() => ctx.tools.register(tool));

  const skillSource = readFileSync(fileURLToPath(new URL('./skills/live-subscriber/SKILL.md', import.meta.url)), 'utf8');
  ctx.effect(() => ctx.skills.register({
    name: 'live-subscriber',
    description: '使用 Live Subscriber 管理 B 站 UP 主订阅、同步投稿，并用 B 站字幕和 DSH 默认模型生成直播日报。',
    whenToUse: '用户提到 Live Subscriber、B 站订阅/UP 主更新、直播回放、拉取字幕或生成直播日报时。',
    content: skillSource,
    source: 'runtime',
  }));
}
