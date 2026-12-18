// E2E journey 4: subtitle retry backoff / pause / manual recovery, automatic
// refresh of an existing daily report when a subtitle becomes ready, model
// failure recovery and title-brief fallback for videos without subtitles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHarness, loginWithQr, MINUTE, HOUR, DAY } from './helpers/harness.mjs';

const ts = (iso) => Math.floor(Date.parse(iso) / 1000);
const T0_ISO = '2026-12-18T12:00:00+08:00';
const T0 = Date.parse(T0_ISO);
const LINES = [
  { from: 0, to: 20, content: '大家好，欢迎来到直播间。' },
  { from: 65, to: 90, content: '我们先从第一关开始玩。' },
];

async function seedOneVideo(t, { bvid, title, pubdate, duration = 1800, mode = 'keywords', subtitle = false }) {
  const h = await createHarness(t);
  h.mock.addUser({ mid: 1001, name: '端到端测试主播', fans: 12000, videos: 10 });
  h.mock.addUpload(1001, { bvid, title, pubdate, duration, tname: '直播' });
  if (subtitle) h.mock.grantSubtitle(bvid, { lines: LINES });
  await loginWithQr(h);
  await h.call('subscriptions.add', { mid: 1001, mode, includeDynamics: false });
  return h;
}

test('字幕退避：首次失败 +30 分钟，随后 +2h/+6h/+24h/+48h，第六次失败后暂停；暂停后可手动生成日报强制恢复', async (t) => {
  const h = await seedOneVideo(t, { bvid: 'BV1BACKOFF01', title: '【直播回放】12月18日 午后杂谈', pubdate: ts('2026-12-18T12:05:00+08:00'), duration: 1860 });
  const { mock, llm } = h;
  assert.equal(h.clock.now, T0);

  const first = await h.call('sync', { mode: 'new' });
  assert.equal(first.added, 1);
  assert.equal(first.subtitleRetry.checked, 1);
  assert.equal(first.subtitleRetry.none, 1);
  assert.equal(first.subtitleRetry.ready, 0);
  let video = h.readState().videos.BV1BACKOFF01;
  assert.equal(video.subtitle.status, 'none');
  assert.equal(video.subtitle.attempts, 1);
  assert.equal(video.subtitle.nextRetryAt, T0 + 30 * MINUTE, '首次失败后 30 分钟重试');
  assert.equal(video.summary, null);
  assert.deepEqual((await h.call('status')).retryQueue, { total: 1, due: 0, waiting: 1, exhausted: 0 });
  const playerCalls = () => mock.callsMatching('/x/player/wbi/v2').length;
  assert.equal(playerCalls(), 1);
  assert.equal(llm.calls.length, 0, '追新同步本身不调用模型、不生成日报');

  // Attempts 2..6: each due retry fails again with no Chinese subtitle.
  const expectedDelays = [2 * HOUR, 6 * HOUR, 24 * HOUR, 48 * HOUR, null];
  for (let attempt = 2; attempt <= 6; attempt += 1) {
    const due = h.readState().videos.BV1BACKOFF01.subtitle.nextRetryAt;
    assert.equal(typeof due, 'number', `第 ${attempt - 1} 次失败后应仍有下次重试时间`);
    assert.ok(due > h.clock.now, '下次重试时间必须在未来');
    h.advance(due - h.clock.now);
    const retried = await h.call('sync', { mode: 'new' });
    assert.equal(retried.added, 0, '重试字幕不应重复收录投稿');
    assert.equal(retried.subtitleRetry.checked, 1, `第 ${attempt} 次失败应被统计`);
    assert.equal(retried.subtitleRetry.none, 1);
    assert.equal(retried.subtitleRetry.ready, 0);
    video = h.readState().videos.BV1BACKOFF01;
    assert.equal(video.subtitle.status, 'none');
    assert.equal(video.subtitle.attempts, attempt);
    const expectedNext = expectedDelays[attempt - 2] === null ? null : h.clock.now + expectedDelays[attempt - 2];
    assert.equal(video.subtitle.nextRetryAt, expectedNext, `第 ${attempt} 次失败后的重试时间`);
    assert.equal(video.summary, null, '没有字幕时不得伪造完整总结');
    if (expectedNext !== null) {
      assert.deepEqual((await h.call('status')).retryQueue, { total: 1, due: 0, waiting: 1, exhausted: 0 });
    }
  }
  // Six failed attempts => retry paused (nextRetryAt === null), queue reports exhausted.
  assert.equal(playerCalls(), 6, '首次 + 5 次自动重试 = 共 6 次字幕尝试');
  assert.deepEqual((await h.call('status')).retryQueue, { total: 1, due: 0, waiting: 0, exhausted: 1 });
  assert.equal(h.readState().videos.BV1BACKOFF01.brief, undefined, '未生成日报前不会调用标题速览模型');
  assert.equal(llm.calls.length, 0);
  assert.deepEqual(h.listReports(), []);

  // Long after pause: due-retry sweep must not touch the video again.
  h.advance(10 * DAY);
  const paused = await h.call('sync', { mode: 'new' });
  assert.equal(paused.added, 0);
  assert.equal(paused.subtitleRetry.checked, 0);
  assert.equal(playerCalls(), 6, '暂停后轮询不再请求字幕');
  assert.equal(h.readState().videos.BV1BACKOFF01.subtitle.attempts, 6);
  assert.equal(h.readState().videos.BV1BACKOFF01.subtitle.nextRetryAt, null);

  // Manual report generation forces one fresh subtitle attempt even when paused.
  mock.grantSubtitle('BV1BACKOFF01', { lines: LINES });
  const generated = await h.call('report.generate', { date: '2026-12-18' });
  assert.equal(generated.report.date, '2026-12-18');
  const report = h.readReport('2026-12-18');
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].bvid, 'BV1BACKOFF01');
  assert.equal(report.items[0].summaryStatus, 'ok');
  assert.ok(report.items[0].summary && report.items[0].summary.length > 20, '恢复后应有完整字幕总结');
  assert.deepEqual(report.items[0].model, { provider: 'deepseek', model: 'deepseek-chat' });
  assert.equal(h.readState().videos.BV1BACKOFF01.subtitle.status, 'ready');
  assert.equal(h.readState().videos.BV1BACKOFF01.subtitle.attempts, undefined, 'ready 状态不再保留失败计数');
  assert.equal(playerCalls(), 7, '手动生成只额外强制尝试一次');
  assert.deepEqual((await h.call('status')).retryQueue, { total: 0, due: 0, waiting: 0, exhausted: 0 });
  assert.ok(llm.count('summary') >= 1);
  const exported = await h.call('report.export', { date: '2026-12-18' });
  assert.equal(exported.filename, '2026-12-18-live-subscriber.md');
  assert.ok(exported.markdown.includes('这份字幕摘要围绕《【直播回放】12月18日 午后杂谈》展开'), '导出应包含恢复后的完整摘要');
  assert.ok(!exported.markdown.includes('标题速览（根据标题与时长整理）'), '恢复后不应再有标题速览');
});

