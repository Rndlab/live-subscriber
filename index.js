/** Host half of Live Subscriber: private RPC for the UI, Agent tools and a bundled skill. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  LiveSubscriberService, toErrorPayload, NOTIFICATION_CONTENT_POLL_INTERVAL_MS, NOTIFICATION_POLL_INTERVAL_MS,
} from './lib/service.js';

export const name = 'live-subscriber';
export const inject = ['connection', 'credentials', 'tools', 'skills', 'llm', 'agentDefaultModel', 'timer'];

const RPC_CHANNEL = '/live-subscriber';

function formatStatus(status) {
  const lines = [];
  if (status.account) lines.push(`B 站账号：${status.account.uname || '（未知昵称）'}（UID ${status.account.mid || '未知'}）${status.account.needsRelogin ? '，登录已失效，需要重新扫码' : ''}`);
  else lines.push('B 站账号：未登录（需要在 Live Subscriber 页面扫码登录，工具不会索取或返回密码、Cookie）');
  lines.push(`默认模型：${status.defaultModel ? `${status.defaultModel.provider}/${status.defaultModel.model}` : '未配置'}`);
  lines.push(`已订阅 ${status.subscriptions.length} 位 UP 主：`);
  for (const sub of status.subscriptions) {
    const filters = sub.filters.mode === 'all' ? '全部投稿' : sub.filters.mode === 'collection' ? `合集 ${sub.filters.seasonId}` : `关键词 ${sub.filters.keywords.join('、')}`;
    lines.push(`- ${sub.name}（UID ${sub.mid}）｜${filters}｜动态 ${sub.filters.includeDynamics === false ? '不收录' : '收录'}｜上次同步：${sub.lastSyncAt ? new Date(sub.lastSyncAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : '还没同步'}${sub.lastError ? `｜上次错误：${sub.lastError}` : ''}`);
  }
  if (!status.subscriptions.length) lines.push('- 暂无');
  if (status.retryQueue?.total) lines.push(`字幕自动重试队列：待重试 ${status.retryQueue.due}，等待中 ${status.retryQueue.waiting}，已暂停 ${status.retryQueue.exhausted}。`);
  lines.push(`DSH 底部栏通知：${status.notifications?.enabled === false ? '已关闭' : '已开启'}${status.notifications?.pending ? `（${status.notifications.pending} 条待显示）` : ''}`);
  lines.push(`默认日报日期：${status.yesterday}（昨天，Asia/Shanghai）`);
  lines.push(`今天 ${status.today} 也可以生成：今天尚未结束，日报覆盖 00:00 到生成时刻，稍后可重新生成。`);
  if (status.reports.length) lines.push(`已有日报：${status.reports.map((report) => report.date).join('、')}`);
  return lines.join('\n');
}

function formatReport(report) {
  if (!report) return '这个日期还没有日报。';
  const lines = [`# ${report.date} 日报`, `新增已收录视频 ${report.overview.newVideos} 条、UP 主动态 ${report.overview.newDynamics ?? 0} 条，来自 ${report.overview.streamers} 位 UP 主。`];
  if (report.overview.points?.length) {
    lines.push('', '今日速览：');
    for (const point of report.overview.points) lines.push(`- ${point}`);
  }
  if (!report.items.length) lines.push('', '当天没有已收录的新增视频或动态。');
  for (const item of report.items) {
    if (item.kind === 'dynamic') {
      lines.push('', `## ${item.title || 'B 站动态'}`, `动态：${item.ownerName}｜${new Date(item.pubdate * 1000).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}｜${item.url}`);
      if (item.text) lines.push(item.text);
      if (item.images?.length) lines.push(`配图：${item.images.length} 张`);
      if (item.origin) lines.push(`转发自 @${item.origin.authorName || 'B站用户'}：${item.origin.title || ''}${item.origin.text ? ` ${item.origin.text}` : ''}`);
      continue;
    }
    lines.push('', `## ${item.title}`, `主播：${item.ownerName}｜${new Date(item.pubdate * 1000).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}｜${item.url}`);
    if (item.summaryStatus === 'ok') {
      lines.push(item.summary);
      for (const point of item.points ?? []) lines.push(`- ${point}`);
      for (const highlight of item.highlights ?? []) lines.push(`- ${highlight.time} ${highlight.note}`);
      lines.push(`（字幕：${item.subtitle?.lanDoc || item.subtitle?.lan || 'B 站中文字幕'}；模型：${item.model ? `${item.model.provider}/${item.model.model}` : '未记录'}）`);
    } else if (item.summaryStatus === 'no_subtitle') {
      const retry = item.retryAt ? `（下次自动重试：${new Date(item.retryAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}）` : '（已暂停自动重试，可在日报中手动重试）';
      if (item.brief?.summary) {
        lines.push(`标题速览（根据标题与时长整理）：${item.brief.summary}`);
        if (item.brief.model?.provider && item.brief.model?.model) lines.push(`（标题速览模型：${item.brief.model.provider}/${item.brief.model.model}）`);
      }
      if (item.briefError) lines.push(`标题速览生成失败：${item.briefError}`);
      lines.push(`无可用字幕：B 站暂未提供这条视频的中文字幕；字幕可用后会自动重试并生成完整总结。${retry}`);
    }
    else lines.push(`生成失败：${item.message || '未知错误'}${item.retryAt ? `（下次重试：${new Date(item.retryAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}）` : '（已暂停自动重试，可在日报中手动重试）'}`);
  }
  return lines.join('\n');
}

function formatSync(result) {
  const lines = [`同步完成（${result.mode === 'backfill' ? `回填最近 ${result.days} 天` : '只追新增'}）：检查 ${result.checked} 条投稿、${result.dynamicsChecked ?? 0} 条动态，新收录 ${result.added} 条视频、${result.dynamicsAdded ?? 0} 条动态。`];
  for (const item of result.results) {
    if (item.ok) lines.push(`- ${item.mid}：投稿检查 ${item.checked}，新收录 ${item.added}，未命中或被跳过 ${item.skipped}，已存在 ${item.duplicates}；动态检查 ${item.dynamics?.checked ?? 0}，新收录 ${item.dynamics?.added ?? 0}，跳过 ${item.dynamics?.skipped ?? 0}，已存在 ${item.dynamics?.duplicates ?? 0}`);
    else lines.push(`- ${item.mid}：失败（${item.code}）${item.message}`);
  }
  if (result.subtitleRetry?.checked) {
    lines.push('', `字幕自动重试：检查 ${result.subtitleRetry.checked} 条，恢复 ${result.subtitleRetry.ready} 条，仍无字幕 ${result.subtitleRetry.none} 条，失败 ${result.subtitleRetry.error} 条。`);
  }
  for (const item of result.retryReports ?? []) {
    lines.push(item.ok ? `- 字幕恢复后已更新 ${item.date} 日报。` : `- 字幕恢复后更新 ${item.date} 日报失败：${item.code} ${item.message}`);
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
      lines.push('回填窗口内没有可归入日报的已收录视频或动态，本次没有生成日报。');
    } else if (succeeded.length) {
      lines.push(`已按日报归属日期生成或更新日报：${succeeded.map((report) => `${report.date}（${report.newVideos} 条视频${report.newDynamics ? `、${report.newDynamics} 条动态` : ''}）`).join('、')}`);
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
      description: '查看 Live Subscriber 的 B 站登录状态、订阅列表、默认模型、字幕自动重试队列和已有日报日期。登录或重新扫码只能在 DSH 的 Live Subscriber 页面完成（空闲时点击消息输入区下方的 Live Subscriber 徽标打开），不要向用户索要密码或 Cookie。',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
      async execute() { return formatStatus(await service.getStatus()); },
    },
    {
      name: 'live_subscriber_subscriptions',
      description: '管理 Live Subscriber 的 B 站 UP 主订阅：list 查看，search 按 B 站用户名或昵称关键词搜索候选，add 添加 UID 或精确用户名，update 修改筛选规则（关键词 keywords / 全部 all / 合集 collection + seasonId），remove 取消。按用户名搜索会返回多个可能相似的候选（含 UID、粉丝数、认证等）时，先向用户确认要订阅的账号，再带 mid 添加；add 的 username 只有在 B 站搜索结果中存在唯一完全同名账号时才会成功，否则会提示先搜索确认，避免同名误订。订阅默认同时收录普通投稿和 UP 主动态，includeDynamics=false 可关闭动态收录。keywords 和 all 还会自动检查该 UP 主单独存放直播回放的合集/列表，即使回放不在普通投稿列表里；collection 只检查填写的 seasonId 合集。添加或修改订阅前确认用户意图；关键词未指定时默认使用直播回放类关键词，因此普通视频仍按关键词筛选，动态不受关键词过滤；添加后只追新，不自动回填历史。',
      parameters: {
        type: 'object', additionalProperties: false,
        properties: {
          action: { type: 'string', enum: ['list', 'search', 'add', 'update', 'remove'] },
          mid: { type: 'integer', minimum: 1, description: 'B 站 UP 主 UID' },
          username: { type: 'string', description: 'search：要搜索的 B 站用户名或昵称关键词；add：精确同名的 B 站用户名。搜索候选后建议用 mid 添加，避免同名误订' },
          mode: { type: 'string', enum: ['keywords', 'all', 'collection'], description: 'keywords/all 同时自动检查直播回放合集与列表；collection 只检查 seasonId 指定的合集' },
          keywords: { type: 'string', description: '关键词用逗号或换行分隔；传空字符串表示使用默认关键词' },
          seasonId: { type: 'string', description: '合集订阅的合集 ID（与 mode=collection 一起用）' },
          includeDynamics: { type: 'boolean', description: '是否把这位 UP 主的动态纳入同步与日报，默认 true' },
        }, required: ['action'],
      },
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
      async execute(args) {
        if (args.action === 'list') return formatStatus(await service.getStatus());
        if (args.action === 'search') {
          const result = await service.searchUsers({ keyword: args.username });
          if (!result.items.length) return `没有找到与“${result.keyword}”匹配的 B 站用户，请换一个关键词再搜索。`;
          const lines = [`搜索“${result.keyword}”：共找到 ${result.total} 位 B 站用户（显示前 ${result.items.length} 位）。`];
          for (const item of result.items) {
            lines.push(`- ${item.uname}（UID ${item.mid}）${item.subscribed ? '［已订阅］' : ''}${item.officialDesc ? `｜认证：${item.officialDesc}` : ''}｜粉丝 ${item.fans}｜投稿 ${item.videos}${item.sign ? `\n  简介：${item.sign}` : ''}`);
          }
          if (result.total > result.items.length) lines.push('仅显示第一页候选；请输入更准确的用户名缩小范围。');
          lines.push('请先向用户确认要订阅的候选账号，再用 action=add + mid 添加。');
          return lines.join('\n');
        }
        if (args.action === 'add') {
          const sub = await service.addSubscription({
            mid: args.mid, username: args.username, mode: args.mode ?? 'keywords', keywords: args.keywords, seasonId: args.seasonId,
            ...(args.includeDynamics !== undefined ? { includeDynamics: args.includeDynamics } : {}),
          });
          let syncLine = '';
          try { syncLine = `\n${formatSync(await service.sync({ mid: sub.mid, mode: 'new' }))}`; }
          catch (error) { syncLine = `\n订阅已保存，但首次追新失败：${error.message}`; }
          return `已订阅 ${sub.name}（UID ${sub.mid}）。\n${JSON.stringify(sub.filters)}${syncLine}`;
        }
        if (args.action === 'update') {
          const sub = await service.updateSubscription({
            mid: args.mid, ...(args.mode !== undefined ? { mode: args.mode } : {}),
            ...(args.keywords !== undefined ? { keywords: args.keywords } : {}),
            ...(args.seasonId !== undefined ? { seasonId: args.seasonId } : {}),
            ...(args.includeDynamics !== undefined ? { includeDynamics: args.includeDynamics } : {}),
          });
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
      description: '立即检查已订阅 UP 主的新投稿、单独存放的直播回放合集/列表，以及收录开关开启时的 UP 主动态：mode=new 只追最近一次基线之后的新内容；mode=backfill 才回填最近 days 天（默认 3 天，仅用户明确要求回填时使用）。可按 mid 限定单个订阅。keywords/all 会先同步普通投稿，再自动扫描名称含直播回放/录播等的小合集或列表；普通视频按关键词过滤（回放合集内免关键词过滤），动态不按关键词过滤。同步时会先处理到期或恢复字幕的视频摘要，并安排无字幕视频的指数退避重试；不下载视频或音频，不做本地 ASR。回填完成后会按日报归属日期自动生成或更新对应自然日的日报（包括今天截至生成时刻的版本；普通投稿和动态按 B 站发布时间，直播回放优先按标题中的真实直播日期、无可用日期时回退到发布日），并在结果中列出实际日期；有字幕的视频按字幕总结，无可用字幕的视频会根据标题、UP 主与时长生成自然的简要标题速览，动态直接按原文进入日报与速览。',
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
      description: '生成、读取、导出或聚合 Live Subscriber 的图文日报。action=generate 会先追新并处理到期字幕重试，再用 B 站自身字幕（优先中文 AI/ASR，其次已有中文 CC）和 DSH 当前默认模型总结视频、把 UP 主动态按原文纳入日报；action=get 读取已有日报；action=export 导出该日期 Markdown；action=aggregate 把已有日报聚合成周报/月报（period=week/month，date 指定周期内任意一天，默认今天，只统计到当天，可用 DSH 默认模型写周期摘要）。date 用 YYYY-MM-DD，generate/get/export 默认昨天；可以选择今天或过去的日期，今天为 00:00 至生成时刻的当日版本，不能选择未来日期。日报归属：普通投稿和动态按 B 站发布时间（Asia/Shanghai），直播回放优先按标题中的真实直播日期（回放合集/列表或标题明确的直播回放；无可用日期时回退到发布日），界面仍显示真实投稿时间。没有可用字幕的视频仍会安排字幕自动重试，并根据标题、UP 主与时长用默认模型生成自然的简要标题速览；无视频无动态的日期不会调用模型。',
      parameters: {
        type: 'object', additionalProperties: false,
        properties: {
          action: { type: 'string', enum: ['generate', 'get', 'export', 'aggregate'] },
          date: { type: 'string', description: 'YYYY-MM-DD，省略时 generate/get/export 用昨天，aggregate 用今天（Asia/Shanghai）' },
          period: { type: 'string', enum: ['week', 'month'], description: '仅 action=aggregate：自然周（周一起始）或自然月，默认 week' },
        },
        required: ['action'],
      },
      output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
      async execute(args, exec) {
        if (args.action === 'get') return formatReport((await service.getReport({ date: args.date })).report);
        if (args.action === 'export') return (await service.exportReport({ date: args.date })).markdown;
        if (args.action === 'aggregate') return (await service.aggregateReport({ date: args.date, period: args.period ?? 'week', signal: exec?.signal })).markdown;
        const result = await service.generateReport({ date: args.date, signal: exec?.signal });
        return formatReport(result.report);
      },
    },
  ];

  for (const tool of tools) ctx.effect(() => ctx.tools.register(tool));

  const skillSource = readFileSync(fileURLToPath(new URL('./skills/live-subscriber/SKILL.md', import.meta.url)), 'utf8');
  ctx.effect(() => ctx.skills.register({
    name: 'live-subscriber',
    description: '使用 Live Subscriber 管理 B 站 UP 主订阅（支持按用户名搜索后确认订阅），同步投稿、回放合集与 UP 主动态，用 B 站字幕和 DSH 默认模型生成、导出与聚合图文日报；无字幕视频根据标题、UP 主与时长生成自然的简要标题速览。',
    whenToUse: '用户提到 Live Subscriber、B 站订阅/UP 主更新、直播回放、普通投稿、UP 主动态、拉取字幕、生成/导出/聚合日报或周报月报时。',
    content: skillSource,
    source: 'runtime',
  }));

  const runBackgroundPoll = (task) => {
    if (disposed) return;
    void Promise.resolve().then(task).catch((error) => {
      if (disposed) return;
      if (error?.code === 'AUTH_REQUIRED') return;
      try { ctx.logger?.warn?.('Live Subscriber notification check failed: ' + (error?.message || String(error))); } catch { /* logging is best-effort */ }
    });
  };
  ctx.effect(() => ctx.timer.interval(() => {
    runBackgroundPoll(() => service.pollLiveNotifications());
  }, NOTIFICATION_POLL_INTERVAL_MS));
  ctx.effect(() => ctx.timer.interval(() => {
    runBackgroundPoll(() => service.pollContentNotifications());
  }, NOTIFICATION_CONTENT_POLL_INTERVAL_MS));
}
