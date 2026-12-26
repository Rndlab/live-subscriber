import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(path.join(root, 'client.js'), 'utf8');

function loadClientDefinition(extraGlobals = {}) {
  const definitions = [];
  const window = { __ModuleLoader__: { load(definition) { definitions.push(definition); } } };
  vm.runInNewContext(source, { window, ...extraGlobals }, { filename: 'client.js' });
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

/** A tiny hook runtime for exercising a stateful client component without a browser. */
function interactiveReact() {
  const states = [];
  const refs = [];
  const effects = [];
  const pendingEffects = [];
  let cursor = 0;
  const React = {
    Fragment: Symbol.for('react.fragment'),
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children };
    },
    useState(initial) {
      const index = cursor++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], (next) => { states[index] = typeof next === 'function' ? next(states[index]) : next; }];
    },
    useEffect(effect, deps) {
      const index = cursor++;
      const previous = effects[index];
      const changed = !previous || !deps || deps.length !== previous.deps?.length
        || deps.some((value, at) => !Object.is(value, previous.deps[at]));
      if (!changed) return;
      effects[index] = { effect, deps, cleanup: previous?.cleanup };
      pendingEffects.push(index);
    },
    useCallback(fn) { return fn; },
    useRef(initial) {
      const index = cursor++;
      if (!(index in refs)) refs[index] = { current: initial };
      return refs[index];
    },
  };
  const render = (Component, props) => {
    cursor = 0;
    const tree = Component(props);
    for (const index of pendingEffects.splice(0)) {
      const slot = effects[index];
      if (typeof slot.cleanup === 'function') slot.cleanup();
      slot.cleanup = slot.effect();
    }
    return tree;
  };
  const unmount = () => {
    for (const slot of effects) {
      if (slot && typeof slot.cleanup === 'function') { slot.cleanup(); slot.cleanup = undefined; }
    }
  };
  return { React, render, unmount };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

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

function nodeById(tree, id) {
  return findNodes(tree, (node) => node.props?.id === id)[0];
}

