export interface GraphicSettingEntry {
  key: string;
  label: string;
  value: string | null;
}

export interface CompetitiveConfig {
  game: string;
  lastUpdated: string | null;
  video: {
    resolution: string | null;
    aspectRatio: string | null;
    scalingMode: string | null;
    refreshRateHz: number | null;
  };
  mouse: {
    dpi: number | null;
    sensitivity: number | null;
    zoomSensitivity: number | null;
    pollingRateHz: number | null;
  };
  crosshair: {
    shareCode: string | null;
    consoleCommands: string | null;
  };
  viewmodel: {
    commands: string | null;
  };
  graphics: GraphicSettingEntry[];
  launchOptions: string | null;
  cfgDownload: {
    /** Relative path under /public (e.g. "configs/0xhrc-autoexec.cfg") once audited and sanitized. */
    filePath: string | null;
    fileName: string;
    reviewed: boolean;
    notes: string;
  };
}

/**
 * Competitive settings schema for Counter-Strike 2.
 * All unverified fields remain null until confirmed — no guessed or placeholder numbers.
 */
export const COMPETITIVE_CONFIG: CompetitiveConfig = {
  game: 'Counter-Strike 2',
  lastUpdated: null,
  video: {
    resolution: null,
    aspectRatio: null,
    scalingMode: null,
    refreshRateHz: null,
  },
  mouse: {
    dpi: null,
    sensitivity: null,
    zoomSensitivity: null,
    pollingRateHz: null,
  },
  crosshair: {
    shareCode: null,
    consoleCommands: null,
  },
  viewmodel: {
    commands: null,
  },
  graphics: [
    { key: 'boost_player_contrast', label: 'Boost Player Contrast', value: null },
    { key: 'vsync', label: 'Wait for Vertical Sync', value: null },
    { key: 'msaa', label: 'Multisampling Anti-Aliasing', value: null },
    { key: 'shadow_quality', label: 'Global Shadow Quality', value: null },
    { key: 'dynamic_shadows', label: 'Dynamic Shadows', value: null },
    { key: 'texture_detail', label: 'Model / Texture Detail', value: null },
    { key: 'texture_filtering', label: 'Texture Filtering Mode', value: null },
    { key: 'shader_detail', label: 'Shader Detail', value: null },
    { key: 'particle_detail', label: 'Particle Detail', value: null },
    { key: 'ambient_occlusion', label: 'Ambient Occlusion', value: null },
    { key: 'hdr', label: 'High Dynamic Range', value: null },
    { key: 'fsr', label: 'FidelityFX Super Resolution', value: null },
    { key: 'reflex', label: 'NVIDIA Reflex Low Latency', value: null },
  ],
  launchOptions: null,
  cfgDownload: {
    filePath: null,
    fileName: '0xhrc-cs2.cfg',
    reviewed: false,
    notes: 'CFG file will be published only after manual privacy and bind review.',
  },
};

export function computeEdpi(dpi: number | null, sensitivity: number | null): number | null {
  if (dpi === null || sensitivity === null) return null;
  if (!Number.isFinite(dpi) || !Number.isFinite(sensitivity)) return null;
  return Math.round(dpi * sensitivity * 100) / 100;
}
