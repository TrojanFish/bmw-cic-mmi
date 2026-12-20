import JSZip from 'jszip';
import { CPL_STATUS_ENTRIES, CPL_WORDS } from './cicI18nData';
import { ORIG_CPL_TR_BY_ID, ORIG_CPL_WORDS_BLOCK } from './cplOrigTrData';
import type { CplStickFile } from './cplConfig';
import {
  APP_SIGNATURE,
  INSTALL_GUIDE_FILE_PATH,
  MENU_TRANSLATOR_PREFIX,
  SIGNATURE_FILE_PATH,
  buildInstallGuideContent,
  buildSignatureFileContent,
} from './signature';

export const CPL_WORD_KEYS = [
  'connect',
  'disconnect',
  'autoOpen',
  'logging',
  'setAuto',
  'setLog',
  'on',
  'off',
  'wait',
  'crash',
  'noHmi',
  'noUsb',
  'pause',
] as const;

export type CplWordKey = (typeof CPL_WORD_KEYS)[number];

export interface CplWordMeta {
  key: CplWordKey;
  labelZh: string;
  group: 'button' | 'settings';
  en: string;
  note: string;
}

export const CPL_WORD_META: CplWordMeta[] = [
  { key: 'connect', labelZh: '按钮 1：连接', group: 'button', en: 'Connect', note: 'iDrive 主按钮 (id=21)' },
  { key: 'disconnect', labelZh: '按钮 2：断开连接', group: 'button', en: 'Disconnect', note: 'iDrive 主按钮 (id=22)' },
  { key: 'autoOpen', labelZh: '按钮 3：自动打开', group: 'button', en: 'Auto-open', note: 'iDrive 主按钮 (id=26)' },
  { key: 'logging', labelZh: '按钮 4：日志记录', group: 'button', en: 'Logging', note: 'iDrive 主按钮 (id=24)' },
  { key: 'setAuto', labelZh: '设置前缀：自动', group: 'settings', en: 'Auto:', note: '底栏 MODEL 386 左侧' },
  { key: 'setLog', labelZh: '设置前缀：日志', group: 'settings', en: ' Log:', note: '保留前导空格分隔' },
  { key: 'on', labelZh: '状态词：开', group: 'settings', en: 'on', note: '自动/日志开启状态' },
  { key: 'off', labelZh: '状态词：关', group: 'settings', en: 'off', note: '自动/日志关闭状态' },
  { key: 'wait', labelZh: '自动状态：等待', group: 'settings', en: 'wait', note: '正在等待启动' },
  { key: 'crash', labelZh: '自动状态：崩溃', group: 'settings', en: 'crash', note: '触发崩溃保护' },
  { key: 'noHmi', labelZh: '自动状态：无HMI', group: 'settings', en: 'noHMI', note: '未检测到 HMI' },
  { key: 'noUsb', labelZh: '自动状态：无USB', group: 'settings', en: 'noUSB', note: '未检测到 USB 设备' },
  { key: 'pause', labelZh: '自动状态：暂停', group: 'settings', en: 'pause', note: '连续失败暂停重试' },
];

export interface CplCustomI18n {
  pluginTitle: string;
  words: Record<CplWordKey, string>;
  statuses: Record<string, string>;
  forceLangChannel: boolean;
  patchXml: boolean;
}

export const DEFAULT_PLUGIN_TITLE = 'Apple CarPlay';
export const CPL_WORDS_BUFFER_BYTES = 860;
const CUSTOM_I18N_STORAGE_KEY = 'bmw-cic-mmi:custom-i18n:v1';

// Exact 19-byte BMW CIC language lookup table (kCicLang) found once in CPPlugin.so & libcicplay.so
const ORIG_CIC_LANG_TABLE = new Uint8Array([
  0, 1, 0, 0, 4, 3, 2, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 6, 7,
]);
const PATCHED_CIC_LANG_TABLE = new Uint8Array(19).fill(1);

