/**
 * Android Auto (AAPlugin) video, geometry, latency, driver side, and GPS
 * configuration math and validation matching aa/README.md.
 */

export const AA_STREAM_WIDTH = 800;
export const AA_STREAM_HEIGHT = 480;
export const CIC_SCREEN_WIDTH = 1280;
export const CIC_SCREEN_HEIGHT = 480;

export type DriverSide = 'left' | 'right';
export type VideoLeadMode = 'ms' | 'nopts';

export interface AaConfig {
  // video.txt: margin_w margin_h dpi
  useCustomVideo: boolean;
  marginW: number;
  marginH: number;
  dpi: number;
  // geom.txt: sx sy sw sh dx dy dw dh
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
  // driver.txt
  driverSide: DriverSide;
  // gps.txt
  useCicGps: boolean;
  // vlead_ms.txt
  leadMode: VideoLeadMode;
  vleadMs: number;
  dbg100: boolean;
}

export interface AaPreset {
  id: string;
  label: string;
  summary: string;
  config: Partial<AaConfig>;
}

export const AA_PRESETS: AaPreset[] = [
  {
    id: 'normal',
    label: 'Normal (Centred 960x480)',
    summary: 'Built-in Normal mode: 720x360 stream cropped from top-left, scaled 1.33x to 960x480 centred.',
    config: {
      useCustomVideo: false,
      marginW: 80,
      marginH: 120,
      dpi: 140,
      sx: 0,
      sy: 0,
      sw: 720,
      sh: 360,
      dx: 256,
      dy: 0,
      dw: 960,
      dh: 480,
    },
  },
  {
    id: 'fullscreen-left',
    label: 'Fullscreen Left (960x480)',
    summary: 'Built-in Fullscreen mode: aligns 960x480 image at x=0, leaving 320px split-screen room on the right.',
    config: {
      useCustomVideo: false,
      marginW: 80,
      marginH: 120,
      dpi: 140,
      sx: 0,
      sy: 0,
      sw: 720,
      sh: 360,
      dx: 0,
      dy: 0,
      dw: 960,
      dh: 480,
    },
  },
  {
    id: 'stretched',
    label: 'Stretched (1280x480)',
    summary: 'Built-in Stretched mode: fills full 1280x480 width from 720x360 source (1.33x horizontal stretch).',
    config: {
      useCustomVideo: false,
      marginW: 80,
      marginH: 120,
      dpi: 140,
      sx: 0,
      sy: 0,
      sw: 720,
      sh: 360,
      dx: 0,
      dy: 0,
      dw: 1280,
      dh: 480,
    },
  },
  {
    id: 'e60-proportional',
    label: 'E60 Proportional (8:3)',
    summary: 'Recommended edge-to-edge 8:3 preset: 600x224 phone area at 96 dpi scaled proportionally to 1280x480.',
    config: {
      useCustomVideo: true,
      marginW: 200,
      marginH: 256,
      dpi: 96,
      sx: 100,
      sy: 128,
      sw: 600,
      sh: 224,
      dx: 0,
      dy: 0,
      dw: 1280,
      dh: 480,
    },
  },
];

export const DEFAULT_AA_CONFIG: AaConfig = {
  useCustomVideo: false,
  marginW: 80,
  marginH: 120,
  dpi: 140,
  sx: 0,
  sy: 0,
  sw: 720,
  sh: 360,
  dx: 256,
  dy: 0,
  dw: 960,
  dh: 480,
  driverSide: 'left',
  useCicGps: true,
  leadMode: 'ms',
  vleadMs: 300,
  dbg100: false,
};

