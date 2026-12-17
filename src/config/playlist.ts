export interface PlaylistTrack {
  id: string;
  title: string;
  artist: string;
  /** Path relative to /public (resolved with BASE_URL at runtime). */
  src: string;
  /** Optional square cover art path relative to /public (e.g. "audio/covers/track.webp"). */
  cover?: string | null;
  /** Optional license / attribution notice (e.g. "Original", "CC BY 4.0 — Artist"). */
  license?: string | null;
  note?: string;
}

/**
 * Configurable MP3 playlist.
 * Drop authorized, metadata-stripped MP3 files in `public/audio/` and append entries below.
 * See `docs/MUSIC-LIBRARY.md` for cover art, ID3 stripping, and license guidelines.
 */
export const PLAYLIST: PlaylistTrack[] = [
  {
    id: 'heretic-ambient-demo',
    title: 'AMBIENT DEMO',
    artist: 'HERETIC',
    src: 'audio/ambient-demo.mp3',
    cover: null,
    license: 'Baseline demo soundtrack',
    note: 'Baseline demo track',
  },
];
