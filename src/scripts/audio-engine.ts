export type LoopMode = 'one' | 'all' | 'off';

export interface ResolvedTrack {
  id: string;
  title: string;
  artist: string;
  src: string;
  cover?: string | null;
  license?: string | null;
  note?: string;
}

interface StoredPrefs {
  volume: number;
  muted: boolean;
  loopMode: LoopMode;
  trackId: string;
}

const PREFS_KEY = '0xhrc_player_prefs_v1';
const ENTERED_KEY = '0xhrc_entered_session_v1';
const MINIMIZED_KEY = '0xhrc_player_minimized_v1';

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

class HereticAudioController {
  private audio: HTMLAudioElement;
  private tracks: ResolvedTrack[];
  private currentIndex = 0;
  private loopMode: LoopMode = 'one';
  private volume = 0.3;
  private muted = false;
  private lastNonZeroVolume = 0.3;
  private isSeeking = false;
  private noticeText = '';

  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private rafId: number | null = null;
  private boundRoots = new WeakSet<Element>();
  private reducedMotionQuery: MediaQueryList;

  constructor(audioEl: HTMLAudioElement, tracks: ResolvedTrack[]) {
    this.audio = audioEl;
    this.tracks = tracks;
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    this.loadPrefs();
    this.applyTrack(this.currentIndex, false);
    this.applyAudioProperties();
    this.bindAudioEvents();
  }