test('到期字幕自动恢复：已有当日日报从标题速览升级为完整总结并刷新，不提前重试', async (t) => {
  const h = await seedOneVideo(t, { bvid: 'BV1AUTO00001', title: '【直播回放】12月18日 午后游戏', pubdate: ts('2026-12-18T12:05:00+08:00'), duration: 3600 });
  const { mock, llm } = h;
  const first = await h.call('sync', { mode: 'new' });
  assert.equal(first.added, 1);
  assert.equal(first.subtitleRetry.checked, 1);
  assert.equal(first.subtitleRetry.none, 1);
  assert.equal(h.readState().videos.BV1AUTO00001.subtitle.nextRetryAt, T0 + 30 * MINUTE);
  assert.equal(llm.calls.length, 0);

  // Backfill builds the daily report from the title brief (no subtitle yet).
  const backfill = await h.call('sync', { mode: 'backfill', days: 1 });
  assert.equal(backfill.added, 0);
  assert.equal(backfill.subtitleRetry.checked, 0, '未到期不重试字幕');
  assert.equal(backfill.reports.length, 1);
  assert.equal(backfill.reports[0].date, '2026-12-18');
  assert.equal(backfill.reports[0].ok, true);
  assert.equal(backfill.reports[0].newVideos, 1);
  assert.equal(llm.count('brief'), 1, '无字幕视频用标题速览，不调用字幕总结模型');
  assert.equal(llm.count('summary'), 0);
  assert.equal(llm.count('overview'), 1);
  let video = h.readState().videos.BV1AUTO00001;
  assert.equal(video.subtitle.status, 'none');
  assert.equal(video.subtitle.attempts, 1, '回填时未到期，不重试字幕');
  assert.equal(video.subtitle.nextRetryAt, T0 + 30 * MINUTE);
  assert.ok(video.brief?.summary, '应保存标题速览缓存');
  assert.equal(video.brief.basis, 'title-duration');
  assert.equal(video.brief.promptVersion, 2);
  assert.equal(video.summary, null);
  let report = h.readReport('2026-12-18');
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].summaryStatus, 'no_subtitle');
  assert.equal(report.items[0].retryAt, T0 + 30 * MINUTE);
  assert.equal(report.items[0].attempts, 1);
  assert.ok(report.items[0].brief?.summary, '日报条目应带标题速览');
  assert.equal(report.items[0].brief.basis, 'title-duration');
  assert.equal(report.items[0].brief.promptVersion, 2);
  assert.equal(report.items[0].summary, undefined, '无字幕不得出现字幕摘要字段');
  assert.deepEqual(report.model, { provider: 'deepseek', model: 'deepseek-chat' });
  assert.equal(report.overview.newVideos, 1);
  assert.equal(report.overview.newDynamics, 0);
  assert.equal(report.overview.streamers, 1);
  assert.equal(report.overview.points.length, 2);
  const firstMarkdown = (await h.call('report.export', { date: '2026-12-18' })).markdown;
  assert.ok(firstMarkdown.includes('**标题速览（根据标题与时长整理）**：'));
  assert.ok(firstMarkdown.includes('> 无可用字幕：'));
  const firstOverviewCalls = llm.count('overview');
  const generatedAtFirst = report.generatedAt;

  // 29 minutes later: still not due -> no subtitle request, no model call, report untouched.
  h.advance(29 * MINUTE);
  const early = await h.call('sync', { mode: 'new' });
  assert.equal(early.subtitleRetry.checked, 0);
  assert.deepEqual(early.retryReports ?? [], []);
  assert.equal(mock.callsMatching('/x/player/wbi/v2').length, 1, '未到期不得提前请求字幕');
  assert.equal(h.readState().videos.BV1AUTO00001.subtitle.attempts, 1);
  assert.equal(h.readState().videos.BV1AUTO00001.subtitle.nextRetryAt, T0 + 30 * MINUTE);
  assert.equal(llm.count('brief'), 1);
  assert.equal(llm.count('summary'), 0);
  assert.equal(llm.count('overview'), firstOverviewCalls);

  // At T0+30m the subtitle becomes available, then a plain "sync new" auto-recovers.
  h.advance(1 * MINUTE);
  mock.grantSubtitle('BV1AUTO00001', { lines: LINES });
  const recovered = await h.call('sync', { mode: 'new' });
  assert.equal(recovered.added, 0);
  assert.equal(recovered.subtitleRetry.checked, 1);
  assert.equal(recovered.subtitleRetry.ready, 1);
  assert.equal(recovered.subtitleRetry.none, 0);
  assert.deepEqual(recovered.subtitleRetry.readyDates, ['2026-12-18']);
  assert.equal(recovered.retryReports.length, 1);
  assert.equal(recovered.retryReports[0].date, '2026-12-18');
  assert.equal(recovered.retryReports[0].ok, true);
  assert.equal(recovered.retryReports[0].newVideos, 1);
  assert.equal(recovered.retryReports[0].newDynamics, 0);
  assert.equal(recovered.retryReports[0].streamers, 1);
  assert.ok(recovered.retryReports[0].generatedAt >= T0 + 30 * MINUTE);
  assert.equal(mock.callsMatching('/x/player/wbi/v2').length, 2, '到期后重试一次字幕');
  assert.equal(llm.count('summary'), 1, '字幕恢复后生成完整总结');
  assert.equal(llm.count('brief'), 1, '已有标题速览缓存，不再调用标题速览模型');
  assert.equal(llm.count('overview'), firstOverviewCalls + 1, '条目内容变化后重新生成今日速览');
  video = h.readState().videos.BV1AUTO00001;
  assert.equal(video.subtitle.status, 'ready');
  assert.equal(video.brief.promptVersion, 2, '旧标题速览缓存保留但不再用于日报条目');
  assert.ok(video.summary?.summary);
  assert.deepEqual(video.summary.model, { provider: 'deepseek', model: 'deepseek-chat' });
  assert.equal(video.summaryError, null);
  report = h.readReport('2026-12-18');
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].summaryStatus, 'ok');
  assert.ok(report.items[0].summary.includes('这份字幕摘要围绕'));
  assert.equal(report.items[0].brief, undefined, '升级为完整总结后条目不应继续带标题速览');
  assert.equal(report.items[0].retryAt, undefined);
  assert.equal(report.items[0].attempts, undefined);
  assert.equal(report.items[0].subtitle.lan, 'ai-zh');
  assert.ok(report.generatedAt > generatedAtFirst, '已有日报应被刷新');
  assert.equal(report.overview.newVideos, 1);
  assert.equal(report.overview.streamers, 1);
  assert.equal(report.overview.points.length, 2);
  assert.deepEqual(report.model, { provider: 'deepseek', model: 'deepseek-chat' });
  const exported = await h.call('report.export', { date: '2026-12-18' });
  assert.ok(exported.markdown.includes('这份字幕摘要围绕《【直播回放】12月18日 午后游戏》展开'));
  assert.ok(exported.markdown.includes('字幕：中文（自动生成）'));
  assert.ok(!exported.markdown.includes('标题速览（根据标题与时长整理）'));
  assert.deepEqual((await h.call('status')).retryQueue, { total: 0, due: 0, waiting: 0, exhausted: 0 });
  assert.equal(mock.callsMatching('/x/player/wbi/v2').length, 2, '恢复后再次追新不应重复请求字幕');
});

