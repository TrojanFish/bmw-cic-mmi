import {
  AA_TEXT_ENTRIES,
  CPL_STATUS_ENTRIES,
  CPL_WORDS,
  type I18nEntry,
} from './cicI18nData';
import { ensureMenuTranslatorPrefix, type CplCustomI18n } from './zipPatcher';

export type CicLang = 'zh' | 'en';
export type CicScreen = 'multimedia' | 'carplay' | 'android-auto';
export type CplAutoState = 'on' | 'off' | 'wait' | 'crash' | 'noHmi' | 'noUsb' | 'pause';
export type AaZoomMode = 'Normal' | 'Centred' | 'Left' | 'Right' | 'Stretched' | 'Full screen';

export const AA_ZOOM_MODES: AaZoomMode[] = [
  'Normal',
  'Centred',
  'Left',
  'Right',
  'Stretched',
  'Full screen',
];

export const CPL_AUTO_STATES: { id: CplAutoState; labelZh: string; labelEn: string }[] = [
  { id: 'on', labelZh: '开 (正常)', labelEn: 'on' },
  { id: 'off', labelZh: '关 (已关闭)', labelEn: 'off' },
  { id: 'wait', labelZh: '等待 (启动中)', labelEn: 'wait' },
  { id: 'pause', labelZh: '暂停 (连续失败)', labelEn: 'pause' },
  { id: 'noUsb', labelZh: '无USB', labelEn: 'noUSB' },
  { id: 'noHmi', labelZh: '无HMI', labelEn: 'noHMI' },
  { id: 'crash', labelZh: '崩溃 (保护触发)', labelEn: 'crash' },
];

export interface CicMenuItem {
  id: string;
  label: string;
  sublabel?: string;
  disabled?: boolean;
  highlight?: boolean;
}

export interface CicSimState {
  screen: CicScreen;
  lang: CicLang;
  focusIndex: number;
  splitScreen: boolean;
  // CarPlay plugin state (mirrors CPPlugin.cpp + cpl_hmi.cpp)
  cplAutoState: CplAutoState;
  cplLogs: boolean;
  cplStatusKey: string; // CPL_MSG_* id
  cplConnected: boolean;
  cplWireless: boolean;
  // Android Auto plugin state (mirrors AAPlugin.cpp)
  aaZoomIndex: number;
  aaAudioMode: 'bt' | 'aa';
  aaAutoConnect: boolean;
  aaLogs: boolean;
  aaStatusEn: string;
  aaConnected: boolean;
}

export const INITIAL_CIC_STATE: CicSimState = {
  screen: 'carplay',
  lang: 'zh',
  focusIndex: 0,
  splitScreen: true,
  cplAutoState: 'on',
  cplLogs: false,
  cplStatusKey: 'CPL_MSG_STATE_RUNNING',
  cplConnected: true,
  cplWireless: true,
  aaZoomIndex: 0,
  aaAudioMode: 'bt',
  aaAutoConnect: true,
  aaLogs: false,
  aaStatusEn: 'AA: session active',
  aaConnected: true,
};

const cplById = new Map<string, I18nEntry>(CPL_STATUS_ENTRIES.map((e) => [e.id, e]));
const aaByEn = new Map<string, I18nEntry>(AA_TEXT_ENTRIES.map((e) => [e.en, e]));

export function translateCplStatus(
  id: string,
  lang: CicLang,
  custom?: CplCustomI18n,
): string {
  const row = cplById.get(id);
  if (!row) return id;
  const raw =
    lang === 'zh'
      ? (custom?.statuses[id] ?? row.zh)
      : row.en;
  if (raw.includes('%s')) {
    return raw.replace('%s', lang === 'zh' ? '蓝牙配对超时' : 'Bluetooth timeout');
  }
  return raw;
}

export function translateAaText(en: string, lang: CicLang): string {
  if (en.startsWith('stage ')) {
    const prefix = lang === 'zh' ? '阶段 ' : 'stage ';
    return prefix + en.slice('stage '.length);
  }
  const row = aaByEn.get(en);
  if (!row) return en;
  return lang === 'zh' ? row.zh : row.en;
}

