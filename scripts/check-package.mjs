#!/usr/bin/env node
// Release gate for the npm tarball: checks what `npm pack` would actually ship,
// independently of the source tree. Run locally with `npm run check:package`
// (also executed by .github/workflows/ci.yml). It never publishes anything.
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

const raw = execSync('npm pack --dry-run --json', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 8 * 1024 * 1024 });
const [pack] = JSON.parse(raw.slice(raw.indexOf('[')));
assert.ok(pack && Array.isArray(pack.files), 'npm pack --dry-run --json returned no file list');
const shipped = pack.files.map((file) => String(file.path).replace(/\\/g, '/')).sort();

assert.equal(pack.name, pkg.name);
assert.equal(pack.version, pkg.version);

const required = [
  'LICENSE', 'README.md', 'package.json',
  'index.js', 'client.js', 'cordis.patch.yml', 'icon.svg',
  'lib/bilibili.js', 'lib/service.js', 'lib/store.js',
  'locale/en.json', 'locale/zh.json',
  'skills/live-subscriber/SKILL.md',
];
for (const relativePath of required) {
  assert.ok(shipped.includes(relativePath), `tarball is missing required runtime file: ${relativePath}`);
}

// Anything that must never reach users: tests, internal docs, promo material,
// local tools, dependencies, environment files, logs or previously packed tarballs.
const forbidden = [
  /^test\//, /^docs\//, /^promo\//, /^scripts\//, /^assets\//, /^node_modules\//, /^\.github\//,
  /(^|\/)\.env(\.|$)/, /\.log$/, /\.tgz$/, /(^|\/)\.git(\/|$)/,
];
for (const relativePath of shipped) {
  assert.ok(!forbidden.some((pattern) => pattern.test(relativePath)), `tarball must not ship internal file: ${relativePath}`);
}

// This package is published to npm. Fail loudly if it is accidentally made
// private again (which would block `npm publish`), or if the e2e entry is lost.
assert.notEqual(pkg.private, true, 'package.json must not set private:true for the published package');
assert.deepEqual(pkg.scripts?.['test:e2e'], 'node --test "test/e2e/*.test.mjs"');

console.log(`package check passed: ${shipped.length} files, ${Math.round(pack.size / 1024)} kB tarball (${pack.filename}), version ${pack.version}, publishable (private not set)`);
