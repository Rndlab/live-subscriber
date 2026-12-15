/**
 * Client entry for the Live Subscriber DeepSeek Harness bundle.
 *
 * Renders a small, non-interactive status badge below the message composer.
 * The badge is intentionally static in this skeleton; real subscription
 * behavior will be wired through the Host half in a later version.
 */
window.__ModuleLoader__.load({
  id: 'live-subscriber',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'live-subscriber';

    // Register the same keys for both baseline locales; other UI languages
    // fall back to English through DSH's locale lookup chain.
    const dictionaries = {
      en: {
        badgeTitle: 'Live Subscriber plugin skeleton is loaded',
        status: 'Skeleton ready',
      },
      zh: {
        badgeTitle: 'Live Subscriber 插件骨架已加载',
        status: '骨架就绪',
      },
    };

    /** Original broadcast mark: a central emitter with signal arcs. */
    function SignalMark() {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: '1.08em',
        height: '1.08em',
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
        style: { display: 'block', flex: 'none' },
      },
      h('circle', { cx: 12, cy: 12, r: 2.2, fill: 'var(--dsw-alias-brand-primary)' }),
      h('path', {
        d: 'M8.9 8.9a4.4 4.4 0 0 0 0 6.2',
        stroke: 'var(--dsw-alias-brand-primary)',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
      }),
      h('path', {
        d: 'M15.1 8.9a4.4 4.4 0 0 1 0 6.2',
        stroke: 'var(--dsw-alias-brand-primary)',
        strokeWidth: 1.7,
        strokeLinecap: 'round',
      }));
    }

    function LiveSubscriberBadge({ t }) {
      // Keep the badge on the composer dock's own baseline: the dock row is
      // already centered and grows with the host's text-size preference.
      const fontDelta = 'var(--dsh-content-font-delta-secondary, 0px)';
      return h('span', {
        title: t('badgeTitle'),
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          boxSizing: 'border-box',
          height: `calc(22px + ${fontDelta})`,
          maxWidth: '100%',
          padding: '0 10px',
          border: '1px solid var(--dsw-alias-border-l2)',
          borderRadius: 999,
          background: 'var(--dsw-alias-bg-layer-1)',
          color: 'var(--dsw-alias-label-secondary)',
          fontSize: 'var(--dsh-content-font-size-secondary, 13px)',
          lineHeight: `calc(18px + ${fontDelta})`,
          whiteSpace: 'nowrap',
          userSelect: 'none',
        },
      },
      h(SignalMark),
      h('span', {
        style: { color: 'var(--dsw-alias-label-primary)', fontWeight: 600 },
      }, 'Live Subscriber'),
      h('span', {
        'aria-hidden': true,
        style: { color: 'var(--dsw-alias-label-secondary)', opacity: 0.72 },
      }, '·'),
      h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, t('status')));
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [locale, dictionary] of Object.entries(dictionaries)) {
          ctx.effect(() => ctx.locale.register(NS, locale, dictionary));
        }
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock',
          id: 'live-subscriber',
          order: 50,
          locale: NS,
        }, LiveSubscriberBadge));
      },
    };
  },
});
