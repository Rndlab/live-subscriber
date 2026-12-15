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
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children };
    },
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

test('client module registers bilingual dictionaries and a composer-dock badge', () => {
  const definition = loadClientDefinition();
  assert.equal(definition.id, 'live-subscriber');
  assert.equal(typeof definition.factory, 'function');

  const required = [];
  const client = definition.factory((id) => {
    required.push(id);
    assert.equal(id, 'react');
    return reactStub();
  });
  assert.deepEqual([...required], ['react']);
  assert.deepEqual([...client.inject], ['slots', 'locale']);
  assert.equal(typeof client.apply, 'function');

  const dictionaries = new Map();
  const effectCleanups = [];
  const slotDisposers = [];
  let registration;
  const ctx = {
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
    },
    slots: {
      inject(key, factory) {
        assert.equal(key, 'conversation.composer.dock');
        slotDisposers.push(factory());
        return () => {};
      },
      register(options, component) {
        registration = { options, component };
        return () => {};
      },
    },
  };

  client.apply(ctx);

  assert.deepEqual([...dictionaries.keys()].sort(), ['en', 'zh']);
  assert.equal(effectCleanups.length, 2);
  assert.ok(effectCleanups.every((cleanup) => typeof cleanup === 'function'));
  assert.equal(slotDisposers.length, 1);
  assert.equal(typeof slotDisposers[0], 'function');
  assert.deepEqual({ ...registration.options }, {
    name: 'conversation.composer.dock',
    id: 'live-subscriber',
    order: 50,
    locale: 'live-subscriber',
  });
  assert.equal(typeof registration.component, 'function');

  const englishKeys = Object.keys(dictionaries.get('en')).sort();
  assert.deepEqual(Object.keys(dictionaries.get('zh')).sort(), englishKeys);
  for (const dictionary of dictionaries.values()) {
    for (const value of Object.values(dictionary)) {
      assert.ok(typeof value === 'string' && value.trim().length > 0);
    }
  }

  for (const locale of ['en', 'zh']) {
    const dictionary = dictionaries.get(locale);
    const tree = registration.component({ t: (key) => dictionary[key] });
    const texts = collectText(tree);
    assert.ok(texts.includes('Live Subscriber'));
    assert.ok(texts.includes(dictionary.status));
    assert.ok(!texts.some((text) => englishKeys.includes(text)), 'raw dictionary keys must not be rendered');
    const badge = tree;
    assert.equal(badge.props.title, dictionary.badgeTitle);
    assert.equal(badge.props.style.fontSize, 'var(--dsh-content-font-size-secondary, 13px)');
    assert.ok(String(badge.props.style.height).includes('--dsh-content-font-delta-secondary'));
    assert.ok(texts.includes('·'));
  }
});
