export const SITE = {
  brand: 'HERETIC',
  handle: '0xHRC',
  title: '0xHRC — Fallen Angel',
  role: 'FPS HERETIC',
  eyebrow: 'DIGITAL IDENTITY / FALLEN ANGEL',
  subtitle: 'Counter-Strike 2 · Fragmovies · Live Streams',
  mottoPrimary: 'Consensus is not truth.',
  mottoSecondary: 'Question everything. Demand evidence.',
  footerBadge: '⚚ EVIDENCE OVER ASSUMPTIONS',
  footerLine: 'BRAZIL / 0xHRC / DIGITAL IDENTITY',
  description:
    '0xHRC — FPS Heretic. Counter-Strike 2, fragmovies, live streams, competitive settings and gaming setup.',
  locale: 'en_US',
  themeColor: '#050a13',
  version: '0.3.0',
} as const;

export const ENTRY_OVERLAY = {
  ornament: '☾ ────── ◈ ────── ☼',
  title: 'FALLEN ANGEL',
  subtitle: 'Enter the Heretic realm.',
  enterWithSound: 'Enter with sound',
  enterSilently: 'Continue silently',
} as const;

/**
 * Resolves internal paths safely for both root deployments (/) and
 * GitHub Pages repository subpaths (/<repo>/).
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = path.replace(/^\/+/, '');
  return `${cleanBase}${cleanPath}`;
}