export function formatCplSettingsLine(
  state: CicSimState,
  custom?: CplCustomI18n,
): string {
  const w = state.lang === 'zh' && custom ? custom.words : CPL_WORDS[state.lang];
  const autoPrefix = state.lang === 'zh' ? ensureMenuTranslatorPrefix(w.setAuto) : w.setAuto;
  const autoWord = w[state.cplAutoState];
  const logWord = state.cplLogs ? w.on : w.off;
  return `${autoPrefix}${autoWord}${w.setLog}${logWord}`;
}

export function formatAaScreenLine(state: CicSimState): string {
  const mode = AA_ZOOM_MODES[state.aaZoomIndex] ?? 'Normal';
  let line = translateAaText('Screen: ', state.lang) + translateAaText(mode, state.lang);
  line += translateAaText(state.aaAudioMode === 'aa' ? ' | AA Audio' : ' | BT Audio', state.lang);
  if (state.aaAutoConnect) line += translateAaText(' | Auto', state.lang);
  if (state.aaLogs) line += translateAaText(' | Logs ON', state.lang);
  return line;
}

export function getScreenMenuItems(
  state: CicSimState,
  custom?: CplCustomI18n,
): CicMenuItem[] {
  if (state.screen === 'multimedia') {
    const zh = state.lang === 'zh';
    const cplTitle = zh && custom ? custom.pluginTitle : 'Apple CarPlay';
    return [
      { id: 'cd-dvd', label: zh ? 'CD / DVD' : 'CD / DVD', disabled: true },
      { id: 'music-collection', label: zh ? '音乐收藏' : 'Music collection', disabled: true },
      { id: 'external-devices', label: zh ? '外部设备' : 'External devices', disabled: true },
      {
        id: 'open-carplay',
        label: cplTitle,
        sublabel: zh ? '已安装 · 2026.12.16' : 'Installed · 2026.12.16',
        highlight: true,
      },
      {
        id: 'open-aa',
        label: 'Android Auto',
        sublabel: zh ? '已安装 · 1.1.2' : 'Installed · 1.1.2',
        highlight: true,
      },
      { id: 'tone', label: zh ? '音色' : 'Tone', disabled: true },
    ];
  }

  if (state.screen === 'carplay') {
    const w = state.lang === 'zh' && custom ? custom.words : CPL_WORDS[state.lang];
    return [
      { id: 'cpl-connect', label: w.connect },
      { id: 'cpl-disconnect', label: w.disconnect },
      { id: 'cpl-auto', label: w.autoOpen },
      { id: 'cpl-logs', label: w.logging },
    ];
  }

  return [
    { id: 'aa-connect', label: translateAaText('Connect', state.lang) },
    { id: 'aa-disconnect', label: translateAaText('Disconnect', state.lang) },
    { id: 'aa-zoom', label: translateAaText('Zoom Mode', state.lang) },
    { id: 'aa-audio', label: translateAaText('Switch Audio', state.lang) },
    { id: 'aa-logs', label: translateAaText('Logging', state.lang) },
    { id: 'aa-auto', label: translateAaText('Autoconnect', state.lang) },
  ];
}

export function rotateFocus(state: CicSimState, delta: number): CicSimState {
  const items = getScreenMenuItems(state);
  if (items.length === 0) return state;
  const next = (state.focusIndex + delta + items.length) % items.length;
  return { ...state, focusIndex: next };
}

