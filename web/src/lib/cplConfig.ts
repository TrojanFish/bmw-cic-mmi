/**
 * CarPlay (CPPlugin) USB stick CPLSET/ configuration generator & validator
 * matching cpl/stick/CPLSET/* and cpl/README.md.
 */

export type SingleButtonAction =
  | 'stock'
  | 'home'
  | 'select'
  | 'back'
  | 'cic_home'
  | 'maps'
  | 'now_playing'
  | 'phone'
  | 'music'
  | 'siri'
  | 'play_pause'
  | 'play'
  | 'pause'
  | 'next'
  | 'prev'
  | 'call'
  | 'call_only'
  | 'call_accept'
  | 'call_end'
  | 'mute';

export type SkipButtonAction = 'skip' | 'stock';

export interface ButtonActionOption {
  value: SingleButtonAction | SkipButtonAction;
  label: string;
  description: string;
}

export const SINGLE_BUTTON_ACTIONS: ButtonActionOption[] = [
  { value: 'stock', label: 'stock', description: 'Pass through to stock BMW CIC' },
  { value: 'home', label: 'home', description: 'CarPlay Home' },
  { value: 'select', label: 'select', description: 'CarPlay Select (iDrive knob push)' },
  { value: 'back', label: 'back', description: 'CarPlay Back' },
  { value: 'cic_home', label: 'cic_home', description: 'Leave CarPlay to CIC Main Menu (keep audio)' },
  { value: 'maps', label: 'maps', description: 'Open CarPlay Maps' },
  { value: 'now_playing', label: 'now_playing', description: 'Open CarPlay Now Playing' },
  { value: 'phone', label: 'phone', description: 'Open CarPlay Phone' },
  { value: 'music', label: 'music', description: 'Open CarPlay Music' },
  { value: 'siri', label: 'siri', description: 'Activate Siri' },
  { value: 'play_pause', label: 'play_pause', description: 'Toggle media Play / Pause' },
  { value: 'play', label: 'play', description: 'Media Play' },
  { value: 'pause', label: 'pause', description: 'Media Pause' },
  { value: 'next', label: 'next', description: 'Next track' },
  { value: 'prev', label: 'prev', description: 'Previous track' },
  { value: 'call', label: 'call', description: 'Answer / end call (even when hidden), else CarPlay Phone' },
  { value: 'call_only', label: 'call_only', description: 'Answer / end call, else stock BMW phone' },
  { value: 'call_accept', label: 'call_accept', description: 'Answer call (Telephony Hook Switch)' },
  { value: 'call_end', label: 'call_end', description: 'End call (Telephony Drop)' },
  { value: 'mute', label: 'mute', description: 'Mute call microphone' },
];

export const SKIP_BUTTON_ACTIONS: ButtonActionOption[] = [
  { value: 'skip', label: 'skip', description: 'Send track next/prev to CarPlay while CarPlay is audio source' },
  { value: 'stock', label: 'stock', description: 'Pass through to stock BMW CIC' },
];

export interface CplButtonMapping {
  menu: SingleButtonAction;
  option: SingleButtonAction;
  media: SingleButtonAction;
  radio: SingleButtonAction;
  tel: SingleButtonAction;
  nav: SingleButtonAction;
  mfl_voice: SingleButtonAction;
  mfl_tel: SingleButtonAction;
  mfl_skip: SkipButtonAction;
  panel_skip: SkipButtonAction;
  mfl_wheel: SkipButtonAction;
  mfl_wheel_press: SingleButtonAction;
  mfl_wheel_inverted: 0 | 1;
}

export interface CplStickConfig {
  name: string;
  maxFps: number;
  driveSide: 0 | 1; // 0 = LHD, 1 = RHD
  autostart: boolean;
  mirror: boolean;
  logs: boolean;
  nosvs: boolean;
  buttons: CplButtonMapping;
}

