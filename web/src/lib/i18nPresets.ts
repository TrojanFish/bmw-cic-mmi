import { CPL_STATUS_ENTRIES, CPL_WORDS } from './cicI18nData';
import {
  CPL_WORD_KEYS,
  DEFAULT_PLUGIN_TITLE,
  createDefaultCustomI18n,
  createEnglishCustomI18n,
  type CplCustomI18n,
} from './zipPatcher';
import { APP_SIGNATURE } from './signature';

export interface I18nStylePreset {
  id: 'default-zh' | 'bmw-oem' | 'concise' | 'english';
  name: string;
  description: string;
  build: (current: CplCustomI18n) => CplCustomI18n;
}

const BMW_OEM_STATUS_OVERRIDES: Record<string, string> = {
  CPL_MSG_STATE_WAITING: '正在等待接入 iPhone',
  CPL_MSG_STATE_CONNECTED: 'iPhone 已建立连接',
  CPL_MSG_STATE_VERIFIED: 'iPhone 身份验证通过',
  CPL_MSG_STATE_SETTING_UP: '正在初始化 CarPlay...',
  CPL_MSG_STATE_RUNNING: 'Apple CarPlay 运行正常',
  CPL_MSG_STATE_DISCONNECTED: 'iPhone 连接已断开',
  CPL_MSG_CONNECT_USB: '请通过 USB 接口连接 iPhone',
  CPL_MSG_CONNECT_AUTO: '正在开启 Apple CarPlay...',
  CPL_MSG_WL_WAITING: '正在搜索已配对的 iPhone...',
  CPL_MSG_WL_BT_CONNECTED: '蓝牙通道已连接',
  CPL_MSG_WL_JOINED: 'iPhone 已接入车载 WLAN',
  CPL_MSG_WL_HAS_ADDRESS: '正在连接无线 CarPlay...',
  CPL_MSG_WL_ASKING: '正在请求 iPhone 开启 CarPlay...',
  CPL_MSG_NO_IPHONE: '未检测到可用的 iPhone',
  CPL_MSG_NOTE_SOUND_LOST: '音频连接中断，请重新进入 CarPlay',
  CPL_MSG_SOURCE_IN_USE: '视频输入源占用中，请切换其他媒体源',
  CPL_MSG_LOGS_ON: '诊断日志已开启',
  CPL_MSG_LOGS_OFF: '诊断日志已关闭',
  CPL_MSG_CLOSING: '正在退出 CarPlay...',
  CPL_MSG_SESSION_ENDED: 'CarPlay 会话已结束',
  CPL_MSG_RESULT_NO_IPHONE: '未找到支持 CarPlay 的 iPhone',
  CPL_MSG_RESULT_NO_AIRPLAY_WL: 'iPhone 无线会话未建立 (WLAN)',
  CPL_MSG_RESULT_NO_AIRPLAY_USB: 'iPhone 有线会话未建立 (USB)',
};

const CONCISE_STATUS_OVERRIDES: Record<string, string> = {
  CPL_MSG_LOGS_ON: '日志: 开',
  CPL_MSG_LOGS_OFF: '日志: 关',
  CPL_MSG_LIB_MISSING: '文件损坏',
  CPL_MSG_LIB_INCOMPATIBLE: '版本不支持',
  CPL_MSG_UNSUPPORTED_VERSION: 'CIC 版本不支持',
  CPL_MSG_CONNECT_USB: '请插 USB 连接',
  CPL_MSG_CONNECT_AUTO: '启动中...',
  CPL_MSG_ALREADY_RUNNING: '运行中',
  CPL_MSG_START_ERROR: '启动失败',
  CPL_MSG_THREAD_ERROR: '线程错误',
  CPL_MSG_CLOSING: '关闭中...',
  CPL_MSG_DSP_LINK_FAILED: '视频连接失败',
  CPL_MSG_CIC_NOT_RESPONDING_RETRY: '无响应，请重试',
  CPL_MSG_CIC_NOT_RESPONDING: '车机无响应',
  CPL_MSG_CIC_NO_COMMUNICATION: '通信失败',
  CPL_MSG_SOURCE_IN_USE: '视频源被占用',
  CPL_MSG_INPUT_NOT_READY: '视频未就绪，请重试',
  CPL_MSG_DISC_PLAYING: '光盘播放中，请切换音源',
  CPL_MSG_STATE_WAITING: '等待 iPhone',
  CPL_MSG_STATE_CONNECTED: 'iPhone 已连',
  CPL_MSG_STATE_VERIFIED: '验证通过',
  CPL_MSG_STATE_SETTING_UP: '配置中...',
  CPL_MSG_STATE_RUNNING: 'CarPlay 运行中',
  CPL_MSG_STATE_DISCONNECTED: '已断开',
  CPL_MSG_NO_IPHONE: '未找到 iPhone',
  CPL_MSG_MFI_MISSING: '证书无效',
  CPL_MSG_AIRPLAY_ERROR: '连接出错',
  CPL_MSG_SESSION_ENDED: '会话结束',
  CPL_MSG_WL_STARTING: '无线启动中...',
  CPL_MSG_WL_WAITING: '等待无线连接...',
  CPL_MSG_WL_BT_CONNECTED: '蓝牙已连',
  CPL_MSG_WL_JOINED: 'Wi-Fi 已连',
  CPL_MSG_WL_HAS_ADDRESS: '搜索中...',
  CPL_MSG_WL_ASKING: '请求启动...',
  CPL_MSG_NOTE_SOUND_LOST: '声音中断，请重开',
  CPL_MSG_NOTE_DECODER_NO_START: '无声: 解码未启',
  CPL_MSG_NOTE_DECODER_FAILED: '无声: 解码故障',
  CPL_MSG_RESULT_WL_FAILED: '无线失败: %s',
};