  private loadPrefs(): void {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<StoredPrefs>;
      if (typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)) {
        this.volume = clamp(parsed.volume, 0, 1);
        if (this.volume > 0) this.lastNonZeroVolume = this.volume;
      }
      if (typeof parsed.muted === 'boolean') {
        this.muted = parsed.muted;
      }
      if (parsed.loopMode === 'one' || parsed.loopMode === 'all' || parsed.loopMode === 'off') {
        this.loopMode = parsed.loopMode;
      }
      if (typeof parsed.trackId === 'string') {
        const idx = this.tracks.findIndex((t) => t.id === parsed.trackId);
        if (idx >= 0) this.currentIndex = idx;
      }
    } catch {
      // Ignore storage errors (private browsing / restricted storage)
    }
  }

  private savePrefs(): void {
    try {
      const track = this.tracks[this.currentIndex];
      const payload: StoredPrefs = {
        volume: this.volume,
        muted: this.muted,
        loopMode: this.loopMode,
        trackId: track ? track.id : '',
      };
      localStorage.setItem(PREFS_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }

  private applyAudioProperties(): void {
    this.audio.volume = this.volume;
    this.audio.muted = this.muted;
    this.audio.loop = this.loopMode === 'one';
  }

  private ensureWebAudio(): void {
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return;
    }
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.audioCtx = new Ctx();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.82;
      this.sourceNode = this.audioCtx.createMediaElementSource(this.audio);
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.audioCtx.destination);
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
    } catch {
      // Fallback gracefully if Web Audio API cannot attach
      this.analyser = null;
    }
  }

  private bindAudioEvents(): void {
    const syncEvents = ['timeupdate', 'play', 'pause', 'loadedmetadata', 'durationchange', 'volumechange'];
    for (const evt of syncEvents) {
      this.audio.addEventListener(evt, () => {
        if (evt === 'play') {
          this.startVisualizerLoop();
        } else if (evt === 'pause') {
          this.stopVisualizerLoop();
          this.drawStaticVisualizer();
        }
        this.syncUI();
      });
    }

    this.audio.addEventListener('ended', () => {
      if (this.loopMode === 'one') {
        this.audio.currentTime = 0;
        this.play();
        return;
      }
      if (this.tracks.length > 1) {
        const isLast = this.currentIndex >= this.tracks.length - 1;
        if (!isLast || this.loopMode === 'all') {
          this.next(true);
          return;
        }
      } else if (this.loopMode === 'all') {
        this.audio.currentTime = 0;
        this.play();
        return;
      }
      this.syncUI();
    });

    this.audio.addEventListener('error', () => {
      this.noticeText = 'Audio source unavailable.';
      this.syncUI();
    });
  }

  public getCurrentTrack(): ResolvedTrack | null {
    return this.tracks[this.currentIndex] ?? null;
  }

  public applyTrack(index: number, autoplay: boolean): void {
    if (!this.tracks.length) return;
    this.currentIndex = ((index % this.tracks.length) + this.tracks.length) % this.tracks.length;
    const track = this.tracks[this.currentIndex];
    if (this.audio.getAttribute('data-track-id') !== track.id) {
      this.audio.src = track.src;
      this.audio.setAttribute('data-track-id', track.id);
      this.audio.load();
    }
    this.savePrefs();
    this.syncUI();
    if (autoplay) {
      this.play();
    }
  }

  public async play(): Promise<void> {
    this.ensureWebAudio();
    try {
      await this.audio.play();
      this.noticeText = '';
    } catch {
      this.noticeText = 'Playback blocked by browser. Press play to start.';
    }
    this.syncUI();
  }

  public pause(): void {
    this.audio.pause();
    this.syncUI();
  }

  public togglePlay(): void {
    if (this.audio.paused) {
      this.play();
    } else {
      this.pause();
    }
  }

  public prev(): void {
    if (!this.tracks.length) return;
    const shouldPlay = !this.audio.paused;
    if (this.tracks.length === 1 || this.audio.currentTime > 3) {
      this.audio.currentTime = 0;
      if (shouldPlay) this.play();
      this.syncUI();
      return;
    }
    this.applyTrack(this.currentIndex - 1, shouldPlay);
  }

  public next(forcePlay?: boolean): void {
    if (!this.tracks.length) return;
    const shouldPlay = forcePlay ?? !this.audio.paused;
    if (this.tracks.length === 1) {
      this.audio.currentTime = 0;
      if (shouldPlay) this.play();
      this.syncUI();
      return;
    }
    this.applyTrack(this.currentIndex + 1, shouldPlay);
  }

  public setVolume(percent: number): void {
    const v = clamp(percent / 100, 0, 1);
    this.volume = v;
    if (v > 0) {
      this.lastNonZeroVolume = v;
      this.muted = false;
    } else {
      this.muted = true;
    }
    this.applyAudioProperties();
    this.savePrefs();
    this.syncUI();
  }

  public toggleMute(): void {
    if (this.muted || this.volume === 0) {
      this.muted = false;
      if (this.volume === 0) {
        this.volume = this.lastNonZeroVolume > 0 ? this.lastNonZeroVolume : 0.3;
      }
    } else {
      this.muted = true;
    }
    this.applyAudioProperties();
    this.savePrefs();
    this.syncUI();
  }

  public cycleLoop(): void {
    if (this.tracks.length <= 1) {
      this.loopMode = this.loopMode === 'off' ? 'one' : 'off';
    } else {
      this.loopMode = this.loopMode === 'one' ? 'all' : this.loopMode === 'all' ? 'off' : 'one';
    }
    this.applyAudioProperties();
    this.savePrefs();
    this.syncUI();
  }

  public seekPercent(percent: number): void {
    if (!Number.isFinite(this.audio.duration) || this.audio.duration <= 0) return;
    this.audio.currentTime = (clamp(percent, 0, 100) / 100) * this.audio.duration;
    this.syncUI();
  }

  public bindPageUI(): void {
    const roots = document.querySelectorAll('[data-heretic-player]');
    roots.forEach((root) => {
      if (this.boundRoots.has(root)) return;
      this.boundRoots.add(root);

      const playBtns = root.querySelectorAll<HTMLButtonElement>('[data-action="play"]');
      const prevBtn = root.querySelector<HTMLButtonElement>('[data-action="prev"]');
      const nextBtn = root.querySelector<HTMLButtonElement>('[data-action="next"]');
      const muteBtn = root.querySelector<HTMLButtonElement>('[data-action="mute"]');
      const loopBtn = root.querySelector<HTMLButtonElement>('[data-action="loop"]');
      const listBtn = root.querySelector<HTMLButtonElement>('[data-action="playlist"]');
      const minBtn = root.querySelector<HTMLButtonElement>('[data-action="minimize"]');
      const seekInput = root.querySelector<HTMLInputElement>('[data-control="seek"]');
      const volInput = root.querySelector<HTMLInputElement>('[data-control="volume"]');
      const listDrawer = root.querySelector<HTMLElement>('[data-playlist-drawer]');

      playBtns.forEach((btn) => btn.addEventListener('click', () => this.togglePlay()));
      prevBtn?.addEventListener('click', () => this.prev());
      nextBtn?.addEventListener('click', () => this.next());
      muteBtn?.addEventListener('click', () => this.toggleMute());
      loopBtn?.addEventListener('click', () => this.cycleLoop());

      if (minBtn && root instanceof HTMLElement) {
        const applyMinimized = (minimized: boolean) => {
          root.dataset.minimized = minimized ? 'true' : 'false';
          root.closest<HTMLElement>('.dock-player-wrap')?.setAttribute('data-minimized', minimized ? 'true' : 'false');
          minBtn.setAttribute('aria-expanded', String(!minimized));
          minBtn.setAttribute('aria-label', minimized ? 'Restore music player' : 'Minimize music player');
          const minIcon = minBtn.querySelector<SVGElement>('[data-icon="min"]');
          const maxIcon = minBtn.querySelector<SVGElement>('[data-icon="max"]');
          if (minIcon && maxIcon) {
            minIcon.style.display = minimized ? 'none' : 'block';
            maxIcon.style.display = minimized ? 'block' : 'none';
          }
        };

        let savedMin = false;
        try {
          savedMin = localStorage.getItem(MINIMIZED_KEY) === '1';
        } catch {}
        applyMinimized(savedMin);

        minBtn.addEventListener('click', () => {
          const next = root.dataset.minimized !== 'true';
          applyMinimized(next);
          try {
            localStorage.setItem(MINIMIZED_KEY, next ? '1' : '0');
          } catch {}
        });
      }

      listBtn?.addEventListener('click', () => {
        if (!listDrawer) return;
        const willOpen = listDrawer.hidden;
        listDrawer.hidden = !willOpen;
        listBtn.classList.toggle('is-active', willOpen);
        listBtn.setAttribute('aria-expanded', String(willOpen));
      });

      seekInput?.addEventListener('pointerdown', () => {
        this.isSeeking = true;
      });
      seekInput?.addEventListener('pointerup', () => {
        this.isSeeking = false;
      });
      seekInput?.addEventListener('change', () => {
        this.isSeeking = false;
        this.seekPercent(Number(seekInput.value));
      });
      seekInput?.addEventListener('input', () => {
        this.seekPercent(Number(seekInput.value));
      });

      volInput?.addEventListener('input', () => {
        this.setVolume(Number(volInput.value));
      });

      root.querySelectorAll<HTMLButtonElement>('[data-track-index]').forEach((itemBtn) => {
        itemBtn.addEventListener('click', () => {
          const idx = Number(itemBtn.dataset.trackIndex);
          if (Number.isInteger(idx)) {
            this.applyTrack(idx, true);
          }
        });
      });
    });

    this.syncUI();
    if (!this.audio.paused) {
      this.startVisualizerLoop();
    } else {
      this.drawStaticVisualizer();
    }
  }

  public syncUI(): void {
    const track = this.getCurrentTrack();
    const isPlaying = !this.audio.paused;
    const pct =
      Number.isFinite(this.audio.duration) && this.audio.duration > 0
        ? (this.audio.currentTime / this.audio.duration) * 100
        : 0;
    const clock = `${formatTime(this.audio.currentTime)} / ${formatTime(this.audio.duration)}`;
    const volPercent = this.muted ? 0 : Math.round(this.volume * 100);
    const loopLabel =
      this.loopMode === 'one'
        ? 'Loop track'
        : this.loopMode === 'all'
          ? 'Loop playlist'
          : 'Loop off';

    document.querySelectorAll('[data-heretic-player]').forEach((root) => {
      const titleEl = root.querySelector('[data-field="title"]');
      const counterEl = root.querySelector('[data-field="counter"]');
      const loopTagEl = root.querySelector('[data-field="loop-tag"]');
      const licenseEl = root.querySelector('[data-field="license"]');
      const coverEl = root.querySelector<HTMLImageElement>('[data-field="cover"]');
      const clockEl = root.querySelector('[data-field="clock"]');
      const noticeEl = root.querySelector('[data-field="notice"]');
      const seekEl = root.querySelector<HTMLInputElement>('[data-control="seek"]');
      const volEl = root.querySelector<HTMLInputElement>('[data-control="volume"]');
      const playBtns = root.querySelectorAll<HTMLButtonElement>('[data-action="play"]');
      const muteBtn = root.querySelector<HTMLButtonElement>('[data-action="mute"]');
      const loopBtn = root.querySelector<HTMLButtonElement>('[data-action="loop"]');

      if (titleEl && track) {
        titleEl.textContent = `${track.artist} / ${track.title}`;
      }
      if (licenseEl && track) {
        licenseEl.textContent = track.license ?? '';
      }
      if (coverEl && track) {
        if (track.cover) {
          if (coverEl.getAttribute('src') !== track.cover) {
            coverEl.src = track.cover;
          }
          coverEl.alt = `${track.artist} — ${track.title} cover`;
          coverEl.hidden = false;
        } else {
          coverEl.hidden = true;
        }
      }
      if (counterEl) {
        counterEl.textContent = `${String(this.currentIndex + 1).padStart(2, '0')} / ${String(this.tracks.length).padStart(2, '0')}`;
      }
      if (loopTagEl) {
        loopTagEl.textContent =
          this.loopMode === 'one' ? 'LOOP: 1' : this.loopMode === 'all' ? 'LOOP: ALL' : 'LOOP: OFF';
      }
      if (clockEl) {
        clockEl.textContent = clock;
      }
      if (noticeEl) {
        noticeEl.textContent = this.noticeText;
      }
      if (seekEl && !this.isSeeking) {
        seekEl.value = String(Math.round(pct * 10) / 10);
      }
      if (volEl) {
        volEl.value = String(volPercent);
      }
      playBtns.forEach((playBtn) => {
        playBtn.setAttribute('aria-label', isPlaying ? 'Pause music' : 'Play music');
        playBtn.setAttribute('aria-pressed', String(isPlaying));
        const playIcon = playBtn.querySelector<SVGElement>('[data-icon="play"]');
        const pauseIcon = playBtn.querySelector<SVGElement>('[data-icon="pause"]');
        if (playIcon && pauseIcon) {
          playIcon.style.display = isPlaying ? 'none' : 'block';
          pauseIcon.style.display = isPlaying ? 'block' : 'none';
        }
      });
      if (muteBtn) {
        const isMuted = this.muted || this.volume === 0;
        muteBtn.setAttribute('aria-label', isMuted ? 'Unmute audio' : 'Mute audio');
        muteBtn.setAttribute('aria-pressed', String(isMuted));
        muteBtn.classList.toggle('is-active', isMuted);
        const onIcon = muteBtn.querySelector<SVGElement>('[data-icon="vol-on"]');
        const offIcon = muteBtn.querySelector<SVGElement>('[data-icon="vol-off"]');
        if (onIcon && offIcon) {
          onIcon.style.display = isMuted ? 'none' : 'block';
          offIcon.style.display = isMuted ? 'block' : 'none';
        }
      }
      if (loopBtn) {
        const active = this.loopMode !== 'off';
        loopBtn.setAttribute('aria-label', loopLabel);
        loopBtn.setAttribute('title', loopLabel);
        loopBtn.setAttribute('aria-pressed', String(active));
        loopBtn.classList.toggle('is-active', active);
      }

      root.querySelectorAll<HTMLButtonElement>('[data-track-index]').forEach((itemBtn) => {
        const idx = Number(itemBtn.dataset.trackIndex);
        itemBtn.classList.toggle('is-current', idx === this.currentIndex);
      });
    });
  }

  private drawStaticVisualizer(): void {
    document.querySelectorAll<HTMLCanvasElement>('[data-player-visualizer]').forEach((canvas) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const bars = 16;
      const gap = 2;
      const barW = (w - gap * (bars + 1)) / bars;
      ctx.fillStyle = 'rgba(138, 203, 245, 0.28)';
      for (let i = 0; i < bars; i++) {
        const bh = 3;
        const x = gap + i * (barW + gap);
        ctx.fillRect(x, h - bh - 2, barW, bh);
      }
    });
  }

  private startVisualizerLoop(): void {
    if (this.reducedMotionQuery.matches) {
      this.drawStaticVisualizer();
      return;
    }
    if (this.rafId !== null) return;

    const render = () => {
      if (this.audio.paused) {
        this.rafId = null;
        this.drawStaticVisualizer();
        return;
      }

      const canvases = document.querySelectorAll<HTMLCanvasElement>('[data-player-visualizer]');
      if (canvases.length && this.analyser && this.freqData) {
        this.analyser.getByteFrequencyData(this.freqData);
        const bars = 16;
        const step = Math.max(1, Math.floor(this.freqData.length / bars));

        canvases.forEach((canvas) => {
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          const gap = 2;
          const barW = (w - gap * (bars + 1)) / bars;
          const grad = ctx.createLinearGradient(0, h, 0, 2);
          grad.addColorStop(0, '#247ab8');
          grad.addColorStop(0.65, '#72c5ff');
          grad.addColorStop(1, '#e6f6ff');
          ctx.fillStyle = grad;

          for (let i = 0; i < bars; i++) {
            const val = this.freqData![Math.min(this.freqData!.length - 1, i * step)] / 255;
            const bh = Math.max(3, Math.round(val * (h - 4)));
            const x = gap + i * (barW + gap);
            ctx.fillRect(x, h - bh - 1, barW, bh);
          }
        });
      }

      this.rafId = requestAnimationFrame(render);
    };

    this.rafId = requestAnimationFrame(render);
  }

  private stopVisualizerLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}