export const DEFAULT_CPL_CONFIG: CplStickConfig = {
  name: 'BMW',
  maxFps: 25,
  driveSide: 0,
  autostart: false,
  mirror: true,
  logs: true,
  nosvs: false,
  buttons: {
    menu: 'home',
    option: 'cic_home',
    media: 'now_playing',
    radio: 'stock',
    tel: 'phone',
    nav: 'maps',
    mfl_voice: 'siri',
    mfl_tel: 'call',
    mfl_skip: 'skip',
    panel_skip: 'skip',
    mfl_wheel: 'skip',
    mfl_wheel_press: 'play_pause',
    mfl_wheel_inverted: 0,
  },
};

export interface ButtonFieldMeta {
  key: keyof CplButtonMapping;
  label: string;
  group: 'idrive' | 'steering';
  kind: 'single' | 'skip' | 'invert';
  hint: string;
}

export const CPL_BUTTON_FIELDS: ButtonFieldMeta[] = [
  { key: 'menu', label: 'MENU hardkey', group: 'idrive', kind: 'single', hint: 'iDrive MENU button while CarPlay is on screen' },
  { key: 'option', label: 'OPTION hardkey', group: 'idrive', kind: 'single', hint: 'iDrive OPTION button while CarPlay is on screen' },
  { key: 'media', label: 'CD / MEDIA hardkey', group: 'idrive', kind: 'single', hint: 'iDrive CD or MEDIA button' },
  { key: 'radio', label: 'RADIO hardkey', group: 'idrive', kind: 'single', hint: 'iDrive RADIO button' },
  { key: 'tel', label: 'TEL hardkey', group: 'idrive', kind: 'single', hint: 'iDrive TEL button' },
  { key: 'nav', label: 'NAV hardkey', group: 'idrive', kind: 'single', hint: 'iDrive NAV button' },
  { key: 'mfl_voice', label: 'Steering Voice / PTT', group: 'steering', kind: 'single', hint: 'MFL voice / push-to-talk key' },
  { key: 'mfl_tel', label: 'Steering Telephone', group: 'steering', kind: 'single', hint: 'MFL telephone button' },
  { key: 'mfl_skip', label: 'Steering Skip Keys', group: 'steering', kind: 'skip', hint: 'MFL track skip buttons (skip or stock)' },
  { key: 'panel_skip', label: 'Center-Stack Skip', group: 'steering', kind: 'skip', hint: 'Dashboard |<< >>| skip buttons (skip or stock)' },
  { key: 'mfl_wheel', label: 'F-Series Scroll Wheel', group: 'steering', kind: 'skip', hint: 'Steering-wheel scroll flick (skip or stock)' },
  { key: 'mfl_wheel_press', label: 'Scroll Wheel Short Push', group: 'steering', kind: 'single', hint: 'Short press release on F-series scroll wheel' },
  { key: 'mfl_wheel_inverted', label: 'Scroll Wheel Direction', group: 'steering', kind: 'invert', hint: '0 = down next / up prev, 1 = up next / down prev' },
];

export function serializeButtonsTxt(buttons: CplButtonMapping): string {
  const lines = [
    '# CarPlay button mappings (copied to /mnt/hbdebug/cpl/buttons.txt on install).',
    '# Generated by BMW CIC MMI Workbench.',
    '',
    `menu=${buttons.menu}`,
    `option=${buttons.option}`,
    `media=${buttons.media}`,
    `radio=${buttons.radio}`,
    `tel=${buttons.tel}`,
    `nav=${buttons.nav}`,
    `mfl_voice=${buttons.mfl_voice}`,
    `mfl_tel=${buttons.mfl_tel}`,
    `mfl_skip=${buttons.mfl_skip}`,
    `panel_skip=${buttons.panel_skip}`,
    `mfl_wheel=${buttons.mfl_wheel}`,
    `mfl_wheel_press=${buttons.mfl_wheel_press}`,
    `mfl_wheel_inverted=${buttons.mfl_wheel_inverted}`,
    '',
  ];
  return lines.join('\n');
}

export interface CplStickFile {
  path: string;
  content: string;
  purpose: string;
}

