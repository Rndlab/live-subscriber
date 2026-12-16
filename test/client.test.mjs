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
  if (typeof node === 'string' || typeof node === 'number') {
    out.push(String(node));
    return out;
  }
  if (node && typeof node === 'object') {
    for (const child of node.children ?? []) collectText(child, out);
  }
  return out;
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