test('字幕总结模型失败：首次日报标为生成失败且不伪造摘要；重新生成日报后恢复为完整总结', async (t) => {
  const h = await seedOneVideo(t, { bvid: 'BV1SUMFH001', title: '【直播回放】12月18日 故事分享', pubdate: ts('2026-12-18T12:05:00+08:00'), duration: 1500, subtitle: true });
  const { llm } = h;
  await h.call('sync', { mode: 'new' });
  assert.equal(h.readState().videos.BV1SUMFH001.subtitle.status, 'ready');
  llm.fail('summary', 1);

  const backfill = await h.call('sync', { mode: 'backfill', days: 1 });
  assert.equal(backfill.added, 0, '追新时已收录，回填不重复收录');
  assert.equal(backfill.reports.length, 1);
  assert.equal(backfill.reports[0].date, '2026-12-18');
  assert.equal(backfill.reports[0].ok, true);
  assert.equal(llm.count('summary'), 1);
  assert.equal(llm.count('overview'), 0, '没有任何可用条目时不调用今日速览模型');
  assert.equal(llm.count('brief'), 0, '已有字幕就不应退化为标题速览');
  let video = h.readState().videos.BV1SUMFH001;
  assert.equal(video.summary, null, '模型失败不得保存伪造摘要');
  assert.equal(video.summaryError.code, 'MODEL_ERROR');
  assert.equal(video.summaryError.message, '默认模型调用失败：上游模型暂时不可用（e2e 模拟 summary 故障）');
  assert.equal(video.subtitle.status, 'ready');
  let report = h.readReport('2026-12-18');
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].summaryStatus, 'error');
  assert.equal(report.items[0].summary, undefined);
  assert.equal(report.items[0].message, '默认模型调用失败：上游模型暂时不可用（e2e 模拟 summary 故障）');
  assert.equal(report.items[0].brief, undefined, '有字幕但总结失败不应回退成标题速览');
  assert.equal(report.items[0].retryAt, undefined);
  assert.equal(report.model, undefined, '未有任何模型产出时不得署名默认模型');
  assert.deepEqual(report.overview, { newVideos: 1, newDynamics: 0, streamers: 1, points: [] });
  let markdown = (await h.call('report.export', { date: '2026-12-18' })).markdown;
  assert.ok(markdown.includes('> 生成失败：默认模型调用失败：上游模型暂时不可用（e2e 模拟 summary 故障）'));
  assert.ok(!markdown.includes('这份字幕摘要围绕'));
  assert.ok(!markdown.includes('标题速览（根据标题与时长整理）'), '字幕可用时不得用标题速览冒充内容');

  // Re-generate the same day's report: the failed summary is retried and succeeds.
  const regenerated = await h.call('report.generate', { date: '2026-12-18' });
  assert.equal(regenerated.report.date, '2026-12-18');
  assert.equal(llm.count('summary'), 2, '重新生成日报应重试失败的总结');
  assert.equal(llm.count('overview'), 1);
  assert.equal(llm.count('brief'), 0);
  video = h.readState().videos.BV1SUMFH001;
  assert.ok(video.summary?.summary.includes('这份字幕摘要围绕'));
  assert.equal(video.summaryError, null, '恢复成功后应清除上次错误');
  assert.equal(video.subtitle.status, 'ready');
  assert.deepEqual(video.summary.model, { provider: 'deepseek', model: 'deepseek-chat' });
  report = h.readReport('2026-12-18');
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].summaryStatus, 'ok');
  assert.ok(report.items[0].summary.includes('这份字幕摘要围绕'));
  assert.equal(report.items[0].message, undefined);
  assert.equal(report.items[0].points.length, 3);
  assert.equal(report.items[0].highlights[0].time, '01:05');
  assert.equal(report.overview.points.length, 2);
  assert.deepEqual(report.model, { provider: 'deepseek', model: 'deepseek-chat' });
  markdown = (await h.call('report.export', { date: '2026-12-18' })).markdown;
  assert.ok(markdown.includes('这份字幕摘要围绕《【直播回放】12月18日 故事分享》展开'));
  assert.ok(markdown.includes('字幕：中文（自动生成） ｜ 模型：deepseek/deepseek-chat'));
  assert.ok(!markdown.includes('生成失败'));
  assert.deepEqual((await h.call('status')).retryQueue, { total: 0, due: 0, waiting: 0, exhausted: 0 });
});

