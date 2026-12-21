import JSZip from 'jszip';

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
  descriptionZh: string;
}

export const SINGLE_BUTTON_ACTIONS: ButtonActionOption[] = [
  { value: 'stock', label: 'stock', description: 'Pass through to stock BMW CIC', descriptionZh: '透传至宝马 CIC 原厂功能' },
  { value: 'home', label: 'home', description: 'CarPlay Home', descriptionZh: '返回 CarPlay 主界面' },
  { value: 'select', label: 'select', description: 'CarPlay Select (iDrive knob push)', descriptionZh: 'CarPlay 确认（等同旋钮按压）' },
  { value: 'back', label: 'back', description: 'CarPlay Back', descriptionZh: 'CarPlay 返回上一级' },
  { value: 'cic_home', label: 'cic_home', description: 'Leave CarPlay to CIC Main Menu (keep audio)', descriptionZh: '切回 CIC 原厂主菜单（保留音频）' },
  { value: 'maps', label: 'maps', description: 'Open CarPlay Maps', descriptionZh: '打开 CarPlay 地图' },
  { value: 'now_playing', label: 'now_playing', description: 'Open CarPlay Now Playing', descriptionZh: '打开 CarPlay 正在播放' },
  { value: 'phone', label: 'phone', description: 'Open CarPlay Phone', descriptionZh: '打开 CarPlay 电话' },
  { value: 'music', label: 'music', description: 'Open CarPlay Music', descriptionZh: '打开 CarPlay 音乐' },
  { value: 'siri', label: 'siri', description: 'Activate Siri', descriptionZh: '唤醒 Siri 语音助手' },
  { value: 'play_pause', label: 'play_pause', description: 'Toggle media Play / Pause', descriptionZh: '切换媒体播放 / 暂停' },
  { value: 'play', label: 'play', description: 'Media Play', descriptionZh: '媒体播放' },
  { value: 'pause', label: 'pause', description: 'Media Pause', descriptionZh: '媒体暂停' },
  { value: 'next', label: 'next', description: 'Next track', descriptionZh: '下一曲' },
  { value: 'prev', label: 'prev', description: 'Previous track', descriptionZh: '上一曲' },
  { value: 'call', label: 'call', description: 'Answer / end call (even when hidden), else CarPlay Phone', descriptionZh: '接听 / 挂断来电（后台可用），否则打开电话' },
  { value: 'call_only', label: 'call_only', description: 'Answer / end call, else stock BMW phone', descriptionZh: '接听 / 挂断来电，否则透传原厂电话' },
  { value: 'call_accept', label: 'call_accept', description: 'Answer call (Telephony Hook Switch)', descriptionZh: '接听来电（摘机）' },
  { value: 'call_end', label: 'call_end', description: 'End call (Telephony Drop)', descriptionZh: '挂断通话' },
  { value: 'mute', label: 'mute', description: 'Mute call microphone', descriptionZh: '通话麦克风静音' },
];

