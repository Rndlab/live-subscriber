import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(path.join(root, 'client.js'), 'utf8');

function loadClientDefinition() {
  const definitions = [];
  const window = { __ModuleLoader__: { load(definition) { definitions.push(definition); } } };
  vm.runInNewContext(source, { window }, { filename: 'client.js' });
  assert.equal(definitions.length, 1);
  return definitions[0];
}

function reactStub() {
  return {
    Fragment: Symbol.for('react.fragment'),
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children };
    },
    // Hooks are intentionally absent: these tests only render leaf components.
    useState() { throw new Error('The static registration test must not render stateful components'); },
    useEffect() { throw new Error('The static registration test must not render stateful components'); },
    useCallback(fn) { return fn; },
    useRef(value) { return { current: value }; },
  };
}

function collectText(node, out = []) {
  if (Array.isArray(node)) {
    for (const child of node) collectText(child, out);
    return out;
  }
  if (typeof node === 'string' || typeof node === 'number') {
    out.push(String(node));
    return out;
  }
  if (node && typeof node === 'object') {
    for (const child of node.children ?? []) collectText(child, out);
  }
  return out;
}

function loadTestables() {
  const definition = loadClientDefinition();
  const React = reactStub();
  const client = definition.factory(() => React);
  assert.ok(client.__test, 'client should expose its pure rendering helpers for tests');
  return { React, ...client.__test };
}

/** Invoke the hook-free function components used by reports so assertions target host elements. */
function expandTree(node) {
  if (Array.isArray(node)) return node.map(expandTree);
  if (!node || typeof node !== 'object') return node;
  if (typeof node.type === 'function') return expandTree(node.type({ ...node.props }));
  return { ...node, children: (node.children ?? []).map(expandTree) };
}

function findNodes(node, predicate, out = []) {
  if (Array.isArray(node)) {
    for (const child of node) findNodes(child, predicate, out);
    return out;
  }
  if (!node || typeof node !== 'object') return out;
  if (predicate(node)) out.push(node);
  for (const child of node.children ?? []) findNodes(child, predicate, out);
  return out;
}

function nodesByClass(node, className) {
  return findNodes(node, (entry) => String(entry.props?.className ?? '').split(/\s+/).includes(className));
}

function textOf(node) {
  return collectText(node).join('');
}