test('无字幕且标题速览失败：显式标注失败与重试时间、不伪造速览；重新生成时强制重试字幕并补齐标题速览', async (t) => {
  const h = await seedOneVideo(t, { bvid: 'BV1BRIEF01', title: '【直播回放】12月18日 深夜聊天', pubdate: ts('2026-12-18T12:05:00+08:00'), duration: 1860, subtitle: false });
  const { mock, llm } = h;
  const first = await h.call('sync', { mode: 'new' });
  assert.equal(first.added, 1);
  assert.equal(h.readState().videos.BV1BRIEF01.subtitle.attempts, 1);
  assert.equal(h.readState().videos.BV1BRIEF01.subtitle.nextRetryAt, T0 + 30 * MINUTE);
  llm.fail('brief', 1);

  const generated = await h.call('report.generate', { date: '2026-12-18' });
  assert.equal(generated.report.date, '2026-12-18');
  // generate -> sync new (not due, no retry) -> _buildReport(force) -> one forced subtitle attempt.
  assert.equal(mock.callsMatching('/x/player/wbi/v2').length, 2, '手动生成日报会强制重试一次字幕');
  assert.equal(llm.count('brief'), 1);
  assert.equal(llm.count('summary'), 0);
  assert.equal(llm.count('overview'), 0, '没有可用条目时不调用今日速览模型');
  let video = h.readState().videos.BV1BRIEF01;
  assert.equal(video.subtitle.status, 'none');
  assert.equal(video.subtitle.attempts, 2);
  assert.equal(video.subtitle.nextRetryAt, T0 + 2 * HOUR, '第二次失败后重试间隔为 2 小时');
  assert.equal(video.brief, undefined, '标题速览失败不得保存伪造速览');
  assert.equal(video.briefError.code, 'MODEL_ERROR');
  assert.equal(video.briefError.message, '默认模型调用失败：上游模型暂时不可用（e2e 模拟 brief 故障）');
  let report = h.readReport('2026-12-18');
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].summaryStatus, 'no_subtitle');
  assert.equal(report.items[0].summary, undefined);
  assert.equal(report.items[0].brief, undefined);
  assert.equal(report.items[0].briefError, '默认模型调用失败：上游模型暂时不可用（e2e 模拟 brief 故障）');
  assert.equal(report.items[0].retryAt, T0 + 2 * HOUR);
  assert.equal(report.items[0].attempts, 2);
  assert.equal(report.items[0].message, 'B 站暂未提供可用中文字幕，稍后重试');
  assert.equal(report.model, undefined, '无任何模型产出时不得署名默认模型');
  assert.deepEqual(report.overview, { newVideos: 1, newDynamics: 0, streamers: 1, points: [] });
  assert.deepEqual((await h.call('status')).retryQueue, { total: 1, due: 0, waiting: 1, exhausted: 0 });
  let markdown = (await h.call('report.export', { date: '2026-12-18' })).markdown;
  assert.ok(markdown.includes('> 标题速览生成失败：默认模型调用失败：上游模型暂时不可用（e2e 模拟 brief 故障）'));
  assert.ok(markdown.includes('> 无可用字幕：'));
  assert.ok(!markdown.includes('**标题速览（根据标题与时长整理）**：'), '失败时不得展示速览正文');
  assert.ok(!markdown.includes('这份字幕摘要围绕'));

  // Second manual generation, model healthy again: forced subtitle attempt #3 still yields no
  // subtitle, then the title brief succeeds and the overview is regenerated.
  const healed = await h.call('report.generate', { date: '2026-12-18' });
  assert.equal(healed.report.date, '2026-12-18');
  assert.equal(mock.callsMatching('/x/player/wbi/v2').length, 3, '每次手动生成重新尝试字幕一次');
  assert.equal(llm.count('brief'), 2);
  assert.equal(llm.count('summary'), 0);
  assert.equal(llm.count('overview'), 1);
  video = h.readState().videos.BV1BRIEF01;
  assert.equal(video.subtitle.status, 'none');
  assert.equal(video.subtitle.attempts, 3);
  assert.equal(video.subtitle.nextRetryAt, T0 + 6 * HOUR, '第三次失败后重试间隔为 6 小时');
  assert.ok(video.brief?.summary.includes('聊天'), '标题速览按标题和时长生成');
  assert.equal(video.brief.basis, 'title-duration');
  assert.equal(video.brief.promptVersion, 2);
  assert.equal(video.brief.title, '【直播回放】12月18日 深夜聊天');
  assert.equal(video.brief.durationSec, 1860);
  assert.deepEqual(video.brief.model, { provider: 'deepseek', model: 'deepseek-chat' });
  assert.equal(video.briefError, null, '速览恢复后应清除上次错误');
  report = h.readReport('2026-12-18');
  assert.equal(report.items.length, 1);
  assert.equal(report.items[0].summaryStatus, 'no_subtitle');
  assert.equal(report.items[0].brief.summary, video.brief.summary);
  assert.equal(report.items[0].brief.basis, 'title-duration');
  assert.equal(report.items[0].brief.promptVersion, 2);
  assert.deepEqual(report.items[0].brief.model, { provider: 'deepseek', model: 'deepseek-chat' });
  assert.equal(report.items[0].briefError, undefined);
  assert.equal(report.items[0].retryAt, T0 + 6 * HOUR);
  assert.equal(report.items[0].attempts, 3);
  assert.equal(report.overview.points.length, 2);
  assert.deepEqual(report.model, { provider: 'deepseek', model: 'deepseek-chat' });
  markdown = (await h.call('report.export', { date: '2026-12-18' })).markdown;
  assert.ok(markdown.includes(`**标题速览（根据标题与时长整理）**：${video.brief.summary}`));
  assert.ok(markdown.includes('> 标题速览模型：deepseek/deepseek-chat'));
  assert.ok(markdown.includes('> 无可用字幕：'));
  assert.ok(!markdown.includes('标题速览生成失败'));
  assert.ok(!markdown.includes('这份字幕摘要围绕'));

  // Brief request prompt should carry title, UP name and a human duration, and no subtitle text.
  const briefCall = llm.calls.filter((c) => c.kind === 'brief').at(-1);
  assert.ok(briefCall.user.includes('标题：【直播回放】12月18日 深夜聊天'));
  assert.ok(briefCall.user.includes('UP 主：端到端测试主播'));
  assert.ok(briefCall.user.includes('时长：约 31 分钟'));
  assert.ok(!briefCall.user.includes('大家好，欢迎来到直播间'));
});