export const I18N_STYLE_PRESETS: I18nStylePreset[] = [
  {
    id: 'default-zh',
    name: '标准汉化版',
    description: '与源码 cpl_i18n.h 完全同步的默认简体中文词条',
    build: (current) => ({
      ...createDefaultCustomI18n(),
      forceLangChannel: current.forceLangChannel,
      patchXml: current.patchXml,
    }),
  },
  {
    id: 'bmw-oem',
    name: '宝马原厂风格',
    description: '贴合 iDrive 原厂措辞习惯，状态提示更自然正式',
    build: (current) => {
      const base = createDefaultCustomI18n();
      return {
        pluginTitle: DEFAULT_PLUGIN_TITLE,
        words: {
          ...CPL_WORDS.zh,
          connect: '连接手机',
          disconnect: '断开连接',
          autoOpen: '自动连接',
          logging: '运行日志',
        },
        statuses: { ...base.statuses, ...BMW_OEM_STATUS_OVERRIDES },
        forceLangChannel: current.forceLangChannel,
        patchXml: current.patchXml,
      };
    },
  },
  {
    id: 'concise',
    name: '极简清爽版',
    description: '精简按钮与底栏文案长度，节省字节空间并减少截断',
    build: (current) => {
      const base = createDefaultCustomI18n();
      return {
        pluginTitle: 'CarPlay',
        words: {
          connect: '连接',
          disconnect: '断开',
          autoOpen: '自动',
          logging: '日志',
          setAuto: '自:',
          setLog: ' 志:',
          on: '开',
          off: '关',
          wait: '等',
          crash: '崩',
          noHmi: '无HMI',
          noUsb: '无USB',
          pause: '停',
        },
        statuses: { ...base.statuses, ...CONCISE_STATUS_OVERRIDES },
        forceLangChannel: current.forceLangChannel,
        patchXml: current.patchXml,
      };
    },
  },
  {
    id: 'english',
    name: '英文原版',
    description: '恢复官方原始英文界面文案',
    build: (current) => ({
      ...createEnglishCustomI18n(),
      forceLangChannel: current.forceLangChannel,
      patchXml: current.patchXml,
    }),
  },
];

export function exportCustomI18nJson(custom: CplCustomI18n): string {
  return JSON.stringify(
    {
      schema: 'bmw-cic-mmi-i18n-v1',
      signature: APP_SIGNATURE,
      pluginTitle: custom.pluginTitle,
      forceLangChannel: custom.forceLangChannel,
      patchXml: custom.patchXml,
      words: custom.words,
      statuses: custom.statuses,
    },
    null,
    2,
  );
}

export function parseCustomI18nJson(raw: string): CplCustomI18n {
  const parsed = JSON.parse(raw) as Partial<CplCustomI18n>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('JSON 格式无效');
  }
  const defaults = createDefaultCustomI18n();
  const words = { ...defaults.words };
  if (parsed.words && typeof parsed.words === 'object') {
    for (const k of CPL_WORD_KEYS) {
      if (typeof parsed.words[k] === 'string') {
        words[k] = parsed.words[k];
      }
    }
  }
  const statuses = { ...defaults.statuses };
  if (parsed.statuses && typeof parsed.statuses === 'object') {
    for (const row of CPL_STATUS_ENTRIES) {
      if (typeof parsed.statuses[row.id] === 'string') {
        statuses[row.id] = parsed.statuses[row.id];
      }
    }
  }
  return {
    pluginTitle:
      typeof parsed.pluginTitle === 'string' && parsed.pluginTitle.trim()
        ? parsed.pluginTitle
        : defaults.pluginTitle,
    words,
    statuses,
    forceLangChannel: typeof parsed.forceLangChannel === 'boolean' ? parsed.forceLangChannel : true,
    patchXml: typeof parsed.patchXml === 'boolean' ? parsed.patchXml : true,
  };
}
