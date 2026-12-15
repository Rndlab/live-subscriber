/** Persistence for non-secret Live Subscriber data. */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

export function emptyState() {
  return { version: 1, account: null, subscriptions: [], videos: {}, reports: {} };
}

export function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    subscriptions: Array.isArray(raw.subscriptions) ? raw.subscriptions : [],
    videos: raw.videos && typeof raw.videos === 'object' ? raw.videos : {},
    reports: raw.reports && typeof raw.reports === 'object' ? raw.reports : {},
  };
}

export class JsonStore {
  constructor(file) {
    this.file = file;
  }

  async load() {
    try {
      return normalizeState(JSON.parse(await readFile(this.file, 'utf8')));
    } catch (error) {
      if (error?.code === 'ENOENT') return emptyState();
      throw error;
    }
  }

  async save(state) {
    await mkdir(path.dirname(this.file), { recursive: true });
    const temp = `${this.file}.${process.pid}.tmp`;
    await writeFile(temp, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
    await rename(temp, this.file);
  }
}