// Unique SH4 instruction sequence inside cpl_lang_from_cic():
// e112 2fe6 3416 3c0c 6ef3 6043 [e100] 8903  (little-endian bytes)
// Replacing e100 (mov #0, r1) -> e101 (mov #1, r1) guarantees fallback lang=1 (DE slot) for all CIC IDs > 18
const SH4_LANG_SIG_ORIG = new Uint8Array([
  0x12, 0xe1, 0xe6, 0x2f, 0x16, 0x34, 0x0c, 0x3c,
  0xf3, 0x6e, 0x43, 0x60, 0x00, 0xe1, 0x03, 0x89,
]);
const SH4_LANG_SIG_PATCHED = new Uint8Array([
  0x12, 0xe1, 0xe6, 0x2f, 0x16, 0x34, 0x0c, 0x3c,
  0xf3, 0x6e, 0x43, 0x60, 0x01, 0xe1, 0x03, 0x89,
]);

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8');

export function createDefaultCustomI18n(): CplCustomI18n {
  const statuses: Record<string, string> = {};
  for (const row of CPL_STATUS_ENTRIES) {
    statuses[row.id] = row.zh;
  }
  return {
    pluginTitle: DEFAULT_PLUGIN_TITLE,
    words: { ...CPL_WORDS.zh },
    statuses,
    forceLangChannel: true,
    patchXml: true,
  };
}

export function createEnglishCustomI18n(): CplCustomI18n {
  const statuses: Record<string, string> = {};
  for (const row of CPL_STATUS_ENTRIES) {
    statuses[row.id] = row.en;
  }
  return {
    pluginTitle: DEFAULT_PLUGIN_TITLE,
    words: { ...CPL_WORDS.en },
    statuses,
    forceLangChannel: true,
    patchXml: true,
  };
}

export function countCustomOverrides(custom: CplCustomI18n): {
  titleChanged: boolean;
  wordsChanged: number;
  statusesChanged: number;
  total: number;
} {
  const defaults = createDefaultCustomI18n();
  const titleChanged = custom.pluginTitle !== defaults.pluginTitle;
  let wordsChanged = 0;
  for (const k of CPL_WORD_KEYS) {
    if (custom.words[k] !== defaults.words[k]) wordsChanged += 1;
  }
  let statusesChanged = 0;
  for (const row of CPL_STATUS_ENTRIES) {
    if ((custom.statuses[row.id] ?? row.zh) !== row.zh) statusesChanged += 1;
  }
  return {
    titleChanged,
    wordsChanged,
    statusesChanged,
    total: (titleChanged ? 1 : 0) + wordsChanged + statusesChanged,
  };
}

export function loadCustomI18nDraft(): CplCustomI18n {
  const defaults = createDefaultCustomI18n();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(CUSTOM_I18N_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<CplCustomI18n>;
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
      pluginTitle: typeof parsed.pluginTitle === 'string' && parsed.pluginTitle.trim()
        ? parsed.pluginTitle
        : defaults.pluginTitle,
      words,
      statuses,
      forceLangChannel: typeof parsed.forceLangChannel === 'boolean' ? parsed.forceLangChannel : true,
      patchXml: typeof parsed.patchXml === 'boolean' ? parsed.patchXml : true,
    };
  } catch {
    return defaults;
  }
}

export function saveCustomI18nDraft(custom: CplCustomI18n): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_I18N_STORAGE_KEY, JSON.stringify(custom));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function clearCustomI18nDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CUSTOM_I18N_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function utf8ByteLength(text: string): number {
  return textEncoder.encode(text).byteLength;
}

export function sanitizePipeToken(text: string): string {
  return text.replace(/[|\r\n\0]/g, ' ');
}

export function getOrigTrByteLimit(msgId: string): number {
  const orig = ORIG_CPL_TR_BY_ID[msgId];
  return orig ? utf8ByteLength(orig) : 0;
}

