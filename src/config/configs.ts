export interface GraphicSettingEntry {
  key: string;
  label: string;
  value: string | null;
}

export interface CrosshairParams {
  style: number;
  size: number;
  thickness: number;
  /** Null when cl_crosshairgap was not recorded in local config. */
  gap: number | null;
  dot: boolean;
  drawOutline: boolean;
  outlineThickness: number | null;
  color: { r: number; g: number; b: number };
  alpha: number;
  tStyle: boolean;
  recoil: boolean;
  sniperWidth: number;
}

export interface ViewmodelParams {
  fov: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  presetPos: number;
}

export interface CompetitiveConfig {
  game: string;
  lastUpdated: string | null;
  video: {
    resolution: string | null;
    aspectRatio: string | null;
    displayMode: string | null;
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
    params: CrosshairParams | null;
  };
  viewmodel: {
    commands: string | null;
    previewImage: string | null;
    params: ViewmodelParams | null;
  };
  graphics: GraphicSettingEntry[];
  launchOptions: string | null;
  cfgDownload: {
    /** Relative path under /public once approved for public release. */
    filePath: string | null;
    fileName: string;
    reviewed: boolean;
    notes: string;
  };
}

/**
 * Counter-Strike 2 competitive profile built from sanitized local config
 * + owner-confirmed DPI (400). Unknown/unconfirmed fields remain null and are hidden.
 */
export const COMPETITIVE_CONFIG: CompetitiveConfig = {
  game: 'Counter-Strike 2',
  lastUpdated: null,
  video: {
    resolution: '1920×1080',
    aspectRatio: '16:9',
    displayMode: 'Fullscreen',
    refreshRateHz: 280,
  },
  mouse: {
    dpi: 400,
    sensitivity: 1.75,
    zoomSensitivity: 1,
    pollingRateHz: null,
  },
  crosshair: {
    shareCode: null,
    consoleCommands:
      'cl_crosshairstyle 4; cl_crosshairsize 3.9; cl_crosshairthickness 0.6; cl_crosshairdot false; cl_crosshair_drawoutline 0; cl_crosshaircolor_r 255; cl_crosshaircolor_g 0; cl_crosshaircolor_b 0; cl_crosshairalpha 200; cl_crosshair_t false; cl_crosshair_recoil false; cl_crosshair_sniper_width 1;',
    params: {
      style: 4,
      size: 3.9,
      thickness: 0.6,
      gap: null,
      dot: false,
      drawOutline: false,
      outlineThickness: null,
      color: { r: 255, g: 0, b: 0 },
      alpha: 200,
      tStyle: false,
      recoil: false,
      sniperWidth: 1,
    },
  },
  viewmodel: {
    commands:
      'viewmodel_fov 68; viewmodel_offset_x -0.5; viewmodel_offset_y 2; viewmodel_offset_z -1; viewmodel_presetpos 0;',
    previewImage: 'assets/configs/viewmodel.webp',
    params: {
      fov: 68,
      offsetX: -0.5,
      offsetY: 2,
      offsetZ: -1,
      presetPos: 0,
    },
  },
  graphics: [
    { key: 'boost_player_contrast', label: 'Boost Player Contrast', value: 'Enabled' },
    { key: 'vsync', label: 'Wait for Vertical Sync', value: 'Disabled' },
    { key: 'msaa', label: 'Multisampling Anti-Aliasing', value: '4x MSAA' },
    { key: 'shadow_quality', label: 'Global Shadow Quality', value: 'High' },
    { key: 'dynamic_shadows', label: 'Dynamic Shadows', value: 'All' },
    { key: 'texture_detail', label: 'Model / Texture Detail', value: 'Low' },
    { key: 'texture_filtering', label: 'Texture Filtering Mode', value: 'Bilinear' },
    { key: 'shader_detail', label: 'Shader Detail', value: 'Low' },
    { key: 'particle_detail', label: 'Particle Detail', value: 'Low' },
    { key: 'ambient_occlusion', label: 'Ambient Occlusion', value: 'Disabled' },
    { key: 'hdr', label: 'High Dynamic Range', value: 'Quality' },
    { key: 'fsr', label: 'FidelityFX Super Resolution', value: 'Disabled (Highest Quality)' },
    // Intentionally null: raw r_low_latency=1 in cs2_video.txt is not confirmed active on AMD RX 7600
    { key: 'reflex', label: 'NVIDIA Reflex Low Latency', value: null },
  ],
  launchOptions: null,
  cfgDownload: {
    filePath: null,
    fileName: '0xhrc-cs2.cfg',
    reviewed: false,
    notes: 'Sanitized public CFG draft prepared locally; download activates after owner approval.',
  },
};

export function computeEdpi(dpi: number | null, sensitivity: number | null): number | null {
  if (dpi === null || sensitivity === null) return null;
  if (!Number.isFinite(dpi) || !Number.isFinite(sensitivity)) return null;
  return Math.round(dpi * sensitivity * 100) / 100;
}