export const SKIP_BUTTON_ACTIONS: ButtonActionOption[] = [
  { value: 'skip', label: 'skip', description: 'Send track next/prev to CarPlay while CarPlay is audio source', descriptionZh: 'CarPlay 为音源时发送切歌指令' },
  { value: 'stock', label: 'stock', description: 'Pass through to stock BMW CIC', descriptionZh: '透传至宝马 CIC 原厂功能' },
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

export interface CplButtonPreset {
  id: 'default' | 'e-series' | 'stock-safe' | 'steering-media';
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  buttons: CplButtonMapping;
}

export const CPL_BUTTON_PRESETS: CplButtonPreset[] = [
  {
    id: 'default',
    nameZh: '默认推荐',
    nameEn: 'Default',
    descZh: '均衡映射：MENU 回 CarPlay 主页，OPTION 退回 CIC 原厂菜单',
    descEn: 'Balanced: MENU to CarPlay Home, OPTION back to CIC menu',
    buttons: { ...DEFAULT_CPL_CONFIG.buttons },
  },
  {
    id: 'e-series',
    nameZh: 'E 系便捷',
    nameEn: 'E-Series Convenient',
    descZh: 'MENU 退回 CIC 主菜单，CD/NAV/TEL 直达播放/地图/电话',
    descEn: 'MENU exits to CIC, CD/NAV/TEL jump to Now Playing/Maps/Phone',
    buttons: {
      menu: 'cic_home',
      option: 'home',
      media: 'now_playing',
      radio: 'stock',
      tel: 'phone',
      nav: 'maps',
      mfl_voice: 'siri',
      mfl_tel: 'call',
      mfl_skip: 'skip',
      panel_skip: 'skip',
      mfl_wheel: 'stock',
      mfl_wheel_press: 'stock',
      mfl_wheel_inverted: 0,
    },
  },
  {
    id: 'stock-safe',
    nameZh: '原厂安全',
    nameEn: 'Stock-Safe',
    descZh: '尽量保留原厂硬键功能，仅接管 OPTION 退出、语音与来电接挂',
    descEn: 'Keeps most hardkeys stock; only maps OPTION exit, Siri, and calls',
    buttons: {
      menu: 'cic_home',
      option: 'home',
      media: 'stock',
      radio: 'stock',
      tel: 'call_only',
      nav: 'stock',
      mfl_voice: 'siri',
      mfl_tel: 'call_only',
      mfl_skip: 'skip',
      panel_skip: 'stock',
      mfl_wheel: 'skip',
      mfl_wheel_press: 'play_pause',
      mfl_wheel_inverted: 0,
    },
  },
  {
    id: 'steering-media',
    nameZh: '方向盘控歌',
    nameEn: 'Steering Media',
    descZh: 'F 系滚轮与方向盘切歌优先控媒体，短按滚轮切换播放/暂停',
    descEn: 'Prioritizes F-series wheel and steering keys for playback control',
    buttons: {
      menu: 'home',
      option: 'cic_home',
      media: 'music',
      radio: 'play_pause',
      tel: 'call',
      nav: 'maps',
      mfl_voice: 'siri',
      mfl_tel: 'mute',
      mfl_skip: 'skip',
      panel_skip: 'skip',
      mfl_wheel: 'skip',
      mfl_wheel_press: 'play_pause',
      mfl_wheel_inverted: 0,
    },
  },
];

export interface ButtonFieldMeta {
  key: keyof CplButtonMapping;
  label: string;
  group: 'idrive' | 'steering';
  kind: 'single' | 'skip' | 'invert';
  hint: string;
  hintZh: string;
}

export const CPL_BUTTON_FIELDS: ButtonFieldMeta[] = [
  { key: 'menu', label: 'MENU hardkey', group: 'idrive', kind: 'single', hint: 'iDrive MENU button while CarPlay is on screen', hintZh: 'CarPlay 显示时的 iDrive MENU 键' },
  { key: 'option', label: 'OPTION hardkey', group: 'idrive', kind: 'single', hint: 'iDrive OPTION button while CarPlay is on screen', hintZh: 'CarPlay 显示时的 iDrive OPTION 键' },
  { key: 'media', label: 'CD / MEDIA hardkey', group: 'idrive', kind: 'single', hint: 'iDrive CD or MEDIA button', hintZh: 'iDrive CD / MEDIA 媒体键' },
  { key: 'radio', label: 'RADIO hardkey', group: 'idrive', kind: 'single', hint: 'iDrive RADIO button', hintZh: 'iDrive RADIO 收音机键' },
  { key: 'tel', label: 'TEL hardkey', group: 'idrive', kind: 'single', hint: 'iDrive TEL button', hintZh: 'iDrive TEL 电话键' },
  { key: 'nav', label: 'NAV hardkey', group: 'idrive', kind: 'single', hint: 'iDrive NAV button', hintZh: 'iDrive NAV 导航键' },
  { key: 'mfl_voice', label: 'Steering Voice / PTT', group: 'steering', kind: 'single', hint: 'MFL voice / push-to-talk key', hintZh: '方向盘语音 / PTT 按键' },
  { key: 'mfl_tel', label: 'Steering Telephone', group: 'steering', kind: 'single', hint: 'MFL telephone button', hintZh: '方向盘电话按键' },
  { key: 'mfl_skip', label: 'Steering Skip Keys', group: 'steering', kind: 'skip', hint: 'MFL track skip buttons (skip or stock)', hintZh: '方向盘切歌按键（skip 或 stock）' },
  { key: 'panel_skip', label: 'Center-Stack Skip', group: 'steering', kind: 'skip', hint: 'Dashboard |<< >>| skip buttons (skip or stock)', hintZh: '中控台 |<< >>| 切歌按键（skip 或 stock）' },
  { key: 'mfl_wheel', label: 'F-Series Scroll Wheel', group: 'steering', kind: 'skip', hint: 'Steering-wheel scroll flick (skip or stock)', hintZh: 'F 系方向盘滚轮上下拨动' },
  { key: 'mfl_wheel_press', label: 'Scroll Wheel Short Push', group: 'steering', kind: 'single', hint: 'Short press release on F-series scroll wheel', hintZh: 'F 系方向盘滚轮短按释放' },
  { key: 'mfl_wheel_inverted', label: 'Scroll Wheel Direction', group: 'steering', kind: 'invert', hint: '0 = down next / up prev, 1 = up next / down prev', hintZh: '0 = 下滚下一曲，1 = 上滚下一曲' },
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
  purposeZh: string;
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
      purposeZh: 'iDrive 硬按键与方向盘多功能键映射配置。',
    },
    {
      path: 'CPLSET/drive.txt',
      content: `${cfg.driveSide}\n`,
      purpose: cfg.driveSide === 0 ? 'Left-hand drive (0).' : 'Right-hand drive (1).',
      purposeZh: cfg.driveSide === 0 ? '左舵驾驶（0）。' : '右舵驾驶（1）。',
    },
    {
      path: 'CPLSET/maxfps.txt',
      content: `${clampedFps}\n`,
      purpose: 'Maximum H.264 stream frame rate sent to the DM642 DSP.',
      purposeZh: '发送至 DM642 DSP 的 H.264 视频流最高帧率。',
    },
    {
      path: 'CPLSET/name.txt',
      content: `${cleanName}\n`,
      purpose: 'CarPlay receiver and RTL8821CU Bluetooth advertised name.',
      purposeZh: 'CarPlay 接收端与 RTL8821CU 蓝牙广播名称。',
    },
    {
      path: `CPLSET/${autostartFile}`,
      content: '',
      purpose: cfg.autostart ? 'Automatically enter CarPlay when phone connects.' : 'Wait for manual CarPlay selection.',
      purposeZh: cfg.autostart ? '手机连接后自动进入 CarPlay。' : '保持手动在车机菜单中进入 CarPlay。',
    },
    {
      path: `CPLSET/${mirrorFile}`,
      content: '',
      purpose: cfg.mirror ? 'AirPlay screen mirroring enabled.' : 'AirPlay screen mirroring disabled.',
      purposeZh: cfg.mirror ? '启用 AirPlay 屏幕镜像。' : '关闭 AirPlay 屏幕镜像。',
    },
    {
      path: `CPLSET/${logsFile}`,
      content: '',
      purpose: cfg.logs ? 'Diagnostic logging enabled (saved to stick on next boot).' : 'Logging disabled.',
      purposeZh: cfg.logs ? '启用诊断日志（重启时写入 U 盘）。' : '关闭诊断日志。',
    },
    {
      path: 'CPLSET/switches.list',
      content: `${switchesList.join('\n')}\n`,
      purpose: 'Manifest of active switch files copied by installer.',
      purposeZh: '安装脚本读取的生效开关文件清单。',
    },
  ];

  if (cfg.nosvs) {
    files.push({
      path: 'CPLSET/nosvs.on',
      content: '',
      purpose: 'Troubleshooting override when voice/Siri audio connection is refused.',
      purposeZh: '未开启 SVS 或语音/Siri 通道被拒时的兼容开关。',
    });
  }

  return files;
}