test('client registers dictionaries, three slots and a working composer shortcut', () => {
  const definition = loadClientDefinition();
  assert.equal(definition.id, 'live-subscriber');
  assert.equal(typeof definition.factory, 'function');

  const required = [];
  const React = reactStub();
  const client = definition.factory((id) => {
    required.push(id);
    assert.equal(id, 'react');
    return React;
  });
  assert.deepEqual([...required], ['react']);
  assert.deepEqual([...client.inject], ['slots', 'locale']);
  assert.equal(typeof client.apply, 'function');

  const dictionaries = new Map();
  const registrations = [];
  const injected = [];
  const effectCleanups = [];
  const selected = [];
  const ctx = {
    get(name) {
      if (name === 'layout') return { selectPanel(id) { selected.push(id); } };
      if (name === 'connection') return { rpc: { async call() { throw new Error('unexpected RPC call while rendering the shortcut'); } } };
      return undefined;
    },
    effect(factory) {
      const cleanup = factory();
      effectCleanups.push(cleanup);
      return cleanup;
    },
    locale: {
      register(namespace, locale, dictionary) {
        assert.equal(namespace, 'live-subscriber');
        assert.equal(dictionaries.has(locale), false);
        dictionaries.set(locale, dictionary);
        return () => {};
      },
      bind(namespace) {
        assert.equal(namespace, 'live-subscriber');
        return (key) => dictionaries.get('en')?.[key] ?? key;
      },
    },
    slots: {
      inject(key, factory) {
        injected.push(key);
        const disposer = factory();
        assert.equal(typeof disposer, 'function');
        return () => {};
      },
      register(options, component) {
        registrations.push({ options, component });
        return () => {};
      },
    },
  };

  client.apply(ctx);

  assert.deepEqual([...dictionaries.keys()].sort(), ['en', 'zh']);
  assert.equal(effectCleanups.length, 2);
  assert.ok(effectCleanups.every((cleanup) => typeof cleanup === 'function'));
  assert.deepEqual(injected, ['conversation.composer.dock', 'sidebar.panellist', 'main']);
  assert.equal(registrations.length, 3);
  assert.ok(registrations.every(({ component }) => typeof component === 'function'));

  const byName = new Map(registrations.map((registration) => [registration.options.name, registration]));
  const composer = byName.get('conversation.composer.dock');
  assert.deepEqual({ ...composer.options }, {
    name: 'conversation.composer.dock',
    id: 'live-subscriber',
    order: 50,
    locale: 'live-subscriber',
  });
  const sidebar = byName.get('sidebar.panellist');
  assert.equal(sidebar.options.id, 'live-subscriber');
  assert.equal(sidebar.options.order, 20);
  assert.equal(sidebar.options.locale, 'live-subscriber');
  assert.equal(typeof sidebar.options.label, 'function');
  assert.equal(sidebar.options.label(), 'Live Subscriber');
  const main = byName.get('main');
  assert.deepEqual({ ...main.options }, { name: 'main', key: 'live-subscriber', locale: 'live-subscriber' });

  const englishKeys = Object.keys(dictionaries.get('en')).sort();
  assert.deepEqual(Object.keys(dictionaries.get('zh')).sort(), englishKeys);
  for (const dictionary of dictionaries.values()) {
    for (const value of Object.values(dictionary)) {
      assert.ok(typeof value === 'string' && value.trim().length > 0);
    }
  }
  // Every literal t('…') call must be present in both dictionaries.
  const literalKeys = new Set([...source.matchAll(/\bt\('([^']+)'\)/g)].map((match) => match[1]));
  for (const key of ['tabReports', 'tabSubscriptions', 'tabAccount']) literalKeys.add(key);
  assert.ok(literalKeys.size > 80);
  for (const dictionary of dictionaries.values()) {
    for (const key of literalKeys) assert.equal(typeof dictionary[key], 'string', `missing dictionary key ${key}`);
  }
  // The Host reports subtitle retry counts as numbers, not arrays.
  assert.ok(!source.includes('subtitleRetry.ready?.length'));
  assert.ok(source.includes('result.subtitleRetry.ready ?? 0'));

  const t = (key) => dictionaries.get('en')[key] ?? key;
  const badgeHost = composer.component({ t, ctx });
  assert.equal(typeof badgeHost.type, 'function');
  assert.equal(badgeHost.props.ctx, ctx);
  const badge = badgeHost.type({ ...badgeHost.props });
  assert.equal(badge.type, 'button');
  assert.equal(badge.props.title, dictionaries.get('en').badgeTitle);
  const badgeStyle = badge.props.style;
  assert.equal(badgeStyle.fontSize, 'var(--dsh-content-font-size-secondary, 13px)');
  assert.ok(String(badgeStyle.height).includes('--dsh-content-font-delta-secondary'));
  const texts = collectText(badge);
  assert.ok(texts.includes('Live Subscriber'));
  assert.ok(texts.includes(dictionaries.get('en').badgeHint));
  assert.ok(texts.includes('·'));
  assert.ok(!texts.some((text) => englishKeys.includes(text)), 'raw dictionary keys must not be rendered');
  badge.props.onClick();
  assert.deepEqual(selected, ['live-subscriber']);

  const sidebarIcon = sidebar.component({ size: 18 });
  assert.equal(sidebarIcon.type, 'svg');
  const mainElement = main.component({ t, ctx });
  assert.equal(typeof mainElement.type, 'function');
});

test('mention helpers put circular avatars before bold subscribed names and leave prose intact', () => {
  const { React, buildMentionCreators, findCreator, MentionAvatar, CreatorMention, MentionText, AuthorLine } = loadTestables();
  const faceL = 'https://i0.hdslb.com/face/lu.jpg';
  const faceH = 'https://i0.hdslb.com/face/hazel.jpg';
  const faceS = 'https://i0.hdslb.com/face/susu.jpg';
  const subscriptions = [
    { name: '露蒂丝', face: faceL },
    { name: '灰泽满Hazel', face: faceH },
    { name: '素素です', face: faceS },
    { name: '无头像' },
  ];
  const creators = buildMentionCreators(subscriptions);

  assert.deepEqual(Array.from(creators, (creator) => creator.term), ['灰泽满Hazel', '素素です', '露蒂丝', '灰泽满', '无头像', '素素']);
  const shortHazel = findCreator(creators, '灰泽满');
  assert.equal(shortHazel.term, '灰泽满');
  assert.equal(shortHazel.name, '灰泽满Hazel');
  assert.equal(shortHazel.face, faceH);
  assert.equal(findCreator(creators, '素素').face, faceS);
  assert.equal(findCreator(creators, '新华社'), null);

  const avatar = MentionAvatar({ name: '露蒂丝', face: faceL });
  assert.equal(avatar.type, 'img');
  assert.equal(avatar.props.src, faceL);
  assert.equal(avatar.props.alt, '');
  assert.equal(avatar.props.referrerPolicy, 'no-referrer');
  assert.equal(avatar.props.loading, 'lazy');
  assert.ok(avatar.props.className.split(' ').includes('ls-mention-avatar'));
  const fallback = MentionAvatar({ name: '无头像', face: '' });
  assert.equal(fallback.type, 'span');
  assert.ok(fallback.props.className.split(' ').includes('ls-mention-avatar-fallback'));
  assert.equal(textOf(fallback), '无');

  const plain = '今天没有提到订阅对象。';
  assert.equal(MentionText({ text: plain, creators }), plain);
  const original = '今天素素和灰泽满Hazel一起，还有素素です、露蒂丝，也转发 @新华社。';
  const rendered = expandTree(MentionText({ text: original, creators }));
  assert.equal(textOf(rendered), original, 'marking mentions must not rewrite the prose');
  const mentionNames = nodesByClass(rendered, 'ls-mention-name').map(textOf);
  assert.deepEqual(mentionNames, ['素素', '灰泽满Hazel', '素素です', '露蒂丝']);
  const mentions = nodesByClass(rendered, 'ls-mention');
  assert.equal(mentions.length, 4);
  assert.ok(mentions.every((mention) => mention.props.className.split(' ').includes('ls-mention')));
  assert.ok(mentions.every((mention) => mention.children[0].type === 'img'));
  assert.equal(mentions[0].children[0].props.src, faceS);
  assert.equal(mentions[0].children[1].type, 'strong');
  assert.equal(textOf(mentions[0].children[1]), '素素');
  assert.equal(mentions[1].children[0].props.src, faceH);
  assert.equal(textOf(mentions[1].children[1]), '灰泽满Hazel');

  const creatorLine = expandTree(CreatorMention({ name: '素素', creators }));
  assert.equal(nodesByClass(creatorLine, 'ls-mention-avatar')[0].props.src, faceS);
  assert.equal(nodesByClass(creatorLine, 'ls-mention-name').map(textOf)[0], '素素');

  const byline = expandTree(AuthorLine({ name: '素素です', pubdate: Date.UTC(2026, 11, 14, 12, 0, 0) / 1000, durationSec: 3725, creators }));
  assert.equal(byline.props.className, 'ls-byline');
  assert.equal(byline.children[0].props.className, 'ls-mention');
  assert.equal(nodesByClass(byline, 'ls-mention-avatar')[0].props.src, faceS);
  assert.equal(nodesByClass(byline, 'ls-mention-name').map(textOf)[0], '素素です');
  assert.ok(textOf(byline).includes('1:02:05'));
});

test('daily report and weekly aggregate render structured creator mentions with avatars', () => {
  const { buildMentionCreators, AggregateView, ReportView } = loadTestables();
  const t = (key) => key;
  const faceL = 'https://i0.hdslb.com/face/lu.jpg';
  const faceH = 'https://i0.hdslb.com/face/hazel.jpg';
  const faceS = 'https://i0.hdslb.com/face/susu.jpg';
  const creators = buildMentionCreators([
    { name: '露蒂丝', face: faceL },
    { name: '灰泽满Hazel', face: faceH },
    { name: '素素です', face: faceS },
  ]);

  const video = {
    kind: 'video', bvid: 'BV1mention', title: '【直播回放】素素和露蒂丝联动', url: 'https://www.bilibili.com/video/BV1mention',
    ownerName: '素素です', ownerMid: 899736, pubdate: Date.UTC(2026, 11, 13, 16, 0, 0) / 1000, durationSec: 3600,
    summaryStatus: 'ok', summary: '素素今晚和露蒂丝聊了很多，也提到了灰泽满Hazel。',
    points: ['露蒂丝分享近况。', '素素补充了后面的安排。'],
    highlights: [{ time: '00:10:00', note: '灰泽满Hazel相关的片段。' }],
    subtitle: { lanDoc: '中文（自动生成）' }, model: { provider: 'deepseek-account', model: 'deepseek-flash' },
  };
  const dynamic = {
    kind: 'dynamic', id: '1281277529964937234', title: '转发 @新华社的动态', text: '素素赞同这条动态。',
    ownerName: '露蒂丝', ownerMid: 52522, pubdate: Date.UTC(2026, 11, 13, 10, 0, 0) / 1000,
    url: 'https://www.bilibili.com/opus/1281277529964937234', images: ['https://i0.hdslb.com/pic.jpg'],
    origin: { authorName: '新华社', title: '国家公祭日', text: '请留一分钟。', images: [] },
  };
  const report = {
    date: '2026-12-13', generatedAt: Date.UTC(2026, 11, 15, 10, 0, 0),
    model: { provider: 'deepseek-account', model: 'deepseek-flash' },
    overview: { newVideos: 1, newDynamics: 1, streamers: 2, points: ['素素和露蒂丝一起直播。', '灰泽满Hazel被提及。'] },
    items: [video, dynamic],
  };
  const daily = expandTree(ReportView({ t, report, creators }));
  const names = nodesByClass(daily, 'ls-mention-name').map(textOf);
  for (const expected of ['素素', '素素です', '露蒂丝', '灰泽满Hazel']) assert.ok(names.includes(expected), `missing mention ${expected}`);
  assert.equal(names.filter((name) => name === '素素').length >= 5, true);
  const avatars = nodesByClass(daily, 'ls-mention-avatar');
  assert.equal(avatars.length, names.length, 'each rendered mention should carry one avatar');
  assert.ok(avatars.every((avatar) => avatar.type === 'img'), 'all known creators should use their real avatar image');
  assert.equal(avatars.find((avatar) => avatar.props.src === faceH).type, 'img');
  const bylines = nodesByClass(daily, 'ls-byline');
  assert.equal(bylines.length, 2);
  assert.equal(bylines[0].children[0].props.className, 'ls-mention');
  assert.equal(textOf(bylines[0]).includes('素素です'), true);
  assert.equal(textOf(bylines[1]).includes('露蒂丝'), true);
  assert.ok(textOf(daily).includes('素素今晚和露蒂丝聊了很多'));
  assert.ok(textOf(daily).includes('素素赞同这条动态。'));
  assert.ok(!textOf(daily).includes('ls-mention-name'), 'class names must not leak into visible text');

  let downloads = 0;
  const picked = [];
  const aggregate = {
    key: 'week:2026-12-14:2026-12-16', period: 'week', from: '2026-12-14', to: '2026-12-16',
    generatedAt: Date.UTC(2026, 11, 16, 2, 0, 0), model: { provider: 'deepseek-account', model: 'deepseek-flash' },
    sourceDates: ['2026-12-14', '2026-12-15'],
    stats: { days: 2, totalDays: 3, newVideos: 5, newDynamics: 2, okVideos: 4, noSubtitle: 1, errors: 0, streamers: 3 },
    summary: '本周素素です、灰泽满Hazel和露蒂丝都有投稿，素素聊得最多。',
    points: ['露蒂丝分享近况。', '灰泽满Hazel参与了联动。'],
  };
  const rawMarkdown = '# 周报原文\n\n- 素素と灰泽满Hazel';
  const weekly = expandTree(AggregateView({
    t, aggregate, markdown: rawMarkdown, creators, currentDate: '2026-12-15',
    onDownload: () => { downloads += 1; }, onPickDate: (value) => picked.push(value),
  }));
  const weeklyNames = nodesByClass(weekly, 'ls-mention-name').map(textOf);
  for (const expected of ['素素です', '灰泽满Hazel', '露蒂丝']) assert.ok(weeklyNames.includes(expected));
  const weeklyAvatars = nodesByClass(weekly, 'ls-mention-avatar');
  assert.equal(weeklyAvatars.length, weeklyNames.length);
  assert.ok(weeklyAvatars.every((avatar) => avatar.type === 'img'));
  assert.deepEqual(nodesByClass(weekly, 'ls-stat-value').map(textOf), ['5', '2', '3', '2/3']);
  assert.equal(textOf(weekly).includes('本周素素です、灰泽满Hazel和露蒂丝都有投稿'), true);
  const sourceChips = nodesByClass(weekly, 'ls-chip-button');
  assert.deepEqual(sourceChips.map(textOf), ['2026-12-14', '2026-12-15']);
  assert.ok(sourceChips[1].props.className.includes('ls-chip-selected'));
  sourceChips[1].props.onClick();
  assert.deepEqual(picked, ['2026-12-15']);
  const preview = nodesByClass(weekly, 'ls-preview');
  assert.equal(preview.length, 1);
  assert.equal(textOf(preview[0]), rawMarkdown);
  assert.equal(preview[0].type, 'pre');
  assert.equal(nodesByClass(weekly, 'ls-raw')[0].type, 'details');
  const downloadButton = findNodes(weekly, (node) => node.type === 'button' && textOf(node) === 'downloadMarkdown')[0];
  assert.ok(downloadButton);
  downloadButton.props.onClick();
  assert.equal(downloads, 1);
});

test('video summaries and dynamic cards are collapsed native disclosures by default', () => {
  const { buildMentionCreators, ReportView } = loadTestables();
  const t = (key) => key;
  const creators = buildMentionCreators([{ name: '素素です', face: 'https://i0.hdslb.com/face/susu.jpg' }]);
  const pubdate = Date.UTC(2026, 11, 15, 12, 0, 0) / 1000;
  const video = {
    kind: 'video', bvid: 'BV1folded', title: '标题保持可见的视频', url: 'https://www.bilibili.com/video/BV1folded',
    ownerName: '素素です', ownerMid: 899736, pubdate, durationSec: 3600,
    summaryStatus: 'ok', summary: '折叠区里的视频总结。', points: ['折叠区里的要点。'],
    highlights: [{ time: '00:10:00', note: '折叠区里的高亮。' }],
    subtitle: { lanDoc: '中文（自动生成）' }, model: { provider: 'deepseek-account', model: 'deepseek-flash' },
  };
  const noSubtitle = {
    kind: 'video', bvid: 'BV1nosubtitle', title: '无字幕视频仍保留提示', url: 'https://www.bilibili.com/video/BV1nosubtitle',
    ownerName: '素素です', ownerMid: 899736, pubdate: pubdate - 60, durationSec: 60, summaryStatus: 'no_subtitle',
  };
  const dynamic = {
    kind: 'dynamic', id: 'folded-dynamic', title: '标题保持可见的动态', text: '折叠区里的动态正文。',
    ownerName: '素素です', ownerMid: 899736, pubdate: pubdate - 120,
    url: 'https://www.bilibili.com/opus/folded-dynamic', images: ['https://i0.hdslb.com/pic-folded.jpg'],
  };
  const report = {
    date: '2026-12-15', generatedAt: Date.UTC(2026, 11, 15, 10, 0, 0),
    model: { provider: 'deepseek-account', model: 'deepseek-flash' },
    overview: { newVideos: 2, newDynamics: 1, streamers: 1, points: ['速览保持展开。'] },
    items: [video, noSubtitle, dynamic],
  };
  const daily = expandTree(ReportView({ t, report, creators }));
  const disclosures = nodesByClass(daily, 'ls-disclosure');
  assert.equal(disclosures.length, 2, 'only the summarized video and the dynamic card should be collapsible');
  assert.ok(disclosures.every((node) => node.type === 'details' && node.props.open === undefined));

  const summaryDetails = nodesByClass(daily, 'ls-summary-disclosure');
  assert.equal(summaryDetails.length, 1);
  const summaryToggle = summaryDetails[0].children[0];
  assert.equal(summaryToggle.type, 'summary');
  assert.equal(summaryToggle.children[0].props.className, 'ls-disclosure-state-closed');
  assert.equal(textOf(summaryToggle.children[0]), 'expandSummary');
  assert.equal(summaryToggle.children[1].props.className, 'ls-disclosure-state-open');
  assert.equal(textOf(summaryToggle.children[1]), 'collapseSummary');
  const summaryText = textOf(summaryDetails[0]);
  assert.ok(summaryText.includes('折叠区里的视频总结。'));
  assert.ok(summaryText.includes('折叠区里的要点。'));
  assert.ok(summaryText.includes('折叠区里的高亮。'));
  assert.ok(summaryText.includes('subtitleFrom'));
  assert.ok(summaryText.includes('deepseek-account/deepseek-flash'));
  assert.ok(!summaryText.includes(video.title), 'the video title stays outside the collapsed body');
  assert.ok(textOf(daily).includes(video.title));
  assert.ok(textOf(daily).includes('statusNoSubtitle'), 'the no-subtitle notice is still rendered directly');

  const dynamicDetails = nodesByClass(daily, 'ls-dynamic-disclosure');
  assert.equal(dynamicDetails.length, 1);
  const dynamicToggle = dynamicDetails[0].children[0];
  assert.equal(dynamicToggle.type, 'summary');
  assert.equal(dynamicToggle.children[0].props.className, 'ls-disclosure-state-closed');
  assert.equal(textOf(dynamicToggle.children[0]), 'expandDynamic');
  assert.equal(dynamicToggle.children[1].props.className, 'ls-disclosure-state-open');
  assert.equal(textOf(dynamicToggle.children[1]), 'collapseDynamic');
  const dynamicText = textOf(dynamicDetails[0]);
  assert.ok(dynamicText.includes('折叠区里的动态正文。'));
  assert.ok(dynamicText.includes('openDynamic'));
  assert.ok(!dynamicText.includes(dynamic.title), 'the dynamic header stays outside the collapsed body');
  assert.ok(textOf(daily).includes(dynamic.title));
  assert.ok(textOf(daily).includes('速览保持展开。'), 'the report overview must stay visible');
  assert.ok(source.includes('.ls-disclosure-state-open{display:none;}'));
  assert.ok(source.includes('.ls-disclosure[open] .ls-disclosure-state-open{display:inline;}'));
  assert.ok(source.includes('.ls-disclosure[open] .ls-disclosure-state-closed{display:none;}'));
});

test('a subtitle-less title brief is collapsed and labelled, while brief failures stay visible', () => {
  const { buildMentionCreators, ReportView } = loadTestables();
  const t = (key) => key;
  const face = 'https://i0.hdslb.com/face/susu.jpg';
  const creators = buildMentionCreators([{ name: '素素です', face }]);
  const pubdate = Date.UTC(2026, 11, 15, 12, 0, 0) / 1000;
  const briefed = {
    kind: 'video', bvid: 'BV1brief', title: '【直播回放】周末杂谈', url: 'https://www.bilibili.com/video/BV1brief',
    ownerName: '素素です', ownerMid: 899736, pubdate, durationSec: 3665, summaryStatus: 'no_subtitle',
    message: 'B 站暂未提供可用中文字幕，稍后重试',
    brief: {
      summary: '标题速览：素素です的这场直播回放可能围绕周末杂谈展开。',
      model: { provider: 'deepseek-account', model: 'deepseek-flash' },
      generatedAt: pubdate * 1000 - 1000, basis: 'title-duration',
    },
  };
  const failed = {
    kind: 'video', bvid: 'BV1brieffail', title: '标题速览失败但仍展示', url: 'https://www.bilibili.com/video/BV1brieffail',
    ownerName: '素素です', ownerMid: 899736, pubdate: pubdate - 60, durationSec: 60, summaryStatus: 'no_subtitle',
    briefError: '默认模型返回的标题速览为空', retryAt: pubdate * 1000 + 1000,
  };
  const report = {
    date: '2026-12-15', generatedAt: Date.UTC(2026, 11, 15, 10, 0, 0),
    model: { provider: 'deepseek-account', model: 'deepseek-flash' },
    overview: { newVideos: 2, newDynamics: 0, streamers: 1, points: ['标题速览只是有限提示。'] },
    items: [briefed, failed],
  };
  const daily = expandTree(ReportView({ t, report, creators }));
  const disclosures = nodesByClass(daily, 'ls-disclosure');
  assert.equal(disclosures.length, 1, 'only the title brief with a summary should be collapsible');
  const details = nodesByClass(daily, 'ls-summary-disclosure')[0];
  assert.equal(details.type, 'details');
  assert.equal(details.props.open, undefined, 'the title brief must be collapsed by default');

  const toggle = details.children[0];
  assert.equal(toggle.type, 'summary');
  assert.equal(textOf(toggle.children[0]), 'expandBrief');
  assert.equal(textOf(toggle.children[1]), 'collapseBrief');
  const detailsText = textOf(details);
  assert.ok(detailsText.includes('标题速览：素素です的这场直播回放可能围绕周末杂谈展开。'));
  assert.ok(detailsText.includes('briefBasis'));
  assert.ok(detailsText.includes('modelLabel'));
  assert.ok(detailsText.includes('deepseek-account/deepseek-flash'));
  assert.ok(!detailsText.includes(briefed.title), 'the video title must stay visible outside the collapsed brief');
  assert.equal(nodesByClass(details, 'ls-mention-name').map(textOf)[0], '素素です');
  assert.equal(nodesByClass(details, 'ls-mention-avatar')[0].props.src, face);

  const dailyText = textOf(daily);
  assert.ok(dailyText.includes(briefed.title));
  assert.ok(dailyText.includes(failed.title));
  assert.ok(dailyText.includes('briefFailed: 默认模型返回的标题速览为空'));
  assert.equal(nodesByClass(details, 'ls-muted').length, 0);
  const notices = findNodes(daily, (node) => node.type === 'p' && textOf(node) === 'noSubtitleHint');
  assert.equal(notices.length, 2, 'both no-subtitle cards still show their direct retry notice');
  assert.ok(dailyText.includes('retryNext'));
});
