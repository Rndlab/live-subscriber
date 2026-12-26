/**
 * Client half of Live Subscriber.
 * A main panel for reports/subscriptions/account, opened from the composer-dock shortcut.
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
        panelTitle: 'Live Subscriber',
        panelSubtitle: 'Follow Bilibili creators, sync uploads, livestream replays and creator dynamics, then turn Bilibili subtitles and original posts into illustrated daily reports with your DSH default model.',
        tabReports: 'Daily reports', tabSubscriptions: 'Subscriptions', tabAccount: 'Account', refresh: 'Refresh', refreshing: 'Refreshing…',
        loading: 'Loading…', loadFailed: 'Failed to load Live Subscriber.', retry: 'Retry', notLoggedInChip: 'Not signed in', open: 'Open',
        notLoggedInTitle: 'Not signed in to Bilibili',
        authGateTitle: 'Sign in to Bilibili to get started',
        authGateBody: 'Sign in to add subscriptions, sync creators and generate reports. Use the button below to open the Account page and get a login QR code automatically; existing reports and subscriptions stay readable.',
        authGateExpiredTitle: 'Your Bilibili sign-in has expired',
        authGateExpiredBody: 'Your Bilibili session has expired. Scan again to keep syncing subscriptions and generating reports. Use the button below to open the Account page and get a new login QR code automatically; existing reports and subscriptions stay readable.',
        authGateCta: 'Go to Account and sign in',
        authGateCtaRelogin: 'Scan again to sign in',
        reportLoginNeeded: 'Sign in to Bilibili first to generate a daily report or roundup.',
        loginExpiredChip: 'Sign-in expired',
        badgeLoginNeeded: 'Not signed in',
        badgeLoginExpired: 'Sign-in expired',
        badgeLoginTitle: 'Not signed in — click to open Live Subscriber and sign in',
        badgeExpiredTitle: 'Sign-in expired — click to open Live Subscriber and scan again',
        reportTitle: 'Daily report', reportHint: 'Pick a date to view or generate a report. The default is yesterday (Asia/Shanghai); today is also available for a partial report up to now. Videos with usable Bilibili subtitles get subtitle-based summaries; videos without subtitles get a short brief based only on title and duration. Creator dynamics enter the report and overview as original posts.',
        dateLabel: 'Report date', viewReport: 'View report', generateReport: 'Generate report', generating: 'Syncing and summarizing…', reportLoading: 'Reading report…',
        generatingHint: 'Syncing uploads, replay collections and creator dynamics first. Due subtitle retries run automatically; videos without subtitles get a short title-and-duration brief, never a fabricated content summary.', invalidDate: 'Please choose a valid date.',
        noReport: 'There is no report for this date yet. Click “Generate report” to create one.', emptyDay: 'No new collected videos or creator dynamics for this date; the model was not called.',
        reportsList: 'Existing reports', todayHint: 'Today is still in progress. Generating today covers 00:00 until the current moment; you can regenerate it later.',
        overviewTitle: 'Today at a glance', overviewNew: 'New collected videos', overviewDynamics: 'New creator dynamics', overviewStreamers: 'Creators covered',
        generatedAt: 'Generated', modelLabel: 'Model', subtitleFrom: 'Subtitles', statusOk: 'Summarized', statusNoSubtitle: 'No subtitles', statusError: 'Generation failed', statusDynamic: 'Original post',
        expandSummary: 'Show summary', collapseSummary: 'Hide summary', expandBrief: 'Show title brief', collapseBrief: 'Hide title brief', expandDynamic: 'Show original post', collapseDynamic: 'Hide original post',
        briefBasis: 'Title brief is based on the title, uploader and duration.', briefFailed: 'Title brief generation failed', noSubtitleHint: 'Bilibili has no usable Chinese subtitles for this video yet; subtitles will be retried automatically and a full summary generated when available.', retryNext: 'Next automatic retry', retryPaused: 'Automatic retry is paused; regenerate this report to try again now.',
        itemErrorHint: 'This item failed; it will be retried according to the subtitle retry schedule, or regenerate this report to try now.', openVideo: 'Open original video on Bilibili', openDynamic: 'Open original post on Bilibili', forwardedFrom: 'Forwarded from',
        includeDynamicsLabel: 'Include creator dynamics', includeDynamicsHint: 'Dynamics enter the report and today-at-a-glance as original posts (with images and forwarded quotes); they are not summarized individually by the model. Turn this off to collect videos only.', withDynamics: 'includes dynamics', withoutDynamics: 'no dynamics',
        exportMarkdown: 'Export Markdown', exporting: 'Exporting…', exported: 'Markdown downloaded.', downloadMarkdown: 'Download Markdown',
        aggregateTitle: 'Weekly / monthly roundup', aggregateHint: 'Builds a roundup from existing daily reports in a natural week (Mon–Sun) or natural month, only up to today. The DSH default model writes the period summary.', aggregateDateLabel: 'Roundup date within the period', periodWeek: 'Natural week (Mon–Sun)', periodMonth: 'Natural month', aggregateButton: 'Generate roundup', aggregating: 'Generating roundup…', aggregateResult: 'Roundup result', aggregateGenerated: 'Roundup generated.',
        roundupWeek: 'Weekly report', roundupMonth: 'Monthly report', aggregateSummaryTitle: 'Period summary', aggregatePointsTitle: 'Period highlights', aggregateSourcesTitle: 'Source daily reports', aggregateStatDays: 'Days with reports', viewMarkdownSource: 'View Markdown source',
        reportGenerated: 'Report generated.', viewReportFailed: 'Could not read the report.',
        subsTitle: 'Subscriptions', subsHint: 'After subscribing, only new uploads, standalone livestream-replay collections/lists, and (when enabled) creator dynamics are followed. “Backfill last 3 days” also fetches recent content and automatically generates or refreshes reports for its publication dates.',
        addTitle: 'Add a subscription', accountInputLabel: 'Bilibili UID or username', accountInputPlaceholder: 'Numeric UID (e.g. 2), or a username / nickname keyword', accountInputHint: 'A numeric UID adds that creator directly. A username or nickname keyword searches candidates: confirm the right account, then click “Subscribe”.', filterModeLabel: 'Which uploads to collect',
        modeKeywords: 'Match keywords', modeAll: 'All uploads', modeCollection: 'One collection only', keywordsLabel: 'Keywords (comma or line break separated)', seasonLabel: 'Collection ID',
        defaultKeywordsNote: 'Default keywords: 直播回放, 录播, 直播录像, 直播实录, 字幕版, 全程回放. Matches title, description, tags and category.',
        keywordsHint: 'Keywords are matched against title, description, tags and category.', collectionHint: 'Only uploads in this collection are collected; no keyword filtering.',
        autoReplayHint: '“Match keywords” and “All uploads” also check this creator’s standalone livestream-replay collections and lists, even when those replays are hidden from the upload list.',
        addButton: 'Add subscription', adding: 'Adding…', subsEmpty: 'No subscriptions yet. Enter a Bilibili UID or username above to subscribe.', subsLoginNeeded: 'Sign in to Bilibili before adding or syncing subscriptions.', subsInputRequired: 'Please enter a Bilibili UID or username.',
        searchButton: 'Search creators', searching: 'Searching…',
        searchResultsTitle: 'Search results', searchTotalLabel: 'Found', searchCountUnit: 'matching creators', searchMoreHint: 'Only the first page of candidates is shown; enter a more exact username to narrow the list.',
        searchNoResults: 'No Bilibili creator matched this username search.', searchSubscribed: 'Subscribed', searchSubscribe: 'Subscribe',
        searchFansLabel: 'followers', searchVideosLabel: 'posts',
        goAccount: 'Go to Account', syncNow: 'Sync new uploads', syncing: 'Syncing…', backfillBtn: 'Backfill last 3 days', editFilters: 'Edit rules', save: 'Save', cancel: 'Cancel',
        remove: 'Unsubscribe', removeConfirm: 'Unsubscribe this creator? Existing reports will be kept.', removed: 'Subscription removed.', saved: 'Saved.',
        lastSync: 'Last synced', neverSynced: 'Never', lastError: 'Last error', noKeywords: 'No keywords', subscriptionAdded: 'Subscribed.', syncFailed: 'Sync failed', syncPartial: 'Sync finished',
        reportsUpdated: 'Reports generated or updated', reportDatesFailed: 'Failed to generate reports for', backfillNoReports: 'No collected videos or creator dynamics in the backfill window belong to a report; no report was generated.',
        invalidUid: 'Please enter a numeric Bilibili UID.', invalidSeason: 'Collection mode needs a numeric collection ID.', saving: 'Saving…',
        accountTitle: 'Bilibili account', accountHint: 'Sign in by scanning a QR code with the Bilibili mobile app. Cookies are stored only in this machine’s DSH credential store and are never returned or shown in this page.',
        notLoggedInHint: 'A login QR code is fetched automatically for the Account page. Scan and confirm it in the Bilibili mobile app; if it expires, get a new one below.', loginExpiredAutoHint: 'A new login QR code is fetched automatically below. Scan and confirm it in the Bilibili mobile app; existing reports and subscriptions stay readable.', scanTitle: 'Sign in with Bilibili app',
        getQr: 'Get login QR code', refreshQr: 'Get a new QR code', gettingQr: 'Generating QR code…', qrInstruction: 'Scan with the Bilibili app, then confirm on your phone.',
        qrWaiting: 'Waiting for scan…', qrScanned: 'Scanned. Confirm on your phone…', qrExpired: 'This QR code expired. Get a new one.', qrError: 'Sign-in failed. Get a new QR code.',
        qrAlt: 'Bilibili login QR code', loginSuccess: 'Signed in.', logout: 'Sign out', logoutConfirm: 'Sign out of Bilibili? Subscriptions remain, but you need to sign in again to sync or generate reports.',
        relogin: 'Scan again', loginInvalid: 'Your Bilibili session is no longer valid. Please scan again below.', loggedIn: 'Signed in', signingOut: 'Signing out…', loggedOut: 'Signed out.',
        refreshLoginNote: 'When Bilibili reports an expired session, the plugin first tries Bilibili’s own refresh flow. If that fails, please sign in again with a QR code.',
        accountDefaultModel: 'Current default model', noModel: 'No default model configured', yesterdayLabel: 'Yesterday (Asia/Shanghai)',
        notificationsTitle: 'DSH notifications', notificationsLabel: 'Show subscription notifications in the bottom bar',
        notificationsHint: 'When a new upload, creator dynamic or livestream start is detected, the Live Subscriber pill at the bottom scrolls a brief notice. Click it or wait 30 seconds to stop. Notifications appear only inside DSH; no system desktop notifications are sent.',
        notificationsOn: 'Notifications enabled.', notificationsOff: 'Notifications disabled.', notificationTitle: 'Click to stop this notification',
        badgeTitle: 'Open the Live Subscriber report panel', loadStatusFailed: 'Could not load status.',
      },
      zh: {
        panelTitle: 'Live Subscriber',
        panelSubtitle: '订阅 B 站 UP 主，同步普通投稿、直播回放与 UP 主动态；取用 B 站自身字幕，用 DSH 默认模型生成图文日报。',
        tabReports: '日报', tabSubscriptions: '订阅', tabAccount: '账号', refresh: '刷新', refreshing: '刷新中…',
        loading: '正在加载…', loadFailed: '加载 Live Subscriber 失败。', retry: '重试', notLoggedInChip: '未登录', open: '打开',
        notLoggedInTitle: '尚未登录 B 站',
        authGateTitle: '登录 B 站账号，开始使用',
        authGateBody: '登录后才能添加订阅、同步 UP 主更新和生成日报。点击下方按钮前往账号页，自动获取登录二维码；已有日报和订阅仍可查看。',
        authGateExpiredTitle: 'B 站登录已失效，请重新扫码',
        authGateExpiredBody: 'B 站登录已失效，重新扫码后才能继续同步订阅和生成日报。点击下方按钮前往账号页，自动获取新的登录二维码；已有日报和订阅仍可查看。',
        authGateCta: '去账号页登录',
        authGateCtaRelogin: '重新扫码登录',
        reportLoginNeeded: '请先登录 B 站账号，再生成日报或聚合报告。',
        loginExpiredChip: '登录已失效',
        badgeLoginNeeded: '未登录',
        badgeLoginExpired: '登录已失效',
        badgeLoginTitle: '未登录，点击打开 Live Subscriber 登录',
        badgeExpiredTitle: '登录已失效，点击打开 Live Subscriber 重新扫码',
        reportTitle: '图文日报', reportHint: '选择日期生成或查看日报。默认是昨天（Asia/Shanghai）；也可以选择今天，生成截至当前时刻的当日版本。有字幕的视频按字幕逐条总结；无可用字幕的视频会根据标题与时长给出简要提示；UP 主动态按原文直接进入日报与今日速览。',
        dateLabel: '日报日期', viewReport: '查看已有日报', generateReport: '生成日报', generating: '正在追新并总结…', reportLoading: '正在读取日报…',
        generatingHint: '会先同步投稿、回放合集与动态；到期的字幕重试会自动处理，没有可用字幕的视频会根据标题与时长给出简要提示。', invalidDate: '请选择有效日期。',
        noReport: '这一天还没有日报。点击“生成日报”即可创建。', emptyDay: '这一天没有已收录的新增视频或 UP 主动态，未调用模型。',
        reportsList: '已有日报', todayHint: '今天尚未结束：现在生成的是 00:00 至当前时刻的当日版本，稍后可以重新生成。',
        overviewTitle: '今日速览', overviewNew: '新增已收录视频', overviewDynamics: '新增 UP 主动态', overviewStreamers: '涉及 UP 主',
        generatedAt: '生成时间', modelLabel: '模型', subtitleFrom: '字幕来源', statusOk: '已总结', statusNoSubtitle: '无可用字幕', statusError: '生成失败', statusDynamic: '动态原文',
        expandSummary: '展开总结', collapseSummary: '收起总结', expandBrief: '展开标题速览', collapseBrief: '收起标题速览', expandDynamic: '展开动态原文', collapseDynamic: '收起动态原文',
        briefBasis: '标题速览根据标题、UP 主和时长整理。', briefFailed: '标题速览生成失败', noSubtitleHint: 'B 站暂未提供可用中文字幕；字幕可用后会自动重试并生成完整总结。', retryNext: '下次自动重试', retryPaused: '自动重试已暂停，重新生成该日期日报可立即重试。',
        itemErrorHint: '这一条暂时失败；到期后会自动重试，也可以重新生成该日期日报立即重试。', openVideo: '打开 B 站原视频', openDynamic: '打开 B 站原动态', forwardedFrom: '转发自',
        includeDynamicsLabel: '收录 UP 主动态', includeDynamicsHint: '动态按原文（含配图、转发引用）进入日报与今日速览，不逐条调用模型总结；关闭后只收录视频。', withDynamics: '含动态', withoutDynamics: '不含动态',
        exportMarkdown: '导出 Markdown', exporting: '正在导出…', exported: '已导出 Markdown 文件。', downloadMarkdown: '下载 Markdown',
        aggregateTitle: '周报 / 月报聚合', aggregateHint: '将所选自然周（周一起）或自然月内已有的日报聚合成一份周期报告，只统计到当天。需要调用 DSH 默认模型撰写周期摘要。', aggregateDateLabel: '聚合依据日期（落在所选周期内）', periodWeek: '自然周（周一起）', periodMonth: '自然月', aggregateButton: '生成周报/月报', aggregating: '正在生成聚合…', aggregateResult: '聚合结果', aggregateGenerated: '聚合报告已生成。',
        roundupWeek: '周报', roundupMonth: '月报', aggregateSummaryTitle: '周期摘要', aggregatePointsTitle: '周期要点', aggregateSourcesTitle: '来源日报', aggregateStatDays: '已生成日报', viewMarkdownSource: '查看 Markdown 源文',
        reportGenerated: '日报已生成。', viewReportFailed: '读取日报失败。',
        subsTitle: '订阅管理', subsHint: '添加后从此刻开始只追新内容：普通投稿、单独存放直播回放的合集与列表，以及收录开关开启时的 UP 主动态。需要补最近几天时，请手动点某个订阅的“回填最近 3 天”，回填后会自动按日报归属日期生成或更新对应日期的日报（普通投稿和动态按 B 站发布时间；直播回放按标题里的真实直播日期）。',
        addTitle: '添加订阅', accountInputLabel: 'UP 主 UID 或用户名', accountInputPlaceholder: '输入数字 UID（如 2），或用户名 / 昵称关键词', accountInputHint: '输入数字 UID 并添加会直接订阅；输入用户名或昵称关键词会搜索候选，确认是目标账号后再点「订阅」。', filterModeLabel: '收录规则',
        modeKeywords: '按关键词识别', modeAll: '收录全部投稿', modeCollection: '只跟指定合集', keywordsLabel: '关键词（逗号或换行分隔）', seasonLabel: '合集 ID',
        defaultKeywordsNote: '默认关键词：直播回放、录播、直播录像、直播实录、字幕版、全程回放。匹配标题、简介、标签和分区。',
        keywordsHint: '关键词会匹配标题、简介、标签和分区。', collectionHint: '只收录这个合集里的投稿，不再按关键词筛选。',
        autoReplayHint: '“按关键词识别”和“收录全部投稿”还会自动检查该 UP 主单独存放直播回放的合集与列表，即使回放不显示在普通投稿里。',
        addButton: '添加订阅', adding: '正在添加…', subsEmpty: '还没有订阅。在上方输入 UP 主 UID 或用户名吧。', subsLoginNeeded: '登录 B 站后才能添加和同步订阅。', subsInputRequired: '请输入 UP 主 UID 或用户名。',
        searchButton: '搜索 UP 主', searching: '正在搜索…',
        searchResultsTitle: '搜索结果', searchTotalLabel: '找到', searchCountUnit: '位匹配用户', searchMoreHint: '仅显示第一页候选；请输入更准确的用户名缩小范围。',
        searchNoResults: '没有找到匹配的 B 站用户，请换个关键词试试。', searchSubscribed: '已订阅', searchSubscribe: '订阅',
        searchFansLabel: '粉丝', searchVideosLabel: '投稿',
        goAccount: '去账号页登录', syncNow: '立即追新', syncing: '同步中…', backfillBtn: '回填最近 3 天', editFilters: '编辑规则', save: '保存', cancel: '取消',
        remove: '取消订阅', removeConfirm: '确定取消订阅这个 UP 主吗？已有历史日报会保留。', removed: '已取消订阅。', saved: '已保存。',
        lastSync: '上次同步', neverSynced: '还没同步', lastError: '上次错误', noKeywords: '无关键词', subscriptionAdded: '已添加订阅。', syncFailed: '同步失败', syncPartial: '同步完成',
        reportsUpdated: '已按日报归属日期生成/更新日报', reportDatesFailed: '以下日期的日报生成失败', backfillNoReports: '回填窗口内没有可归入日报的已收录视频或动态，本次没有生成日报。',
        invalidUid: '请输入有效的数字 UID。', invalidSeason: '合集订阅需要填写数字合集 ID。', saving: '正在保存…',
        accountTitle: 'B 站账号', accountHint: '使用手机 B 站 App 扫码登录。Cookie 只保存在本机 DSH 凭据库，由插件在需要时向 B 站刷新，页面和工具都不会返回或显示它。',
        notLoggedInHint: '进入账号页后会自动获取登录二维码，请用手机 B 站 App 扫码并确认；二维码过期可点击下方按钮重新获取。', loginExpiredAutoHint: '正在下方自动重新获取登录二维码，请用手机 B 站 App 扫码并确认；已有日报和订阅仍可查看。', scanTitle: '使用 B 站 App 扫码登录',
        getQr: '获取登录二维码', refreshQr: '重新获取二维码', gettingQr: '正在获取二维码…', qrInstruction: '请用 B 站 App 扫码，并在手机上确认登录。',
        qrWaiting: '等待扫码…', qrScanned: '已扫码，请在手机上确认…', qrExpired: '二维码已过期，请重新获取。', qrError: '登录失败，请重新获取二维码。',
        qrAlt: 'B 站登录二维码', loginSuccess: '登录成功。', logout: '退出登录', logoutConfirm: '确定退出 B 站账号吗？退出后订阅仍在，但需要重新登录才能同步和生成日报。',
        relogin: '重新扫码登录', loginInvalid: 'B 站登录已失效，请在下方重新扫码登录。', loggedIn: '已登录', signingOut: '正在退出…', loggedOut: '已退出登录。',
        refreshLoginNote: '当 B 站接口提示登录过期时，插件会先尝试 B 站的刷新流程；若刷新失败，需要重新扫码。',
        accountDefaultModel: '当前默认模型', noModel: '未配置默认模型', yesterdayLabel: '昨天（Asia/Shanghai）',
        notificationsTitle: 'DSH 内通知', notificationsLabel: '在底部栏显示订阅通知',
        notificationsHint: '发现新投稿、UP 主动态或订阅的主播开播时，底部 Live Subscriber 胶囊会滚动显示一条简短通知；点击或等待 30 秒即停止。通知只在 DSH 内显示，不发送系统桌面通知。',
        notificationsOn: '已开启通知。', notificationsOff: '已关闭通知。', notificationTitle: '点击停止通知',
        badgeTitle: '打开 Live Subscriber 日报面板', loadStatusFailed: '无法加载状态。',
      },
    };

    const TICKER_CSS = `
      .ls-ticker-window{display:inline-block;max-width:260px;min-width:0;overflow:hidden;white-space:nowrap;vertical-align:bottom;text-align:left;}
      .ls-ticker-track{display:inline-block;padding-left:100%;white-space:nowrap;font-weight:500;color:var(--dsw-alias-label-primary);animation:ls-ticker-scroll 15s linear infinite;will-change:transform;}
      .ls-ticker-window:hover .ls-ticker-track{animation-play-state:paused;}
      @keyframes ls-ticker-scroll{from{transform:translateX(0);}to{transform:translateX(-100%);}}
      @media (prefers-reduced-motion:reduce){.ls-ticker-track{animation-duration:30s;}}
      .ls-ticker-auth{display:inline-flex;align-items:center;gap:4px;font-weight:600;color:var(--dsw-alias-state-danger-primary,#d33);white-space:nowrap;}
      .ls-ticker-auth-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none;}
    `;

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
      .ls-btn-spinner{width:13px;height:13px;flex:none;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:ls-btn-spin .7s linear infinite;}
      @keyframes ls-btn-spin{to{transform:rotate(360deg);}}
      @media (prefers-reduced-motion:reduce){.ls-btn-spinner{animation:none;}}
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
      .ls-points li{margin:5px 0;line-height:1.75;}
      .ls-points li::marker{color:var(--dsw-alias-brand-primary);font-weight:600;}
      .ls-item-title{font-size:15px;font-weight:600;line-height:1.5;margin:0 0 4px;}
      .ls-meta{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;}
      .ls-byline{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-top:2px;min-height:22px;}
      .ls-byline-dot{opacity:.55;}
      .ls-mention{display:inline-flex;align-items:center;gap:4px;margin:0 2px;font-weight:650;color:var(--dsw-alias-label-primary);white-space:nowrap;vertical-align:baseline;}
      .ls-mention-avatar{width:18px;height:18px;border-radius:50%;object-fit:cover;flex:none;overflow:hidden;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);vertical-align:middle;}
      .ls-mention-avatar-fallback{display:inline-flex;align-items:center;justify-content:center;font-size:10px;line-height:1;font-weight:650;color:var(--dsw-alias-label-secondary);}
      .ls-mention-name{font-weight:650;color:var(--dsw-alias-label-primary);}
      .ls-summary{margin:12px 0 0;font-size:14px;line-height:1.85;overflow-wrap:anywhere;}
      .ls-dyn-text{margin:10px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.85;}
      .ls-overview{margin-top:14px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1);}
      .ls-roundup-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;}
      .ls-roundup-period{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);margin:0 0 2px;}
      .ls-roundup-title{font-size:17px;font-weight:650;line-height:1.4;margin:0;}
      .ls-roundup-section{margin-top:16px;}
      .ls-roundup-section .ls-section-title{margin:0 0 2px;}
      .ls-roundup .ls-summary{margin-top:6px;}
      .ls-source-dates{display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:16px;padding-top:12px;border-top:1px solid var(--dsw-alias-border-l1);}
      .ls-raw{margin-top:12px;}
      .ls-raw summary{cursor:pointer;color:var(--dsw-alias-label-secondary);font-size:12px;}
      .ls-disclosure{margin-top:10px;}
      .ls-disclosure>summary{display:inline-flex;align-items:center;gap:6px;cursor:pointer;list-style:none;padding:3px 0;font-size:13px;font-weight:600;line-height:1.5;color:var(--dsw-alias-brand-primary);user-select:none;border-radius:6px;}
      .ls-disclosure>summary::-webkit-details-marker{display:none;}
      .ls-disclosure>summary::before{content:"";display:inline-block;width:0;height:0;border-top:4px solid transparent;border-bottom:4px solid transparent;border-left:5px solid currentColor;transform-origin:35% 50%;transition:transform .15s ease;}
      .ls-disclosure[open]>summary::before{transform:rotate(90deg);}
      .ls-disclosure>summary:hover{text-decoration:underline;}
      .ls-disclosure>summary:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ls-disclosure-state-open{display:none;}
      .ls-disclosure[open] .ls-disclosure-state-open{display:inline;}
      .ls-disclosure[open] .ls-disclosure-state-closed{display:none;}
      .ls-disclosure-body{padding-top:2px;}
      .ls-images{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-top:10px;}
      .ls-images img{display:block;width:100%;height:120px;object-fit:cover;border-radius:8px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);}
      .ls-origin{margin-top:10px;padding:8px 12px;border-left:3px solid var(--dsw-alias-border-l2);border-radius:0 8px 8px 0;background:var(--dsw-alias-bg-base);font-size:13px;}
      .ls-origin .ls-images img{height:90px;}
      .ls-preview{margin:10px 0 0;white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit;font-size:13px;line-height:1.75;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:8px;padding:12px;max-height:420px;overflow:auto;}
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
      .ls-search-results{margin-top:14px;padding-top:4px;}
      .ls-search-result{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--dsw-alias-border-l1);}
      .ls-search-result-main{flex:1;min-width:0;}
      ${TICKER_CSS}
      .ls-error-text{color:var(--dsw-alias-state-danger-primary,#d33);font-size:12px;margin-top:4px;word-break:break-word;}
      .ls-edit-box{margin-top:12px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);}
      .ls-account-row{display:flex;align-items:center;gap:10px;margin:12px 0 4px;}
      .ls-qr{display:flex;align-items:center;gap:20px;flex-wrap:wrap;}
      .ls-qr-img{width:200px;height:200px;border-radius:10px;background:#fff;padding:8px;border:1px solid var(--dsw-alias-border-l1);}
      .ls-qr-status{font-weight:600;margin:8px 0 0;}
      .ls-qr-pending{display:flex;align-items:center;justify-content:center;flex:none;width:200px;height:200px;padding:16px;border-radius:10px;border:1px dashed var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);font-size:13px;text-align:center;background:var(--dsw-alias-bg-base);}
      .ls-auth-hero{display:flex;align-items:center;justify-content:space-between;gap:14px 18px;flex-wrap:wrap;margin:0 0 16px;padding:16px 18px;border:1px solid var(--dsw-alias-brand-primary);border-radius:12px;background:var(--dsw-alias-bg-layer-1);}
      .ls-auth-hero-expired{border-color:var(--dsw-alias-state-danger-primary,#d33);}
      .ls-auth-hero-main{display:flex;align-items:flex-start;gap:12px;flex:1;min-width:240px;}
      .ls-auth-hero-icon{display:inline-flex;align-items:center;justify-content:center;flex:none;width:36px;height:36px;border-radius:50%;font-size:19px;background:var(--dsw-alias-bg-layer-2);}
      .ls-auth-hero-title{margin:0 0 4px;font-size:17px;line-height:1.45;font-weight:650;letter-spacing:-0.005em;}
      .ls-auth-hero-body{margin:0;font-size:13px;line-height:1.7;color:var(--dsw-alias-label-secondary);max-width:760px;}
      .ls-auth-hero-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:none;}
      .ls-auth-hero-cta{padding:9px 20px;font-size:14px;font-weight:600;border-radius:9px;}
      .ls-auth-hero-account .ls-account-row{margin-top:10px;}
      .ls-auth-inline-hint{display:inline-block;margin:8px 0 0;padding:6px 10px;border-radius:8px;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l2);}
      .ls-chip-auth-warn{border-color:var(--dsw-alias-state-danger-primary,#d33);color:var(--dsw-alias-state-danger-primary,#d33);font-weight:600;}
      .ls-chip-auth-signed-out{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);font-weight:600;}
      .ls-ticker-auth{display:inline-flex;align-items:center;gap:4px;font-weight:600;color:var(--dsw-alias-state-danger-primary,#d33);white-space:nowrap;}
      .ls-ticker-auth-dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none;}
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

    function errorMessage(error) { return error?.message || '操作失败，请重试。'; }

    /**
     * Normalize the sign-in state from `status` (or the compact `auth` summary
     * returned by notifications.next) so every surface agrees on what counts as
     * signed in. A missing credential, a missing account or an account flagged
     * `needsRelogin` are all treated as not signed in; a leftover credential
     * without an account is treated as an expired session rather than a fresh
     * sign-out, so the UI asks the user to scan again.
     */
    function authState(status) {
      const hasCredential = Boolean(status?.hasCredential);
      const account = status?.account ?? null;
      const needsRelogin = Boolean(account?.needsRelogin) || Boolean(hasCredential && !account);
      return { hasCredential, account, needsRelogin, signedIn: Boolean(hasCredential && account && !account.needsRelogin) };
    }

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

    function escapeRegExp(value) {
      return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    /**
     * Build inline creator mentions from the current subscriptions. Besides the
     * full display name, also accept a leading Han nickname when the creator
     * mixes a Chinese nickname with a Latin/Japanese suffix (for example
     * 灰泽满Hazel → 灰泽满 and 素素です → 素素), because model-written prose often
     * shortens those names. Unknown text is left completely untouched.
     */
    function buildMentionCreators(subscriptions) {
      const terms = new Map();
      for (const sub of Array.isArray(subscriptions) ? subscriptions : []) {
        const name = typeof sub?.name === 'string' ? sub.name.trim() : '';
        if (!name) continue;
        const face = typeof sub?.face === 'string' ? sub.face : '';
        const candidates = [name];
        const leadingHan = name.match(/^[\u3400-\u9fff]+/)?.[0];
        if (leadingHan && leadingHan.length >= 2 && leadingHan.length < name.length) candidates.push(leadingHan);
        for (const term of candidates) {
          const key = term.toLocaleLowerCase();
          if (!terms.has(key)) terms.set(key, { term, name, face });
        }
      }
      return [...terms.values()].sort((a, b) => b.term.length - a.term.length);
    }

    function findCreator(creators, name) {
      const key = String(name ?? '').trim().toLocaleLowerCase();
      if (!key) return null;
      return (Array.isArray(creators) ? creators : []).find((creator) =>
        creator.term.toLocaleLowerCase() === key || creator.name.toLocaleLowerCase() === key) ?? null;
    }

    function MentionAvatar({ name, face }) {
      if (face) {
        return h('img', { className: 'ls-mention-avatar', src: face, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' });
      }
      const initial = Array.from(String(name ?? '').trim())[0] || '·';
      return h('span', { className: 'ls-mention-avatar ls-mention-avatar-fallback', 'aria-hidden': true }, initial);
    }

    /** Render an author attribution: circular avatar + bold creator name. */
    function CreatorMention({ name, creators }) {
      const label = String(name ?? '').trim() || 'Bilibili';
      const creator = findCreator(creators, label);
      return h('span', { className: 'ls-mention' },
        h(MentionAvatar, { name: creator?.name || label, face: creator?.face || '' }),
        h('strong', { className: 'ls-mention-name' }, label));
    }

    /**
     * Replace every mention of a subscribed creator in arbitrary report prose
     * with an inline circular avatar followed by the bold name. Plain text is
     * preserved byte-for-byte (including whitespace/newlines) when nothing matches.
     */
    function MentionText({ text, creators }) {
      if (typeof text !== 'string' || !text) return text ?? null;
      const lookup = new Map();
      for (const creator of Array.isArray(creators) ? creators : []) {
        const term = typeof creator?.term === 'string' ? creator.term.trim() : '';
        if (!term) continue;
        const key = term.toLocaleLowerCase();
        if (!lookup.has(key)) lookup.set(key, creator);
      }
      if (!lookup.size) return text;
      const expression = [...lookup.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp).join('|');
      const pattern = new RegExp(expression, 'gi');
      const parts = [];
      let cursor = 0;
      let index = 0;
      let match;
      while ((match = pattern.exec(text)) !== null) {
        if (!match[0]) { pattern.lastIndex += 1; continue; }
        if (match.index > cursor) parts.push(text.slice(cursor, match.index));
        const creator = lookup.get(match[0].toLocaleLowerCase());
        parts.push(h('span', { key: `mention-${index++}`, className: 'ls-mention' },
          h(MentionAvatar, { name: creator?.name || match[0], face: creator?.face || '' }),
          h('strong', { className: 'ls-mention-name' }, match[0])));
        cursor = match.index + match[0].length;
      }
      if (!parts.length) return text;
      if (cursor < text.length) parts.push(text.slice(cursor));
      return h(React.Fragment, null, parts);
    }

    function AuthorLine({ name, pubdate, durationSec, creators }) {
      const date = formatPubdate(pubdate);
      const duration = durationSec === undefined || durationSec === null ? '' : formatDuration(durationSec);
      const metaParts = [date, duration].filter(Boolean);
      return h('div', { className: 'ls-byline' },
        h(CreatorMention, { name, creators }),
        metaParts.length ? h('span', { className: 'ls-meta ls-byline-dot', 'aria-hidden': true }, '·') : null,
        metaParts.length ? h('span', { className: 'ls-meta' }, metaParts.join(' · ')) : null);
    }

    function downloadMarkdown(text, filename) {
      if (typeof document === 'undefined') return;
      const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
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
      const lines = [`检查 ${result.checked ?? 0} 条投稿${collections ? `及 ${collections} 个回放合集/列表` : ''}、${result.dynamicsChecked ?? 0} 条动态，新收录 ${result.added ?? 0} 条视频、${result.dynamicsAdded ?? 0} 条动态。`];
      for (const item of result.results ?? []) {
        if (!item.ok) continue;
        if (item.added || item.dynamics?.added) lines.push(`UID ${item.mid}：新增 ${item.added ?? 0} 条视频、${item.dynamics?.added ?? 0} 条动态`);
        // Sync may finish with warnings (e.g. a feed hit the page cap before
        // reaching the baseline). They are part of the result the Host returns
        // and must be visible where the user triggered the sync, not only in
        // the tool output.
        for (const warning of item.warnings ?? []) if (warning) lines.push(`⚠ ${warning}`);
      }
      if (result.subtitleRetry?.checked) lines.push(`字幕自动重试：检查 ${result.subtitleRetry.checked} 条，恢复 ${result.subtitleRetry.ready ?? 0} 条。`);
      for (const item of result.retryReports ?? []) {
        if (item.ok) lines.push(`字幕恢复后已更新 ${item.date} 日报。`);
      }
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

    function AuthGateBanner({ t, auth, onLogin }) {
      const expired = Boolean(auth?.needsRelogin);
      return h('section', {
        className: `ls-auth-hero${expired ? ' ls-auth-hero-expired' : ''}`,
        'data-auth-state': expired ? 'expired' : 'signed-out',
        'aria-label': t(expired ? 'authGateExpiredTitle' : 'authGateTitle'),
      },
      h('div', { className: 'ls-auth-hero-main' },
        h('span', { className: 'ls-auth-hero-icon', 'aria-hidden': true }, h(SignalMark)),
        h('div', { style: { flex: 1, minWidth: 220 } },
          h('h2', { className: 'ls-auth-hero-title' }, t(expired ? 'authGateExpiredTitle' : 'authGateTitle')),
          h('p', { className: 'ls-auth-hero-body' }, t(expired ? 'authGateExpiredBody' : 'authGateBody')))),
      h('button', {
        id: 'ls-auth-hero-cta', type: 'button', className: 'ls-btn ls-btn-primary ls-auth-hero-cta',
        onClick: onLogin,
      }, t(expired ? 'authGateCtaRelogin' : 'authGateCta')));
    }

    function LiveSubscriberTicker({ t, notification, auth, onClick }) {
      const active = Boolean(notification?.text);
      const authHint = !active && auth && !auth.signedIn ? t(auth.needsRelogin ? 'badgeLoginExpired' : 'badgeLoginNeeded') : '';
      const title = active ? t('notificationTitle') : authHint ? t(auth.needsRelogin ? 'badgeExpiredTitle' : 'badgeLoginTitle') : t('badgeTitle');
      const fontDelta = 'var(--dsh-content-font-delta-secondary, 0px)';
      return h(React.Fragment, null,
        h('style', null, TICKER_CSS),
        h('button', {
          type: 'button', title, onClick, 'data-auth-state': authHint ? (auth.needsRelogin ? 'expired' : 'signed-out') : undefined,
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
        active ? h(React.Fragment, null,
          h('span', { 'aria-hidden': true, style: { color: 'var(--dsw-alias-label-secondary)', opacity: 0.72 } }, '·'),
          h('span', { className: 'ls-ticker-window', role: 'status', 'aria-live': 'polite', title: notification.text },
            h('span', { key: notification.id, className: 'ls-ticker-track' }, notification.text)))
          : authHint ? h(React.Fragment, null,
            h('span', { 'aria-hidden': true, style: { color: 'var(--dsw-alias-label-secondary)', opacity: 0.72 } }, '·'),
            h('span', { className: `ls-ticker-auth${auth.needsRelogin ? ' ls-ticker-auth-expired' : ''}`, role: 'status' },
              h('span', { className: 'ls-ticker-auth-dot', 'aria-hidden': true }), authHint)) : null));
    }

    function LiveSubscriberBadge({ t, ctx }) {
      const [notification, setNotification] = useState(null);
      const [auth, setAuth] = useState(null);
      const dismissRef = useRef(null);
      const open = () => {
        try {
          const layout = typeof ctx.get === 'function' ? ctx.get('layout') : ctx.layout;
          layout?.selectPanel?.(PANEL_ID);
        } catch { /* Keep the badge silent if the host panel is unavailable. */ }
      };

      useEffect(() => {
        let stopped = false;
        let timer = null;
        const poll = async () => {
          try {
            const result = await rpcCall(ctx, 'notifications.next');
            if (stopped) return;
            const nextAuth = result?.auth ?? null;
            setAuth((previous) => {
              if (previous === nextAuth) return previous;
              if (previous && nextAuth && previous.signedIn === nextAuth.signedIn && previous.needsRelogin === nextAuth.needsRelogin) return previous;
              return nextAuth;
            });
            const next = result?.enabled ? result.notification : null;
            if (!next || dismissRef.current !== next.id) {
              setNotification((previous) => {
                if (!next) return previous ? null : previous;
                if (previous && previous.id === next.id) {
                  return previous.expiresAt === next.expiresAt ? previous : next;
                }
                return next;
              });
            }
          } catch { /* Notifications are best-effort; the regular shortcut keeps working. */ }
          if (!stopped) timer = setTimeout(poll, 2000);
        };
        void poll();
        return () => { stopped = true; if (timer) clearTimeout(timer); };
      }, [ctx]);

      const notificationId = notification?.id ?? null;
      const notificationExpiresAt = notification?.expiresAt ?? null;
      useEffect(() => {
        if (!notificationId || !Number.isFinite(Number(notificationExpiresAt))) return undefined;
        const timer = setTimeout(() => {
          setNotification((previous) => previous && previous.id === notificationId ? null : previous);
        }, Math.max(0, Number(notificationExpiresAt) - Date.now()));
        return () => clearTimeout(timer);
      }, [notificationId, notificationExpiresAt]);

      const onClick = () => {
        if (!notification) { open(); return; }
        const id = notification.id;
        dismissRef.current = id;
        setNotification(null);
        void rpcCall(ctx, 'notifications.dismiss', { id }).catch(() => {}).finally(() => {
          if (dismissRef.current === id) dismissRef.current = null;
        });
      };

      return h(LiveSubscriberTicker, { t, notification, auth, onClick });
    }

    function FilterFieldSet({ t, mode, setMode, keywords, setKeywords, seasonId, setSeasonId, includeDynamics, setIncludeDynamics, idPrefix }) {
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
        mode !== 'collection' ? h('div', { className: 'ls-muted', style: { marginTop: 8, maxWidth: 720 } }, t('autoReplayHint')) : null,
        h('div', { style: { marginTop: 12, maxWidth: 720 } },
          h('label', { className: 'ls-label', style: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' } },
            h('input', { type: 'checkbox', checked: Boolean(includeDynamics), onChange: (event) => setIncludeDynamics(event.target.checked) }),
            h('span', null, t('includeDynamicsLabel'))),
          h('div', { className: 'ls-muted', style: { marginTop: 4 } }, t('includeDynamicsHint'))));
    }

    function ReportImages({ urls }) {
      const images = (Array.isArray(urls) ? urls : []).filter(Boolean);
      return images.length ? h('div', { className: 'ls-images' }, images.map((url, index) =>
        h('img', { key: index, src: url, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' }))) : null;
    }

    function DisclosureToggle({ t, expandKey, collapseKey }) {
      return h('summary', null,
        h('span', { className: 'ls-disclosure-state-closed' }, t(expandKey)),
        h('span', { className: 'ls-disclosure-state-open' }, t(collapseKey)));
    }

    function DynamicReportItem({ t, item, creators = [] }) {
      const origin = item.origin;
      return h('article', { className: 'ls-card' },
        h('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 } },
          h('h3', { className: 'ls-item-title' }, h('a', { className: 'ls-link', href: item.url, target: '_blank', rel: 'noreferrer noopener' }, h(MentionText, { text: item.title || t('statusDynamic'), creators }))),
          h('span', { className: 'ls-badge', style: { color: 'var(--dsw-alias-brand-primary)' } }, t('statusDynamic'))),
        h(AuthorLine, { name: item.ownerName, pubdate: item.pubdate, creators }),
        h('details', { className: 'ls-disclosure ls-dynamic-disclosure' },
          h(DisclosureToggle, { t, expandKey: 'expandDynamic', collapseKey: 'collapseDynamic' }),
          h('div', { className: 'ls-disclosure-body' },
            item.text ? h('p', { className: 'ls-dyn-text' }, h(MentionText, { text: item.text, creators })) : null,
            h(ReportImages, { urls: item.images }),
            origin ? h('div', { className: 'ls-origin' },
              h('div', { style: { fontWeight: 600 } }, h(MentionText, { text: `${t('forwardedFrom')} @${origin.authorName || 'Bilibili'}`, creators })),
              origin.title ? h('div', { style: { marginTop: 4 } }, origin.video && origin.url
                ? h('a', { className: 'ls-link', href: origin.url, target: '_blank', rel: 'noreferrer noopener' }, h(MentionText, { text: origin.title, creators })) : h(MentionText, { text: origin.title, creators })) : null,
              origin.text ? h('p', { className: 'ls-dyn-text' }, h(MentionText, { text: origin.text, creators })) : null,
              h(ReportImages, { urls: origin.images })) : null,
            h('div', { style: { marginTop: 10 } }, h('a', { className: 'ls-link', href: item.url, target: '_blank', rel: 'noreferrer noopener', style: { fontSize: 12 } }, `${t('openDynamic')} ↗`)))));
    }

    function ReportItem({ t, item, creators = [] }) {
      if (item.kind === 'dynamic') return h(DynamicReportItem, { t, item, creators });
      const badgeClass = item.summaryStatus === 'ok' ? 'ls-badge-ok' : item.summaryStatus === 'error' ? 'ls-badge-error' : 'ls-badge-warn';
      const badgeText = item.summaryStatus === 'ok' ? t('statusOk') : item.summaryStatus === 'no_subtitle' ? t('statusNoSubtitle') : t('statusError');
      const retryText = (item.summaryStatus === 'no_subtitle' || item.summaryStatus === 'error')
        ? (item.retryAt ? `${t('retryNext')}: ${formatDateTime(item.retryAt)}` : (Number(item.attempts) > 0 ? t('retryPaused') : '')) : '';
      const hasTitleBrief = item.summaryStatus === 'no_subtitle' && Boolean(item.brief?.summary);
      const briefModel = hasTitleBrief && item.brief.model?.provider && item.brief.model?.model
        ? `${item.brief.model.provider}/${item.brief.model.model}` : '';
      return h('article', { className: 'ls-card' },
        h('div', { style: { display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 } },
          h('h3', { className: 'ls-item-title' }, h('a', { className: 'ls-link', href: item.url, target: '_blank', rel: 'noreferrer noopener' }, h(MentionText, { text: item.title, creators }))),
          h('span', { className: `ls-badge ${badgeClass}` }, badgeText)),
        h(AuthorLine, { name: item.ownerName, pubdate: item.pubdate, durationSec: item.durationSec, creators }),
        item.summaryStatus === 'ok' ? h('details', { className: 'ls-disclosure ls-summary-disclosure' },
          h(DisclosureToggle, { t, expandKey: 'expandSummary', collapseKey: 'collapseSummary' }),
          h('div', { className: 'ls-disclosure-body' },
            h('p', { className: 'ls-summary' }, h(MentionText, { text: item.summary, creators })),
            item.points?.length ? h('ul', { className: 'ls-points' }, item.points.map((point, index) => h('li', { key: index }, h(MentionText, { text: point, creators })))) : null,
            item.highlights?.length ? h('div', { className: 'ls-highlights' }, item.highlights.map((highlight, index) =>
              h('div', { key: index, className: 'ls-highlight' }, h('span', { className: 'ls-time' }, highlight.time), h('span', null, h(MentionText, { text: highlight.note, creators }))))) : null,
            h('div', { className: 'ls-footer' }, [
              item.subtitle?.lanDoc || item.subtitle?.lan ? `${t('subtitleFrom')}: ${item.subtitle.lanDoc || item.subtitle.lan}` : '',
              item.model ? `${t('modelLabel')}: ${item.model.provider}/${item.model.model}` : '',
            ].filter(Boolean).join(' · ')))) : null,
        hasTitleBrief ? h('details', { className: 'ls-disclosure ls-summary-disclosure' },
          h(DisclosureToggle, { t, expandKey: 'expandBrief', collapseKey: 'collapseBrief' }),
          h('div', { className: 'ls-disclosure-body' },
            h('p', { className: 'ls-summary' }, h(MentionText, { text: item.brief.summary, creators })),
            h('div', { className: 'ls-footer' }, [
              t('briefBasis'),
              briefModel ? `${t('modelLabel')}: ${briefModel}` : '',
            ].filter(Boolean).join(' ')))) : null,
        item.summaryStatus === 'no_subtitle' ? h('p', { className: 'ls-muted', style: { margin: '10px 0 0' } }, t('noSubtitleHint')) : null,
        item.summaryStatus === 'no_subtitle' && item.briefError ? h('p', { className: 'ls-error-text', style: { marginTop: 6 } }, `${t('briefFailed')}: ${item.briefError}`) : null,
        item.summaryStatus === 'error' ? h('p', { className: 'ls-error-text', style: { marginTop: 10 } }, `${item.message || ''} ${t('itemErrorHint')}`) : null,
        retryText ? h('p', { className: 'ls-muted', style: { margin: '6px 0 0' } }, retryText) : null,
        h('div', { style: { marginTop: 10 } }, h('a', { className: 'ls-link', href: item.url, target: '_blank', rel: 'noreferrer noopener', style: { fontSize: 12 } }, `${t('openVideo')} ↗`)));
    }

    function ReportView({ t, report, creators = [] }) {
      const overview = report.overview ?? {};
      const items = report.items ?? [];
      return h(React.Fragment, null,
        h('div', { className: 'ls-card' },
          h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' } },
            h('h2', { className: 'ls-heading', style: { margin: 0 } }, `${report.date} ${t('reportTitle')}`),
            report.generatedAt ? h('span', { className: 'ls-muted' }, `${t('generatedAt')}: ${formatDateTime(report.generatedAt)}`) : null),
          h('div', { className: 'ls-grid2', style: { marginTop: 12 } },
            h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, String(overview.newVideos ?? 0)), h('div', { className: 'ls-muted' }, t('overviewNew'))),
            h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, String(overview.newDynamics ?? 0)), h('div', { className: 'ls-muted' }, t('overviewDynamics'))),
            h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, String(overview.streamers ?? 0)), h('div', { className: 'ls-muted' }, t('overviewStreamers')))),
          overview.points?.length ? h('div', { className: 'ls-overview' },
            h('div', { className: 'ls-label', style: { fontWeight: 600, marginBottom: 2 } }, t('overviewTitle')),
            h('ul', { className: 'ls-points' }, overview.points.map((point, index) => h('li', { key: index }, h(MentionText, { text: point, creators }))))) : null,
          report.model ? h('div', { className: 'ls-muted', style: { marginTop: 12 } }, `${t('modelLabel')}: ${report.model.provider}/${report.model.model}`) : null),
        !items.length ? h('div', { className: 'ls-card ls-empty' }, t('emptyDay')) : items.map((item) => h(ReportItem, { key: item.kind === 'dynamic' ? `d:${item.id}` : (item.bvid || item.id), t, item, creators })));
    }

    function AggregateView({ t, aggregate, markdown, creators = [], currentDate, onDownload, onPickDate }) {
      const stats = aggregate.stats ?? {};
      const range = aggregate.from === aggregate.to ? aggregate.from : `${aggregate.from} ~ ${aggregate.to}`;
      const periodTitle = t(aggregate.period === 'month' ? 'roundupMonth' : 'roundupWeek');
      return h('div', { className: 'ls-card', style: { marginTop: 14 } },
        h('div', { className: 'ls-roundup-head' },
          h('div', null,
            h('div', { className: 'ls-roundup-period' }, t(aggregate.period === 'month' ? 'periodMonth' : 'periodWeek')),
            h('h3', { className: 'ls-roundup-title' }, `${periodTitle} · ${range}`)),
          h('div', { className: 'ls-top-actions' },
            aggregate.generatedAt ? h('span', { className: 'ls-muted' }, `${t('generatedAt')}: ${formatDateTime(aggregate.generatedAt)}`) : null,
            h('button', { type: 'button', className: 'ls-btn', onClick: onDownload }, t('downloadMarkdown')))),
        h('div', { className: 'ls-grid2', style: { marginTop: 12 } },
          h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, String(stats.newVideos ?? 0)), h('div', { className: 'ls-muted' }, t('overviewNew'))),
          h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, String(stats.newDynamics ?? 0)), h('div', { className: 'ls-muted' }, t('overviewDynamics'))),
          h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, String(stats.streamers ?? 0)), h('div', { className: 'ls-muted' }, t('overviewStreamers'))),
          h('div', { className: 'ls-stat' }, h('div', { className: 'ls-stat-value' }, `${stats.days ?? 0}/${stats.totalDays ?? 0}`), h('div', { className: 'ls-muted' }, t('aggregateStatDays')))),
        aggregate.summary ? h('div', { className: 'ls-roundup-section' },
          h('div', { className: 'ls-section-title' }, t('aggregateSummaryTitle')),
          h('p', { className: 'ls-summary' }, h(MentionText, { text: aggregate.summary, creators }))) : null,
        aggregate.points?.length ? h('div', { className: 'ls-roundup-section' },
          h('div', { className: 'ls-section-title' }, t('aggregatePointsTitle')),
          h('ul', { className: 'ls-points' }, aggregate.points.map((point, index) => h('li', { key: index }, h(MentionText, { text: point, creators }))))) : null,
        aggregate.sourceDates?.length ? h('div', { className: 'ls-source-dates' },
          h('span', { className: 'ls-muted' }, `${t('aggregateSourcesTitle')}:`),
          aggregate.sourceDates.map((value) => h('button', {
            key: value, type: 'button',
            className: `ls-chip ls-chip-button${value === currentDate ? ' ls-chip-selected' : ''}`,
            onClick: () => onPickDate?.(value),
          }, value))) : null,
        aggregate.model ? h('div', { className: 'ls-muted', style: { marginTop: 12 } }, `${t('modelLabel')}: ${aggregate.model.provider}/${aggregate.model.model}`) : null,
        markdown ? h('details', { className: 'ls-raw' },
          h('summary', null, t('viewMarkdownSource')),
          h('pre', { className: 'ls-preview' }, markdown)) : null);
    }

    function ReportsTab({ t, ctx, status, refresh, notify }) {
      const [date, setDate] = useState(status.yesterday || status.today || '');
      const [report, setReport] = useState(null);
      const [loading, setLoading] = useState(false);
      const [generating, setGenerating] = useState(false);
      const [error, setError] = useState(null);
      const [exporting, setExporting] = useState(false);
      const [period, setPeriod] = useState('week');
      const [aggregating, setAggregating] = useState(false);
      const [aggregate, setAggregate] = useState(null);
      const signedIn = authState(status).signedIn;

      const loadReport = useCallback(async (target) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) { setReport(null); return; }
        setLoading(true); setError(null);
        try { const result = await rpcCall(ctx, 'report.get', { date: target }); setReport(result.report ?? null); }
        catch (err) { setError(errorMessage(err)); }
        finally { setLoading(false); }
      }, [ctx]);

      useEffect(() => { loadReport(date); }, [date, loadReport]);

      const onGenerate = async () => {
        if (!signedIn) { const text = t('reportLoginNeeded'); setError(text); notify('info', text); return; }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { setError(t('invalidDate')); return; }
        setGenerating(true); setError(null);
        try {
          const result = await rpcCall(ctx, 'report.generate', { date });
          const nextReport = result.report ?? null;
          setReport(nextReport);
          if (nextReport?.items?.length) notify('ok', t('reportGenerated'));
          else notify('info', t('emptyDay'));
          await refresh({ silent: true });
        } catch (err) {
          setError(errorMessage(err)); notify('error', errorMessage(err));
          if (err?.code === 'AUTH_REQUIRED') await refresh({ silent: true });
        }
        finally { setGenerating(false); }
      };
      const onExport = async () => {
        setExporting(true); setError(null);
        try {
          const result = await rpcCall(ctx, 'report.export', { date });
          downloadMarkdown(result.markdown, result.filename);
          notify('ok', t('exported'));
        } catch (err) { setError(errorMessage(err)); notify('error', errorMessage(err)); }
        finally { setExporting(false); }
      };
      const onAggregate = async () => {
        if (!signedIn) { const text = t('reportLoginNeeded'); setError(text); notify('info', text); return; }
        setAggregating(true); setError(null);
        try {
          const result = await rpcCall(ctx, 'report.aggregate', { period, date });
          setAggregate(result);
          notify('ok', t('aggregateGenerated'));
          await refresh({ silent: true });
        } catch (err) {
          setError(errorMessage(err)); notify('error', errorMessage(err));
          if (err?.code === 'AUTH_REQUIRED') await refresh({ silent: true });
        }
        finally { setAggregating(false); }
      };
      const dates = status.reports ?? [];
      const creators = buildMentionCreators(status.subscriptions ?? []);
      return h(React.Fragment, null,
        h('div', { className: 'ls-card' },
          h('div', { className: 'ls-section-title' }, t('reportTitle')),
          h('p', { className: 'ls-muted', style: { margin: '0 0 4px' } }, t('reportHint')),
          signedIn ? null : h('p', { className: 'ls-auth-inline-hint', role: 'note' }, t('reportLoginNeeded')),
          h('div', { className: 'ls-row', style: { marginTop: 12 } },
            h('div', { className: 'ls-field' },
              h('label', { className: 'ls-label', htmlFor: 'ls-report-date' }, t('dateLabel')),
              h('input', { id: 'ls-report-date', className: 'ls-input', type: 'date', value: date, max: status.today || status.yesterday, onChange: (event) => setDate(event.target.value) })),
            h('button', { type: 'button', className: 'ls-btn', disabled: loading || generating, onClick: () => loadReport(date) }, loading ? t('reportLoading') : t('viewReport')),
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: generating || loading || !signedIn, 'aria-busy': generating ? 'true' : undefined, title: signedIn ? undefined : t('reportLoginNeeded'), onClick: onGenerate },
              generating ? h('span', { className: 'ls-btn-spinner', 'aria-hidden': 'true' }) : null,
              generating ? t('generating') : t('generateReport')),
            h('button', { type: 'button', className: 'ls-btn', disabled: exporting || !report, onClick: onExport }, exporting ? t('exporting') : t('exportMarkdown'))),
          status.today && date === status.today ? h('p', { className: 'ls-muted', style: { margin: '8px 0 0' } }, t('todayHint')) : null,
          generating ? h('p', { className: 'ls-muted', style: { margin: '10px 0 0' } }, t('generatingHint')) : null,
          error ? h('div', { className: 'ls-banner ls-banner-error', style: { margin: '12px 0 0' }, role: 'alert' }, error) : null),
        dates.length ? h('div', { className: 'ls-date-row' },
          h('span', { className: 'ls-muted' }, `${t('reportsList')}:`),
          dates.map((item) => h('button', { key: item.date, type: 'button', className: `ls-chip ls-chip-button${item.date === date ? ' ls-chip-selected' : ''}`, onClick: () => setDate(item.date) }, item.date))) : null,
        loading ? h('div', { className: 'ls-muted', style: { padding: '12px 2px' } }, t('reportLoading'))
          : report ? h(ReportView, { t, report, creators }) : h('div', { className: 'ls-card ls-empty' }, t('noReport')),
        h('div', { className: 'ls-card', style: { marginTop: 16 } },
          h('div', { className: 'ls-section-title' }, t('aggregateTitle')),
          h('p', { className: 'ls-muted', style: { margin: '0 0 4px' } }, t('aggregateHint')),
          h('div', { className: 'ls-row', style: { marginTop: 10 } },
            h('div', { className: 'ls-field', style: { maxWidth: 280 } },
              h('label', { className: 'ls-label', htmlFor: 'ls-aggregate-period' }, t('aggregateDateLabel')),
              h('select', { id: 'ls-aggregate-period', className: 'ls-input', value: period, onChange: (event) => setPeriod(event.target.value) },
                h('option', { value: 'week' }, t('periodWeek')),
                h('option', { value: 'month' }, t('periodMonth')))),
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: aggregating || !signedIn, title: signedIn ? undefined : t('reportLoginNeeded'), onClick: onAggregate }, aggregating ? t('aggregating') : t('aggregateButton'))),
          aggregate?.aggregate ? h(AggregateView, {
            t, aggregate: aggregate.aggregate, markdown: aggregate.markdown, creators, currentDate: date,
            onDownload: () => downloadMarkdown(aggregate.markdown, aggregate.filename),
            onPickDate: (value) => setDate(value),
          }) : null));
    }

    function SubscriptionCard({ t, ctx, sub, refresh, notify, loggedIn, busyMid, onSync }) {
      const initialMode = sub.filters?.mode ?? 'keywords';
      const initialKeywords = (sub.filters?.keywords ?? []).join(', ');
      const initialSeason = sub.filters?.seasonId ?? '';
      const initialIncludeDynamics = sub.filters?.includeDynamics !== false;
      const [editing, setEditing] = useState(false);
      const [mode, setMode] = useState(initialMode);
      const [keywords, setKeywords] = useState(initialKeywords);
      const [seasonId, setSeasonId] = useState(initialSeason);
      const [includeDynamics, setIncludeDynamics] = useState(initialIncludeDynamics);
      const [saving, setSaving] = useState(false);
      const busy = Boolean(busyMid && busyMid.startsWith(`${sub.mid}:`));
      const filterSummary = `${initialMode === 'all' ? t('modeAll') : initialMode === 'collection' ? `${t('modeCollection')} ${sub.filters.seasonId}` : `${initialKeywords || t('noKeywords')}`} · ${initialIncludeDynamics ? t('withDynamics') : t('withoutDynamics')}`;
      const resetDraft = () => { setMode(initialMode); setKeywords(initialKeywords); setSeasonId(initialSeason); setIncludeDynamics(initialIncludeDynamics); };

      const onSave = async () => {
        if (mode === 'collection' && !/^\d+$/.test(String(seasonId).trim())) { notify('error', t('invalidSeason')); return; }
        setSaving(true);
        try {
          await rpcCall(ctx, 'subscriptions.update', { mid: sub.mid, mode, keywords: mode === 'keywords' ? keywords : undefined, seasonId: mode === 'collection' ? seasonId : undefined, includeDynamics });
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
          h(FilterFieldSet, { t, idPrefix: `ls-edit-${sub.mid}`, mode, setMode, keywords, setKeywords, seasonId, setSeasonId, includeDynamics, setIncludeDynamics }),
          h('div', { className: 'ls-row', style: { marginTop: 10 } },
            h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: saving, onClick: onSave }, saving ? t('saving') : t('save')),
            h('button', { type: 'button', className: 'ls-btn', disabled: saving, onClick: () => { resetDraft(); setEditing(false); } }, t('cancel')))) : null,
        h('div', { className: 'ls-row', style: { marginTop: 10 } },
          h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: busy || !loggedIn, title: loggedIn ? undefined : t('subsLoginNeeded'), onClick: () => onSync(sub, 'new') }, busyMid === `${sub.mid}:new` ? t('syncing') : t('syncNow')),
          h('button', { type: 'button', className: 'ls-btn', disabled: busy || !loggedIn, title: loggedIn ? undefined : t('subsLoginNeeded'), onClick: () => onSync(sub, 'backfill') }, busyMid === `${sub.mid}:backfill` ? t('syncing') : t('backfillBtn')),
          h('button', { type: 'button', className: 'ls-btn', disabled: saving, onClick: () => { if (editing) { resetDraft(); setEditing(false); } else setEditing(true); } }, editing ? t('cancel') : t('editFilters')),
          h('button', { type: 'button', className: 'ls-btn ls-btn-danger', disabled: saving, onClick: onRemove }, t('remove'))));
    }

    function SubscriptionsTab({ t, ctx, status, refresh, notify }) {
      const loggedIn = authState(status).signedIn;
      const [query, setQuery] = useState('');
      const [mode, setMode] = useState('keywords');
      const [keywords, setKeywords] = useState(DEFAULT_KEYWORDS.join(', '));
      const [seasonId, setSeasonId] = useState('');
      const [includeDynamics, setIncludeDynamics] = useState(true);
      const [addingKey, setAddingKey] = useState(null);
      const [busyMid, setBusyMid] = useState(null);
      const [searching, setSearching] = useState(false);
      const [searchResult, setSearchResult] = useState(null);
      const searchSeq = useRef(0);
      const adding = addingKey !== null;
      const trimmedQuery = String(query).trim();
      // Pure digits are a UID; anything else is a username / nickname keyword to search.
      const isUidQuery = /^\d+$/.test(trimmedQuery);

      const invalidateSearch = () => {
        searchSeq.current += 1;
        setSearchResult(null);
        setSearching(false);
      };

      const onQueryChange = (event) => {
        setQuery(event.target.value);
        invalidateSearch();
      };

      const subscribe = async (cleanMid, busyKey) => {
        if (!loggedIn) { notify('info', t('subsLoginNeeded')); return; }
        const clean = String(cleanMid ?? '').trim();
        if (!/^\d+$/.test(clean) || !Number.isSafeInteger(Number(clean)) || Number(clean) <= 0) { notify('error', t('invalidUid')); return; }
        if (mode === 'collection' && !/^\d+$/.test(String(seasonId).trim())) { notify('error', t('invalidSeason')); return; }
        setAddingKey(busyKey);
        try {
          const sub = await rpcCall(ctx, 'subscriptions.add', { mid: Number(clean), mode, keywords: mode === 'keywords' ? keywords : undefined, seasonId: mode === 'collection' ? seasonId.trim() : undefined, includeDynamics });
          setQuery('');
          invalidateSearch();
          notify('ok', `${t('subscriptionAdded')} ${sub.name || `UID ${sub.mid}`}`);
          await refresh({ silent: true });
          try {
            const sync = await rpcCall(ctx, 'sync', { mid: sub.mid, mode: 'new' });
            notify('ok', `${t('subscriptionAdded')} ${syncSummary(sync, t)}`);
          } catch (err) { notify('error', `${t('syncFailed')}: ${errorMessage(err)}`); }
          await refresh({ silent: true });
        } catch (err) {
          notify('error', errorMessage(err));
          if (err?.code === 'AUTH_REQUIRED') await refresh({ silent: true });
        }
        finally { setAddingKey(null); }
      };

      const onSearch = async () => {
        if (!loggedIn) { notify('info', t('subsLoginNeeded')); return; }
        const keyword = String(query).trim();
        if (!keyword) { notify('error', t('subsInputRequired')); return; }
        const seq = ++searchSeq.current;
        setSearching(true);
        try {
          const result = await rpcCall(ctx, 'subscriptions.search', { keyword, page: 1 });
          if (seq === searchSeq.current) setSearchResult(result);
        } catch (err) {
          if (seq === searchSeq.current) notify('error', errorMessage(err));
          if (err?.code === 'AUTH_REQUIRED') await refresh({ silent: true });
        } finally {
          if (seq === searchSeq.current) setSearching(false);
        }
      };

      const onSubmitQuery = () => {
        if (!loggedIn) { notify('info', t('subsLoginNeeded')); return; }
        if (adding || searching) return;
        if (!trimmedQuery) { notify('error', t('subsInputRequired')); return; }
        if (isUidQuery) { void subscribe(trimmedQuery, 'uid'); return; }
        void onSearch();
      };

      const onSync = async (sub, syncMode) => {
        if (!loggedIn) { notify('info', t('subsLoginNeeded')); return; }
        setBusyMid(`${sub.mid}:${syncMode}`);
        try {
          const result = await rpcCall(ctx, 'sync', syncMode === 'backfill' ? { mid: sub.mid, mode: 'backfill', days: 3 } : { mid: sub.mid, mode: 'new' });
          notify('ok', `${syncMode === 'backfill' ? `${t('backfillBtn')}: ` : ''}${syncSummary(result, t)}`);
          await refresh({ silent: true });
        } catch (err) {
          notify('error', `${t('syncFailed')}: ${errorMessage(err)}`);
          if (err?.code === 'AUTH_REQUIRED') await refresh({ silent: true });
        }
        finally { setBusyMid(null); }
      };

      const subscriptions = status.subscriptions ?? [];
      let searchPanel = null;
      if (searchResult) {
        const items = Array.isArray(searchResult.items) ? searchResult.items : [];
        if (!items.length) {
          searchPanel = h('div', { className: 'ls-search-results' },
            h('div', { className: 'ls-muted' }, t('searchNoResults')));
        } else {
          const heading = h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' } },
            h('div', { className: 'ls-section-title' }, t('searchResultsTitle')),
            h('div', { className: 'ls-muted' }, `${t('searchTotalLabel')} ${searchResult.total} ${t('searchCountUnit')}`));
          const more = searchResult.total > items.length
            ? h('div', { className: 'ls-muted', style: { marginBottom: 4 } }, t('searchMoreHint')) : null;
          const rows = items.map((item) => h('div', { key: item.mid, className: 'ls-search-result' },
            item.face ? h('img', { className: 'ls-avatar', src: item.face, alt: '', loading: 'lazy', referrerPolicy: 'no-referrer' }) : null,
            h('div', { className: 'ls-search-result-main' },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' } },
                h('span', { className: 'ls-sub-name' }, item.uname),
                item.officialDesc ? h('span', { className: 'ls-chip' }, item.officialDesc) : null),
              h('div', { className: 'ls-meta' }, `UID ${item.mid} · ${item.fans} ${t('searchFansLabel')} · ${item.videos} ${t('searchVideosLabel')}`),
              item.sign ? h('div', { className: 'ls-muted', style: { marginTop: 2, overflowWrap: 'anywhere' } }, item.sign) : null),
            item.subscribed
              ? h('span', { className: 'ls-chip' }, t('searchSubscribed'))
              : h('button', {
                id: `ls-search-add-${item.mid}`, type: 'button', className: 'ls-btn ls-btn-primary', disabled: adding || searching || !loggedIn,
                title: loggedIn ? undefined : t('subsLoginNeeded'),
                onClick: () => subscribe(item.mid, `candidate:${item.mid}`),
              }, addingKey === `candidate:${item.mid}` ? t('adding') : t('searchSubscribe'))));
          searchPanel = h('div', { className: 'ls-search-results' }, heading, more, rows);
        }
      }
      return h(React.Fragment, null,
        h('div', { className: 'ls-card' },
          h('h2', { className: 'ls-heading' }, t('addTitle')),
          loggedIn ? null : h('p', { className: 'ls-auth-inline-hint', role: 'note' }, t('subsLoginNeeded')),
          h('label', { className: 'ls-label', htmlFor: 'ls-add-query' }, t('accountInputLabel')),
          h('div', { className: 'ls-row', style: { alignItems: 'center' } },
            h('input', {
              id: 'ls-add-query', className: 'ls-input', style: { maxWidth: 360 }, value: query,
              placeholder: t('accountInputPlaceholder'), onChange: onQueryChange, disabled: !loggedIn, title: loggedIn ? undefined : t('subsLoginNeeded'),
              onKeyDown: (event) => { if (event.key === 'Enter') { event.preventDefault(); onSubmitQuery(); } },
            }),
            h('button', { id: 'ls-add-submit', type: 'button', className: 'ls-btn ls-btn-primary', disabled: adding || searching || !loggedIn, title: loggedIn ? undefined : t('subsLoginNeeded'), onClick: onSubmitQuery },
              adding ? t('adding') : searching ? t('searching') : isUidQuery || !trimmedQuery ? t('addButton') : t('searchButton'))),
          h('p', { className: 'ls-muted', style: { margin: '8px 0 0' } }, t('accountInputHint')),
          h('div', { style: { marginTop: 10 } },
            h(FilterFieldSet, { t, idPrefix: 'ls-add', mode, setMode, keywords, setKeywords, seasonId, setSeasonId, includeDynamics, setIncludeDynamics })),
          searchPanel ? h('div', { style: { marginTop: 12 } }, searchPanel) : null,
          h('p', { className: 'ls-muted', style: { margin: '8px 0 0' } }, t('subsHint'))),
        h('h2', { className: 'ls-heading', style: { marginTop: 18 } }, t('subsTitle')),
        subscriptions.length ? subscriptions.map((sub) => h(SubscriptionCard, { key: sub.mid, t, ctx, sub, refresh, notify, loggedIn, busyMid, onSync }))
          : h('div', { className: 'ls-card ls-empty' }, t('subsEmpty')));
    }

    function AccountTab({ t, ctx, status, refresh, notify }) {
      const [login, setLogin] = useState(null);
      const [qrLoading, setQrLoading] = useState(false);
      const [busy, setBusy] = useState(false);
      const [notifBusy, setNotifBusy] = useState(false);
      const [message, setMessage] = useState('');
      const account = status.account;
      const auth = authState(status);
      const needsLogin = !auth.signedIn;
      const expired = auth.needsRelogin;
      const notificationsEnabled = status.notifications?.enabled !== false;

      const startLogin = async () => {
        setQrLoading(true); setMessage('');
        try {
          const data = await rpcCall(ctx, 'login.start');
          setLogin({ ...data, status: 'waiting', message: '' });
        } catch (err) { setMessage(errorMessage(err)); notify('error', errorMessage(err)); }
        finally { setQrLoading(false); }
      };

      // Entering the Account tab while signed out (or expired) starts the QR flow
      // automatically, so the primary CTA on every other tab only has to switch
      // tabs. The ref prevents extra QR sessions from re-renders and StrictMode's
      // double effects; it resets once signed in so a later sign-out or expiry
      // starts a fresh code again.
      const autoStarted = useRef(false);
      useEffect(() => {
        if (!needsLogin) { autoStarted.current = false; return; }
        if (autoStarted.current) return;
        autoStarted.current = true;
        void startLogin();
        // startLogin closes over ctx, notify and state setters; restarting it when
        // those identities change is not intended.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [needsLogin, ctx]);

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
            if (result.status === 'expired') {
              stopped = true;
              // An expired code must never dead-end the sign-in flow: immediately
              // request a fresh QR. If that request fails, the error is shown and
              // the refresh button stays available for a manual retry.
              void startLogin();
              return;
            }
            if (result.status === 'error') { stopped = true; return; }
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

      const toggleNotifications = async (event) => {
        const enabled = Boolean(event.target.checked);
        setNotifBusy(true);
        try {
          await rpcCall(ctx, 'notifications.config', { enabled });
          notify('ok', enabled ? t('notificationsOn') : t('notificationsOff'));
          await refresh({ silent: true });
        } catch (err) { notify('error', errorMessage(err)); }
        finally { setNotifBusy(false); }
      };

      const qrStatusText = login?.status === 'waiting' ? t('qrWaiting') : login?.status === 'scanned' ? t('qrScanned') : login?.status === 'expired' ? t('qrExpired') : login?.status === 'error' ? (login.message || t('qrError')) : '';
      const qrButtonLabel = qrLoading ? t('gettingQr') : (login ? t('refreshQr') : t('getQr'));
      const defaultModelText = `${t('accountDefaultModel')}: ${status.defaultModel ? `${status.defaultModel.provider}/${status.defaultModel.model}` : t('noModel')}`;
      const accountRow = (invalid) => h('div', { className: 'ls-account-row' },
        account.face ? h('img', { className: 'ls-avatar', src: account.face, alt: '' }) : null,
        h('div', null,
          h('div', { className: 'ls-sub-name' }, account.uname || `UID ${account.mid}`),
          h('div', { className: 'ls-meta' }, `UID ${account.mid} · ${invalid ? t('loginInvalid') : t('loggedIn')}`)));
      return h(React.Fragment, null,
        needsLogin
          ? h('section', {
              className: `ls-auth-hero ls-auth-hero-account${expired ? ' ls-auth-hero-expired' : ''}`,
              'data-auth-state': expired ? 'expired' : 'signed-out',
              'aria-label': t('accountTitle'),
            },
              h('div', { className: 'ls-auth-hero-main' },
                h('span', { className: 'ls-auth-hero-icon', 'aria-hidden': true }, h(SignalMark)),
                h('div', { style: { flex: 1, minWidth: 220 } },
                  h('h2', { className: 'ls-auth-hero-title' }, t(expired ? 'authGateExpiredTitle' : 'authGateTitle')),
                  h('p', { className: 'ls-auth-hero-body' }, t(expired ? 'loginExpiredAutoHint' : 'notLoggedInHint')),
                  expired && account ? accountRow(true) : null,
                  h('p', { className: 'ls-muted', style: { margin: '8px 0 0' } }, defaultModelText))),
              h('div', { className: 'ls-auth-hero-actions' },
                h('button', { id: 'ls-account-qr-button', type: 'button', className: 'ls-btn ls-btn-primary ls-auth-hero-cta', disabled: qrLoading, onClick: startLogin }, qrButtonLabel),
                account ? h('button', { type: 'button', className: 'ls-btn ls-btn-danger', disabled: busy, onClick: logout }, busy ? t('signingOut') : t('logout')) : null))
          : h('div', { className: 'ls-card' },
              h('h2', { className: 'ls-heading' }, t('accountTitle')),
              h('p', { className: 'ls-muted', style: { margin: '0 0 4px' } }, t('accountHint')),
              account ? accountRow(false) : null,
              h('p', { className: 'ls-muted' }, defaultModelText),
              h('p', { className: 'ls-muted' }, t('refreshLoginNote')),
              h('div', { className: 'ls-row', style: { marginTop: 12 } },
                h('button', { type: 'button', className: 'ls-btn ls-btn-primary', disabled: qrLoading, onClick: startLogin }, qrButtonLabel),
                account ? h('button', { type: 'button', className: 'ls-btn ls-btn-danger', disabled: busy, onClick: logout }, busy ? t('signingOut') : t('logout')) : null)),
        login?.status === 'confirmed' ? h('div', { className: 'ls-banner ls-banner-ok' }, t('loginSuccess')) : null,
        needsLogin ? h('div', { className: 'ls-card' },
          h('h3', { className: 'ls-heading' }, t('scanTitle')),
          qrLoading
            ? h('div', { className: 'ls-qr' },
                h('div', { className: 'ls-qr-pending', role: 'status', 'aria-live': 'polite' }, t('gettingQr')),
                h('div', { style: { flex: 1, minWidth: 180 } }, h('p', { style: { margin: 0 } }, t('qrInstruction'))))
            : login && login.status !== 'confirmed'
              ? h('div', { className: 'ls-qr' },
                  login.image ? h('img', { className: 'ls-qr-img', src: login.image, alt: t('qrAlt') }) : null,
                  h('div', { style: { flex: 1, minWidth: 180 } },
                    h('p', { style: { margin: 0 } }, t('qrInstruction')),
                    h('p', { className: 'ls-qr-status', role: 'status' }, qrStatusText)))
              : !login && message
                ? h('div', { className: 'ls-banner ls-banner-error', role: 'alert', style: { margin: '0 0 8px' } }, message)
                : null,
          h('p', { className: 'ls-muted', style: { margin: '10px 0 0' } }, t('accountHint'))) : null,
        message && !(needsLogin && !login) ? h('div', { className: 'ls-muted', role: 'status' }, message) : null,
        h('div', { className: 'ls-card', style: { marginTop: 14 } },
          h('h2', { className: 'ls-heading' }, t('notificationsTitle')),
          h('label', { style: { display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' } },
            h('input', {
              type: 'checkbox', checked: notificationsEnabled, disabled: notifBusy,
              onChange: toggleNotifications,
            }),
            h('span', { className: 'ls-sub-name' }, t('notificationsLabel'))),
          h('p', { className: 'ls-muted', style: { margin: '6px 0 0' } }, t('notificationsHint'))));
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

      const auth = authState(status);
      const goAccount = () => { setTab('account'); setFeedback(null); };
      const chipLabel = auth.signedIn ? (status.account.uname || `UID ${status.account.mid}`) : (auth.needsRelogin ? t('loginExpiredChip') : t('notLoggedInChip'));
      const tabs = [{ id: 'reports', key: 'tabReports' }, { id: 'subscriptions', key: 'tabSubscriptions' }, { id: 'account', key: 'tabAccount' }];
      return h('div', { className: 'ls-page' }, h('style', null, CSS),
        h('div', { className: 'ls-top' },
          h('div', null,
            h('h1', { className: 'ls-title' }, t('panelTitle')),
            h('p', { className: 'ls-subtitle' }, t('panelSubtitle'))),
          h('div', { className: 'ls-top-actions' },
            h('span', { className: `ls-chip${auth.signedIn ? '' : auth.needsRelogin ? ' ls-chip-auth-warn' : ' ls-chip-auth-signed-out'}` }, chipLabel),
            h('button', { type: 'button', className: 'ls-btn', disabled: loading, onClick: () => { setFeedback(null); refresh(); } }, loading ? t('refreshing') : t('refresh')))),
        h('div', { className: 'ls-tabs', role: 'tablist' }, tabs.map((item) => h('button', {
          key: item.id, type: 'button', role: 'tab', 'aria-selected': tab === item.id, className: 'ls-tab',
          onClick: () => { setTab(item.id); setFeedback(null); },
        }, t(item.key)))),
        !auth.signedIn && tab !== 'account' ? h(AuthGateBanner, { t, auth, onLogin: goAccount }) : null,
        feedback ? h('div', { className: `ls-banner ${feedback.type === 'error' ? 'ls-banner-error' : feedback.type === 'info' ? 'ls-banner-warn' : 'ls-banner-ok'}`, role: 'status' }, feedback.text) : null,
        loadError ? h('div', { className: 'ls-banner ls-banner-error', role: 'alert' }, loadError) : null,
        tab === 'reports' ? h(ReportsTab, { t, ctx, status, refresh, notify }) : null,
        tab === 'subscriptions' ? h(SubscriptionsTab, { t, ctx, status, refresh, notify, goAccount }) : null,
        tab === 'account' ? h(AccountTab, { t, ctx, status, refresh, notify }) : null);
    }

    return {
      // Read-only rendering helpers exposed to the Node test suite; DSH only reads inject/apply.
      __test: {
        buildMentionCreators, findCreator, MentionAvatar, CreatorMention, MentionText, AuthorLine, AggregateView,
        ReportView, ReportItem, DynamicReportItem, LiveSubscriberTicker, LiveSubscriberBadge, SubscriptionsTab,
        AccountTab, ReportsTab, LivePage, authState,
      },
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [locale, dictionary] of Object.entries(dictionaries)) {
          ctx.effect(() => ctx.locale.register(NS, locale, dictionary));
        }
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock', id: NS, order: 50, locale: NS,
        }, (props) => h(LiveSubscriberBadge, { ...props, ctx })));

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, (props) => h(LivePage, { ...props, ctx })));
      },
    };
  },
});
