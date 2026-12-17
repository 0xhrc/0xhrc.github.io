# Music Library Guide — Heretic Identity

`public/audio/` holds static MP3 tracks served directly by the persistent Fallen Angel music player.

## Folder Layout

```text
public/
  audio/
    ambient-demo.mp3          # Baseline demo track (temporary)
    covers/                   # Optional square cover art (WebP/PNG, stripped of EXIF)
```

> Do **not** store copyrighted tracks without explicit authorization or license.

## Adding a New Track

1. **Strip metadata first** (remove ID3 tags, encoder tags, and personal comments from MP3s; remove EXIF/tEXt chunks from covers):
   ```bash
   # Optional with ffmpeg (if installed)
   ffmpeg -i input.mp3 -map 0:a -c:a copy -map_metadata -1 -id3v2_version 0 public/audio/track-name.mp3
   ```
2. **Place the audio file** in `public/audio/` using lowercase kebab-case filenames (e.g., `public/audio/fallen-signal.mp3`).
3. **(Optional) Add cover art** in `public/audio/covers/` (square 128×128 to 512×512 WebP or PNG).
4. **Register the track** in `src/config/playlist.ts`:
   ```ts
   {
     id: 'fallen-signal',
     title: 'FALLEN SIGNAL',
     artist: '0xHRC',
     src: 'audio/fallen-signal.mp3',
     cover: 'audio/covers/fallen-signal.webp', // or null
     license: 'Original / CC BY 4.0',         // license or attribution
     note: '03:42',
   }
   ```
5. **Verify locally:** Run `npm run check && npm run build` and test previous/next track switching, seek bar, mute, loop mode (`1` / `ALL` / `OFF`), and Web Audio frequency visualizer across `/` → `/setup/` → `/configs/`.
