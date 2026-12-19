import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => readFileSync(path.join(root, relativePath), 'utf8');
const pkg = JSON.parse(read('package.json'));

function publishedFiles(entry) {
  if (entry.includes('*')) {
    const dir = path.dirname(entry);
    const fullDir = path.join(root, dir);
    if (!existsSync(fullDir)) return [];
    const suffix = path.basename(entry).replace('*', '');
    return readdirSync(fullDir)
      .filter((name) => name.endsWith(suffix))
      .map((name) => path.join(dir, name));
  }
  const fullPath = path.join(root, entry);
  if (!existsSync(fullPath) || !statSync(fullPath).isDirectory()) return [entry];
  const out = [];
  for (const name of readdirSync(fullPath)) {
    const relativePath = path.join(entry, name);
    out.push(...publishedFiles(relativePath));
  }
  return out;
}

test('manifest describes the Live Subscriber 1.0.0 release bundle', () => {
  assert.equal(pkg.name, 'live-subscriber');
  assert.equal(pkg.version, '1.0.0');
  assert.notEqual(pkg.private, true);
  assert.match(pkg.description, /Bilibili/i);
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
  // `npm test` runs only the five deterministic unit files; the end-to-end
  // suite lives behind `npm run test:e2e` so its fixtures never distort the
  // unit-test count and the two suites can run in separate CI jobs.
  for (const file of ['test/bilibili.test.mjs', 'test/client.test.mjs', 'test/host.test.mjs', 'test/manifest.test.mjs', 'test/service.test.mjs']) {
    assert.ok(pkg.scripts?.test?.includes(file), `test script is missing ${file}`);
  }
  assert.doesNotMatch(pkg.scripts?.test ?? '', /e2e/);
  assert.equal(pkg.scripts?.['test:e2e'], 'node --test "test/e2e/*.test.mjs"');
  assert.match(pkg.dependencies?.qrcode ?? '', /^\^1\.5/);
  for (const requiredFile of ['index.js', 'client.js', 'lib', 'skills', 'skills/live-subscriber/SKILL.md', 'cordis.patch.yml', 'locale/*.json', 'icon.svg']) {
    if (requiredFile === 'skills/live-subscriber/SKILL.md') assert.ok(pkg.files.includes('skills'));
    else assert.ok(pkg.files.includes(requiredFile), `files is missing ${requiredFile}`);
  }
});

test('loader patch inserts exactly one live-subscriber row', () => {
  const patch = read('cordis.patch.yml');
  assert.match(patch, /^- insert:\s*$/m);
  const ids = [...patch.matchAll(/^\s+-\s+id:\s*(\S+)\s*$/gm)].map((match) => match[1]);
  const names = [...patch.matchAll(/^\s+name:\s*(\S+)\s*$/gm)].map((match) => match[1]);
  assert.deepEqual(ids, ['live-subscriber']);
  assert.deepEqual(names, ['live-subscriber']);
});

test('every published asset exists and is covered by files', () => {
  const entries = [];
  for (const entry of pkg.files ?? []) {
    const expanded = publishedFiles(entry);
    assert.ok(expanded.length > 0, `published pattern ${entry} matched nothing`);
    entries.push(...expanded);
  }
  for (const relativePath of entries) {
    const fullPath = path.join(root, relativePath);
    assert.ok(existsSync(fullPath) && statSync(fullPath).isFile(), `missing published asset ${relativePath}`);
  }
  const normalized = new Set(entries.map((entry) => entry.split(path.sep).join('/')));
  for (const expected of [
    'index.js', 'client.js', 'cordis.patch.yml', 'icon.svg',
    'lib/bilibili.js', 'lib/service.js', 'lib/store.js',
    'skills/live-subscriber/SKILL.md',
    'locale/en.json', 'locale/zh.json',
  ]) {
    assert.ok(normalized.has(expected), `${expected} is not published by package.json files`);
  }
  assert.deepEqual(readdirSync(path.join(root, 'locale')).sort(), ['en.json', 'zh.json']);
});

test('locale resources describe the release and stay bilingual', () => {
  const en = JSON.parse(read('locale/en.json'));
  const zh = JSON.parse(read('locale/zh.json'));
  for (const [locale, resource] of [['en', en], ['zh', zh]]) {
    assert.ok(resource.meta?.title?.trim(), `${locale} meta.title is required`);
    assert.ok(resource.meta?.description?.trim(), `${locale} meta.description is required`);
    const raw = read(`locale/${locale}.json`);
    assert.ok(!raw.includes('\u200b'), `${locale} locale contains U+200B`);
    assert.ok(!raw.startsWith('\ufeff'), `${locale} locale starts with a BOM`);
    assert.doesNotMatch(raw, /skeleton|骨架/i);
  }
  assert.match(en.meta.description, /Bilibili/);
  assert.match(en.meta.description, /daily report/i);
  assert.match(zh.meta.description, /B 站/);
  assert.match(zh.meta.description, /日报/);
});

test('bundled skill explains login, subscriptions, subtitles and report rules', () => {
  const skill = read('skills/live-subscriber/SKILL.md');
  assert.match(skill, /^---\s*\nname:\s*live-subscriber\s*\n/m);
  assert.match(skill, /description:/);
  for (const phrase of ['扫码', 'UID', '字幕', '默认模型', '日报', '不要']) {
    assert.ok(skill.includes(phrase), `skill is missing guidance about ${phrase}`);
  }
  assert.match(skill, /本地 ASR/);
});

test('icon is an original, safe, compact 36px SVG with matching storefront raster assets', () => {
  const svg = read('icon.svg');
  assert.match(svg, /<svg\b[^>]*\bwidth="36"/);
  assert.match(svg, /<svg\b[^>]*\bheight="36"/);
  assert.match(svg, /<svg\b[^>]*\bviewBox="0 0 512 512"/);
  for (const tag of ['script', 'text', 'image', 'foreignObject', 'style']) {
    assert.doesNotMatch(svg, new RegExp(`<${tag}\\b`, 'i'), `icon must not contain <${tag}>`);
  }
  assert.ok(Buffer.byteLength(svg) <= 256 * 1024);
  assert.match(svg, /<path\b/);
  assert.match(svg, /<linearGradient\b/);
  assert.match(svg, /<circle\b/);
  for (const [relativePath, size] of [['assets/icon-180.png', 180], ['assets/icon-512.png', 512]]) {
    const png = readFileSync(path.join(root, relativePath));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${relativePath} is not a PNG`);
    assert.equal(png.readUInt32BE(16), size, `${relativePath} width`);
    assert.equal(png.readUInt32BE(20), size, `${relativePath} height`);
  }
});

test('host entry exports the bundle identity and a callable apply()', async () => {
  const host = await import(pathToFileURL(path.join(root, 'index.js')).href);
  assert.equal(host.name, 'live-subscriber');
  assert.equal(typeof host.apply, 'function');
  assert.equal(host.apply.length, 1);
  for (const service of ['connection', 'credentials', 'tools', 'skills', 'llm', 'agentDefaultModel', 'timer']) {
    assert.ok(host.inject.includes(service), `host inject is missing ${service}`);
  }
});
