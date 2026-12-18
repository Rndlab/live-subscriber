/**
 * Persistence for non-secret Live Subscriber data.
 *
 * State and reports live in separate files from schema version 2 onward:
 *   state.json                    account, subscriptions, videos, dynamics, aggregates + report index
 *   reports/YYYY-MM-DD.json       the complete immutable-by-date daily report
 *
 * Version 1 kept everything in data.json. That file is migrated on first load
 * and renamed to a backup, never silently discarded.
 */
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const STORE_VERSION = 2;

export function emptyState() {
  return {
    version: STORE_VERSION,
    account: null,
    subscriptions: [],
    videos: {},
    dynamics: {},
    reports: {},
    aggregates: {},
    settings: { notifications: true },
    notifications: { since: null, current: null, pending: [], live: {} },
  };
}

export function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const rawSettings = raw.settings && typeof raw.settings === 'object' && !Array.isArray(raw.settings) ? raw.settings : {};
  const rawNotifications = raw.notifications && typeof raw.notifications === 'object' && !Array.isArray(raw.notifications) ? raw.notifications : {};
  return {
    ...base,
    ...raw,
    version: STORE_VERSION,
    subscriptions: Array.isArray(raw.subscriptions) ? raw.subscriptions : [],
    videos: raw.videos && typeof raw.videos === 'object' ? raw.videos : {},
    dynamics: raw.dynamics && typeof raw.dynamics === 'object' ? raw.dynamics : {},
    reports: raw.reports && typeof raw.reports === 'object' && !Array.isArray(raw.reports) ? raw.reports : {},
    aggregates: raw.aggregates && typeof raw.aggregates === 'object' && !Array.isArray(raw.aggregates) ? raw.aggregates : {},
    settings: { ...base.settings, ...rawSettings, notifications: rawSettings.notifications !== false },
    notifications: {
      ...base.notifications,
      ...rawNotifications,
      pending: Array.isArray(rawNotifications.pending) ? rawNotifications.pending : [],
      live: rawNotifications.live && typeof rawNotifications.live === 'object' && !Array.isArray(rawNotifications.live) ? rawNotifications.live : {},
    },
  };
}

function isReportDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value));
}

function reportSummary(report) {
  return {
    date: report.date,
    generatedAt: report.generatedAt,
    newVideos: report.overview?.newVideos ?? 0,
    newDynamics: report.overview?.newDynamics ?? 0,
    streamers: report.overview?.streamers ?? 0,
    ok: (report.items ?? []).filter((item) => item.summaryStatus === 'ok').length,
  };
}

async function exists(file) {
  try { await readFile(file); return true; } catch (error) { if (error?.code === 'ENOENT') return false; throw error; }
}

let tempCounter = 0;

async function writeAtomic(file, content) {
  // Each write gets its own temp name. Serialized saves normally never overlap,
  // but two store instances (or an external writer) sharing a data directory
  // must not clobber a temp file that another write is about to rename.
  tempCounter += 1;
  const temp = `${file}.${process.pid}.${tempCounter}.tmp`;
  try {
    await writeFile(temp, content, 'utf8');
    await rename(temp, file);
  } catch (error) {
    await unlink(temp).catch(() => {});
    throw error;
  }
}

export class JsonStore {
  constructor(file) {
    // `file` remains the service-facing entry point (<home>/data.json) so the
    // service and existing tests don't need to know the on-disk layout.
    this.file = file;
    this.home = path.dirname(file);
    this.stateFile = path.join(this.home, 'state.json');
    this.reportsDir = path.join(this.home, 'reports');
    this._reportCache = new Map();
    this._saveTail = Promise.resolve();
  }

  async load() {
    try {
      const raw = JSON.parse(await readFile(this.stateFile, 'utf8'));
      const state = normalizeState(raw);
      const reports = {};
      for (const date of Object.keys(state.reports)) {
        if (!isReportDate(date)) continue;
        try {
          const report = JSON.parse(await readFile(path.join(this.reportsDir, `${date}.json`), 'utf8'));
          reports[date] = report;
          this._reportCache.set(date, `${JSON.stringify(report, null, 2)}\n`);
        } catch (error) {
          if (error?.code !== 'ENOENT') throw error;
        }
      }
      state.reports = reports;
      return state;
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }

    // No v2 state yet: migrate an existing v1 data.json (or start fresh).
    try {
      const raw = JSON.parse(await readFile(this.file, 'utf8'));
      const state = normalizeState(raw);
      await this.save(state);
      let backup = path.join(this.home, 'data.v1.json.bak');
      for (let n = 2; await exists(backup); n += 1) backup = path.join(this.home, `data.v1.json.bak.${n}`);
      await rename(this.file, backup);
      return state;
    } catch (error) {
      if (error?.code === 'ENOENT') return emptyState();
      throw error;
    }
  }

  /**
   * Persist a snapshot of state. Saves on one store are serialized: some
   * service paths write outside the RPC queue (login confirmation, relogin
   * marker) while queued work (report generation, background polls) is also
   * saving. Without serialization both would write the same report shard and
   * temp file concurrently, which can fail with ENOENT or leave an older
   * snapshot as the last writer. Errors still reject to the caller and never
   * poison the queue.
   */
  save(state) {
    const run = this._saveTail.catch(() => {}).then(() => this._saveNow(state));
    this._saveTail = run.catch(() => {});
    return run;
  }

  async _saveNow(state) {
    const normalized = normalizeState(state);
    await mkdir(this.home, { recursive: true });
    await mkdir(this.reportsDir, { recursive: true });
    const dates = Object.keys(normalized.reports).filter(isReportDate).sort();
    const validDates = new Set(dates);
    const index = {};
    for (const date of dates) {
      const report = normalized.reports[date];
      index[date] = reportSummary(report);
      const content = `${JSON.stringify(report, null, 2)}\n`;
      if (this._reportCache.get(date) === content) continue;
      const file = path.join(this.reportsDir, `${date}.json`);
      await writeAtomic(file, content);
      this._reportCache.set(date, content);
    }

    const diskState = {
      version: STORE_VERSION,
      account: normalized.account,
      subscriptions: normalized.subscriptions,
      videos: normalized.videos,
      dynamics: normalized.dynamics,
      aggregates: normalized.aggregates,
      reports: index,
      settings: normalized.settings,
      notifications: normalized.notifications,
    };
    await writeAtomic(this.stateFile, `${JSON.stringify(diskState, null, 2)}\n`);

    // Drop report shards that no longer belong to the state (e.g. after tests
    // or a reset). Only files matching the report naming scheme are touched.
    try {
      for (const name of await readdir(this.reportsDir)) {
        if (!/^\d{4}-\d{2}-\d{2}\.json$/.test(name)) continue;
        const date = name.slice(0, -5);
        if (validDates.has(date)) continue;
        await unlink(path.join(this.reportsDir, name));
        this._reportCache.delete(date);
      }
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error;
    }
  }
}
