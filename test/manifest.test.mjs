import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(root, relativePath), 'utf8');
const pkg = JSON.parse(read('package.json'));

test('manifest describes the Live Subscriber DSH bundle', () => {
  assert.equal(pkg.name, 'live-subscriber');
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh?.client?.platform, 'web');
  assert.equal(pkg.dsh?.client?.immediately, true);
  assert.deepEqual([...pkg.dsh.client.inject], ['@deepseek-ai/dsh-client-ui-conversation']);
  assert.equal(pkg.engines?.dsh, '^0.3.0-rc.1');
  assert.equal(pkg.exports?.['.'], './index.js');
  assert.equal(pkg.exports?.['./client'], './client.js');
  assert.equal(pkg.exports?.['./icon'], './icon.svg');
  assert.equal(pkg.exports?.['./locale/*.json'], './locale/*.json');
  assert.equal(pkg.scripts?.test, 'node --test');
});

test('loader patch inserts exactly one live-subscriber row', () => {
  const patch = read('cordis.patch.yml');
  assert.match(patch, /^- insert:\s*$/m);
  const ids = [...patch.matchAll(/^\s+-\s+id:\s*(\S+)\s*$/gm)].map((match) => match[1]);
  const names = [...patch.matchAll(/^\s+name:\s*(\S+)\s*$/gm)].map((match) => match[1]);
  assert.deepEqual(ids, ['live-subscriber']);
  assert.deepEqual(names, ['live-subscriber']);
});

test('every published asset exists', () => {
  for (const entry of pkg.files ?? []) {
    let matches = [entry];
    if (entry.includes('*')) {
      const dir = path.dirname(entry);
      const suffix = path.basename(entry).replace('*', '');
      matches = readdirSync(path.join(root, dir))
        .filter((name) => name.endsWith(suffix))
        .map((name) => path.join(dir, name));
    }
    assert.ok(matches.length > 0, `published pattern ${entry} matched nothing`);
    for (const relativePath of matches) {
      const fullPath = path.join(root, relativePath);
      assert.ok(existsSync(fullPath) && statSync(fullPath).isFile(), `missing published asset ${relativePath}`);
    }
  }
  const localeFiles = readdirSync(path.join(root, 'locale')).sort();
  assert.deepEqual(localeFiles, ['en.json', 'zh.json']);
});

test('locale resources are bilingual and free of invisible markers', () => {
  const en = JSON.parse(read('locale/en.json'));
  const zh = JSON.parse(read('locale/zh.json'));
  for (const [locale, resource] of [['en', en], ['zh', zh]]) {
    assert.ok(resource.meta?.title?.trim(), `${locale} meta.title is required`);
    assert.ok(resource.meta?.description?.trim(), `${locale} meta.description is required`);
    assert.doesNotMatch(resource.meta.description, /composer decoration|my-decoration/i);
    const raw = read(`locale/${locale}.json`);
    assert.ok(!raw.includes('\u200b'), `${locale} locale contains U+200B`);
    assert.ok(!raw.startsWith('\ufeff'), `${locale} locale starts with a BOM`);
  }
  assert.match(en.meta.description, /skeleton/i);
  assert.match(zh.meta.description, /骨架/);
});

test('icon is an original, safe, compact 36px SVG', () => {
  const svg = read('icon.svg');
  assert.match(svg, /<svg\b[^>]*\bwidth="36"/);
  assert.match(svg, /<svg\b[^>]*\bheight="36"/);
  assert.match(svg, /<svg\b[^>]*\bviewBox="0 0 36 36"/);
  for (const tag of ['script', 'text', 'image', 'foreignObject', 'style']) {
    assert.doesNotMatch(svg, new RegExp(`<${tag}\\b`, 'i'), `icon must not contain <${tag}>`);
  }
  assert.ok(Buffer.byteLength(svg) <= 256 * 1024);
  assert.match(svg, /<path\b/);
});

test('host entry exports a callable apply()', async () => {
  const host = await import(pathToFileURL(path.join(root, 'index.js')).href);
  assert.equal(typeof host.apply, 'function');
  assert.equal(host.apply.length, 1);
  assert.doesNotThrow(() => host.apply({}));
});