export function activateMenuItem(state: CicSimState, index = state.focusIndex): CicSimState {
  const items = getScreenMenuItems(state);
  const item = items[index];
  if (!item || item.disabled) return state;

  switch (item.id) {
    case 'open-carplay':
      return { ...state, screen: 'carplay', focusIndex: 0 };
    case 'open-aa':
      return { ...state, screen: 'android-auto', focusIndex: 0 };

    // CarPlay buttons (CPPlugin.xml)
    case 'cpl-connect':
      return {
        ...state,
        focusIndex: index,
        cplConnected: true,
        cplStatusKey: state.cplWireless ? 'CPL_MSG_STATE_RUNNING' : 'CPL_MSG_CONNECT_USB',
      };
    case 'cpl-disconnect':
      return {
        ...state,
        focusIndex: index,
        cplConnected: false,
        cplStatusKey: 'CPL_MSG_STATE_DISCONNECTED',
      };
    case 'cpl-auto': {
      const nextAuto: CplAutoState = state.cplAutoState === 'on' ? 'off' : 'on';
      return {
        ...state,
        focusIndex: index,
        cplAutoState: nextAuto,
      };
    }
    case 'cpl-logs': {
      const nextLogs = !state.cplLogs;
      return {
        ...state,
        focusIndex: index,
        cplLogs: nextLogs,
        cplStatusKey: nextLogs ? 'CPL_MSG_LOGS_ON' : 'CPL_MSG_LOGS_OFF',
      };
    }

    // Android Auto buttons (AAPlugin.xml)
    case 'aa-connect':
      return {
        ...state,
        focusIndex: index,
        aaConnected: true,
        aaStatusEn: 'AA: session active',
      };
    case 'aa-disconnect':
      return {
        ...state,
        focusIndex: index,
        aaConnected: false,
        aaStatusEn: 'Session ended',
      };
    case 'aa-zoom':
      return {
        ...state,
        focusIndex: index,
        aaZoomIndex: (state.aaZoomIndex + 1) % AA_ZOOM_MODES.length,
      };
    case 'aa-audio':
      return {
        ...state,
        focusIndex: index,
        aaAudioMode: state.aaAudioMode === 'bt' ? 'aa' : 'bt',
        aaConnected: false,
        aaStatusEn: 'Session ended',
      };
    case 'aa-logs':
      return {
        ...state,
        focusIndex: index,
        aaLogs: !state.aaLogs,
      };
    case 'aa-auto':
      return {
        ...state,
        focusIndex: index,
        aaAutoConnect: !state.aaAutoConnect,
      };

    default:
      return state;
  }
}

export function goBackScreen(state: CicSimState): CicSimState {
  if (state.screen === 'multimedia') return state;
  const targetFocus = state.screen === 'carplay' ? 3 : 4;
  return { ...state, screen: 'multimedia', focusIndex: targetFocus };
}

export interface QuickScenario {
  label: string;
  screen: 'carplay' | 'android-auto';
  cplStatusKey?: string;
  cplAutoState?: CplAutoState;
  cplConnected?: boolean;
  cplWireless?: boolean;
  aaStatusEn?: string;
  aaConnected?: boolean;
}

export const QUICK_SCENARIOS: QuickScenario[] = [
  {
    label: 'CarPlay 无线运行中',
    screen: 'carplay',
    cplStatusKey: 'CPL_MSG_STATE_RUNNING',
    cplAutoState: 'on',
    cplConnected: true,
    cplWireless: true,
  },
  {
    label: 'CarPlay 等待无线 iPhone',
    screen: 'carplay',
    cplStatusKey: 'CPL_MSG_WL_WAITING',
    cplAutoState: 'on',
    cplConnected: false,
    cplWireless: true,
  },
  {
    label: 'CarPlay 请求有线连接',
    screen: 'carplay',
    cplStatusKey: 'CPL_MSG_CONNECT_USB',
    cplAutoState: 'off',
    cplConnected: false,
    cplWireless: false,
  },
  {
    label: 'CarPlay 声音中断提示',
    screen: 'carplay',
    cplStatusKey: 'CPL_MSG_NOTE_SOUND_LOST',
    cplConnected: true,
  },
  {
    label: 'CarPlay 解码器未启动 (新版)',
    screen: 'carplay',
    cplStatusKey: 'CPL_MSG_NOTE_DECODER_NO_START',
    cplConnected: false,
  },
  {
    label: 'CarPlay 视频源被占用',
    screen: 'carplay',
    cplStatusKey: 'CPL_MSG_SOURCE_IN_USE',
    cplConnected: false,
  },
  {
    label: 'AA 等待 USB 手机',
    screen: 'android-auto',
    aaStatusEn: 'Waiting for phone on USB...',
    aaConnected: false,
  },
  {
    label: 'AA 正在 TLS 握手',
    screen: 'android-auto',
    aaStatusEn: 'AA: TLS handshake',
    aaConnected: false,
  },
  {
    label: 'AA 会话运行中',
    screen: 'android-auto',
    aaStatusEn: 'AA: session active',
    aaConnected: true,
  },
  {
    label: 'AA 阶段 4/7 进度',
    screen: 'android-auto',
    aaStatusEn: 'stage 4/7: video channel',
    aaConnected: false,
  },
];