export function findSubarray(haystack: Uint8Array, needle: Uint8Array, fromIndex = 0): number {
  if (needle.length === 0 || needle.length > haystack.length - fromIndex) return -1;
  const first = needle[0];
  const limit = haystack.length - needle.length;
  for (let i = Math.max(0, fromIndex); i <= limit; i++) {
    if (haystack[i] !== first) continue;
    let matched = true;
    for (let j = 1; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) {
        matched = false;
        break;
      }
    }
    if (matched) return i;
  }
  return -1;
}

export interface WordsPayloadResult {
  line: string;
  lineBytes: number;
  usedBytes: number;
  capacityBytes: number;
  copiesFitted: number;
  fitsAll8: boolean;
  overflow: boolean;
  payload: Uint8Array;
}

export function ensureMenuTranslatorPrefix(setAutoText: string): string {
  const cleaned = sanitizePipeToken(setAutoText);
  if (cleaned.startsWith(MENU_TRANSLATOR_PREFIX)) return cleaned;
  return `${MENU_TRANSLATOR_PREFIX}${cleaned}`;
}

export function buildCplWordsPayload(
  words: Record<CplWordKey, string>,
  capacityBytes = CPL_WORDS_BUFFER_BYTES,
): WordsPayloadResult {
  const line = CPL_WORD_KEYS.map((k) =>
    k === 'setAuto'
      ? ensureMenuTranslatorPrefix(words[k] ?? '')
      : sanitizePipeToken(words[k] ?? ''),
  ).join('|');
  const lineWithNl = `${line}\n`;
  const lineBytes = utf8ByteLength(lineWithNl);
  const payload = new Uint8Array(capacityBytes); // zero-filled

  if (lineBytes > capacityBytes) {
    return {
      line,
      lineBytes,
      usedBytes: lineBytes,
      capacityBytes,
      copiesFitted: 0,
      fitsAll8: false,
      overflow: true,
      payload,
    };
  }

  const maxCopies = Math.min(8, Math.floor(capacityBytes / lineBytes));
  const repeated = lineWithNl.repeat(maxCopies);
  const encoded = textEncoder.encode(repeated);
  payload.set(encoded, 0);

  return {
    line,
    lineBytes,
    usedBytes: encoded.byteLength,
    capacityBytes,
    copiesFitted: maxCopies,
    fitsAll8: maxCopies === 8,
    overflow: false,
    payload,
  };
}

export interface TrPayloadResult {
  textBytes: number;
  capacityBytes: number;
  copiesFitted: number;
  fitsAll7: boolean;
  overflow: boolean;
  payload: Uint8Array;
}