export function generateCplStickFiles(cfg: CplStickConfig): CplStickFile[] {
  const cleanName = cfg.name.trim() || 'BMW';
  const clampedFps = Math.max(15, Math.min(30, Math.round(cfg.maxFps)));
  const autostartFile = cfg.autostart ? 'autostart.on' : 'autostart.off';
  const mirrorFile = cfg.mirror ? 'mirror.on' : 'mirror.off';
  const logsFile = cfg.logs ? 'logs.on' : 'logs.off';

  const switchesList = [
    'maxfps.txt',
    autostartFile,
    mirrorFile,
    ...(cfg.nosvs ? ['nosvs.on'] : []),
  ];

  const files: CplStickFile[] = [
    {
      path: 'CPLSET/buttons.txt',
      content: serializeButtonsTxt(cfg.buttons),
      purpose: 'iDrive hardkey and steering-wheel button bindings.',
    },
    {
      path: 'CPLSET/drive.txt',
      content: `${cfg.driveSide}\n`,
      purpose: cfg.driveSide === 0 ? 'Left-hand drive (0).' : 'Right-hand drive (1).',
    },
    {
      path: 'CPLSET/maxfps.txt',
      content: `${clampedFps}\n`,
      purpose: 'Maximum H.264 stream frame rate sent to the DM642 DSP.',
    },
    {
      path: 'CPLSET/name.txt',
      content: `${cleanName}\n`,
      purpose: 'CarPlay receiver and RTL8821CU Bluetooth advertised name.',
    },
    {
      path: `CPLSET/${autostartFile}`,
      content: '',
      purpose: cfg.autostart ? 'Automatically enter CarPlay when phone connects.' : 'Wait for manual CarPlay selection.',
    },
    {
      path: `CPLSET/${mirrorFile}`,
      content: '',
      purpose: cfg.mirror ? 'AirPlay screen mirroring enabled.' : 'AirPlay screen mirroring disabled.',
    },
    {
      path: `CPLSET/${logsFile}`,
      content: '',
      purpose: cfg.logs ? 'Diagnostic logging enabled (saved to stick on next boot).' : 'Logging disabled.',
    },
    {
      path: 'CPLSET/switches.list',
      content: `${switchesList.join('\n')}\n`,
      purpose: 'Manifest of active switch files copied by installer.',
    },
  ];

  if (cfg.nosvs) {
    files.push({
      path: 'CPLSET/nosvs.on',
      content: '',
      purpose: 'Troubleshooting override when voice/Siri audio connection is refused.',
    });
  }

  return files;
}

export function validateCplConfig(cfg: CplStickConfig): string[] {
  const warnings: string[] = [];
  const hasExitKey = Object.entries(cfg.buttons).some(
    ([key, val]) => key !== 'mfl_wheel_inverted' && val === 'cic_home'
  );
  if (!hasExitKey) {
    warnings.push('No button is bound to "cic_home". Bind OPTION or MENU to cic_home so you can always exit to the CIC Main Menu.');
  }
  if (cfg.maxFps > 25) {
    warnings.push('Frame rates above 25 fps increase DM642 DSP load on dense navigation screens.');
  }
  if (!cfg.name.trim()) {
    warnings.push('Receiver name is blank; defaulting to "BMW" in CPLSET/name.txt.');
  }
  return warnings;
}

const CPL_STICK_STORAGE_KEY = 'bmw-cic-mmi:cplset-config:v1';

export function loadCplStickConfig(): CplStickConfig {
  if (typeof window === 'undefined') return DEFAULT_CPL_CONFIG;
  try {
    const raw = window.localStorage.getItem(CPL_STICK_STORAGE_KEY);
    if (!raw) return DEFAULT_CPL_CONFIG;
    const parsed = JSON.parse(raw) as Partial<CplStickConfig>;
    return {
      ...DEFAULT_CPL_CONFIG,
      ...parsed,
      buttons: {
        ...DEFAULT_CPL_CONFIG.buttons,
        ...(parsed.buttons && typeof parsed.buttons === 'object' ? parsed.buttons : {}),
      },
    };
  } catch {
    return DEFAULT_CPL_CONFIG;
  }
}

export function saveCplStickConfig(cfg: CplStickConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CPL_STICK_STORAGE_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