/** Normalize VM-realm objects/arrays so strict deep equality compares values, not prototypes. */
function plain(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

test('client registers dictionaries, the main panel and composer shortcut without a sidebar entry', () => {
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
  assert.deepEqual(injected, ['conversation.composer.dock', 'main']);
  assert.equal(registrations.length, 2);
  assert.ok(registrations.every(({ component }) => typeof component === 'function'));

  const byName = new Map(registrations.map((registration) => [registration.options.name, registration]));
  const composer = byName.get('conversation.composer.dock');
  assert.deepEqual({ ...composer.options }, {
    name: 'conversation.composer.dock',
    id: 'live-subscriber',
    order: 50,
    locale: 'live-subscriber',
  });
  assert.equal(byName.has('sidebar.panellist'), false, 'the plugin must not add a left-sidebar entry');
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
  assert.equal(typeof composer.component, 'function');
  const badge = client.__test.LiveSubscriberTicker({ t, notification: null, onClick: () => selected.push('live-subscriber') });
  const button = badge.children.find((child) => child.type === 'button');
  assert.equal(button.props.title, dictionaries.get('en').badgeTitle);
  const badgeStyle = button.props.style;
  assert.equal(badgeStyle.fontSize, 'var(--dsh-content-font-size-secondary, 13px)');
  assert.ok(String(badgeStyle.height).includes('--dsh-content-font-delta-secondary'));
  const texts = collectText(badge);
  assert.ok(texts.includes('Live Subscriber'));
  assert.deepEqual(collectText(button), ['Live Subscriber'], 'the idle shortcut shows only the plugin name');
  assert.ok(!texts.includes('·'), 'the idle shortcut must not show a separator or report hint');
  assert.ok(!texts.some((text) => englishKeys.includes(text)), 'raw dictionary keys must not be rendered');
  assert.ok(texts.some((text) => text.includes('.ls-ticker-track')));
  button.props.onClick();
  assert.deepEqual(selected, ['live-subscriber']);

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

test('the bottom ticker rolls the active notification and restores its idle shortcut afterwards', () => {
  const { LiveSubscriberTicker } = loadTestables();
  const t = (key) => `t:${key}`;
  const clicks = [];
  const notification = {
    id: 'video:BVNEW', kind: 'video', text: '新视频｜测试主播：新发布的直播回放',
    createdAt: Date.UTC(2026, 11, 16, 9, 0, 0), expiresAt: Date.UTC(2026, 11, 16, 9, 0, 30),
  };
  const active = expandTree(LiveSubscriberTicker({ t, notification, onClick: () => clicks.push('active') }));
  const activeButton = findNodes(active, (node) => node.type === 'button')[0];
  assert.equal(activeButton.props.title, 't:notificationTitle');
  activeButton.props.onClick();
  assert.deepEqual(clicks, ['active']);
  const activeTrack = nodesByClass(active, 'ls-ticker-track');
  assert.equal(activeTrack.length, 1);
  assert.equal(textOf(activeTrack[0]), notification.text);
  assert.equal(activeTrack[0].props?.key, notification.id);
  assert.ok(textOf(active).includes('·'), 'the separator is shown only while a notification is active');
  const css = findNodes(active, (node) => node.type === 'style')[0].children[0];
  assert.ok(css.includes('.ls-ticker-track{') && css.includes('animation:ls-ticker-scroll 15s linear infinite'));
  assert.ok(css.includes('@keyframes ls-ticker-scroll'));

  const idle = expandTree(LiveSubscriberTicker({ t, notification: null, onClick: () => clicks.push('idle') }));
  const idleButton = findNodes(idle, (node) => node.type === 'button')[0];
  idleButton.props.onClick();
  assert.deepEqual(clicks, ['active', 'idle']);
  assert.equal(nodesByClass(idle, 'ls-ticker-track').length, 0);
  assert.equal(textOf(idleButton), 'Live Subscriber');
  assert.equal(idleButton.props.title, 't:badgeTitle');
});

test('the stateful bottom button polls notifications, dismisses on click and hides at expiry', async () => {
  const timers = new Map();
  let nextTimer = 1;
  const fakeSetTimeout = (fn, delay) => {
    const id = nextTimer++;
    timers.set(id, { fn, delay });
    return id;
  };
  const fakeClearTimeout = (id) => { timers.delete(id); };
  const definition = loadClientDefinition({ setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout });
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  assert.equal(typeof client.__test.LiveSubscriberBadge, 'function');
  const { LiveSubscriberBadge } = client.__test;
  const t = (key) => key;
  const notification = {
    id: 'video:BVNEW', kind: 'video', text: '新视频｜测试主播：新发布的直播回放',
    createdAt: Date.now(), expiresAt: Date.now() + 30_000,
  };
  let deliveries = 0;
  const rpcCalls = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload, signal) {
        rpcCalls.push({ channel, endpoint, payload, signal });
        if (endpoint === 'notifications.next') {
          deliveries += 1;
          return { ok: true, value: { enabled: true, notification: deliveries === 1 ? notification : null } };
        }
        if (endpoint === 'notifications.dismiss') {
          return { ok: true, value: { enabled: true, stopped: true, notification: null } };
        }
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const render = () => harness.render(LiveSubscriberBadge, { t, ctx });
  render();
  await flush();
  assert.equal(rpcCalls[0].endpoint, 'notifications.next');
  assert.equal(rpcCalls[0].channel, '/live-subscriber');
  const active = expandTree(render());
  assert.equal(nodesByClass(active, 'ls-ticker-track').length, 1);
  assert.equal(textOf(nodesByClass(active, 'ls-ticker-track')[0]), notification.text);
  assert.ok([...timers.values()].some(({ delay }) => delay > 2_000 && delay <= 30_000), 'a local expiry timer must be armed');
  assert.ok([...timers.values()].some(({ delay }) => delay === 2_000), 'the next lightweight poll must be scheduled');

  // Clicking the active ticker stops it immediately and asks the Host to dismiss it.
  const button = findNodes(active, (node) => node.type === 'button')[0];
  await button.props.onClick();
  const lastCall = rpcCalls.at(-1);
  assert.equal(lastCall.channel, '/live-subscriber');
  assert.equal(lastCall.endpoint, 'notifications.dismiss');
  assert.equal(lastCall.payload.id, notification.id);
  const idleAfterClick = expandTree(render());
  assert.equal(nodesByClass(idleAfterClick, 'ls-ticker-track').length, 0);
  assert.equal(textOf(findNodes(idleAfterClick, (node) => node.type === 'button')[0]), 'Live Subscriber');
  harness.unmount();

  // A second Harness starts with no notification; its first poll delivers one, then expiry clears it locally.
  deliveries = 0;
  rpcCalls.length = 0;
  timers.clear();
  const expiryHarness = interactiveReact();
  const expiryClient = definition.factory(() => expiryHarness.React);
  const ExpiringBadge = expiryClient.__test.LiveSubscriberBadge;
  expiryHarness.render(ExpiringBadge, { t, ctx });
  await flush();
  const expiring = expandTree(expiryHarness.render(ExpiringBadge, { t, ctx }));
  assert.equal(nodesByClass(expiring, 'ls-ticker-track').length, 1);
  const expiryTimer = [...timers.entries()].find(([, timer]) => timer.delay > 2_000 && timer.delay <= 30_000);
  assert.ok(expiryTimer, 'the badge should arm a timer for notification.expiresAt');
  timers.delete(expiryTimer[0]);
  expiryTimer[1].fn();
  const expired = expandTree(expiryHarness.render(ExpiringBadge, { t, ctx }));
  assert.equal(nodesByClass(expired, 'ls-ticker-track').length, 0);
  assert.equal(textOf(findNodes(expired, (node) => node.type === 'button')[0]), 'Live Subscriber');
  expiryHarness.unmount();
});

test('the unified subscription input searches Bilibili users and subscribes from a confirmed candidate', async () => {
  const definition = loadClientDefinition();
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  const { SubscriptionsTab } = client.__test;
  assert.equal(typeof SubscriptionsTab, 'function');
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const refreshed = [];
  const notifications = [];
  const result = {
    keyword: '露蒂丝', page: 1, pageSize: 10, total: 49, totalPages: 10,
    items: [
      { mid: 52522, uname: '露蒂丝', face: 'https://i0.hdslb.com/face/lu.jpg', fans: 340000, videos: 300, sign: '直播 & 聊天', officialDesc: '直播高能主播', subscribed: false },
      { mid: 777, uname: '露蒂丝二号', face: '', fans: 10, videos: 2, sign: '', officialDesc: '', subscribed: true },
    ],
  };
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'subscriptions.search') return { ok: true, value: result };
        if (endpoint === 'subscriptions.add') return { ok: true, value: { mid: payload.mid, name: '露蒂丝', filters: { mode: 'keywords', keywords: ['直播回放'], seasonId: null, includeDynamics: true } } };
        if (endpoint === 'sync') return { ok: true, value: { checked: 3, dynamicsChecked: 0, added: 1, dynamicsAdded: 0, results: [{ mid: payload.mid, ok: true, added: 1, replayCollections: [] }] } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = { hasCredential: true, account: { mid: 1, uname: '测试账号' }, subscriptions: [] };
  const props = { t, ctx, status, refresh: async () => { refreshed.push(true); }, notify: (type, text) => notifications.push({ type, text }), goAccount: () => {} };
  const render = () => expandTree(harness.render(SubscriptionsTab, props));
  const byId = (tree, id) => findNodes(tree, (node) => node.props?.id === id)[0];
  let tree = render();
  const input = byId(tree, 'ls-add-query');
  const submit = byId(tree, 'ls-add-submit');
  assert.ok(input && submit);
  assert.equal(byId(tree, 'ls-add-uid'), undefined, 'the separate UID input is gone');
  assert.equal(byId(tree, 'ls-add-username'), undefined, 'the separate username input is gone');
  assert.equal(byId(tree, 'ls-search-users'), undefined, 'the separate search button is gone');
  assert.equal(findNodes(tree, (node) => node.type === 'input' && String(node.props?.id ?? '').startsWith('ls-add-')).length, 1, 'only one subscription input remains');
  assert.ok(textOf(tree).includes('t:accountInputLabel'));
  assert.ok(textOf(tree).includes('t:accountInputHint'));
  assert.ok(textOf(submit).includes('t:addButton'), 'an empty input shows the add label until a keyword is typed');
  await submit.props.onClick();
  assert.equal(rpcCalls.length, 0, 'an empty keyword is rejected before calling the Host');
  assert.equal(notifications.at(-1).text, 't:subsInputRequired');

  input.props.onChange({ target: { value: '露蒂丝' } });
  tree = render();
  const searchSubmit = byId(tree, 'ls-add-submit');
  assert.ok(textOf(searchSubmit).includes('t:searchButton'), 'a non-numeric query shows the search label');
  searchSubmit.props.onClick();
  await flush();
  assert.deepEqual(JSON.parse(JSON.stringify(rpcCalls[0])), { channel: '/live-subscriber', endpoint: 'subscriptions.search', payload: { keyword: '露蒂丝', page: 1 } });
  tree = render();
  assert.equal(nodesByClass(tree, 'ls-search-result').length, 2);
  assert.equal(byId(tree, 'ls-search-add-52522')?.props?.id, 'ls-search-add-52522');
  assert.equal(byId(tree, 'ls-search-add-777'), undefined, 'an already subscribed candidate shows a label instead of an add button');
  assert.ok(textOf(tree).includes('t:searchResultsTitle'));
  assert.ok(textOf(tree).includes('UID 52522'));
  assert.ok(textOf(tree).includes('340000 t:searchFansLabel'));
  assert.ok(textOf(tree).includes('300 t:searchVideosLabel'));
  assert.ok(textOf(tree).includes('直播高能主播'));
  assert.ok(textOf(tree).includes('直播 & 聊天'));
  assert.ok(textOf(tree).includes('t:searchMoreHint'));
  assert.ok(textOf(tree).includes('t:searchSubscribed'));

  // Changing the single input invalidates the previous candidates immediately.
  byId(tree, 'ls-add-query').props.onChange({ target: { value: '露蒂' } });
  tree = render();
  assert.equal(nodesByClass(tree, 'ls-search-result').length, 0, 'stale search results disappear when the query changes');
  byId(tree, 'ls-add-query').props.onChange({ target: { value: '露蒂丝' } });
  tree = render();
  // Pressing Enter in the same input runs the same search action.
  byId(tree, 'ls-add-query').props.onKeyDown({ key: 'Enter', preventDefault() {} });
  await flush();
  tree = render();
  assert.deepEqual(rpcCalls.map((call) => call.endpoint), ['subscriptions.search', 'subscriptions.search']);
  assert.deepEqual(JSON.parse(JSON.stringify(rpcCalls[1].payload)), { keyword: '露蒂丝', page: 1 });
  assert.equal(nodesByClass(tree, 'ls-search-result').length, 2);

  const notificationsBeforeAdd = notifications.length;
  await byId(tree, 'ls-search-add-52522').props.onClick();
  assert.deepEqual(rpcCalls.map((call) => call.endpoint), ['subscriptions.search', 'subscriptions.search', 'subscriptions.add', 'sync']);
  assert.equal(rpcCalls[2].payload.mid, 52522);
  assert.equal(rpcCalls[2].payload.mode, 'keywords');
  assert.equal(rpcCalls[3].payload.mid, 52522);
  assert.equal(refreshed.length, 2);
  assert.ok(notifications.some((item) => item.type === 'ok' && item.text.includes('t:subscriptionAdded')));
  assert.ok(!notifications.slice(notificationsBeforeAdd).some((item) => item.type === 'error'));
  tree = render();
  assert.equal(nodesByClass(tree, 'ls-search-result').length, 0, 'candidates are cleared after a successful subscription');
  assert.equal(byId(tree, 'ls-add-query').props.value, '');
  harness.unmount();
});

test('the unified subscription input subscribes directly by numeric UID', async () => {
  const definition = loadClientDefinition();
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  const { SubscriptionsTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const refreshed = [];
  const notifications = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'subscriptions.add') return { ok: true, value: { mid: payload.mid, name: '测试 UP 主', filters: { mode: 'keywords', keywords: ['直播回放'], seasonId: null, includeDynamics: true } } };
        if (endpoint === 'sync') return { ok: true, value: { checked: 1, dynamicsChecked: 0, added: 0, dynamicsAdded: 0, results: [{ mid: payload.mid, ok: true, added: 0, replayCollections: [], warnings: ['投稿列表超过 5 页仍未到达基线，本次只检查了前 5 页（约 150 条），更早的新内容可能未收录'] }] } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = { hasCredential: true, account: { mid: 1, uname: '测试账号' }, subscriptions: [] };
  const props = { t, ctx, status, refresh: async () => { refreshed.push(true); }, notify: (type, text) => notifications.push({ type, text }), goAccount: () => {} };
  const render = () => expandTree(harness.render(SubscriptionsTab, props));
  const byId = (tree, id) => findNodes(tree, (node) => node.props?.id === id)[0];
  let tree = render();
  // A zero UID is rejected inside subscribe without calling the Host.
  byId(tree, 'ls-add-query').props.onChange({ target: { value: '0' } });
  tree = render();
  assert.ok(textOf(byId(tree, 'ls-add-submit')).includes('t:addButton'), 'a numeric query shows the add label');
  await byId(tree, 'ls-add-submit').props.onClick();
  assert.equal(rpcCalls.length, 0);
  assert.equal(notifications.at(-1).text, 't:invalidUid');
  const notificationsBeforeSubscribe = notifications.length;
  // A digit input is trimmed and subscribed directly, without a candidate search.
  byId(tree, 'ls-add-query').props.onChange({ target: { value: ' 52522 ' } });
  tree = render();
  byId(tree, 'ls-add-query').props.onKeyDown({ key: 'Enter', preventDefault() {} });
  await flush();
  await flush();
  assert.deepEqual(rpcCalls.map((call) => call.endpoint), ['subscriptions.add', 'sync']);
  assert.equal(rpcCalls[0].channel, '/live-subscriber');
  assert.deepEqual(JSON.parse(JSON.stringify(rpcCalls[0].payload)), { mid: 52522, mode: 'keywords', keywords: '直播回放, 录播, 直播录像, 直播实录, 字幕版, 全程回放', includeDynamics: true });
  assert.equal(rpcCalls[1].payload.mid, 52522);
  assert.equal(rpcCalls[1].payload.mode, 'new');
  assert.equal(refreshed.length, 2);
  assert.ok(notifications.some((item) => item.type === 'ok' && item.text.includes('t:subscriptionAdded')));
  assert.ok(notifications.some((item) => item.type === 'ok' && item.text.includes('投稿列表超过 5 页仍未到达基线')), 'sync warnings are shown in the UI notification, not only in tool output');
  assert.ok(!notifications.slice(notificationsBeforeSubscribe).some((item) => item.type === 'error'));
  tree = render();
  assert.equal(byId(tree, 'ls-add-query').props.value, '');
  assert.equal(byId(tree, 'ls-add-submit').props.disabled, false);
  harness.unmount();
});

test('authState classifies signed-in, expired and signed-out snapshots', () => {
  const { authState } = loadTestables();
  const account = { mid: 7, uname: '测试账号' };
  assert.deepEqual(plain(authState({ hasCredential: true, account })), {
    hasCredential: true, account, needsRelogin: false, signedIn: true,
  });
  const staleAccount = { ...account, needsRelogin: true };
  assert.deepEqual(plain(authState({ hasCredential: true, account: staleAccount })), {
    hasCredential: true, account: staleAccount, needsRelogin: true, signedIn: false,
  });
  assert.deepEqual(plain(authState({ hasCredential: false, account: null })), {
    hasCredential: false, account: null, needsRelogin: false, signedIn: false,
  });
  // A stored credential without an account row is treated as an expired sign-in.
  assert.deepEqual(plain(authState({ hasCredential: true, account: null })), {
    hasCredential: true, account: null, needsRelogin: true, signedIn: false,
  });
  assert.deepEqual(plain(authState({ hasCredential: false, account })), {
    hasCredential: false, account, needsRelogin: false, signedIn: false,
  });
  assert.deepEqual(plain(authState(null)), {
    hasCredential: false, account: null, needsRelogin: false, signedIn: false,
  });
});

test('the bottom ticker hints not-signed-in and expired states without hiding active notifications', () => {
  const { LiveSubscriberTicker } = loadTestables();
  const t = (key) => `t:${key}`;
  const clicks = [];
  const notification = {
    id: 'video:BVNEW', kind: 'video', text: '新视频｜测试主播：新发布的直播回放',
    createdAt: Date.UTC(2026, 11, 16, 9, 0, 0), expiresAt: Date.UTC(2026, 11, 16, 9, 0, 30),
  };
  const buttonOf = (tree) => findNodes(tree, (node) => node.type === 'button')[0];

  const signedOut = expandTree(LiveSubscriberTicker({
    t, notification: null, auth: { hasCredential: false, needsRelogin: false, signedIn: false }, onClick: () => clicks.push('signed-out'),
  }));
  const signedOutButton = buttonOf(signedOut);
  assert.equal(textOf(signedOutButton), 'Live Subscriber·t:badgeLoginNeeded');
  assert.equal(signedOutButton.props.title, 't:badgeLoginTitle');
  assert.equal(signedOutButton.props['data-auth-state'], 'signed-out');
  assert.equal(nodesByClass(signedOut, 'ls-ticker-auth').length, 1);
  assert.equal(nodesByClass(signedOut, 'ls-ticker-auth-expired').length, 0);
  assert.equal(nodesByClass(signedOut, 'ls-ticker-auth-dot').length, 1);
  signedOutButton.props.onClick();
  assert.deepEqual(clicks, ['signed-out']);

  const expired = expandTree(LiveSubscriberTicker({
    t, notification: null, auth: { hasCredential: true, needsRelogin: true, signedIn: false }, onClick: () => clicks.push('expired'),
  }));
  const expiredButton = buttonOf(expired);
  assert.equal(textOf(expiredButton), 'Live Subscriber·t:badgeLoginExpired');
  assert.equal(expiredButton.props.title, 't:badgeExpiredTitle');
  assert.equal(expiredButton.props['data-auth-state'], 'expired');
  assert.equal(nodesByClass(expired, 'ls-ticker-auth-expired').length, 1);
  assert.equal(nodesByClass(expired, 'ls-ticker-auth-dot').length, 1);

  const signedIn = expandTree(LiveSubscriberTicker({
    t, notification: null, auth: { hasCredential: true, needsRelogin: false, signedIn: true }, onClick: () => clicks.push('signed-in'),
  }));
  const signedInButton = buttonOf(signedIn);
  assert.equal(textOf(signedInButton), 'Live Subscriber');
  assert.equal(signedInButton.props.title, 't:badgeTitle');
  assert.equal(signedInButton.props['data-auth-state'], undefined);
  assert.equal(nodesByClass(signedIn, 'ls-ticker-auth').length, 0);
  assert.equal(nodesByClass(signedIn, 'ls-ticker-auth-dot').length, 0);

  // An active alert keeps priority; a sign-in hint never replaces or follows it.
  const active = expandTree(LiveSubscriberTicker({
    t, notification, auth: { hasCredential: false, needsRelogin: false, signedIn: false }, onClick: () => clicks.push('active'),
  }));
  const activeButton = buttonOf(active);
  assert.equal(activeButton.props.title, 't:notificationTitle');
  assert.equal(activeButton.props['data-auth-state'], undefined);
  assert.equal(nodesByClass(active, 'ls-ticker-auth').length, 0);
  assert.equal(nodesByClass(active, 'ls-ticker-track').length, 1);
  assert.ok(!textOf(activeButton).includes('badgeLoginNeeded'));
});

test('the dock badge polls the sign-in summary and clears its hint once signed in', async () => {
  const timers = new Map();
  let nextTimer = 1;
  const fakeSetTimeout = (fn, delay) => { const id = nextTimer++; timers.set(id, { fn, delay }); return id; };
  const fakeClearTimeout = (id) => { timers.delete(id); };
  const definition = loadClientDefinition({ setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout });
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  const { LiveSubscriberBadge } = client.__test;
  const t = (key) => `t:${key}`;
  const polls = [
    { enabled: true, notification: null, auth: { hasCredential: false, needsRelogin: false, signedIn: false } },
    { enabled: true, notification: null, auth: { hasCredential: true, needsRelogin: true, signedIn: false } },
    { enabled: true, notification: null, auth: { hasCredential: true, needsRelogin: false, signedIn: true } },
  ];
  let pollIndex = 0;
  const rpcCalls = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'notifications.next') return { ok: true, value: polls[Math.min(pollIndex++, polls.length - 1)] };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const render = () => expandTree(harness.render(LiveSubscriberBadge, { t, ctx }));
  const buttonOf = (tree) => findNodes(tree, (node) => node.type === 'button')[0];
  const takePollTimer = () => {
    const entry = [...timers.entries()].find(([, timer]) => timer.delay === 2000);
    assert.ok(entry, 'the next 2s poll must be scheduled');
    timers.delete(entry[0]);
    return entry[1];
  };

  harness.render(LiveSubscriberBadge, { t, ctx });
  await flush();
  assert.deepEqual(rpcCalls.map((call) => call.endpoint), ['notifications.next'], 'the badge still reuses one poll per cycle');
  let tree = render();
  let button = buttonOf(tree);
  assert.equal(textOf(button), 'Live Subscriber·t:badgeLoginNeeded');
  assert.equal(button.props['data-auth-state'], 'signed-out');
  assert.equal(button.props.title, 't:badgeLoginTitle');
  assert.equal(nodesByClass(tree, 'ls-ticker-auth-dot').length, 1);

  await takePollTimer().fn();
  await flush();
  tree = render();
  button = buttonOf(tree);
  assert.equal(textOf(button), 'Live Subscriber·t:badgeLoginExpired');
  assert.equal(button.props['data-auth-state'], 'expired');
  assert.equal(button.props.title, 't:badgeExpiredTitle');
  assert.equal(nodesByClass(tree, 'ls-ticker-auth-expired').length, 1);

  await takePollTimer().fn();
  await flush();
  tree = render();
  button = buttonOf(tree);
  assert.equal(textOf(button), 'Live Subscriber');
  assert.equal(button.props['data-auth-state'], undefined);
  assert.equal(button.props.title, 't:badgeTitle');
  assert.equal(nodesByClass(tree, 'ls-ticker-auth').length, 0);
  assert.equal(rpcCalls.filter((call) => call.endpoint === 'notifications.next').length, 3, 'no extra requests are issued for auth hints');
  const tickerCss = findNodes(tree, (node) => node.type === 'style')[0].children[0];
  assert.ok(tickerCss.includes('.ls-ticker-window{'), 'the badge keeps its own ticker styles');
  assert.ok(tickerCss.includes('.ls-ticker-auth{') && tickerCss.includes('.ls-ticker-auth-dot{'), 'the dock badge auth hint is styled even before the main panel ever mounts');
  harness.unmount();
});

test('entering the Account tab signed out starts the QR login automatically and shows the code', async () => {
  const timers = new Map();
  let nextTimer = 1;
  const fakeSetTimeout = (fn, delay) => { const id = nextTimer++; timers.set(id, { fn, delay }); return id; };
  const fakeClearTimeout = (id) => { timers.delete(id); };
  const definition = loadClientDefinition({ setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout });
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  const { AccountTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'login.start') return { ok: true, value: { qrcodeKey: 'qr-key', url: 'https://example.test/qr', image: 'data:image/png;base64,AAAA' } };
        if (endpoint === 'login.poll') return { ok: true, value: { status: 'waiting', message: 't:qrWaiting' } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = {
    hasCredential: false, account: null, subscriptions: [], reports: [],
    notifications: { enabled: true, pending: 0 }, defaultModel: { provider: 'deepseek', model: 'deepseek-chat' },
    yesterday: '2026-12-17', today: '2026-12-18',
  };
  const props = { t, ctx, status, refresh: async () => {}, notify: () => {} };
  const render = () => expandTree(harness.render(AccountTab, props));
  const startCalls = () => rpcCalls.filter((call) => call.endpoint === 'login.start');
  render();
  let tree = render();
  // While the automatically requested code is loading, the page shows an explicit busy state.
  const pending = nodesByClass(tree, 'ls-qr-pending');
  assert.equal(pending.length, 1);
  assert.equal(textOf(pending[0]), 't:gettingQr');
  assert.equal(nodesByClass(tree, 'ls-qr-img').length, 0);
  assert.equal(nodeById(tree, 'ls-account-qr-button').props.disabled, true);
  await flush();
  tree = render();

  assert.equal(startCalls().length, 1, 'mounting the signed-out Account tab must call login.start once');
  assert.equal(startCalls()[0].channel, '/live-subscriber');
  assert.deepEqual(plain(startCalls()[0].payload), {});
  const hero = nodesByClass(tree, 'ls-auth-hero-account')[0];
  assert.ok(hero, 'the signed-out Account tab leads with a prominent sign-in panel');
  assert.equal(hero.props['data-auth-state'], 'signed-out');
  assert.ok(textOf(hero).includes('t:authGateTitle'));
  assert.ok(textOf(hero).includes('t:notLoggedInHint'));
  assert.equal(nodesByClass(tree, 'ls-auth-hero-expired').length, 0);
  assert.equal(nodesByClass(tree, 'ls-qr-pending').length, 0);
  const qr = nodesByClass(tree, 'ls-qr-img')[0];
  assert.ok(qr, 'the QR image must be rendered without a second click');
  assert.equal(qr.props.src, 'data:image/png;base64,AAAA');
  assert.equal(qr.props.alt, 't:qrAlt');
  assert.equal(textOf(nodesByClass(tree, 'ls-qr-status')[0]), 't:qrWaiting');
  let qrButton = nodeById(tree, 'ls-account-qr-button');
  assert.equal(qrButton.props.disabled, false);
  assert.equal(textOf(qrButton), 't:refreshQr');
  assert.ok(qrButton.props.className.includes('ls-btn-primary'));

  // Plain re-renders and poll ticks must not open additional QR sessions.
  tree = render();
  tree = render();
  assert.equal(startCalls().length, 1);
  const pollTimer = [...timers.entries()].find(([, timer]) => timer.delay === 1800);
  assert.ok(pollTimer, 'the automatically fetched QR must be polled');
  timers.delete(pollTimer[0]);
  await pollTimer[1].fn();
  await flush();
  tree = render();
  assert.equal(startCalls().length, 1, 'a waiting poll does not restart the QR flow');
  assert.equal(textOf(nodesByClass(tree, 'ls-qr-status')[0]), 't:qrWaiting');

  // The explicit refresh button still starts a new session.
  qrButton = nodeById(tree, 'ls-account-qr-button');
  await qrButton.props.onClick();
  await flush();
  assert.equal(startCalls().length, 2);
  tree = render();
  assert.equal(nodesByClass(tree, 'ls-qr-img').length, 1);
  harness.unmount();
});

test('an expired account session shows the re-scan banner and starts a fresh QR automatically', async () => {
  const timers = new Map();
  let nextTimer = 1;
  const fakeSetTimeout = (fn, delay) => { const id = nextTimer++; timers.set(id, { fn, delay }); return id; };
  const fakeClearTimeout = (id) => { timers.delete(id); };
  const definition = loadClientDefinition({ setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout });
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  const { AccountTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'login.start') return { ok: true, value: { qrcodeKey: 'fresh-qr', url: 'https://example.test/qr', image: 'data:image/png;base64,FRESH' } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = {
    hasCredential: true, account: { mid: 7, uname: '过期账号', needsRelogin: true }, subscriptions: [], reports: [],
    notifications: { enabled: true, pending: 0 }, defaultModel: null, yesterday: '2026-12-17', today: '2026-12-18',
  };
  const props = { t, ctx, status, refresh: async () => {}, notify: () => {} };
  const render = () => expandTree(harness.render(AccountTab, props));
  render();
  await flush();
  const tree = render();

  const hero = nodesByClass(tree, 'ls-auth-hero-account')[0];
  assert.ok(hero);
  assert.equal(hero.props['data-auth-state'], 'expired');
  assert.equal(nodesByClass(tree, 'ls-auth-hero-expired').length, 1);
  assert.ok(textOf(hero).includes('t:authGateExpiredTitle'));
  assert.ok(textOf(hero).includes('t:loginExpiredAutoHint'));
  const row = nodesByClass(hero, 'ls-account-row')[0];
  assert.ok(row, 'the expired account identity stays visible so the user knows which account to re-scan');
  assert.ok(textOf(row).includes('过期账号'));
  assert.ok(textOf(row).includes('t:loginInvalid'));
  assert.equal(rpcCalls.filter((call) => call.endpoint === 'login.start').length, 1);
  assert.equal(nodesByClass(tree, 'ls-qr-img')[0].props.src, 'data:image/png;base64,FRESH');
  assert.equal(textOf(nodesByClass(tree, 'ls-qr-status')[0]), 't:qrWaiting');
  harness.unmount();
});

test('the automatically fetched QR is polled and a confirmed scan refreshes the account', async () => {
  const timers = new Map();
  let nextTimer = 1;
  const fakeSetTimeout = (fn, delay) => { const id = nextTimer++; timers.set(id, { fn, delay }); return id; };
  const fakeClearTimeout = (id) => { timers.delete(id); };
  const definition = loadClientDefinition({ setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout });
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  const { AccountTab } = client.__test;
  const t = (key) => `t:${key}`;
  const account = { mid: 7, uname: '测试账号', face: '', needsRelogin: false };
  const signedOutStatus = {
    hasCredential: false, account: null, subscriptions: [], reports: [],
    notifications: { enabled: true, pending: 0 }, defaultModel: { provider: 'deepseek', model: 'deepseek-chat' },
    yesterday: '2026-12-17', today: '2026-12-18',
  };
  const signedInStatus = { ...signedOutStatus, hasCredential: true, account };
  const rpcCalls = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'login.start') return { ok: true, value: { qrcodeKey: 'qr-key', url: 'https://example.test/qr', image: 'data:image/png;base64,AAAA' } };
        if (endpoint === 'login.poll') return { ok: true, value: { status: 'confirmed', message: 't:loginSuccess', account } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const refreshed = [];
  const notifications = [];
  const refresh = async (options) => { refreshed.push(options ?? {}); };
  const notify = (type, text) => { notifications.push({ type, text }); };
  const render = (status) => expandTree(harness.render(AccountTab, { t, ctx, status, refresh, notify }));

  render(signedOutStatus);
  await flush();
  let tree = render(signedOutStatus);
  assert.equal(nodeById(tree, 'ls-account-qr-button').props.disabled, false);
  const pollTimer = [...timers.entries()].find(([, timer]) => timer.delay === 1800);
  assert.ok(pollTimer);
  timers.delete(pollTimer[0]);
  await pollTimer[1].fn();
  await flush();

  assert.deepEqual(rpcCalls.map((call) => call.endpoint), ['login.start', 'login.poll']);
  assert.deepEqual(plain(rpcCalls[1].payload), { qrcodeKey: 'qr-key' });
  assert.deepEqual(plain(refreshed), [{ silent: true }], 'a confirmed scan refreshes the shared status');
  assert.ok(notifications.some((item) => item.type === 'ok' && item.text === 't:loginSuccess'));

  tree = render(signedInStatus);
  assert.equal(nodesByClass(tree, 'ls-auth-hero-account').length, 0);
  assert.equal(nodesByClass(tree, 'ls-qr-img').length, 0);
  const successBanner = nodesByClass(tree, 'ls-banner-ok')[0];
  assert.ok(successBanner);
  assert.ok(textOf(successBanner).includes('t:loginSuccess'));
  assert.ok(textOf(tree).includes('测试账号'));
  assert.ok(textOf(tree).includes('t:accountTitle'));
  assert.ok(textOf(tree).includes('t:loggedIn'));
  assert.equal(rpcCalls.filter((call) => call.endpoint === 'login.start').length, 1, 'a signed-in account tab does not auto-fetch a QR');
  harness.unmount();
});

test('an expired QR code is replaced automatically, and a failed refresh stays visible and retryable', async () => {
  const timers = new Map();
  let nextTimer = 1;
  const fakeSetTimeout = (fn, delay) => { const id = nextTimer++; timers.set(id, { fn, delay }); return id; };
  const fakeClearTimeout = (id) => { timers.delete(id); };
  const definition = loadClientDefinition({ setTimeout: fakeSetTimeout, clearTimeout: fakeClearTimeout });
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  const { AccountTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  let starts = 0;
  let failNextStart = false;
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'login.start') {
          starts += 1;
          if (failNextStart) return { ok: false, error: { code: 'NETWORK', message: 't:startFailed' } };
          return { ok: true, value: { qrcodeKey: `qr-${starts}`, url: 'https://example.test/qr', image: `data:image/png;base64,QR${starts}` } };
        }
        if (endpoint === 'login.poll') return { ok: true, value: { status: 'expired', message: '二维码已过期，请刷新' } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = {
    hasCredential: false, account: null, subscriptions: [], reports: [],
    notifications: { enabled: true, pending: 0 }, defaultModel: { provider: 'deepseek', model: 'deepseek-chat' },
    yesterday: '2026-12-17', today: '2026-12-18',
  };
  const notifications = [];
  const props = { t, ctx, status, refresh: async () => {}, notify: (type, text) => notifications.push({ type, text }) };
  const render = () => expandTree(harness.render(AccountTab, props));
  const takePollTimer = () => {
    const entry = [...timers.entries()].find(([, timer]) => timer.delay === 1800);
    assert.ok(entry, 'the refreshed QR must also be polled');
    timers.delete(entry[0]);
    return entry[1];
  };

  render();
  await flush();
  let tree = render();
  assert.equal(nodesByClass(tree, 'ls-qr-img')[0].props.src, 'data:image/png;base64,QR1');
  assert.equal(starts, 1);
  await takePollTimer().fn();
  await flush();
  tree = render();
  assert.equal(starts, 2, 'an expired QR triggers login.start again without user action');
  assert.equal(nodesByClass(tree, 'ls-qr-img')[0].props.src, 'data:image/png;base64,QR2');
  assert.ok(!textOf(tree).includes('t:startFailed'));

  // If the automatic refresh fails, the failure is visible and the manual button still works.
  failNextStart = true;
  const stalePoll = takePollTimer();
  await stalePoll.fn();
  await flush();
  tree = render();
  assert.equal(starts, 3);
  assert.ok(notifications.some((item) => item.type === 'error' && item.text === 't:startFailed'), 'the failed automatic refresh must be reported');
  assert.ok(textOf(tree).includes('t:startFailed'), 'the failure stays visible in the Account tab');
  const qrButton = nodeById(tree, 'ls-account-qr-button');
  assert.equal(qrButton.props.disabled, false);
  failNextStart = false;
  await qrButton.props.onClick();
  await flush();
  tree = render();
  assert.equal(starts, 4);
  assert.equal(nodesByClass(tree, 'ls-qr-img')[0].props.src, 'data:image/png;base64,QR4');
  harness.unmount();
});

test('subscriptions stay readable but adding and syncing are gated while signed out', async () => {
  const harness = interactiveReact();
  const client = loadClientDefinition().factory(() => harness.React);
  const { SubscriptionsTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const refreshed = [];
  const notifications = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) { rpcCalls.push({ channel, endpoint, payload }); throw new Error('protected RPC must not be called while signed out'); } } };
    },
  };
  const status = {
    hasCredential: false, account: null,
    subscriptions: [{ mid: 42, name: '旧订阅', face: '', filters: { mode: 'all', keywords: [], includeDynamics: true }, lastSyncAt: null }],
  };
  const props = {
    t, ctx, status,
    refresh: async (options) => { refreshed.push(options ?? {}); },
    notify: (type, text) => { notifications.push({ type, text }); },
    goAccount: () => {},
  };
  const render = () => expandTree(harness.render(SubscriptionsTab, props));
  const buttonByText = (tree, text) => findNodes(tree, (node) => node.type === 'button' && textOf(node) === text)[0];
  let tree = render();

  const hint = nodesByClass(tree, 'ls-auth-inline-hint')[0];
  assert.ok(hint);
  assert.equal(textOf(hint), 't:subsLoginNeeded');
  assert.ok(textOf(tree).includes('旧订阅'), 'existing subscriptions remain visible while signed out');
  const input = nodeById(tree, 'ls-add-query');
  const submit = nodeById(tree, 'ls-add-submit');
  assert.equal(input.props.disabled, true);
  assert.equal(input.props.title, 't:subsLoginNeeded');
  assert.equal(submit.props.disabled, true);
  assert.equal(submit.props.title, 't:subsLoginNeeded');

  const sync = buttonByText(tree, 't:syncNow');
  const backfill = buttonByText(tree, 't:backfillBtn');
  assert.ok(sync && backfill);
  assert.equal(sync.props.disabled, true);
  assert.equal(sync.props.title, 't:subsLoginNeeded');
  assert.equal(backfill.props.disabled, true);
  assert.equal(backfill.props.title, 't:subsLoginNeeded');
  assert.equal(buttonByText(tree, 't:editFilters').props.disabled, false);
  assert.equal(buttonByText(tree, 't:remove').props.disabled, false);

  // Handlers enforce the same gate even if a disabled control is activated directly.
  input.props.onChange({ target: { value: '52522' } });
  tree = render();
  assert.ok(textOf(nodeById(tree, 'ls-add-submit')).includes('t:addButton'));
  await nodeById(tree, 'ls-add-submit').props.onClick();
  assert.equal(rpcCalls.length, 0, 'a numeric UID must not reach subscriptions.add / sync while signed out');
  assert.deepEqual(notifications.at(-1), { type: 'info', text: 't:subsLoginNeeded' });

  nodeById(tree, 'ls-add-query').props.onChange({ target: { value: '露蒂丝' } });
  tree = render();
  assert.ok(textOf(nodeById(tree, 'ls-add-submit')).includes('t:searchButton'));
  nodeById(tree, 'ls-add-query').props.onKeyDown({ key: 'Enter', preventDefault() {} });
  await flush();
  assert.equal(rpcCalls.length, 0, 'a username query must not reach subscriptions.search while signed out');
  assert.equal(notifications.at(-1).type, 'info');
  assert.equal(notifications.at(-1).text, 't:subsLoginNeeded');

  tree = render();
  await buttonByText(tree, 't:syncNow').props.onClick();
  await buttonByText(render(), 't:backfillBtn').props.onClick();
  await flush();
  assert.equal(rpcCalls.length, 0, 'sync and backfill must be blocked while signed out');
  assert.deepEqual(notifications.slice(-2), [
    { type: 'info', text: 't:subsLoginNeeded' },
    { type: 'info', text: 't:subsLoginNeeded' },
  ]);
  assert.equal(refreshed.length, 0);
  harness.unmount();
});

test('a protected subscription action that returns AUTH_REQUIRED refreshes the shared status', async () => {
  const harness = interactiveReact();
  const client = loadClientDefinition().factory(() => harness.React);
  const { SubscriptionsTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const refreshed = [];
  const notifications = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'subscriptions.add' || endpoint === 'sync') return { ok: false, error: { code: 'AUTH_REQUIRED', message: 't:authExpiredServer' } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = {
    hasCredential: true, account: { mid: 1, uname: '测试账号' },
    subscriptions: [{ mid: 42, name: '旧订阅', face: '', filters: { mode: 'all', keywords: [], includeDynamics: true }, lastSyncAt: null }],
  };
  const props = {
    t, ctx, status,
    refresh: async (options) => { refreshed.push(options ?? {}); },
    notify: (type, text) => { notifications.push({ type, text }); },
  };
  const render = () => expandTree(harness.render(SubscriptionsTab, props));
  const buttonByText = (tree, text) => findNodes(tree, (node) => node.type === 'button' && textOf(node) === text)[0];
  let tree = render();
  assert.equal(nodesByClass(tree, 'ls-auth-inline-hint').length, 0, 'signed-in users see no sign-in hint');
  const input = nodeById(tree, 'ls-add-query');
  assert.equal(input.props.disabled, false);
  assert.equal(input.props.title, undefined);
  input.props.onChange({ target: { value: '52522' } });
  tree = render();
  await nodeById(tree, 'ls-add-submit').props.onClick();
  await flush();
  assert.deepEqual(rpcCalls.map((call) => call.endpoint), ['subscriptions.add']);
  assert.deepEqual(plain(refreshed), [{ silent: true }]);
  assert.deepEqual(notifications.at(-1), { type: 'error', text: 't:authExpiredServer' });
  assert.equal(nodesByClass(render(), 'ls-auth-inline-hint').length, 0, 'the component does not claim expiry before the refreshed status arrives');

  const sync = buttonByText(render(), 't:syncNow');
  assert.equal(sync.props.disabled, false);
  await sync.props.onClick();
  await flush();
  assert.deepEqual(rpcCalls.map((call) => call.endpoint), ['subscriptions.add', 'sync']);
  assert.deepEqual(plain(rpcCalls[1].payload), { mid: 42, mode: 'new' });
  assert.deepEqual(plain(refreshed), [{ silent: true }, { silent: true }]);
  assert.deepEqual(notifications.at(-1), { type: 'error', text: 't:syncFailed: t:authExpiredServer' });
  harness.unmount();
});

test('reports stay viewable while signed out but generating and aggregating are gated', async () => {
  const harness = interactiveReact();
  const client = loadClientDefinition().factory(() => harness.React);
  const { ReportsTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const notifications = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'report.get') return { ok: true, value: { report: null } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = {
    hasCredential: false, account: null, subscriptions: [],
    reports: [{ date: '2026-12-16', generatedAt: 1, newVideos: 1, newDynamics: 0, streamers: 1, ok: 1 }],
    defaultModel: { provider: 'deepseek', model: 'deepseek-chat' }, yesterday: '2026-12-17', today: '2026-12-18',
  };
  const props = { t, ctx, status, refresh: async () => {}, notify: (type, text) => notifications.push({ type, text }) };
  const render = () => expandTree(harness.render(ReportsTab, props));
  const buttonByText = (tree, text) => findNodes(tree, (node) => node.type === 'button' && textOf(node) === text)[0];
  render();
  await flush();
  let tree = render();
  await flush();
  tree = render();

  const hint = nodesByClass(tree, 'ls-auth-inline-hint')[0];
  assert.ok(hint);
  assert.equal(textOf(hint), 't:reportLoginNeeded');
  const dateInput = nodeById(tree, 'ls-report-date');
  assert.equal(dateInput.props.value, '2026-12-17');
  assert.equal(dateInput.props.disabled, undefined, 'the report date selector remains usable');
  const view = buttonByText(tree, 't:viewReport');
  assert.equal(view.props.disabled, false);
  const generate = buttonByText(tree, 't:generateReport');
  const aggregate = buttonByText(tree, 't:aggregateButton');
  assert.equal(generate.props.disabled, true);
  assert.equal(generate.props.title, 't:reportLoginNeeded');
  assert.equal(aggregate.props.disabled, true);
  assert.equal(aggregate.props.title, 't:reportLoginNeeded');
  assert.equal(nodeById(tree, 'ls-report-date').props.readOnly, undefined);

  // Existing report history stays browsable without signing in.
  const historyChip = buttonByText(tree, '2026-12-16');
  assert.ok(historyChip, 'previously generated reports remain listed for review');
  historyChip.props.onClick();
  await flush();
  tree = render();
  assert.equal(nodeById(tree, 'ls-report-date').props.value, '2026-12-16');
  assert.ok(rpcCalls.some((call) => call.endpoint === 'report.get' && call.payload.date === '2026-12-16'));
  assert.equal(rpcCalls.filter((call) => ['report.generate', 'report.aggregate', 'report.export'].includes(call.endpoint)).length, 0);

  // Calling the handlers directly still cannot reach protected endpoints.
  await buttonByText(tree, 't:generateReport').props.onClick();
  await flush();
  tree = render();
  assert.equal(rpcCalls.filter((call) => call.endpoint === 'report.generate').length, 0);
  assert.deepEqual(notifications.at(-1), { type: 'info', text: 't:reportLoginNeeded' });
  assert.equal(textOf(nodesByClass(tree, 'ls-banner-error')[0]), 't:reportLoginNeeded');
  await buttonByText(tree, 't:aggregateButton').props.onClick();
  await flush();
  tree = render();
  assert.equal(rpcCalls.filter((call) => call.endpoint === 'report.aggregate').length, 0);
  assert.equal(notifications.at(-1).type, 'info');
  assert.equal(textOf(nodesByClass(tree, 'ls-banner-error')[0]), 't:reportLoginNeeded');
  harness.unmount();
});

test('report generation and aggregation that return AUTH_REQUIRED refresh the shared status', async () => {
  const harness = interactiveReact();
  const client = loadClientDefinition().factory(() => harness.React);
  const { ReportsTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const refreshed = [];
  const notifications = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'report.get') return { ok: true, value: { report: null } };
        if (endpoint === 'report.generate' || endpoint === 'report.aggregate') return { ok: false, error: { code: 'AUTH_REQUIRED', message: 't:authExpiredServer' } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = {
    hasCredential: true, account: { mid: 1, uname: '测试账号' }, subscriptions: [], reports: [],
    defaultModel: { provider: 'deepseek', model: 'deepseek-chat' }, yesterday: '2026-12-17', today: '2026-12-18',
  };
  const props = {
    t, ctx, status,
    refresh: async (options) => { refreshed.push(options ?? {}); },
    notify: (type, text) => notifications.push({ type, text }),
  };
  const render = () => expandTree(harness.render(ReportsTab, props));
  const buttonByText = (tree, text) => findNodes(tree, (node) => node.type === 'button' && textOf(node) === text)[0];
  render();
  await flush();
  let tree = render();
  await flush();
  tree = render();
  assert.equal(nodesByClass(tree, 'ls-auth-inline-hint').length, 0, 'signed-in users see no sign-in hint');
  const generate = buttonByText(tree, 't:generateReport');
  const aggregate = buttonByText(tree, 't:aggregateButton');
  assert.equal(generate.props.disabled, false);
  assert.equal(aggregate.props.disabled, false);
  assert.equal(generate.props.title, undefined);
  assert.equal(aggregate.props.title, undefined);

  await generate.props.onClick();
  await flush();
  tree = render();
  const protectedCalls = () => rpcCalls.filter((call) => ['report.generate', 'report.aggregate', 'report.export'].includes(call.endpoint)).map((call) => call.endpoint);
  assert.deepEqual(protectedCalls(), ['report.generate']);
  assert.deepEqual(plain(rpcCalls.find((call) => call.endpoint === 'report.generate').payload), { date: '2026-12-17' });
  assert.deepEqual(plain(refreshed), [{ silent: true }]);
  assert.deepEqual(notifications.at(-1), { type: 'error', text: 't:authExpiredServer' });
  assert.equal(textOf(nodesByClass(tree, 'ls-banner-error')[0]), 't:authExpiredServer');
  assert.equal(buttonByText(tree, 't:generateReport').props.disabled, false, 'the button is usable again after the failure');

  await buttonByText(tree, 't:aggregateButton').props.onClick();
  await flush();
  tree = render();
  assert.deepEqual(protectedCalls(), ['report.generate', 'report.aggregate']);
  assert.deepEqual(plain(rpcCalls.find((call) => call.endpoint === 'report.aggregate').payload), { period: 'week', date: '2026-12-17' });
  assert.deepEqual(plain(refreshed), [{ silent: true }, { silent: true }]);
  assert.deepEqual(notifications.at(-1), { type: 'error', text: 't:authExpiredServer' });
  assert.equal(textOf(nodesByClass(tree, 'ls-banner-error')[0]), 't:authExpiredServer');
  harness.unmount();
});

test('generate report button shows a spinner and busy state while a report is being generated', async () => {
  const harness = interactiveReact();
  const client = loadClientDefinition().factory(() => harness.React);
  const { ReportsTab } = client.__test;
  const t = (key) => `t:${key}`;
  let finishGenerate;
  let generateStarted = false;
  const rpcCalls = [];
  const notifications = [];
  const refreshed = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'report.get') return { ok: true, value: { report: null } };
        if (endpoint === 'report.generate') {
          generateStarted = true;
          return new Promise((resolve) => { finishGenerate = () => resolve({ ok: true, value: { report: null } }); });
        }
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const status = {
    hasCredential: true, account: { mid: 1, uname: '测试账号' }, subscriptions: [], reports: [],
    defaultModel: { provider: 'deepseek', model: 'deepseek-chat' }, yesterday: '2026-12-17', today: '2026-12-18',
  };
  const props = {
    t, ctx, status,
    refresh: async (options) => { refreshed.push(options ?? {}); },
    notify: (type, text) => notifications.push({ type, text }),
  };
  const render = () => expandTree(harness.render(ReportsTab, props));
  const buttonByText = (tree, text) => findNodes(tree, (node) => node.type === 'button' && textOf(node) === text)[0];
  render();
  await flush();
  let tree = render();
  await flush();
  tree = render();
  assert.equal(nodesByClass(tree, 'ls-btn-spinner').length, 0);
  const idle = buttonByText(tree, 't:generateReport');
  assert.equal(idle.props.disabled, false);
  assert.equal(idle.props['aria-busy'], undefined);

  const pending = idle.props.onClick();
  await flush();
  assert.equal(generateStarted, true);
  assert.ok(finishGenerate);
  tree = render();
  const busy = buttonByText(tree, 't:generating');
  assert.ok(busy, 'the generate button switches to its loading label');
  assert.equal(busy.props.disabled, true);
  assert.equal(busy.props['aria-busy'], 'true');
  const spinner = nodesByClass(tree, 'ls-btn-spinner');
  assert.equal(spinner.length, 1);
  assert.equal(spinner[0].props['aria-hidden'], 'true');
  assert.ok(nodesByClass(busy, 'ls-btn-spinner').length === 1, 'the spinner lives inside the generate button');
  assert.ok(textOf(tree).includes('t:generatingHint'));
  assert.equal(buttonByText(tree, 't:viewReport').props.disabled, true, 'other report actions stay disabled while generating');
  assert.ok(rpcCalls.some((call) => call.endpoint === 'report.generate' && call.payload.date === '2026-12-17'));

  finishGenerate();
  await pending;
  await flush();
  tree = render();
  assert.equal(nodesByClass(tree, 'ls-btn-spinner').length, 0);
  const done = buttonByText(tree, 't:generateReport');
  assert.equal(done.props.disabled, false);
  assert.equal(done.props['aria-busy'], undefined);
  assert.ok(!textOf(tree).includes('t:generatingHint'));
  assert.ok(notifications.some((entry) => entry.type === 'info' && entry.text === 't:emptyDay'));
  assert.deepEqual(plain(refreshed), [{ silent: true }]);
  assert.match(source, /\.ls-btn-spinner\{[^}]*animation:ls-btn-spin \.7s linear infinite;/);
  assert.match(source, /@keyframes ls-btn-spin\{to\{transform:rotate\(360deg\);\}\}/);
  assert.match(source, /@media \(prefers-reduced-motion:reduce\)\{\.ls-btn-spinner\{animation:none;\}\}/);
  harness.unmount();
});

test('the page leads with a sign-in hero on reports and subscriptions, and its CTA opens the Account tab', async () => {
  const harness = interactiveReact();
  const client = loadClientDefinition().factory(() => harness.React);
  const { LivePage, ReportsTab, SubscriptionsTab, AccountTab } = client.__test;
  const t = (key) => `t:${key}`;
  const rpcCalls = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { async call(channel, endpoint, payload) {
        rpcCalls.push({ channel, endpoint, payload });
        if (endpoint === 'status') return { ok: true, value: {
          hasCredential: false, account: null, subscriptions: [], reports: [],
          notifications: { enabled: true, pending: 0 }, defaultModel: { provider: 'deepseek', model: 'deepseek-chat' },
          yesterday: '2026-12-17', today: '2026-12-18',
        } };
        throw new Error(`unexpected endpoint ${endpoint}`);
      } } };
    },
  };
  const render = () => harness.render(LivePage, { t, ctx });
  harness.render(LivePage, { t, ctx });
  await flush();
  let tree = render();
  await flush();
  tree = render();

  const css = findNodes(tree, (node) => node.type === 'style')[0].children[0];
  assert.ok(css.includes('.ls-auth-hero{') && css.includes('.ls-auth-hero-cta{') && css.includes('.ls-auth-hero-expired{'));
  assert.ok(css.includes('.ls-ticker-auth{') && css.includes('.ls-ticker-auth-dot{'), 'the dock hint is styled by the main panel stylesheet');
  const chip = findNodes(tree, (node) => node.type === 'span' && String(node.props?.className ?? '').includes('ls-chip'))[0];
  assert.ok(chip.props.className.includes('ls-chip-auth-signed-out'));
  assert.equal(textOf(chip), 't:notLoggedInChip');
  const tabButtons = findNodes(tree, (node) => node.type === 'button' && node.props?.role === 'tab');
  assert.equal(tabButtons.length, 3);
  assert.equal(tabButtons[0].props['aria-selected'], true, 'reports stays the default tab');
  assert.equal(findNodes(tree, (node) => node.type === ReportsTab).length, 1);
  assert.equal(findNodes(tree, (node) => node.type === AccountTab).length, 0);

  let banners = findNodes(tree, (node) => typeof node.props?.onLogin === 'function');
  assert.equal(banners.length, 1, 'the default reports tab leads with the sign-in hero');
  const banner = banners[0];
  assert.equal(banner.type.name, 'AuthGateBanner');
  assert.deepEqual(plain(banner.props.auth), { hasCredential: false, account: null, needsRelogin: false, signedIn: false });
  const expanded = expandTree(banner);
  const hero = nodesByClass(expanded, 'ls-auth-hero')[0];
  assert.ok(hero);
  assert.equal(hero.props['data-auth-state'], 'signed-out');
  assert.equal(hero.props['aria-label'], 't:authGateTitle');
  assert.ok(textOf(hero).includes('t:authGateTitle'));
  assert.ok(textOf(hero).includes('t:authGateBody'));
  const cta = nodeById(expanded, 'ls-auth-hero-cta');
  assert.ok(cta, 'the hero carries a single prominent primary CTA');
  assert.ok(cta.props.className.includes('ls-btn-primary'));
  assert.equal(textOf(cta), 't:authGateCta');
  assert.equal(nodesByClass(expanded, 'ls-banner').length, 0, 'the primary guidance is not a small banner');
  assert.ok(rpcCalls.every((call) => call.endpoint === 'status'), 'the initial page load must not request a login QR');
  assert.equal(rpcCalls.filter((call) => call.endpoint === 'login.start').length, 0);

  // Clicking the hero CTA opens the Account tab where the QR flow starts automatically.
  cta.props.onClick();
  tree = render();
  assert.equal(findNodes(tree, (node) => node.type === AccountTab).length, 1);
  assert.equal(findNodes(tree, (node) => node.type === ReportsTab).length, 0);
  assert.equal(findNodes(tree, (node) => typeof node.props?.onLogin === 'function').length, 0, 'the hero is not duplicated inside the account tab');
  let tabs = findNodes(tree, (node) => node.type === 'button' && node.props?.role === 'tab');
  assert.equal(tabs.find((tab) => textOf(tab) === 't:tabAccount').props['aria-selected'], true);
  await flush();
  assert.equal(rpcCalls.filter((call) => call.endpoint === 'login.start').length, 0, 'the page shell does not start login by itself; the mounted Account tab does');

  // The subscriptions tab shows the same hero and its CTA also lands on the Account tab.
  findNodes(tree, (node) => node.type === 'button' && node.props?.role === 'tab' && textOf(node) === 't:tabSubscriptions')[0].props.onClick();
  tree = render();
  assert.equal(findNodes(tree, (node) => node.type === SubscriptionsTab).length, 1);
  assert.equal(findNodes(tree, (node) => node.type === AccountTab).length, 0);
  banners = findNodes(tree, (node) => typeof node.props?.onLogin === 'function');
  assert.equal(banners.length, 1, 'the subscriptions tab also leads with the sign-in hero');
  assert.equal(banners[0].type.name, 'AuthGateBanner');
  banners[0].props.onLogin();
  tree = render();
  assert.equal(findNodes(tree, (node) => node.type === AccountTab).length, 1);
  assert.equal(findNodes(tree, (node) => typeof node.props?.onLogin === 'function').length, 0);
  await flush();
  assert.ok(rpcCalls.every((call) => call.endpoint === 'status'), 'no login request is issued before the Account tab is actually mounted');
  harness.unmount();
});

test('the expired hero and the signed-in page render their distinct states', async () => {
  const makePage = async (statusValue) => {
    const harness = interactiveReact();
    const client = loadClientDefinition().factory(() => harness.React);
    const { LivePage } = client.__test;
    const t = (key) => `t:${key}`;
    const rpcCalls = [];
    const ctx = {
      get(name) {
        if (name !== 'connection') return undefined;
        return { rpc: { async call(channel, endpoint, payload) {
          rpcCalls.push({ channel, endpoint, payload });
          if (endpoint === 'status') return { ok: true, value: statusValue };
          throw new Error(`unexpected endpoint ${endpoint}`);
        } } };
      },
    };
    harness.render(LivePage, { t, ctx });
    await flush();
    let tree = harness.render(LivePage, { t, ctx });
    await flush();
    tree = harness.render(LivePage, { t, ctx });
    return { harness, tree, rpcCalls, t };
  };
  const base = {
    subscriptions: [], reports: [], notifications: { enabled: true, pending: 0 },
    defaultModel: { provider: 'deepseek', model: 'deepseek-chat' }, yesterday: '2026-12-17', today: '2026-12-18',
  };
  const staleAccount = { mid: 7, uname: '过期账号', needsRelogin: true };
  const expired = await makePage({ ...base, hasCredential: true, account: staleAccount });
  let banners = findNodes(expired.tree, (node) => typeof node.props?.onLogin === 'function');
  assert.equal(banners.length, 1);
  assert.deepEqual(plain(banners[0].props.auth), { hasCredential: true, account: staleAccount, needsRelogin: true, signedIn: false });
  let expanded = expandTree(banners[0]);
  let hero = nodesByClass(expanded, 'ls-auth-hero')[0];
  assert.equal(hero.props['data-auth-state'], 'expired');
  assert.equal(nodesByClass(expanded, 'ls-auth-hero-expired').length, 1);
  assert.ok(textOf(hero).includes('t:authGateExpiredTitle'));
  assert.ok(textOf(hero).includes('t:authGateExpiredBody'));
  const cta = nodeById(expanded, 'ls-auth-hero-cta');
  assert.equal(textOf(cta), 't:authGateCtaRelogin');
  assert.ok(cta.props.className.includes('ls-btn-primary'));
  let chip = findNodes(expired.tree, (node) => node.type === 'span' && String(node.props?.className ?? '').includes('ls-chip'))[0];
  assert.ok(chip.props.className.includes('ls-chip-auth-warn'));
  assert.equal(textOf(chip), 't:loginExpiredChip');
  assert.equal(expired.rpcCalls.filter((call) => call.endpoint === 'login.start').length, 0, 'showing the expired hero does not call login.start');
  expired.harness.unmount();

  const signedIn = await makePage({ ...base, hasCredential: true, account: { mid: 7, uname: '测试账号', needsRelogin: false } });
  assert.equal(findNodes(signedIn.tree, (node) => typeof node.props?.onLogin === 'function').length, 0, 'signed-in users see no sign-in hero');
  chip = findNodes(signedIn.tree, (node) => node.type === 'span' && String(node.props?.className ?? '').includes('ls-chip'))[0];
  assert.equal(chip.props.className, 'ls-chip');
  assert.equal(textOf(chip), '测试账号');
  assert.equal(findNodes(signedIn.tree, (node) => node.type === 'button' && node.props?.role === 'tab').length, 3);
  assert.equal(findNodes(signedIn.tree, (node) => node.type === clientReportType(signedIn.tree)).length, 1, 'reports still renders for a signed-in user');
  signedIn.harness.unmount();
});

function clientReportType(tree) {
  // Host elements carry string types; the reports tab is the only function element
  // rendered directly under the page without a sign-in CTA prop pair.
  return findNodes(tree, (node) => typeof node.type === 'function' && node.props?.status && node.props?.notify && !('onLogin' in node.props))[0].type;
}

test('a superseded username search response does not overwrite the current candidates', async () => {
  const definition = loadClientDefinition();
  const harness = interactiveReact();
  const client = definition.factory(() => harness.React);
  const { SubscriptionsTab } = client.__test;
  const t = (key) => `t:${key}`;
  const pending = [];
  const ctx = {
    get(name) {
      if (name !== 'connection') return undefined;
      return { rpc: { call(channel, endpoint, payload) {
        assert.equal(endpoint, 'subscriptions.search');
        return new Promise((resolve) => { pending.push({ payload, resolve }); });
      } } };
    },
  };
  const status = { hasCredential: true, account: { mid: 1, uname: '测试账号' }, subscriptions: [] };
  const props = { t, ctx, status, refresh: async () => {}, notify: () => {}, goAccount: () => {} };
  const render = () => expandTree(harness.render(SubscriptionsTab, props));
  const byId = (tree, id) => findNodes(tree, (node) => node.props?.id === id)[0];
  const candidate = (mid, uname) => ({ mid, uname, face: '', fans: 1, videos: 1, sign: '', officialDesc: '', subscribed: false });
  let tree = render();
  byId(tree, 'ls-add-query').props.onChange({ target: { value: '露蒂丝' } });
  tree = render();
  void byId(tree, 'ls-add-submit').props.onClick();
  await flush();
  tree = render();
  assert.equal(pending.length, 1);
  assert.equal(byId(tree, 'ls-add-submit').props.disabled, true);
  assert.ok(textOf(byId(tree, 'ls-add-submit')).includes('t:searching'));
  // Editing the query cancels the in-flight search and re-enables the button.
  byId(tree, 'ls-add-query').props.onChange({ target: { value: '露蒂' } });
  tree = render();
  assert.equal(byId(tree, 'ls-add-submit').props.disabled, false);
  assert.ok(textOf(byId(tree, 'ls-add-submit')).includes('t:searchButton'));
  byId(tree, 'ls-add-query').props.onKeyDown({ key: 'Enter', preventDefault() {} });
  await flush();
  assert.equal(pending.length, 2);
  assert.equal(pending[1].payload.keyword, '露蒂');
  pending[1].resolve({ ok: true, value: { keyword: '露蒂', page: 1, total: 1, items: [candidate(777, '露蒂丝二号')] } });
  await flush();
  tree = render();
  assert.equal(findNodes(tree, (node) => node.props?.id === 'ls-search-add-777').length, 1);
  // The first (stale) response arrives late and must be ignored.
  pending[0].resolve({ ok: true, value: { keyword: '露蒂丝', page: 1, total: 1, items: [candidate(52522, '露蒂丝')] } });
  await flush();
  tree = render();
  assert.equal(findNodes(tree, (node) => node.props?.id === 'ls-search-add-777').length, 1);
  assert.equal(findNodes(tree, (node) => node.props?.id === 'ls-search-add-52522').length, 0, 'the stale response does not replace the latest candidates');
  assert.equal(byId(tree, 'ls-add-submit').props.disabled, false);
  harness.unmount();
});