declare global {
  interface Window {
    __hereticAudio?: HereticAudioController;
  }
}

function initAudioEngine(): HereticAudioController | null {
  const engineEl = document.querySelector<HTMLElement>('#heretic-audio-engine');
  const audioEl = document.querySelector<HTMLAudioElement>('#heretic-audio');
  if (!engineEl || !audioEl) return null;

  if (!window.__hereticAudio) {
    let tracks: ResolvedTrack[] = [];
    try {
      tracks = JSON.parse(engineEl.dataset.playlist || '[]') as ResolvedTrack[];
    } catch {
      tracks = [];
    }
    window.__hereticAudio = new HereticAudioController(audioEl, tracks);
  }

  window.__hereticAudio.bindPageUI();
  return window.__hereticAudio;
}

function initEntryOverlay(controller: HereticAudioController | null): void {
  const overlay = document.querySelector<HTMLElement>('#entry');
  const openBtn = document.querySelector<HTMLButtonElement>('#entryOpen');
  const soundBtn = document.querySelector<HTMLButtonElement>('#sound');
  const silentBtn = document.querySelector<HTMLButtonElement>('#silent');

  if (!overlay) return;

  const setInert = (locked: boolean) => {
    const mainEl = document.querySelector<HTMLElement>('#main');
    const topEl = document.querySelector<HTMLElement>('#topbar');
    if (mainEl) mainEl.inert = locked;
    if (topEl) topEl.inert = locked;
  };

  let alreadyEntered = false;
  try {
    alreadyEntered = sessionStorage.getItem(ENTERED_KEY) === '1';
  } catch {
    alreadyEntered = false;
  }

  if (alreadyEntered) {
    overlay.hidden = true;
    setInert(false);
  } else {
    overlay.hidden = false;
    setInert(true);
    soundBtn?.focus();
  }

  const enter = (withSound: boolean) => {
    overlay.hidden = true;
    setInert(false);
    try {
      sessionStorage.setItem(ENTERED_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
    if (withSound) {
      controller?.play();
    } else {
      controller?.pause();
    }
    const focusTarget =
      document.querySelector<HTMLElement>('[data-heretic-player] [data-action="play"]') ||
      document.querySelector<HTMLButtonElement>('#entryOpen');
    focusTarget?.focus();
  };

  if (soundBtn && !soundBtn.dataset.bound) {
    soundBtn.dataset.bound = '1';
    soundBtn.addEventListener('click', () => enter(true));
  }
  if (silentBtn && !silentBtn.dataset.bound) {
    silentBtn.dataset.bound = '1';
    silentBtn.addEventListener('click', () => enter(false));
  }
  if (openBtn && !openBtn.dataset.bound) {
    openBtn.dataset.bound = '1';
    openBtn.addEventListener('click', () => {
      overlay.hidden = false;
      setInert(true);
      soundBtn?.focus();
    });
  }
}

function boot(): void {
  const controller = initAudioEngine();
  initEntryOverlay(controller);
}

document.addEventListener('astro:page-load', boot);
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
