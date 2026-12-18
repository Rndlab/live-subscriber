// Shared tool resolution for the promo toolchain (no global installs required).
// ffmpeg/ffprobe lookup order: env override -> promo/.tools/bin (local portable build) -> npm installer packages.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const promoDir = join(here, '..');
export const toolsDir = join(promoDir, '.tools');
export const nodeModulesDir = join(toolsDir, 'node_modules');

const exe = name => (process.platform === 'win32' ? `${name}.exe` : name);
const firstExisting = (candidates, label, hint) => {
  for (const c of candidates) if (c && existsSync(c)) return c;
  throw new Error(
    `[promo/tools] ${label} not found. Looked in:\n  ${candidates.filter(Boolean).join('\n  ')}\n` +
    (hint || `Place a portable ${label} under promo/.tools/bin/ or set ${label.toUpperCase()}_PATH.`)
  );
};

export function resolveFfmpeg() {
  return firstExisting([
    process.env.FFMPEG_PATH,
    process.env.FFMPEG_BIN,
    join(toolsDir, 'bin', exe('ffmpeg')),
    join(nodeModulesDir, 'ffmpeg-static', exe('ffmpeg')),
    join(nodeModulesDir, '@ffmpeg-installer', `${process.platform}-${process.arch}`, exe('ffmpeg')),
    join(nodeModulesDir, '@ffmpeg-installer', 'win32-x64', exe('ffmpeg')),
  ], 'ffmpeg', 'See promo/README.md (toolchain section): put ffmpeg.exe/ffprobe.exe (+ DLLs) in promo/.tools/bin/, or set FFMPEG_PATH.');
}

export function resolveFfprobe() {
  return firstExisting([
    process.env.FFPROBE_PATH,
    process.env.FFPROBE_BIN,
    join(toolsDir, 'bin', exe('ffprobe')),
    join(nodeModulesDir, 'ffprobe-static', 'bin', process.platform, process.arch, exe('ffprobe')),
    join(nodeModulesDir, '@ffprobe-installer', `${process.platform}-${process.arch}`, exe('ffprobe')),
    join(nodeModulesDir, '@ffprobe-installer', 'win32-x64', exe('ffprobe')),
  ], 'ffprobe', 'See promo/README.md (toolchain section): put ffmpeg.exe/ffprobe.exe (+ DLLs) in promo/.tools/bin/, or set FFPROBE_PATH.');
}

// Chrome/Chromium used by puppeteer-core for frame capture and cover rendering.
export const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