export async function buildStandaloneCplSetZip(cfg: CplStickConfig): Promise<Uint8Array> {
  const zip = new JSZip();
  const files = generateCplStickFiles(cfg);
  for (const file of files) {
    zip.file(file.path, file.content);
  }
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}

export function validateCplConfig(cfg: CplStickConfig, lang: 'zh' | 'en' = 'en'): string[] {
  const warnings: string[] = [];
  const hasExitKey = Object.entries(cfg.buttons).some(
    ([key, val]) => key !== 'mfl_wheel_inverted' && val === 'cic_home'
  );
  if (!hasExitKey) {
    warnings.push(
      lang === 'zh'
        ? '当前没有任何按键绑定为 cic_home，建议将 OPTION 或 MENU 设为 cic_home 以确保可随时退回原厂菜单。'
        : 'No button is bound to "cic_home". Bind OPTION or MENU to cic_home so you can always exit to the CIC Main Menu.',
    );
  }
  if (cfg.maxFps > 25) {
    warnings.push(
      lang === 'zh'
        ? '帧率超过 25 fps 会提高 DM642 DSP 负载，复杂导航画面可能出现卡顿。'
        : 'Frame rates above 25 fps increase DM642 DSP load on dense navigation screens.',
    );
  }
  if (!cfg.name.trim()) {
    warnings.push(
      lang === 'zh'
        ? '接收端名称为空，CPLSET/name.txt 将默认写入 "BMW"。'
        : 'Receiver name is blank; defaulting to "BMW" in CPLSET/name.txt.',
    );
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

