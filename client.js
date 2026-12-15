/**
 * Client half of Live Subscriber.
 * A sidebar entry + main panel for reports/subscriptions/account, plus a composer shortcut.
 */
window.__ModuleLoader__.load({
  id: 'live-subscriber',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useCallback, useRef } = React;
    const NS = 'live-subscriber';
    const PANEL_ID = 'live-subscriber';
    const RPC_CHANNEL = '/live-subscriber';
    const DEFAULT_KEYWORDS = ['直播回放', '录播', '直播录像', '直播实录', '字幕版', '全程回放'];

    // Register the same keys for both baseline locales; other UI languages
    // fall back to English through DSH's locale lookup chain.
    const dictionaries = {
      en: {
        panelLabel: 'Live Subscriber', panelTitle: 'Live Subscriber',
        panelSubtitle: 'Follow Bilibili creators, read Bilibili-provided subtitles, and generate daily livestream reports with your DSH default model.',
        tabReports: 'Daily reports', tabSubscriptions: 'Subscriptions', tabAccount: 'Account', refresh: 'Refresh', refreshing: 'Refreshing…',
        loading: 'Loading…', loadFailed: 'Failed to load Live Subscriber.', retry: 'Retry', notLoggedInChip: 'Not signed in', open: 'Open',
        notLoggedInTitle: 'Not signed in to Bilibili',
        reportTitle: 'Daily report', reportHint: 'Pick a date to view or generate a report. The default is yesterday (Asia/Shanghai); you can also pick today for a partial report up to now. Models are only called when collected videos for that day have usable subtitles.',
        dateLabel: 'Report date', viewReport: 'View report', generateReport: 'Generate report', generating: 'Syncing and summarizing…', reportLoading: 'Reading report…',
        generatingHint: 'Trying to fetch new uploads first. Videos without subtitles are skipped and do not call the model.', invalidDate: 'Please choose a valid date.',
        noReport: 'There is no report for this date yet. Click “Generate report” to create one.', emptyDay: 'No new collected videos for this date; the model was not called.',
        reportsList: 'Existing reports', todayHint: 'Today is still in progress. Generating today covers 00:00 until the current moment; you can regenerate it later.',
        overviewTitle: 'Today at a glance', overviewNew: 'New collected videos', overviewStreamers: 'Creators covered',
        generatedAt: 'Generated', modelLabel: 'Model', subtitleFrom: 'Subtitles', statusOk: 'Summarized', statusNoSubtitle: 'No subtitles', statusError: 'Generation failed',
        noSubtitleHint: 'Bilibili has no usable Chinese subtitles for this video yet; it was skipped without a model call. Try again later.',
        itemErrorHint: 'This item failed; regenerate the report for the same date to retry.', openVideo: 'Open original video on Bilibili',
        reportGenerated: 'Report generated.', viewReportFailed: 'Could not read the report.',
        subsTitle: 'Subscriptions', subsHint: 'After subscribing, only new uploads are followed. Standalone livestream-replay collections and lists are checked automatically. “Backfill last 3 days” also fetches recent videos and automatically generates or refreshes reports for their publication dates.',
        addTitle: 'Add a subscription', uidLabel: 'Bilibili UID', uidPlaceholder: 'Numeric UID, e.g. 2', filterModeLabel: 'Which uploads to collect',
        modeKeywords: 'Match keywords', modeAll: 'All uploads', modeCollection: 'One collection only', keywordsLabel: 'Keywords (comma or line break separated)', seasonLabel: 'Collection ID',
        defaultKeywordsNote: 'Default keywords: 直播回放, 录播, 直播录像, 直播实录, 字幕版, 全程回放. Matches title, description, tags and category.',
        keywordsHint: 'Keywords are matched against title, description, tags and category.', collectionHint: 'Only uploads in this collection are collected; no keyword filtering.',
        autoReplayHint: '“Match keywords” and “All uploads” also check this creator’s standalone livestream-replay collections and lists, even when those replays are hidden from the upload list.',
        addButton: 'Add subscription', adding: 'Adding…', subsEmpty: 'No subscriptions yet. Add a Bilibili UID to get started.', subsLoginNeeded: 'Sign in to Bilibili before adding or syncing subscriptions.',
        goAccount: 'Go to Account', syncNow: 'Sync new uploads', syncing: 'Syncing…', backfillBtn: 'Backfill last 3 days', editFilters: 'Edit rules', save: 'Save', cancel: 'Cancel',
        remove: 'Unsubscribe', removeConfirm: 'Unsubscribe this creator? Existing reports will be kept.', removed: 'Subscription removed.', saved: 'Saved.',
        lastSync: 'Last synced', neverSynced: 'Never', lastError: 'Last error', noKeywords: 'No keywords', subscriptionAdded: 'Subscribed.', syncFailed: 'Sync failed', syncPartial: 'Sync finished',
        reportsUpdated: 'Reports generated or updated', reportDatesFailed: 'Failed to generate reports for', backfillNoReports: 'No collected videos in the backfill window belong to a report; no report was generated.',
        invalidUid: 'Please enter a numeric Bilibili UID.', invalidSeason: 'Collection mode needs a numeric collection ID.', saving: 'Saving…',
        accountTitle: 'Bilibili account', accountHint: 'Sign in by scanning a QR code with the Bilibili mobile app. Cookies are stored only in this machine’s DSH credential store and are never returned or shown in this page.',
        notLoggedInHint: 'Click below to get a login QR code, then scan and confirm it in the Bilibili mobile app.', scanTitle: 'Sign in with Bilibili app',
        getQr: 'Get login QR code', refreshQr: 'Get a new QR code', gettingQr: 'Generating QR code…', qrInstruction: 'Scan with the Bilibili app, then confirm on your phone.',
        qrWaiting: 'Waiting for scan…', qrScanned: 'Scanned. Confirm on your phone…', qrExpired: 'This QR code expired. Get a new one.', qrError: 'Sign-in failed. Get a new QR code.',
        qrAlt: 'Bilibili login QR code', loginSuccess: 'Signed in.', logout: 'Sign out', logoutConfirm: 'Sign out of Bilibili? Subscriptions remain, but you need to sign in again to sync or generate reports.',
        relogin: 'Scan again', loginInvalid: 'Your Bilibili session is no longer valid. Please scan again below.', loggedIn: 'Signed in', signingOut: 'Signing out…', loggedOut: 'Signed out.',
        refreshLoginNote: 'When Bilibili reports an expired session, the plugin first tries Bilibili’s own refresh flow. If that fails, please sign in again with a QR code.',
        accountDefaultModel: 'Current default model', noModel: 'No default model configured', yesterdayLabel: 'Yesterday (Asia/Shanghai)',
        badgeHint: 'Daily reports', badgeTitle: 'Open the Live Subscriber report panel', loadStatusFailed: 'Could not load status.',
      },
      zh: {
        panelLabel: 'Live Subscriber', panelTitle: 'Live Subscriber',
        panelSubtitle: '订阅 B 站 UP 主，取用 B 站自身字幕，用 DSH 默认模型生成直播日报。',
        tabReports: '日报', tabSubscriptions: '订阅', tabAccount: '账号', refresh: '刷新', refreshing: '刷新中…',
        loading: '正在加载…', loadFailed: '加载 Live Subscriber 失败。', retry: '重试', notLoggedInChip: '未登录', open: '打开',
        notLoggedInTitle: '尚未登录 B 站',
        reportTitle: '直播日报', reportHint: '选择日期生成或查看日报。默认是昨天（Asia/Shanghai）；也可以选择今天，生成截至当前时刻的当日版本。只有当天的已收录录像有可用字幕时才会调用模型。',
        dateLabel: '日报日期', viewReport: '查看已有日报', generateReport: '生成日报', generating: '正在追新并总结…', reportLoading: '正在读取日报…',
        generatingHint: '会先追新投稿；没有可用字幕的视频会跳过，不调用模型。', invalidDate: '请选择有效日期。',
        noReport: '这一天还没有日报。点击“生成日报”即可创建。', emptyDay: '这一天没有已收录的新增录像，未调用模型。',
        reportsList: '已有日报', todayHint: '今天尚未结束：现在生成的是 00:00 至当前时刻的当日版本，稍后可以重新生成。',
        overviewTitle: '今日速览', overviewNew: '新增已收录录像', overviewStreamers: '涉及主播',
        generatedAt: '生成时间', modelLabel: '模型', subtitleFrom: '字幕来源', statusOk: '已总结', statusNoSubtitle: '无可用字幕', statusError: '生成失败',
        noSubtitleHint: 'B 站暂未提供可用中文字幕，本次不调用模型，稍后重试即可。', itemErrorHint: '这一条生成失败，重新生成同一天日报可重试。', openVideo: '打开 B 站原视频',
        reportGenerated: '日报已生成。', viewReportFailed: '读取日报失败。',
        subsTitle: '订阅管理', subsHint: '添加后从此刻开始只追新投稿；也会自动检查单独存放直播回放的合集与列表。需要补最近几天时，请手动点某个订阅的“回填最近 3 天”，回填后会自动按投稿发布日生成或更新对应日期的日报。',
        addTitle: '添加订阅', uidLabel: 'UP 主 UID', uidPlaceholder: '输入数字 UID，例如 2', filterModeLabel: '收录规则',
        modeKeywords: '按关键词识别', modeAll: '收录全部投稿', modeCollection: '只跟指定合集', keywordsLabel: '关键词（逗号或换行分隔）', seasonLabel: '合集 ID',
        defaultKeywordsNote: '默认关键词：直播回放、录播、直播录像、直播实录、字幕版、全程回放。匹配标题、简介、标签和分区。',
        keywordsHint: '关键词会匹配标题、简介、标签和分区。', collectionHint: '只收录这个合集里的投稿，不再按关键词筛选。',
        autoReplayHint: '“按关键词识别”和“收录全部投稿”还会自动检查该 UP 主单独存放直播回放的合集与列表，即使回放不显示在普通投稿里。',
        addButton: '添加订阅', adding: '正在添加…', subsEmpty: '还没有订阅。添加一个 B 站 UID 吧。', subsLoginNeeded: '登录 B 站后才能添加和同步订阅。',
        goAccount: '去账号页登录', syncNow: '立即追新', syncing: '同步中…', backfillBtn: '回填最近 3 天', editFilters: '编辑规则', save: '保存', cancel: '取消',
        remove: '取消订阅', removeConfirm: '确定取消订阅这个 UP 主吗？已有历史日报会保留。', removed: '已取消订阅。', saved: '已保存。',
        lastSync: '上次同步', neverSynced: '还没同步', lastError: '上次错误', noKeywords: '无关键词', subscriptionAdded: '已添加订阅。', syncFailed: '同步失败', syncPartial: '同步完成',
        reportsUpdated: '已按投稿发布日期生成/更新日报', reportDatesFailed: '以下日期的日报生成失败', backfillNoReports: '回填窗口内没有可归入日报的已收录录像，本次没有生成日报。',
        invalidUid: '请输入有效的数字 UID。', invalidSeason: '合集订阅需要填写数字合集 ID。', saving: '正在保存…',
        accountTitle: 'B 站账号', accountHint: '使用手机 B 站 App 扫码登录。Cookie 只保存在本机 DSH 凭据库，由插件在需要时向 B 站刷新，页面和工具都不会返回或显示它。',
        notLoggedInHint: '点击下方按钮获取登录二维码，用手机 B 站 App 扫码并确认。', scanTitle: '使用 B 站 App 扫码登录',
        getQr: '获取登录二维码', refreshQr: '重新获取二维码', gettingQr: '正在获取二维码…', qrInstruction: '请用 B 站 App 扫码，并在手机上确认登录。',
        qrWaiting: '等待扫码…', qrScanned: '已扫码，请在手机上确认…', qrExpired: '二维码已过期，请重新获取。', qrError: '登录失败，请重新获取二维码。',
        qrAlt: 'B 站登录二维码', loginSuccess: '登录成功。', logout: '退出登录', logoutConfirm: '确定退出 B 站账号吗？退出后订阅仍在，但需要重新登录才能同步和生成日报。',
        relogin: '重新扫码登录', loginInvalid: 'B 站登录已失效，请在下方重新扫码登录。', loggedIn: '已登录', signingOut: '正在退出…', loggedOut: '已退出登录。',
        refreshLoginNote: '当 B 站接口提示登录过期时，插件会先尝试 B 站的刷新流程；若刷新失败，需要重新扫码。',
        accountDefaultModel: '当前默认模型', noModel: '未配置默认模型', yesterdayLabel: '昨天（Asia/Shanghai）',
        badgeHint: '打开日报', badgeTitle: '打开 Live Subscriber 日报面板', loadStatusFailed: '无法加载状态。',
      },
    };

    const CSS = `
      .ls-page{height:100%;overflow:auto;box-sizing:border-box;padding:24px 28px 44px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.6;}
      .ls-page *{box-sizing:border-box;}
      .ls-top{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;}
      .ls-title{font-size:22px;line-height:1.35;font-weight:650;margin:0 0 4px;letter-spacing:-0.01em;}
      .ls-subtitle{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;max-width:720px;}
      .ls-top-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
      .ls-heading{font-size:16px;font-weight:600;line-height:1.45;margin:0 0 8px;}
      .ls-section-title{font-size:15px;font-weight:600;margin:0 0 4px;}
      .ls-tabs{display:flex;gap:4px;border-bottom:1px solid var(--dsw-alias-border-l1);margin:18px 0 18px;}
      .ls-tab{padding:8px 14px;border:0;background:none;color:var(--dsw-alias-label-secondary);cursor:pointer;font:inherit;font-weight:500;border-bottom:2px solid transparent;margin-bottom:-1px;}
      .ls-tab[aria-selected="true"]{color:var(--dsw-alias-label-primary);border-bottom-color:var(--dsw-alias-brand-primary);}
      .ls-card{background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:16px 18px;margin-bottom:14px;}
      .ls-empty{color:var(--dsw-alias-label-secondary);font-size:13px;text-align:center;padding:26px 18px;}
      .ls-row{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;}
      .ls-field{display:flex;flex-direction:column;gap:0;min-width:140px;}
      .ls-label{display:block;font-size:12px;color:var(--dsw-alias-label-secondary);margin:0 0 5px;font-weight:500;}
      .ls-input{box-sizing:border-box;width:100%;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);padding:7px 10px;font:inherit;font-size:13px;line-height:1.5;outline:none;}
      .ls-input:focus{border-color:var(--dsw-alias-brand-primary);}
      textarea.ls-input{resize:vertical;min-height:64px;}
      .ls-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);border-radius:8px;padding:6px 12px;cursor:pointer;font:inherit;font-size:13px;line-height:1.5;white-space:nowrap;}
      .ls-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);}
      .ls-btn:disabled{opacity:.5;cursor:not-allowed;}
      .ls-btn-primary{background:var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:#fff;}
      .ls-btn-primary:hover:not(:disabled){filter:brightness(1.08);}
      .ls-btn-danger{color:var(--dsw-alias-state-danger-primary,#d33);}
      .ls-muted{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;}
      .ls-chip{display:inline-flex;align-items:center;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;padding:1px 9px;font-size:11px;line-height:1.6;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base);}
      .ls-chip-button{cursor:pointer;font:inherit;font-size:12px;margin:0 2px 4px 0;}
      .ls-chip-button:hover{border-color:var(--dsw-alias-brand-primary);}
      .ls-chip-selected{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary);}
      .ls-date-row{display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin:0 0 12px;}
      .ls-banner{border-radius:8px;padding:9px 12px;font-size:13px;margin:0 0 14px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);}
      .ls-banner-error{border-color:var(--dsw-alias-state-danger-primary,#d33);color:var(--dsw-alias-state-danger-primary,#d33);}
      .ls-banner-ok{border-color:var(--dsw-alias-state-success-primary,#2a7);}
      .ls-banner-warn{border-color:var(--dsw-alias-border-l2);}
      .ls-grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;}
      .ls-stat{background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;padding:10px 12px;}
      .ls-stat-value{font-size:22px;font-weight:650;line-height:1.3;}
      .ls-points{margin:8px 0 0;padding-left:20px;}
      .ls-points li{margin:4px 0;}
      .ls-item-title{font-size:15px;font-weight:600;line-height:1.5;margin:0 0 4px;}
      .ls-meta{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;}
      .ls-summary{margin:10px 0 0;font-size:14px;line-height:1.75;}
      .ls-highlights{margin-top:10px;padding:8px 10px;border-radius:8px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);}
      .ls-highlight{display:flex;gap:8px;font-size:13px;margin:3px 0;}
      .ls-time{font-variant-numeric:tabular-nums;color:var(--dsw-alias-brand-primary);font-weight:600;flex:none;}
      .ls-footer{margin-top:10px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1.6;}
      .ls-link{color:var(--dsw-alias-brand-primary);text-decoration:none;}
      .ls-link:hover{text-decoration:underline;}
      .ls-badge{display:inline-flex;align-items:center;flex:none;border-radius:999px;padding:1px 8px;font-size:11px;line-height:1.6;border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);}
      .ls-badge-ok{color:var(--dsw-alias-state-success-primary,#2a7);border-color:var(--dsw-alias-state-success-primary,#2a7);}
      .ls-badge-warn{color:var(--dsw-alias-label-secondary);}
      .ls-badge-error{color:var(--dsw-alias-state-danger-primary,#d33);border-color:var(--dsw-alias-state-danger-primary,#d33);}
      .ls-sub-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
      .ls-avatar{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:none;background:var(--dsw-alias-bg-layer-2);}
      .ls-sub-name{font-weight:600;font-size:14px;line-height:1.5;}
      .ls-error-text{color:var(--dsw-alias-state-danger-primary,#d33);font-size:12px;margin-top:4px;word-break:break-word;}
      .ls-edit-box{margin-top:12px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);}
      .ls-account-row{display:flex;align-items:center;gap:10px;margin:12px 0 4px;}
      .ls-qr{display:flex;align-items:center;gap:20px;flex-wrap:wrap;}
      .ls-qr-img{width:200px;height:200px;border-radius:10px;background:#fff;padding:8px;border:1px solid var(--dsw-alias-border-l1);}
      .ls-qr-status{font-weight:600;margin:8px 0 0;}
      @media (max-width:640px){.ls-page{padding:16px 14px 34px;}.ls-title{font-size:19px;}}
    `;

    function SignalMark() {
      return h('svg', {
        viewBox: '0 0 24 24', width: '1.08em', height: '1.08em', fill: 'none', 'aria-hidden': true, focusable: 'false',
        style: { display: 'block', flex: 'none' },
      },
      h('circle', { cx: 12, cy: 12, r: 2.2, fill: 'var(--dsw-alias-brand-primary)' }),
      h('path', { d: 'M8.9 8.9a4.4 4.4 0 0 0 0 6.2', stroke: 'var(--dsw-alias-brand-primary)', strokeWidth: 1.7, strokeLinecap: 'round' }),
      h('path', { d: 'M15.1 8.9a4.4 4.4 0 0 1 0 6.2', stroke: 'var(--dsw-alias-brand-primary)', strokeWidth: 1.7, strokeLinecap: 'round' }));
    }

    /** Sidebar glyph uses currentColor so the shell controls its selected state. */
    function SidebarIcon({ size = 18 }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size ?? 18, height: size ?? 18, fill: 'none', 'aria-hidden': true, focusable: 'false',
        style: { display: 'block', flex: 'none' },
      },
      h('circle', { cx: 12, cy: 12, r: 2.1, fill: 'currentColor' }),
      h('path', { d: 'M8.7 8.7a4.7 4.7 0 0 0 0 6.6', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
      h('path', { d: 'M15.3 8.7a4.7 4.7 0 0 1 0 6.6', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' }),
      h('path', { d: 'M5.9 5.9a8.6 8.6 0 0 0 0 12.2', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', opacity: 0.45 }),
      h('path', { d: 'M18.1 5.9a8.6 8.6 0 0 1 0 12.2', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', opacity: 0.45 }));
    }

    function errorMessage(error) { return error?.message || '操作失败，请重试。'; }

    function formatDateTime(ms) {
      if (!ms) return '';
      try { return new Date(ms).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }
      catch { return ''; }
    }
    function formatPubdate(seconds) {
      if (!seconds) return '';
      try { return new Date(seconds * 1000).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }
      catch { return ''; }
    }
    function formatDuration(seconds) {
      const total = Math.max(0, Math.round(Number(seconds) || 0));
      const hours = Math.floor(total / 3600), minutes = Math.floor((total % 3600) / 60), secs = total % 60;
      return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}` : `${minutes}:${String(secs).padStart(2, '0')}`;
    }

    async function rpcCall(ctx, endpoint, payload, signal) {
      const connection = typeof ctx.get === 'function' ? ctx.get('connection') : ctx.connection;
      if (!connection?.rpc?.call) throw new Error('DSH connection service is unavailable');
      const response = await connection.rpc.call(RPC_CHANNEL, endpoint, payload ?? {}, signal);
      if (!response?.ok) {
        const info = response?.error ?? {};
        const error = new Error(info.message || '操作失败，请重试。');
        error.code = info.code;
        throw error;
      }
      return response.value;
    }

    function syncSummary(result, t) {
      if (!result) return '';
      const collections = (result.results ?? []).reduce((count, item) => count + (item.ok ? (item.replayCollections?.length ?? 0) : 0), 0);
      const lines = [`检查 ${result.checked ?? 0} 条投稿${collections ? `及 ${collections} 个回放合集/列表` : ''}，新收录 ${result.added ?? 0} 条。`];
      for (const item of result.results ?? []) if (item.ok && item.added) lines.push(`UID ${item.mid}：新增 ${item.added} 条`);
      if (result.mode === 'backfill') {
        const reports = result.reports ?? [];
        const succeeded = reports.filter((report) => report.ok);
        const failed = reports.filter((report) => !report.ok);
        if (!reports.length) lines.push(t('backfillNoReports'));
        else if (succeeded.length) lines.push(`${t('reportsUpdated')}: ${succeeded.map((report) => report.date).join(', ')}.`);
        if (failed.length) lines.push(`${t('reportDatesFailed')}: ${failed.map((report) => `${report.date} (${report.message})`).join('; ')}.`);
      }
      return lines.join(' ');
    }

    function LiveSubscriberBadge({ t, ctx }) {
      const open = () => {
        try {
          const layout = typeof ctx.get === 'function' ? ctx.get('layout') : ctx.layout;
          layout?.selectPanel?.(PANEL_ID);
        } catch { /* the sidebar entry remains available */ }
      };
      const fontDelta = 'var(--dsh-content-font-delta-secondary, 0px)';
      return h('button', {
        type: 'button', title: t('badgeTitle'), onClick: open,
        style: {
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, boxSizing: 'border-box',
          height: `calc(22px + ${fontDelta})`, maxWidth: '100%', padding: '0 10px',
          border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 999, background: 'var(--dsw-alias-bg-layer-1)',
          color: 'var(--dsw-alias-label-secondary)', fontSize: 'var(--dsh-content-font-size-secondary, 13px)',
          lineHeight: `calc(18px + ${fontDelta})`, whiteSpace: 'nowrap', userSelect: 'none', fontFamily: 'inherit', cursor: 'pointer', appearance: 'none',
        },
      },
      h(SignalMark),
      h('span', { style: { color: 'var(--dsw-alias-label-primary)', fontWeight: 600 } }, 'Live Subscriber'),
      h('span', { 'aria-hidden': true, style: { color: 'var(--dsw-alias-label-secondary)', opacity: 0.72 } }, '·'),
      h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, t('badgeHint')));
    }

    function FilterFieldSet({ t, mode, setMode, keywords, setKeywords, seasonId, setSeasonId, idPrefix }) {
      return h(React.Fragment, null,
        h('div', { className: 'ls-field', style: { maxWidth: 300 } },
          h('label', { className: 'ls-label', htmlFor: `${idPrefix}-mode` }, t('filterModeLabel')),
          h('select', { id: `${idPrefix}-mode`, className: 'ls-input', value: mode, onChange: (event) => setMode(event.target.value) },
            h('option', { value: 'keywords' }, t('modeKeywords')),
            h('option', { value: 'all' }, t('modeAll')),
            h('option', { value: 'collection' }, t('modeCollection')))),
        mode === 'keywords' ? h('div', { style: { marginTop: 10 } },
          h('label', { className: 'ls-label', htmlFor: `${idPrefix}-keywords` }, t('keywordsLabel')),
          h('textarea', { id: `${idPrefix}-keywords`, className: 'ls-input', rows: 2, value: keywords, onChange: (event) => setKeywords(event.target.value) }),
          h('div', { className: 'ls-muted', style: { marginTop: 4 } }, t('defaultKeywordsNote'))) : null,
        mode === 'collection' ? h('div', { style: { marginTop: 10 } },
          h('label', { className: 'ls-label', htmlFor: `${idPrefix}-season` }, t('seasonLabel')),
          h('input', { id: `${idPrefix}-season`, className: 'ls-input', style: { maxWidth: 260 }, value: seasonId, inputMode: 'numeric', onChange: (event) => setSeasonId(event.target.value) }),
          h('div', { className: 'ls-muted', style: { marginTop: 4 } }, t('collectionHint'))) : null,
        mode !== 'collection' ? h('div', { className: 'ls-muted', style: { marginTop: 8, maxWidth: 720 } }, t('autoReplayHint')) : null);
    }

    function ReportItem({ t, item }) {
      const badgeClass = item.summaryStatus === 'ok' ? 'ls-badge-ok' : item.summaryStatus === 'error' ? 'ls-badge-error' : 'ls-badge-warn';
      const badgeText = item.summaryStatus === 'ok' ? t('statusOk') : item.summaryStatus === 'no_subtitle' ? t('statusNoSubtitle') : t('statusError');
      return h('article', { className: 'ls-card' },
        h('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 } },
          h('h3', { className: 'ls-item-title' }, h('a', { className: 'ls-link', href: item.url, target: '_blank', rel: 'noreferrer noopener' }, item.title)),
          h('span', { className: `ls-badge ${badgeClass}` }, badgeText)),
        h('div', { className: 'ls-meta' }, [item.ownerName, formatPubdate(item.pubdate), formatDuration(item.durationSec)].filter(Boolean).join(' · ')),
        item.summaryStatus === 'ok' ? h(React.Fragment, null,
          h('p', { className: 'ls-summary' }, item.summary),
          item.points?.length ? h('ul', { className: 'ls-points' }, item.points.map((point, index) => h('li', { key: index }, point))) : null,
          item.highlights?.length ? h('div', { className: 'ls-highlights' }, item.highlights.map((highlight, index) =>
            h('div', { key: index, className: 'ls-highlight' }, h('span', { className: 'ls-time' }, highlight.time), h('span', null, highlight.note)))) : null,
          h('div', { className: 'ls-footer' }, [
            item.subtitle?.lanDoc || item.subtitle?.lan ? `${t('subtitleFrom')}: ${item.subtitle.lanDoc || item.subtitle.lan}` : '',
            item.model ? `${t('modelLabel')}: ${item.model.provider}/${item.model.model}` : '',
          ].filter(Boolean).join(' · '))) : null,
        item.summaryStatus === 'no_subtitle' ? h('p', { className: 'ls-muted', style: { margin: '10px 0 0' } }, `${item.message || ''} ${t('noSubtitleHint')}`) : null,
        item.summaryStatus === 'error' ? h('p', { className: 'ls-error-text', style: { marginTop: 10 } }, `${item.message || ''} ${t('itemErrorHint')}`) : null,
        h('div', { style: { marginTop: 10 } }, h('a', { className: 'ls-link', href: item.url, target: '_blank', rel: 'noreferrer noopener', style: { fontSize: 12 } }, `${t('openVideo')} ↗`)));
    }

    function ReportView({ t, report }) {
      const overview = report.overview ?? {};
      const items = report.items ?? [];
      return h(React.Fragment, null,
        h('div', { className: 'ls-card' },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' } },
            h('h2', { className: 'ls-heading', style: { margin: 0 } }, `${report.date} ${t('reportTitle')}`),
            report.generatedAt ? h('span', { className: 'ls-muted' }, `${t('generatedAt')}: ${formatDateTime(report.generatedAt)}`) : null),
          h('div', { className: 'ls-grid2', style: { marginTop: 12 } },
            h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, String(overview.newVideos ?? 0)), h('div', { className: 'ls-muted' }, t('overviewNew'))),
            h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, String(overview.streamers ?? 0)), h('div', { className: 'ls-muted' }, t('overviewStreamers')))),
          overview.points?.length ? h('div', { style: { marginTop: 14 } },
            h('div', { className: 'ls-label', style: { fontWeight: 600, marginBottom: 2 } }, t('overviewTitle')),
            h('ul', { className: 'ls-points' }, overview.points.map((point, index) => h('li', { key: index }, point)))) : null,
          report.model ? h('div', { className: 'ls-muted', style: { marginTop: 12 } }, `${t('modelLabel')}: ${report.model.provider}/${report.model.model}`) : null),
        !items.length ? h('div', { className: 'ls-card ls-empty' }, t('emptyDay')) : items.map((item) => h(ReportItem, { key: item.bvid, t, item })));
    }

    function ReportsTab({ t, ctx, status, refresh, notify }) {
      const [date, setDate] = useState(status.yesterday || status.today || '');
      const [report, setReport] = useState(null);
      const [loading, setLoading] = useState(false);
      const [generating, setGenerating] = useState(false);
      const [error, setError] = useState(null);

      const loadReport = useCallback(async (target) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) { setReport(null); return; }
        setLoading(true); setError(null);
        try { const result = await rpcCall(ctx, 'report.get', { date: target }); setReport(result.report ?? null); }
        catch (err) { setError(errorMessage(err)); }
        finally { setLoading(false); }
      }, [ctx]);

      useEffect(() => { loadReport(date); }, [date, loadReport]);

      const onGenerate = async () => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setError(t('invalidDate')); return; }
        setGenerating(true); setError(null);
        try {
          const result = await rpcCall(ctx, 'report.generate', { date });
          const nextReport = result.report ?? null;
          setReport(nextReport);
          if (nextReport?.items?.length) notify('ok', t('reportGenerated'));
          else notify('info', t('emptyDay'));
          await refresh({ silent: true });
        } catch (err) { setError(errorMessage(err)); notify('error', errorMessage(err)); }
        finally { setGenerating(false); }
      };
      const dates = status.reports ?? [];
      return h(React.Fragment, null,
        h('div', { className: 'ls-card' },
          h('div', { className: 'ls-section-title' }, t('reportTitle')),
          h('p', { className: 'ls-muted', style: { margin: '0 0 4px' } }, t('reportHint')),
          h('div', { className: 'ls-row', style: { marginTop: 12 } },
            h('div', { className: 'ls-field' },
              h('label', { className: 'ls-label', htmlFor: 'ls-report-date' }, t('dateLabel')),
              h('input', { id: 'ls-report-date', className: 'ls-input', type: 'date', value: date, max: status.today || status.yesterday, onChange: (event) => setDate(event.target.value) })),
            h('button', { type: 'button', className: 'ls-btn', disabled: loading || generating, onClick: () => loadReport(date) }, loading ? t('reportLoading') : t('viewReport')),
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: generating || loading, onClick: onGenerate }, generating ? t('generating') : t('generateReport'))),
          status.today && date === status.today ? h('p', { className: 'ls-muted', style: { margin: '8px 0 0' } }, t('todayHint')) : null,
          generating ? h('p', { className: 'ls-muted', style: { margin: '10px 0 0' } }, t('generatingHint')) : null,
          error ? h('div', { className: 'ls-banner ls-banner-error', style: { margin: '12px 0 0' }, role: 'alert' }, error) : null),
        dates.length ? h('div', { className: 'ls-date-row' },
          h('span', { className: 'ls-muted' }, `${t('reportsList')}:`),
          dates.map((item) => h('button', { key: item.date, type: 'button', className: `ls-chip ls-chip-button${item.date === date ? ' ls-chip-selected' : ''}`, onClick: () => setDate(item.date) }, item.date))) : null,
        loading ? h('div', { className: 'ls-muted', style: { padding: '12px 2px' } }, t('reportLoading'))
          : report ? h(ReportView, { t, report }) : h('div', { className: 'ls-card ls-empty' }, t('noReport')));
    }

    function SubscriptionCard({ t, ctx, sub, refresh, notify, loggedIn, busyMid, onSync }) {
      const initialMode = sub.filters?.mode ?? 'keywords';
      const initialKeywords = (sub.filters?.keywords ?? []).join(', ');
      const initialSeason = sub.filters?.seasonId ?? '';
      const [editing, setEditing] = useState(false);
      const [mode, setMode] = useState(initialMode);
      const [keywords, setKeywords] = useState(initialKeywords);
      const [seasonId, setSeasonId] = useState(initialSeason);
      const [saving, setSaving] = useState(false);
      const busy = Boolean(busyMid && busyMid.startsWith(`${sub.mid}:`));
      const filterSummary = initialMode === 'all' ? t('modeAll') : initialMode === 'collection' ? `${t('modeCollection')} ${sub.filters.seasonId}` : `${initialKeywords || t('noKeywords')}`;
      const resetDraft = () => { setMode(initialMode); setKeywords(initialKeywords); setSeasonId(initialSeason); };

      const onSave = async () => {
        if (mode === 'collection' && !/^\d+$/.test(String(seasonId).trim())) { notify('error', t('invalidSeason')); return; }
        setSaving(true);
        try {
          await rpcCall(ctx, 'subscriptions.update', { mid: sub.mid, mode, keywords: mode === 'keywords' ? keywords : undefined, seasonId: mode === 'collection' ? seasonId : undefined });
          notify('ok', t('saved')); setEditing(false); await refresh({ silent: true });
        } catch (err) { notify('error', errorMessage(err)); }
        finally { setSaving(false); }
      };
      const onRemove = async () => {
        if (typeof window !== 'undefined' && !window.confirm(t('removeConfirm'))) return;
        setSaving(true);
        try { await rpcCall(ctx, 'subscriptions.remove', { mid: sub.mid }); notify('ok', t('removed')); await refresh({ silent: true }); }
        catch (err) { notify('error', errorMessage(err)); }
        finally { setSaving(false); }
      };

      return h('div', { className: 'ls-card' },
        h('div', { className: 'ls-sub-head' },
          sub.face ? h('img', { className: 'ls-avatar', src: sub.face, alt: '', loading: 'lazy' }) : null,
          h('div', { style: { flex: 1, minWidth: 150 } },
            h('div', { className: 'ls-sub-name' }, sub.name || `UID ${sub.mid}`),
            h('div', { className: 'ls-meta' }, `UID ${sub.mid} · ${filterSummary}`))),
        h('div', { className: 'ls-meta', style: { marginTop: 8 } }, `${t('lastSync')}: ${sub.lastSyncAt ? formatDateTime(sub.lastSyncAt) : t('neverSynced')}`),
        sub.lastError ? h('div', { className: 'ls-error-text' }, `${t('lastError')}: ${sub.lastError}`) : null,
        editing ? h('div', { className: 'ls-edit-box' },
          h(FilterFieldSet, { t, idPrefix: `ls-edit-${sub.mid}`, mode, setMode, keywords, setKeywords, seasonId, setSeasonId }),
          h('div', { className: 'ls-row', style: { marginTop: 10 } },
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: saving, onClick: onSave }, saving ? t('saving') : t('save')),
            h('button', { type: 'button', className: 'ls-btn', disabled: saving, onClick: () => { resetDraft(); setEditing(false); } }, t('cancel')))) : null,
        h('div', { className: 'ls-row', style: { marginTop: 10 } },
          h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: busy || !loggedIn, onClick: () => onSync(sub, 'new') }, busyMid === `${sub.mid}:new` ? t('syncing') : t('syncNow')),
          h('button', { type: 'button', className: 'ls-btn', disabled: busy || !loggedIn, onClick: () => onSync(sub, 'backfill') }, busyMid === `${sub.mid}:backfill` ? t('syncing') : t('backfillBtn')),
          h('button', { type: 'button', className: 'ls-btn', disabled: saving, onClick: () => { if (editing) { resetDraft(); setEditing(false); } else setEditing(true); } }, editing ? t('cancel') : t('editFilters')),
          h('button', { type: 'button', className: 'ls-btn ls-btn-danger', disabled: saving, onClick: onRemove }, t('remove'))));
    }

    function SubscriptionsTab({ t, ctx, status, refresh, notify, goAccount }) {
      const loggedIn = Boolean(status.hasCredential && status.account && !status.account.needsRelogin);
      const [mid, setMid] = useState('');
      const [mode, setMode] = useState('keywords');
      const [keywords, setKeywords] = useState(DEFAULT_KEYWORDS.join(', '));
      const [seasonId, setSeasonId] = useState('');
      const [adding, setAdding] = useState(false);
      const [busyMid, setBusyMid] = useState(null);

      const onAdd = async () => {
        const clean = String(mid).trim();
        if (!/^\d+$/.test(clean) || Number(clean) <= 0) { notify('error', t('invalidUid')); return; }
        if (mode === 'collection' && !/^\d+$/.test(String(seasonId).trim())) { notify('error', t('invalidSeason')); return; }
        setAdding(true);
        try {
          const sub = await rpcCall(ctx, 'subscriptions.add', { mid: Number(clean), mode, keywords: mode === 'keywords' ? keywords : undefined, seasonId: mode === 'collection' ? seasonId.trim() : undefined });
          setMid('');
          notify('ok', `${t('subscriptionAdded')} ${sub.name || `UID ${sub.mid}`}`);
          await refresh({ silent: true });
          try {
            const sync = await rpcCall(ctx, 'sync', { mid: sub.mid, mode: 'new' });
            notify('ok', `${t('subscriptionAdded')} ${syncSummary(sync, t)}`);
          } catch (err) { notify('error', `${t('syncFailed')}: ${errorMessage(err)}`); }
          await refresh({ silent: true });
        } catch (err) { notify('error', errorMessage(err)); }
        finally { setAdding(false); }
      };

      const onSync = async (sub, syncMode) => {
        setBusyMid(`${sub.mid}:${syncMode}`);
        try {
          const result = await rpcCall(ctx, 'sync', syncMode === 'backfill' ? { mid: sub.mid, mode: 'backfill', days: 3 } : { mid: sub.mid, mode: 'new' });
          notify('ok', `${syncMode === 'backfill' ? `${t('backfillBtn')}: ` : ''}${syncSummary(result, t)}`);
          await refresh({ silent: true });
        } catch (err) { notify('error', `${t('syncFailed')}: ${errorMessage(err)}`); }
        finally { setBusyMid(null); }
      };

      const subscriptions = status.subscriptions ?? [];
      return h(React.Fragment, null,
        !loggedIn ? h('div', { className: 'ls-banner ls-banner-warn', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' } },
          h('span', null, t('subsLoginNeeded')),
          h('button', { type: 'button', className: 'ls-btn', onClick: goAccount }, t('goAccount'))) : null,
        h('div', { className: 'ls-card' },
          h('h2', { className: 'ls-heading' }, t('addTitle')),
          h('label', { className: 'ls-label', htmlFor: 'ls-add-uid' }, t('uidLabel')),
          h('input', { id: 'ls-add-uid', className: 'ls-input', style: { maxWidth: 280 }, value: mid, inputMode: 'numeric', placeholder: t('uidPlaceholder'), onChange: (event) => setMid(event.target.value) }),
          h('div', { style: { marginTop: 10 } },
            h(FilterFieldSet, { t, idPrefix: 'ls-add', mode, setMode, keywords, setKeywords, seasonId, setSeasonId })),
          h('div', { style: { marginTop: 12 } },
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: adding || !loggedIn, onClick: onAdd }, adding ? t('adding') : t('addButton'))),
          h('p', { className: 'ls-muted', style: { margin: '8px 0 0' } }, t('subsHint'))),
        h('h2', { className: 'ls-heading', style: { marginTop: 18 } }, t('subsTitle')),
        subscriptions.length ? subscriptions.map((sub) => h(SubscriptionCard, { key: sub.mid, t, ctx, sub, refresh, notify, loggedIn, busyMid, onSync }))
          : h('div', { className: 'ls-card ls-empty' }, t('subsEmpty')));
    }

    function AccountTab({ t, ctx, status, refresh, notify }) {
      const [login, setLogin] = useState(null);
      const [qrLoading, setQrLoading] = useState(false);
      const [busy, setBusy] = useState(false);
      const [message, setMessage] = useState('');
      const account = status.account;
      const needsLogin = !status.hasCredential || !account || account.needsRelogin;

      const startLogin = async () => {
        setQrLoading(true); setMessage('');
        try {
          const data = await rpcCall(ctx, 'login.start');
          setLogin({ ...data, status: 'waiting', message: '' });
        } catch (err) { setMessage(errorMessage(err)); notify('error', errorMessage(err)); }
        finally { setQrLoading(false); }
      };

      const loginKey = login?.qrcodeKey;
      const loginStatus = login?.status;
      useEffect(() => {
        if (!loginKey || ['confirmed', 'expired', 'error'].includes(loginStatus)) return undefined;
        let stopped = false;
        let timer = null;
        const tick = async () => {
          if (stopped) return;
          try {
            const result = await rpcCall(ctx, 'login.poll', { qrcodeKey: loginKey });
            if (stopped) return;
            if (result.status === 'confirmed') {
              stopped = true;
              setLogin((previous) => previous ? { ...previous, status: 'confirmed', account: result.account } : previous);
              setMessage(t('loginSuccess'));
              notify('ok', t('loginSuccess'));
              await refresh({ silent: true });
              return;
            }
            setLogin((previous) => previous ? { ...previous, status: result.status, message: result.message || '' } : previous);
            if (result.status === 'expired' || result.status === 'error') { stopped = true; return; }
          } catch (err) {
            if (stopped) return;
            stopped = true;
            setLogin((previous) => previous ? { ...previous, status: 'error', message: errorMessage(err) } : previous);
            setMessage(errorMessage(err));
          }
          if (!stopped) timer = setTimeout(tick, 2200);
        };
        timer = setTimeout(tick, 1800);
        return () => { stopped = true; if (timer) clearTimeout(timer); };
        // t is intentionally not a dependency: polling should not restart if the render function changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [loginKey, loginStatus, ctx, refresh, notify]);

      const logout = async () => {
        if (typeof window !== 'undefined' && !window.confirm(t('logoutConfirm'))) return;
        setBusy(true);
        try {
          await rpcCall(ctx, 'login.logout');
          setLogin(null); setMessage('');
          notify('ok', t('loggedOut'));
          await refresh({ silent: true });
        } catch (err) { notify('error', errorMessage(err)); }
        finally { setBusy(false); }
      };

      const qrStatusText = login?.status === 'waiting' ? t('qrWaiting') : login?.status === 'scanned' ? t('qrScanned') : login?.status === 'expired' ? t('qrExpired') : login?.status === 'error' ? (login.message || t('qrError')) : '';
      return h(React.Fragment, null,
        h('div', { className: 'ls-card' },
          h('h2', { className: 'ls-heading' }, t('accountTitle')),
          h('p', { className: 'ls-muted', style: { margin: '0 0 4px' } }, t('accountHint')),
          account ? h('div', { className: 'ls-account-row' },
            account.face ? h('img', { className: 'ls-avatar', src: account.face, alt: '' }) : null,
            h('div', null,
              h('div', { className: 'ls-sub-name' }, account.uname || `UID ${account.mid}`),
              h('div', { className: 'ls-meta' }, `UID ${account.mid} · ${needsLogin ? t('loginInvalid') : t('loggedIn')}`))) : h('div', { className: 'ls-sub-name', style: { marginTop: 12 } }, t('notLoggedInTitle')),
          needsLogin && !account ? h('p', { className: 'ls-muted' }, t('notLoggedInHint')) : null,
          h('p', { className: 'ls-muted' }, `${t('accountDefaultModel')}: ${status.defaultModel ? `${status.defaultModel.provider}/${status.defaultModel.model}` : t('noModel')}`),
          h('p', { className: 'ls-muted' }, t('refreshLoginNote')),
          h('div', { className: 'ls-row', style: { marginTop: 12 } },
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: qrLoading, onClick: startLogin }, qrLoading ? t('gettingQr') : (login ? t('refreshQr') : t('getQr'))),
            account ? h('button', { type: 'button', className: 'ls-btn ls-btn-danger', disabled: busy, onClick: logout }, busy ? t('signingOut') : t('logout')) : null)),
        login && login.status !== 'confirmed' ? h('div', { className: 'ls-card' },
          h('h3', { className: 'ls-heading' }, t('scanTitle')),
          h('div', { className: 'ls-qr' },
            login.image ? h('img', { className: 'ls-qr-img', src: login.image, alt: t('qrAlt') }) : null,
            h('div', { style: { flex: 1, minWidth: 180 } },
              h('p', { style: { margin: 0 } }, t('qrInstruction')),
              h('p', { className: 'ls-qr-status', role: 'status' }, qrStatusText)))) : null,
        login?.status === 'confirmed' ? h('div', { className: 'ls-banner ls-banner-ok' }, t('loginSuccess')) : null,
        message ? h('div', { className: 'ls-muted', role: 'status' }, message) : null);
    }

    function LivePage({ t, ctx }) {
      const [status, setStatus] = useState(null);
      const [loading, setLoading] = useState(true);
      const [loadError, setLoadError] = useState(null);
      const [tab, setTab] = useState('reports');
      const [feedback, setFeedback] = useState(null);
      const feedbackTimer = useRef(null);
      const notify = useCallback((type, text) => {
        setFeedback({ type, text });
        if (feedbackTimer.current) clearTimeout(feedbackTimer.current);
        feedbackTimer.current = setTimeout(() => setFeedback(null), 9000);
      }, []);
      useEffect(() => () => { if (feedbackTimer.current) clearTimeout(feedbackTimer.current); }, []);

      const refresh = useCallback(async (options = {}) => {
        if (!options.silent) setLoading(true);
        try {
          const next = await rpcCall(ctx, 'status');
          setStatus(next); setLoadError(null);
          return next;
        } catch (error) {
          if (options.throwOnError) throw error;
          setLoadError(errorMessage(error));
          return null;
        } finally { if (!options.silent) setLoading(false); }
      }, [ctx]);

      useEffect(() => { refresh(); }, [refresh]);

      if (!status && loading) return h('div', { className: 'ls-page' }, h('style', null, CSS), h('div', { className: 'ls-muted' }, t('loading')));
      if (!status) return h('div', { className: 'ls-page' }, h('style', null, CSS),
        h('div', { className: 'ls-banner ls-banner-error', role: 'alert' }, loadError || t('loadFailed')),
        h('button', { type: 'button', className: 'ls-btn', disabled: loading, onClick: () => refresh() }, t('retry')));

      const tabs = [{ id: 'reports', key: 'tabReports' }, { id: 'subscriptions', key: 'tabSubscriptions' }, { id: 'account', key: 'tabAccount' }];
      return h('div', { className: 'ls-page' }, h('style', null, CSS),
        h('div', { className: 'ls-top' },
          h('div', null,
            h('h1', { className: 'ls-title' }, t('panelTitle')),
            h('p', { className: 'ls-subtitle' }, t('panelSubtitle'))),
          h('div', { className: 'ls-top-actions' },
            h('span', { className: 'ls-chip' }, status.account ? (status.account.uname || `UID ${status.account.mid}`) : t('notLoggedInChip')),
            h('button', { type: 'button', className: 'ls-btn', disabled: loading, onClick: () => { setFeedback(null); refresh(); } }, loading ? t('refreshing') : t('refresh')))),
        h('div', { className: 'ls-tabs', role: 'tablist' }, tabs.map((item) => h('button', {
          key: item.id, type: 'button', role: 'tab', 'aria-selected': tab === item.id, className: 'ls-tab',
          onClick: () => { setTab(item.id); setFeedback(null); },
        }, t(item.key)))),
        feedback ? h('div', { className: `ls-banner ${feedback.type === 'error' ? 'ls-banner-error' : feedback.type === 'info' ? 'ls-banner-warn' : 'ls-banner-ok'}`, role: 'status' }, feedback.text) : null,
        loadError ? h('div', { className: 'ls-banner ls-banner-error', role: 'alert' }, loadError) : null,
        tab === 'reports' ? h(ReportsTab, { t, ctx, status, refresh, notify }) : null,
        tab === 'subscriptions' ? h(SubscriptionsTab, { t, ctx, status, refresh, notify, goAccount: () => setTab('account') }) : null,
        tab === 'account' ? h(AccountTab, { t, ctx, status, refresh, notify }) : null);
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [locale, dictionary] of Object.entries(dictionaries)) {
          ctx.effect(() => ctx.locale.register(NS, locale, dictionary));
        }
        const boundT = ctx.locale.bind(NS);

        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock', id: NS, order: 50, locale: NS,
        }, (props) => h(LiveSubscriberBadge, { ...props, ctx })));

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 20, locale: NS, label: () => boundT('panelLabel'),
        }, SidebarIcon));

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, (props) => h(LivePage, { ...props, ctx })));
      },
    };
  },
});