export function buildCplTrPayload(text: string, capacityBytes: number): TrPayloadResult {
  const clean = sanitizePipeToken(text);
  const encodedSingle = textEncoder.encode(clean);
  const textBytes = encodedSingle.byteLength;
  const payload = new Uint8Array(capacityBytes); // zero-filled

  if (textBytes > capacityBytes) {
    return {
      textBytes,
      capacityBytes,
      copiesFitted: 0,
      fitsAll7: false,
      overflow: true,
      payload,
    };
  }

  let copies = 1;
  while (copies < 7) {
    const nextCopies = copies + 1;
    const needed = nextCopies * textBytes + (nextCopies - 1);
    if (needed <= capacityBytes) {
      copies = nextCopies;
    } else {
      break;
    }
  }

  const joined = Array(copies).fill(clean).join('|');
  const encoded = textEncoder.encode(joined);
  payload.set(encoded, 0);

  return {
    textBytes,
    capacityBytes,
    copiesFitted: copies,
    fitsAll7: copies === 7,
    overflow: false,
    payload,
  };
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function patchCpPluginXml(
  xmlText: string,
  custom: CplCustomI18n,
): { text: string; changed: boolean } {
  let out = xmlText;
  const titleEsc = escapeXmlAttr(sanitizePipeToken(custom.pluginTitle).trim() || DEFAULT_PLUGIN_TITLE);

  // <pluginApp ... text="...">
  out = out.replace(/(<pluginApp\b[^>]*\btext=")[^"]*(")/, `$1${titleEsc}$2`);
  // <hmiState id="20" text="...">
  out = out.replace(/(<hmiState\b[^>]*\bid="20"[^>]*\btext=")[^"]*(")/, `$1${titleEsc}$2`);
  // <terminalUI id="410" ... text="...">
  out = out.replace(/(<terminalUI\b[^>]*\bid="410"[^>]*\btext=")[^"]*(")/, `$1${titleEsc}$2`);

  // Button fallback texts matching CPPlugin.xml IDs
  const btnMap: [string, CplWordKey][] = [
    ['21', 'connect'],
    ['22', 'disconnect'],
    ['26', 'autoOpen'],
    ['24', 'logging'],
  ];
  for (const [id, key] of btnMap) {
    const val = escapeXmlAttr(sanitizePipeToken(custom.words[key] ?? ''));
    const re = new RegExp(`(<button\\b[^>]*\\bid="${id}"[^>]*\\btext=")[^"]*(")`);
    out = out.replace(re, `$1${val}$2`);
  }

  return { text: out, changed: out !== xmlText };
}

export type ZipFileRole = 'cp-xml' | 'cp-so' | 'lib-so' | 'instmenu' | 'cplset' | 'version' | 'other';

export interface ZipEntryMeta {
  path: string;
  size: number;
  role: ZipFileRole;
}

export interface BinaryScanInfo {
  present: boolean;
  size: number;
  wordsOffset: number;
  wordsState: 'orig' | 'missing';
  cicLangOffset: number;
  cicLangState: 'orig' | 'patched' | 'missing';
  sh4SigOffset: number;
  sh4SigState: 'orig' | 'patched' | 'missing';
}

export interface ZipInspectResult {
  filename: string;
  rawData: Uint8Array;
  version: string | null;
  totalBytes: number;
  entries: ZipEntryMeta[];
  xmlPresent: boolean;
  xmlTitle: string | null;
  cpSo: BinaryScanInfo;
  libSo: BinaryScanInfo;
  trOffsets: Record<string, { offset: number; origLen: number }>;
  trMatchedCount: number;
  trTotalCount: number;
  trMissingIds: string[];
  hasInstMenu: boolean;
}

function classifyZipEntry(path: string): ZipFileRole {
  if (path === 'CPL/CPPlugin.xml') return 'cp-xml';
  if (path === 'CPL/CPPlugin.so') return 'cp-so';
  if (path === 'CPL/libcicplay.so') return 'lib-so';
  if (path === 'INSTMENU/instmenu') return 'instmenu';
  if (path.startsWith('CPLSET/')) return 'cplset';
  if (path === 'VERSION') return 'version';
  return 'other';
}

const ORIG_WORDS_BYTES = textEncoder.encode(ORIG_CPL_WORDS_BLOCK + '\0');

function scanElfBinary(bytes: Uint8Array | null): BinaryScanInfo {
  if (!bytes) {
    return {
      present: false,
      size: 0,
      wordsOffset: -1,
      wordsState: 'missing',
      cicLangOffset: -1,
      cicLangState: 'missing',
      sh4SigOffset: -1,
      sh4SigState: 'missing',
    };
  }

  const wordsOffset = findSubarray(bytes, ORIG_WORDS_BYTES);

  let cicLangOffset = findSubarray(bytes, ORIG_CIC_LANG_TABLE);
  let cicLangState: BinaryScanInfo['cicLangState'] = cicLangOffset !== -1 ? 'orig' : 'missing';
  if (cicLangOffset === -1) {
    const pOff = findSubarray(bytes, PATCHED_CIC_LANG_TABLE);
    if (pOff !== -1) {
      cicLangOffset = pOff;
      cicLangState = 'patched';
    }
  }

  let sh4SigOffset = findSubarray(bytes, SH4_LANG_SIG_ORIG);
  let sh4SigState: BinaryScanInfo['sh4SigState'] = sh4SigOffset !== -1 ? 'orig' : 'missing';
  if (sh4SigOffset === -1) {
    const pSig = findSubarray(bytes, SH4_LANG_SIG_PATCHED);
    if (pSig !== -1) {
      sh4SigOffset = pSig;
      sh4SigState = 'patched';
    }
  }

  return {
    present: true,
    size: bytes.byteLength,
    wordsOffset,
    wordsState: wordsOffset !== -1 ? 'orig' : 'missing',
    cicLangOffset,
    cicLangState,
    sh4SigOffset,
    sh4SigState,
  };
}

export async function inspectZipPackage(
  data: Uint8Array | ArrayBuffer,
  filename: string,
): Promise<ZipInspectResult> {
  const rawData = data instanceof Uint8Array ? data.slice() : new Uint8Array(data).slice();
  const zip = await JSZip.loadAsync(rawData);

  const entries: ZipEntryMeta[] = [];
  let version: string | null = null;
  let xmlPresent = false;
  let xmlTitle: string | null = null;
  let cpSoBytes: Uint8Array | null = null;
  let libSoBytes: Uint8Array | null = null;
  let hasInstMenu = false;

  const names = Object.keys(zip.files).sort();
  for (const name of names) {
    const entry = zip.files[name];
    if (entry.dir) continue;
    const content = await entry.async('uint8array');
    const role = classifyZipEntry(name);
    entries.push({ path: name, size: content.byteLength, role });

    if (role === 'version') {
      version = textDecoder.decode(content).trim();
    } else if (role === 'cp-xml') {
      xmlPresent = true;
      const xmlText = textDecoder.decode(content);
      const match = xmlText.match(/<pluginApp\b[^>]*\btext="([^"]*)"/);
      xmlTitle = match ? match[1] : null;
    } else if (role === 'cp-so') {
      cpSoBytes = content;
    } else if (role === 'lib-so') {
      libSoBytes = content;
    } else if (role === 'instmenu') {
      hasInstMenu = true;
    }
  }

  const cpSo = scanElfBinary(cpSoBytes);
  const libSo = scanElfBinary(libSoBytes);

  const trOffsets: Record<string, { offset: number; origLen: number }> = {};
  const trMissingIds: string[] = [];
  const allIds = Object.keys(ORIG_CPL_TR_BY_ID);

  if (libSoBytes) {
    for (const msgId of allIds) {
      const origTr = ORIG_CPL_TR_BY_ID[msgId];
      const needle = textEncoder.encode(`${origTr}\0`);
      const idx = findSubarray(libSoBytes, needle);
      if (idx !== -1) {
        trOffsets[msgId] = { offset: idx, origLen: needle.byteLength - 1 };
      } else {
        trMissingIds.push(msgId);
      }
    }
  } else {
    trMissingIds.push(...allIds);
  }

  return {
    filename,
    rawData,
    version,
    totalBytes: rawData.byteLength,
    entries,
    xmlPresent,
    xmlTitle,
    cpSo,
    libSo,
    trOffsets,
    trMatchedCount: Object.keys(trOffsets).length,
    trTotalCount: allIds.length,
    trMissingIds,
    hasInstMenu,
  };
}

export interface FilePatchReport {
  path: string;
  status: 'patched' | 'unchanged' | 'warning';
  detail: string;
  beforeBytes: number;
  afterBytes: number;
}

export interface ZipPatchResult {
  outputFilename: string;
  outputBytes: Uint8Array;
  wordsReport: WordsPayloadResult;
  trPatchedCount: number;
  trAll7Count: number;
  trPartialCount: number;
  trOverflowIds: string[];
  sh4PatchedCp: boolean;
  sh4PatchedLib: boolean;
  xmlPatched: boolean;
  fileReports: FilePatchReport[];
  warnings: string[];
  errors: string[];
  signature: typeof APP_SIGNATURE;
}

function applySh4LangPatch(bytes: Uint8Array, scan: BinaryScanInfo): boolean {
  let patchedAny = false;
  if (scan.cicLangOffset !== -1 && scan.cicLangState === 'orig') {
    bytes.set(PATCHED_CIC_LANG_TABLE, scan.cicLangOffset);
    patchedAny = true;
  }
  if (scan.sh4SigOffset !== -1 && scan.sh4SigState === 'orig') {
    // Byte offset +12 inside signature is e100 (0x00 0xe1) -> e101 (0x01 0xe1)
    bytes[scan.sh4SigOffset + 12] = 0x01;
    patchedAny = true;
  }
  return patchedAny;
}

export function suggestPatchedZipName(filename: string): string {
  const base = filename.replace(/\.zip$/i, '');
  if (base.endsWith('-zh') || base.endsWith('-custom')) return `${base}.zip`;
  return `${base}-zh.zip`;
}

export async function patchZipPackage(
  inspect: ZipInspectResult,
  custom: CplCustomI18n,
  outputFilename?: string,
  cplStickFiles?: CplStickFile[],
): Promise<ZipPatchResult> {
  const zip = await JSZip.loadAsync(inspect.rawData);
  const wordsReport = buildCplWordsPayload(custom.words, CPL_WORDS_BUFFER_BYTES);
  const warnings: string[] = [];
  const errors: string[] = [];
  const fileReports: FilePatchReport[] = [];

  if (wordsReport.overflow) {
    errors.push(
      `菜单按键与设置词条单行长度 (${wordsReport.lineBytes} B) 超出 860 B 缓冲上限，请精简词条后再打包。`,
    );
  } else if (!wordsReport.fitsAll8) {
    warnings.push(
      `菜单词条仅能写入 ${wordsReport.copiesFitted}/8 个语言槽位（单行 ${wordsReport.lineBytes} B）。建议开启「强制锁定中文语言通道」，确保所有区域 CIC 均显示中文。`,
    );
  }

  let xmlPatched = false;
  let sh4PatchedCp = false;
  let sh4PatchedLib = false;
  let trPatchedCount = 0;
  let trAll7Count = 0;
  let trPartialCount = 0;
  const trOverflowIds: string[] = [];

  // 1. Patch CPL/CPPlugin.xml
  const xmlFile = zip.file('CPL/CPPlugin.xml');
  if (xmlFile) {
    const beforeBytes = (await xmlFile.async('uint8array')).byteLength;
    if (custom.patchXml) {
      const xmlText = await xmlFile.async('text');
      const res = patchCpPluginXml(xmlText, custom);
      const afterBytes = utf8ByteLength(res.text);
      if (res.changed) {
        zip.file('CPL/CPPlugin.xml', res.text, { date: xmlFile.date });
        xmlPatched = true;
      }
      fileReports.push({
        path: 'CPL/CPPlugin.xml',
        status: res.changed ? 'patched' : 'unchanged',
        detail: res.changed ? `已更新插件标题与 4 个按键回退文本` : '内容无变化',
        beforeBytes,
        afterBytes,
      });
    } else {
      fileReports.push({
        path: 'CPL/CPPlugin.xml',
        status: 'unchanged',
        detail: '已跳过 XML 汉化修改',
        beforeBytes,
        afterBytes: beforeBytes,
      });
    }
  }

  // 2. Patch CPL/CPPlugin.so
  const cpSoFile = zip.file('CPL/CPPlugin.so');
  if (cpSoFile) {
    const bytes = (await cpSoFile.async('uint8array')).slice();
    const beforeLen = bytes.byteLength;
    const notes: string[] = [];
    let status: FilePatchReport['status'] = 'unchanged';

    if (inspect.cpSo.wordsOffset !== -1 && !wordsReport.overflow) {
      bytes.set(wordsReport.payload, inspect.cpSo.wordsOffset);
      notes.push(`kCplWords (${wordsReport.copiesFitted}/8 槽位, ${wordsReport.usedBytes}/${CPL_WORDS_BUFFER_BYTES} B)`);
      status = 'patched';
    } else if (inspect.cpSo.wordsOffset === -1) {
      warnings.push('CPL/CPPlugin.so 未找到原始英文 kCplWords 表（可能已汉化或版本不匹配）。');
      notes.push('未匹配原始 kCplWords');
      status = 'warning';
    }

    if (custom.forceLangChannel) {
      if (inspect.cpSo.cicLangOffset !== -1 && inspect.cpSo.sh4SigOffset !== -1) {
        sh4PatchedCp = applySh4LangPatch(bytes, inspect.cpSo);
        notes.push(sh4PatchedCp ? '已锁定 SH4 lang=1' : 'SH4 lang=1 已处于锁定状态');
        if (sh4PatchedCp) status = 'patched';
      } else {
        warnings.push('CPL/CPPlugin.so 未匹配到 SH4 cpl_lang_from_cic 签名，已跳过指令锁定。');
      }
    }

    if (bytes.byteLength !== beforeLen) {
      errors.push('内部校验失败：CPL/CPPlugin.so 文件大小发生变化，已终止写入。');
    } else {
      zip.file('CPL/CPPlugin.so', bytes, { date: cpSoFile.date });
    }
    fileReports.push({
      path: 'CPL/CPPlugin.so',
      status,
      detail: notes.join(' · ') || '未修改',
      beforeBytes: beforeLen,
      afterBytes: bytes.byteLength,
    });
  }

  // 3. Patch CPL/libcicplay.so
  const libSoFile = zip.file('CPL/libcicplay.so');
  if (libSoFile) {
    const bytes = (await libSoFile.async('uint8array')).slice();
    const beforeLen = bytes.byteLength;
    const notes: string[] = [];
    let status: FilePatchReport['status'] = 'unchanged';

    if (inspect.libSo.wordsOffset !== -1 && !wordsReport.overflow) {
      bytes.set(wordsReport.payload, inspect.libSo.wordsOffset);
      notes.push(`kCplWords (${wordsReport.copiesFitted}/8 槽位)`);
      status = 'patched';
    } else if (inspect.libSo.wordsOffset === -1) {
      warnings.push('CPL/libcicplay.so 未找到原始英文 kCplWords 表（可能已汉化或版本不匹配）。');
      status = 'warning';
    }

    for (const [msgId, loc] of Object.entries(inspect.trOffsets)) {
      const targetText = custom.statuses[msgId] ?? '';
      const trRes = buildCplTrPayload(targetText, loc.origLen);
      if (trRes.overflow) {
        trOverflowIds.push(msgId);
        errors.push(`状态词条 ${msgId} 字节数 (${trRes.textBytes} B) 超出原槽位上限 (${loc.origLen} B)。`);
        continue;
      }
      bytes.set(trRes.payload, loc.offset);
      trPatchedCount += 1;
      if (trRes.fitsAll7) trAll7Count += 1;
      else trPartialCount += 1;
    }

    if (trPatchedCount > 0) {
      notes.push(`kCplTr ${trPatchedCount}/${inspect.trTotalCount} 条（全7槽:${trAll7Count} / 部分槽:${trPartialCount}）`);
      status = 'patched';
    }
    if (inspect.trMissingIds.length > 0) {
      warnings.push(`CPL/libcicplay.so 有 ${inspect.trMissingIds.length} 条状态词条未匹配到原始 7 语字符串（可能已是汉化包）。`);
    }
    if (trPartialCount > 0 && !custom.forceLangChannel) {
      warnings.push(`有 ${trPartialCount} 条状态词条因长度较长无法填满 7 个语言槽位；强烈建议开启「强制锁定中文语言通道」。`);
    }

    if (custom.forceLangChannel) {
      if (inspect.libSo.cicLangOffset !== -1 && inspect.libSo.sh4SigOffset !== -1) {
        sh4PatchedLib = applySh4LangPatch(bytes, inspect.libSo);
        notes.push(sh4PatchedLib ? '已锁定 SH4 lang=1' : 'SH4 lang=1 已处于锁定状态');
        if (sh4PatchedLib) status = 'patched';
      } else {
        warnings.push('CPL/libcicplay.so 未匹配到 SH4 cpl_lang_from_cic 签名，已跳过指令锁定。');
      }
    }

    if (bytes.byteLength !== beforeLen) {
      errors.push('内部校验失败：CPL/libcicplay.so 文件大小发生变化，已终止写入。');
    } else {
      zip.file('CPL/libcicplay.so', bytes, { date: libSoFile.date });
    }
    fileReports.push({
      path: 'CPL/libcicplay.so',
      status,
      detail: notes.join(' · ') || '未修改',
      beforeBytes: beforeLen,
      afterBytes: bytes.byteLength,
    });
  }

  // 4. Sync CPLSET/ USB configuration files directly into the exported ZIP
  if (cplStickFiles && cplStickFiles.length > 0) {
    const staleTogglePaths = [
      'CPLSET/autostart.on',
      'CPLSET/autostart.off',
      'CPLSET/mirror.on',
      'CPLSET/mirror.off',
      'CPLSET/logs.on',
      'CPLSET/logs.off',
      'CPLSET/nosvs.on',
    ];
    for (const togglePath of staleTogglePaths) {
      zip.remove(togglePath);
    }
    let totalStickBytes = 0;
    for (const f of cplStickFiles) {
      zip.file(f.path, f.content);
      totalStickBytes += utf8ByteLength(f.content);
    }
    fileReports.push({
      path: 'CPLSET/*',
      status: 'patched',
      detail: `已自动同步 ${cplStickFiles.length} 个 CarPlay U 盘配置文件（buttons / maxfps / drive / name / 开关）`,
      beforeBytes: 0,
      afterBytes: totalStickBytes,
    });
  }

  const resolvedOutputName = (outputFilename?.trim() || suggestPatchedZipName(inspect.filename)).endsWith('.zip')
    ? (outputFilename?.trim() || suggestPatchedZipName(inspect.filename))
    : `${outputFilename?.trim()}.zip`;

  // 5. Always embed immutable signature file ('抖音SR') and Chinese install guide TXT
  const sigContent = buildSignatureFileContent(inspect.filename);
  const sigBytes = utf8ByteLength(sigContent);
  zip.file(SIGNATURE_FILE_PATH, sigContent);
  fileReports.push({
    path: SIGNATURE_FILE_PATH,
    status: 'patched',
    detail: `固定签名：${APP_SIGNATURE}（不可通过页面修改）`,
    beforeBytes: 0,
    afterBytes: sigBytes,
  });

  const guideContent = buildInstallGuideContent({
    sourceFilename: inspect.filename,
    outputFilename: resolvedOutputName,
    pluginTitle: custom.pluginTitle || DEFAULT_PLUGIN_TITLE,
    trPatchedCount,
    trTotalCount: inspect.trTotalCount,
    forceLangChannel: custom.forceLangChannel,
    cplStickFiles,
  });
  const guideBytes = utf8ByteLength(guideContent);
  zip.file(INSTALL_GUIDE_FILE_PATH, guideContent);
  fileReports.push({
    path: INSTALL_GUIDE_FILE_PATH,
    status: 'patched',
    detail: `中文安装说明（含编码清单、CPLSET 摘要与签名 ${APP_SIGNATURE}）`,
    beforeBytes: 0,
    afterBytes: guideBytes,
  });

  const outputBytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  return {
    outputFilename: resolvedOutputName,
    outputBytes,
    wordsReport,
    trPatchedCount,
    trAll7Count,
    trPartialCount,
    trOverflowIds,
    sh4PatchedCp,
    sh4PatchedLib,
    xmlPatched,
    fileReports,
    warnings,
    errors,
    signature: APP_SIGNATURE,
  };
}