export interface AaValidationIssue {
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface AaGeometryMetrics {
  activeAaWidth: number;
  activeAaHeight: number;
  activeAaX: number;
  activeAaY: number;
  scaleX: number;
  scaleY: number;
  aspectDistortion: number;
  isProportional: boolean;
  screenCoveragePct: number;
  issues: AaValidationIssue[];
}

export function analyzeAaConfig(cfg: AaConfig): AaGeometryMetrics {
  const issues: AaValidationIssue[] = [];

  if (cfg.marginW < 0 || cfg.marginW > 600) {
    issues.push({
      severity: 'error',
      field: 'video.txt',
      message: 'margin_w above 600 (or negative) is ignored by AAPlugin; built-in default 80 applies.',
    });
  }
  if (cfg.marginH < 0 || cfg.marginH > 320) {
    issues.push({
      severity: 'error',
      field: 'video.txt',
      message: 'margin_h above 320 (or negative) is ignored by AAPlugin; built-in default 120 applies.',
    });
  }
  if (cfg.dpi < 60 || cfg.dpi > 400) {
    issues.push({
      severity: 'error',
      field: 'video.txt',
      message: 'DPI outside 60–400 is ignored by AAPlugin; built-in default 140 applies.',
    });
  }

  const activeAaWidth = Math.max(1, AA_STREAM_WIDTH - cfg.marginW);
  const activeAaHeight = Math.max(1, AA_STREAM_HEIGHT - cfg.marginH);
  // Without video.txt, AA draws top-left; with video.txt, phone centres its UI area
  const activeAaX = cfg.useCustomVideo ? Math.round(cfg.marginW / 2) : 0;
  const activeAaY = cfg.useCustomVideo ? Math.round(cfg.marginH / 2) : 0;

  if (cfg.sw <= 0 || cfg.sh <= 0 || cfg.dw <= 0 || cfg.dh <= 0) {
    issues.push({
      severity: 'error',
      field: 'geom.txt',
      message: 'Source and destination width/height must be strictly positive.',
    });
  }
  if (cfg.sx < 0 || cfg.sy < 0 || cfg.sx + cfg.sw > AA_STREAM_WIDTH || cfg.sy + cfg.sh > AA_STREAM_HEIGHT) {
    issues.push({
      severity: 'error',
      field: 'geom.txt',
      message: 'Source crop rectangle exceeds the 800x480 Android Auto stream bounds.',
    });
  }
  if (cfg.dx < 0 || cfg.dy < 0 || cfg.dx + cfg.dw > CIC_SCREEN_WIDTH || cfg.dy + cfg.dh > CIC_SCREEN_HEIGHT) {
    issues.push({
      severity: 'error',
      field: 'geom.txt',
      message: 'Destination rectangle exceeds the 1280x480 CIC HIGH screen bounds.',
    });
  }

  if (cfg.sw > 600 && cfg.dw > 960) {
    issues.push({
      severity: 'warning',
      field: 'geom.txt',
      message: 'E60 LCI scaler limit: source width > 600 px can clip on the right when scaling to 1280 px wide.',
    });
  }

  if (
    cfg.useCustomVideo &&
    (cfg.sx !== activeAaX || cfg.sy !== activeAaY || cfg.sw !== activeAaWidth || cfg.sh !== activeAaHeight)
  ) {
    issues.push({
      severity: 'warning',
      field: 'geom.txt',
      message: `Phone centres its ${activeAaWidth}x${activeAaHeight} UI at (${activeAaX}, ${activeAaY}) when video.txt is present; align geom.txt crop to match.`,
    });
  }

  if (cfg.leadMode === 'ms' && cfg.vleadMs < 150) {
    issues.push({
      severity: 'warning',
      field: 'vlead_ms.txt',
      message: 'Values below 150 ms increase avSync frame drops when DM642 DSP load approaches 100%.',
    });
  }

  const scaleX = cfg.sw > 0 ? cfg.dw / cfg.sw : 1;
  const scaleY = cfg.sh > 0 ? cfg.dh / cfg.sh : 1;
  const aspectDistortion = scaleY > 0 ? scaleX / scaleY : 1;
  const isProportional = Math.abs(aspectDistortion - 1) <= 0.04;
  const screenCoveragePct = Math.min(
    100,
    Math.max(0, ((cfg.dw * cfg.dh) / (CIC_SCREEN_WIDTH * CIC_SCREEN_HEIGHT)) * 100)
  );

  return {
    activeAaWidth,
    activeAaHeight,
    activeAaX,
    activeAaY,
    scaleX,
    scaleY,
    aspectDistortion,
    isProportional,
    screenCoveragePct,
    issues,
  };
}

export interface GeneratedAaFile {
  filename: string;
  content: string;
  active: boolean;
  note: string;
}

export function generateAaStickFiles(cfg: AaConfig): GeneratedAaFile[] {
  const geomLine = `${cfg.sx} ${cfg.sy} ${cfg.sw} ${cfg.sh} ${cfg.dx} ${cfg.dy} ${cfg.dw} ${cfg.dh}`;
  const videoLine = `${cfg.marginW} ${cfg.marginH} ${cfg.dpi}`;
  const vleadBase = cfg.leadMode === 'nopts' ? 'nopts' : String(cfg.vleadMs);
  const vleadLine = cfg.dbg100 ? `${vleadBase} dbg100` : vleadBase;

  return [
    {
      filename: 'geom.txt',
      content: `${geomLine}\n`,
      active: true,
      note: 'Overrides Zoom Mode rectangle (sx sy sw sh dx dy dw dh).',
    },
    {
      filename: 'video.txt',
      content: cfg.useCustomVideo ? `${videoLine}\n` : 'default\n',
      active: cfg.useCustomVideo,
      note: cfg.useCustomVideo
        ? 'Requests custom margins & DPI from phone (centred UI area).'
        : 'Omitted (or "default") to keep built-in 80 120 140 top-left area.',
    },
    {
      filename: 'vlead_ms.txt',
      content: `${vleadLine}\n`,
      active: cfg.leadMode === 'nopts' || cfg.vleadMs !== 300 || cfg.dbg100,
      note:
        cfg.leadMode === 'nopts'
          ? 'Experimental no-timestamp display for lowest latency.'
          : 'DSP presentation lead time (250–400 ms recommended).',
    },
    {
      filename: 'driver.txt',
      content: cfg.driverSide === 'right' ? 'right\n' : 'default\n',
      active: cfg.driverSide === 'right',
      note: cfg.driverSide === 'right' ? 'Moves Android Auto rail to right edge (RHD).' : 'Default left-hand drive.',
    },
    {
      filename: 'gps.txt',
      content: cfg.useCicGps ? 'default\n' : 'off\n',
      active: !cfg.useCicGps,
      note: cfg.useCicGps
        ? 'Uses BMW CIC dead-reckoning GPS position (default).'
        : 'Disables CIC GPS forwarding; phone uses its own GPS.',
    },
  ];
}

export function buildAaTelnetCommand(cfg: AaConfig): string {
  return `echo "${cfg.sx} ${cfg.sy} ${cfg.sw} ${cfg.sh} ${cfg.dx} ${cfg.dy} ${cfg.dw} ${cfg.dh}" > /mnt/hbdebug/aap/geom.txt`;
}
