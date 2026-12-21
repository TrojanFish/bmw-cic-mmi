import { useMemo, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileArchive,
  Lock,
  PackageOpen,
  RotateCcw,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { AA_TEXT_ENTRIES, CPL_STATUS_ENTRIES } from '../lib/cicI18nData';
import {
  CPL_WORDS_BUFFER_BYTES,
  CPL_WORD_META,
  DEFAULT_PLUGIN_TITLE,
  buildCplTrPayload,
  buildCplWordsPayload,
  createDefaultCustomI18n,
  getOrigTrByteLimit,
  type CplCustomI18n,
  type CplWordKey,
  type ZipInspectResult,
  type ZipPatchResult,
} from '../lib/zipPatcher';
import {
  I18N_STYLE_PRESETS,
  exportCustomI18nJson,
  parseCustomI18nJson,
} from '../lib/i18nPresets';
import { downloadTextFile } from '../utils/download';
import {
  APP_SIGNATURE,
  INSTALL_GUIDE_FILE_PATH,
  MENU_TRANSLATOR_PREFIX,
  SIGNATURE_FILE_PATH,
} from '../lib/signature';
import type { CplStickConfig } from '../lib/cplConfig';
import type { CicScreen } from '../lib/cicSimulator';

import { useUiLang } from '../lib/uiLang';

export type WorkbenchSubTab = 'statuses' | 'words' | 'package';
export type BuiltinZipVariant = 'standard' | 'nosvs';
type StatusFilter = 'all' | 'modified' | 'placeholder' | 'partial' | 'overflow';

interface CicZipWorkbenchPanelProps {
  customI18n: CplCustomI18n;
  onChangeCustomI18n: (next: CplCustomI18n) => void;
  onResetCustom: () => void;
  inspect: ZipInspectResult | null;
  loadingZip: boolean;
  loadError: string | null;
  packing: boolean;
  patchResult: ZipPatchResult | null;
  outputName: string;
  onChangeOutputName: (name: string) => void;
  builtinVariant: BuiltinZipVariant;
  onLoadBuiltinZip: (variant?: BuiltinZipVariant) => void;
  onUploadZip: (e: ChangeEvent<HTMLInputElement>) => void;
  onBuildAndDownload: (download: boolean) => void;
  onClearPatchResult: () => void;
  // Live sync hooks with the big 1280x480 CIC screen above
  activeScreen: CicScreen;
  activeCplStatusKey: string;
  activeAaStatusEn: string;
  dictSource: 'carplay' | 'android-auto';
  onChangeDictSource: (src: 'carplay' | 'android-auto') => void;
  onPreviewCplStatus: (id: string) => void;
  onPreviewAaStatus: (en: string) => void;
  onPreviewScreen: (screen: CicScreen, focusIndex?: number) => void;
  subTab: WorkbenchSubTab;
  onChangeSubTab: (tab: WorkbenchSubTab) => void;
  cplStickConfig?: CplStickConfig;
  cplStickFileCount?: number;
  onOpenCarPlayStick?: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CicZipWorkbenchPanel({
  customI18n,
  onChangeCustomI18n,
  onResetCustom,
  inspect,
  loadingZip,
  loadError,
  packing,
  patchResult,
  outputName,
  onChangeOutputName,
  builtinVariant,
  onLoadBuiltinZip,
  onUploadZip,
  onBuildAndDownload,
  onClearPatchResult,
  activeScreen,
  activeCplStatusKey,
  activeAaStatusEn,
  dictSource,
  onChangeDictSource,
  onPreviewCplStatus,
  onPreviewAaStatus,
  onPreviewScreen,
  subTab,
  onChangeSubTab,
  cplStickConfig,
  cplStickFileCount,
  onOpenCarPlayStick,
}: CicZipWorkbenchPanelProps) {
  const { t } = useUiLang();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [jsonMessage, setJsonMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseCustomI18nJson(text);
      onClearPatchResult();
      onChangeCustomI18n(imported);
      setJsonMessage({ kind: 'ok', text: `已导入词条方案「${file.name}」` });
    } catch (err) {
      setJsonMessage({
        kind: 'err',
        text: `导入失败：${err instanceof Error ? err.message : '文件格式无效'}`,
      });
    } finally {
      e.target.value = '';
    }
  };

  const handleExportJson = () => {
    downloadTextFile('bmw-cic-i18n-preset.json', exportCustomI18nJson(customI18n));
    setJsonMessage({ kind: 'ok', text: '已导出词条方案 JSON 备份' });
  };

  const defaults = useMemo(() => createDefaultCustomI18n(), []);
  const wordsReport = useMemo(
    () => buildCplWordsPayload(customI18n.words, CPL_WORDS_BUFFER_BYTES),
    [customI18n.words],
  );

  const statusRows = useMemo(() => {
    return CPL_STATUS_ENTRIES.map((entry) => {
      const val = customI18n.statuses[entry.id] ?? entry.zh;
      const limit = inspect?.trOffsets[entry.id]?.origLen ?? getOrigTrByteLimit(entry.id);
      const fit = limit > 0 ? buildCplTrPayload(val, limit) : null;
      const modified = val !== entry.zh;
      const hasPlaceholder = entry.en.includes('%s');
      return {
        id: entry.id,
        en: entry.en,
        defaultZh: entry.zh,
        value: val,
        limit,
        fit,
        modified,
        hasPlaceholder,
        missingInZip: Boolean(inspect && !inspect.trOffsets[entry.id]),
      };
    });
  }, [customI18n.statuses, inspect]);

  const statusCounts = useMemo(() => {
    let modified = 0;
    let placeholder = 0;
    let partial = 0;
    let overflow = 0;
    for (const r of statusRows) {
      if (r.modified) modified += 1;
      if (r.hasPlaceholder) placeholder += 1;
      if (r.fit?.overflow) overflow += 1;
      else if (r.fit && !r.fit.fitsAll7) partial += 1;
    }
    return { modified, placeholder, partial, overflow };
  }, [statusRows]);

  const filteredCplStatuses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return statusRows.filter((row) => {
      if (statusFilter === 'modified' && !row.modified) return false;
      if (statusFilter === 'placeholder' && !row.hasPlaceholder) return false;
      if (statusFilter === 'partial' && !(row.fit && !row.fit.overflow && !row.fit.fitsAll7)) return false;
      if (statusFilter === 'overflow' && !row.fit?.overflow) return false;
      if (!q) return true;
      return (
        row.value.toLowerCase().includes(q) ||
        row.en.toLowerCase().includes(q) ||
        row.id.toLowerCase().includes(q)
      );
    });
  }, [statusRows, statusFilter, search]);

  const filteredAaStatuses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return AA_TEXT_ENTRIES;
    return AA_TEXT_ENTRIES.filter(
      (item) =>
        item.zh.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q),
    );
  }, [search]);

  const hasHardOverflow = wordsReport.overflow || statusCounts.overflow > 0;

  const updateWord = (key: CplWordKey, value: string) => {
    onClearPatchResult();
    onChangeCustomI18n({
      ...customI18n,
      words: { ...customI18n.words, [key]: value },
    });
    if (activeScreen !== 'carplay') {
      onPreviewScreen('carplay');
    }
  };

  const updateStatus = (id: string, value: string) => {
    onClearPatchResult();
    onChangeCustomI18n({
      ...customI18n,
      statuses: { ...customI18n.statuses, [id]: value },
    });
    onPreviewCplStatus(id);
  };

  return (
    <div className="space-y-4">
      {loadError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {hasHardOverflow && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <div>
            <span className="font-semibold">检测到字节容量溢出，已暂停导出：</span>
            {wordsReport.overflow && (
              <span>按键/设置词条单行达 {wordsReport.lineBytes} B（超出 860 B 缓冲上限）。</span>
            )}
            {statusCounts.overflow > 0 && (
              <span>有 {statusCounts.overflow} 条状态词条超过原二进制槽位上限，请在下方筛选「超长溢出」精简文字。</span>
            )}
          </div>
        </div>
      )}

      <section className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {/* Unified Sub-tab Header */}
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="词条编辑与打包分组">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'statuses'}
              onClick={() => onChangeSubTab('statuses')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                subTab === 'statuses'
                  ? 'bg-[#1C69D4] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              状态词条检验与编辑 ({dictSource === 'carplay' ? CPL_STATUS_ENTRIES.length : AA_TEXT_ENTRIES.length})
              {statusCounts.overflow > 0 && (
                <span className="ml-1.5 font-mono text-red-200">!{statusCounts.overflow}</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'words'}
              onClick={() => onChangeSubTab('words')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                subTab === 'words'
                  ? 'bg-[#1C69D4] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              菜单标题与按键 (14)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'package'}
              onClick={() => onChangeSubTab('package')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                subTab === 'package'
                  ? 'bg-[#1C69D4] text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ZIP 安装包与报告
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              导出 JSON
            </button>
            <label className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 cursor-pointer">
              <Upload className="w-3 h-3" />
              导入 JSON
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleImportJson(e)}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={onResetCustom}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              恢复默认中文
            </button>
          </div>
        </div>

        {/* Style Presets Strip */}
        <div className="px-4 sm:px-6 py-3 bg-gray-50/50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-gray-500">文案风格预设：</span>
            {I18N_STYLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                title={preset.description}
                onClick={() => {
                  onClearPatchResult();
                  onChangeCustomI18n(preset.build(customI18n));
                  setJsonMessage({ kind: 'ok', text: `已应用「${preset.name}」预设，上方车机屏已即时更新` });
                }}
                className="px-2.5 py-1 text-xs rounded-md bg-white border border-gray-200 text-gray-700 hover:border-[#1C69D4] hover:text-[#1C69D4] cursor-pointer"
              >
                {preset.name}
              </button>
            ))}
          </div>
          {jsonMessage && (
            <span
              className={`text-[11px] font-medium ${
                jsonMessage.kind === 'ok' ? 'text-green-700' : 'text-red-700'
              }`}
            >
              {jsonMessage.text}
            </span>
          )}
        </div>

        {/* Tab 1: Unified Status Dictionary (Editable CarPlay kCplTr + Read-only AA Reference) */}
        {subTab === 'statuses' && (
          <div>
            <div className="p-4 sm:px-6 border-b border-gray-200 bg-gray-50/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeDictSource('carplay');
                      onPreviewScreen('carplay');
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      dictSource === 'carplay' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    CarPlay 可编辑 ({CPL_STATUS_ENTRIES.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeDictSource('android-auto');
                      onPreviewScreen('android-auto');
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      dictSource === 'android-auto' ? 'bg-gray-900 text-white' : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    Android Auto 对照 ({AA_TEXT_ENTRIES.length})
                  </button>
                </div>

                {dictSource === 'carplay' && (
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        { id: 'all', label: '全部' },
                        { id: 'modified', label: `已改 (${statusCounts.modified})` },
                        { id: 'placeholder', label: `含 %s (${statusCounts.placeholder})` },
                        { id: 'partial', label: `部分槽 (${statusCounts.partial})` },
                        { id: 'overflow', label: `溢出 (${statusCounts.overflow})` },
                      ] as const
                    ).map((f) => {
                      const active = statusFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setStatusFilter(f.id)}
                          className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            active
                              ? 'bg-[#1C69D4]/15 text-[#1C69D4]'
                              : f.id === 'overflow' && statusCounts.overflow > 0
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'text-gray-600 hover:bg-gray-200/70'
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="搜索中文、英文或 ID..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-white border border-gray-300 rounded-lg w-52 sm:w-56 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/30"
                />
              </div>
            </div>

            {dictSource === 'carplay' ? (
              <div className="max-h-[460px] overflow-y-auto divide-y divide-gray-100">
                {filteredCplStatuses.map((row) => {
                  const isOver = Boolean(row.fit?.overflow);
                  const isPartial = Boolean(row.fit && !row.fit.overflow && !row.fit.fitsAll7);
                  const isSelected = activeScreen === 'carplay' && activeCplStatusKey === row.id;
                  return (
                    <div
                      key={row.id}
                      className={`p-3 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center ${
                        isOver
                          ? 'bg-red-50/70'
                          : isSelected
                            ? 'bg-[#1C69D4]/[0.06]'
                            : row.modified
                              ? 'bg-[#1C69D4]/[0.02]'
                              : 'hover:bg-gray-50/70'
                      }`}
                    >
                      <div className="lg:col-span-4 min-w-0">
                        <div className="text-xs font-mono text-gray-700 truncate" title={row.en}>
                          {row.en}
                        </div>
                        <div className="mt-0.5 text-[11px] font-mono text-gray-400 flex items-center gap-1.5">
                          <span className="truncate">{row.id}</span>
                          {row.hasPlaceholder && (
                            <span className="text-amber-700 bg-amber-50 px-1 rounded shrink-0">保留 %s</span>
                          )}
                        </div>
                      </div>

                      <div className="lg:col-span-5">
                        <input
                          type="text"
                          aria-label={`编辑 ${row.id}`}
                          value={row.value}
                          onFocus={() => onPreviewCplStatus(row.id)}
                          onChange={(e) => updateStatus(row.id, e.target.value)}
                          className={`w-full px-3 py-1.5 text-sm bg-white border rounded-md focus:outline-none focus:ring-2 ${
                            isOver
                              ? 'border-red-400 focus:ring-red-200'
                              : isSelected
                                ? 'border-[#1C69D4]/60 focus:ring-[#1C69D4]/25'
                                : 'border-gray-300 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]'
                          }`}
                        />
                      </div>

                      <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-2 text-[11px]">
                        <div className="text-right font-mono tabular-nums">
                          <div
                            className={
                              isOver
                                ? 'text-red-700 font-semibold'
                                : isPartial
                                  ? 'text-amber-700'
                                  : 'text-gray-600'
                            }
                          >
                            {row.fit?.textBytes ?? 0}/{row.limit} B
                          </div>
                          <div className="text-[10px] text-gray-400">
                            {isOver
                              ? '超出上限!'
                              : row.missingInZip
                                ? '包内未匹配'
                                : row.fit?.fitsAll7
                                  ? '全 7 槽'
                                  : `${row.fit?.copiesFitted ?? 0}/7 槽`}
                          </div>
                        </div>

                        {row.modified && (
                          <button
                            type="button"
                            onClick={() => updateStatus(row.id, row.defaultZh)}
                            title="还原默认中文"
                            className="p-1.5 text-gray-400 hover:text-gray-700 rounded cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onPreviewCplStatus(row.id)}
                          className={`px-2.5 py-1 rounded-md border whitespace-nowrap cursor-pointer ${
                            isSelected
                              ? 'border-[#1C69D4] bg-[#1C69D4] text-white'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-[#1C69D4] hover:text-[#1C69D4]'
                          }`}
                        >
                          {isSelected ? '显示中' : '投屏'}
                        </button>
                      </div>
                    </div>
                  );
                })}
                {filteredCplStatuses.length === 0 && (
                  <div className="p-10 text-center text-xs text-gray-500">未找到匹配的 CarPlay 词条</div>
                )}
              </div>
            ) : (
              <div>
                <div className="px-4 sm:px-6 py-2 text-[11px] text-gray-500 bg-gray-50 border-b border-gray-100">
                  Android Auto 词条（与 <span className="font-mono">aap_i18n.h</span> 同步）点击即可投屏至上方车机预览；当前 ZIP 安装包仅含 CarPlay 二进制补丁目标。
                </div>
                <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-100">
                  {filteredAaStatuses.map((entry) => {
                    const isSelected = activeScreen === 'android-auto' && activeAaStatusEn === entry.en;
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => onPreviewAaStatus(entry.en)}
                        className={`w-full text-left px-4 sm:px-6 py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-center text-xs transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#1C69D4]/8' : 'hover:bg-gray-50'
                        }`}
                      >
                        <span className="sm:col-span-5 font-medium text-gray-900">{entry.zh}</span>
                        <span className="sm:col-span-5 text-gray-500 font-mono truncate">{entry.en}</span>
                        <span className="sm:col-span-2 text-right font-mono text-[11px] text-gray-400">
                          {isSelected ? '当前显示中' : '投屏预览'}
                        </span>
                      </button>
                    );
                  })}
                  {filteredAaStatuses.length === 0 && (
                    <div className="p-8 text-center text-xs text-gray-500">未找到匹配的 Android Auto 词条</div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Plugin Title + 13 kCplWords */}
        {subTab === 'words' && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="p-4 rounded-lg bg-gray-50 border border-gray-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="custom-plugin-title" className="text-sm font-semibold text-gray-900">
                  多媒体菜单入口标题（<span className="font-mono text-xs font-normal">CPL/CPPlugin.xml</span>）
                </label>
                <span className="text-[11px] text-gray-500">
                  原版：<span className="font-mono">Apple CarPlay</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="custom-plugin-title"
                  type="text"
                  value={customI18n.pluginTitle}
                  onFocus={() => onPreviewScreen('multimedia', 3)}
                  onChange={(e) => {
                    onClearPatchResult();
                    onChangeCustomI18n({ ...customI18n, pluginTitle: e.target.value });
                    onPreviewScreen('multimedia', 3);
                  }}
                  placeholder={DEFAULT_PLUGIN_TITLE}
                  className="flex-1 min-w-[200px] px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                />
                <button
                  type="button"
                  onClick={() => onPreviewScreen('multimedia', 3)}
                  className="px-3 py-2 text-xs font-medium text-[#1C69D4] border border-[#1C69D4]/30 bg-white rounded-lg hover:bg-[#1C69D4]/5 cursor-pointer whitespace-nowrap"
                >
                  切到主菜单查看
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-gray-900">
                  按钮与设置词条容量（写入 <span className="font-mono">CPPlugin.so</span> 与 <span className="font-mono">libcicplay.so</span> 的 <span className="font-mono">kCplWords</span>）
                </span>
                <span
                  className={`font-mono tabular-nums font-medium ${
                    wordsReport.overflow
                      ? 'text-red-700'
                      : wordsReport.fitsAll8
                        ? 'text-green-700'
                        : 'text-amber-700'
                  }`}
                >
                  单行 {wordsReport.lineBytes} B · {wordsReport.copiesFitted}/8 槽位 · {wordsReport.usedBytes}/{CPL_WORDS_BUFFER_BYTES} B
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    wordsReport.overflow
                      ? 'bg-red-500'
                      : wordsReport.fitsAll8
                        ? 'bg-[#1C69D4]'
                        : 'bg-amber-500'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((wordsReport.usedBytes / CPL_WORDS_BUFFER_BYTES) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2.5">
                iDrive 主按钮（4 项）
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {CPL_WORD_META.filter((m) => m.group === 'button').map((meta) => {
                  const modified = customI18n.words[meta.key] !== defaults.words[meta.key];
                  return (
                    <div
                      key={meta.key}
                      className={`p-3 rounded-lg border ${
                        modified ? 'border-[#1C69D4]/40 bg-[#1C69D4]/[0.03]' : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <label htmlFor={`word-${meta.key}`} className="font-medium text-gray-900">
                          {meta.labelZh}
                        </label>
                        {modified && (
                          <button
                            type="button"
                            onClick={() => updateWord(meta.key, defaults.words[meta.key])}
                            className="text-[11px] text-[#1C69D4] hover:underline cursor-pointer"
                          >
                            还原
                          </button>
                        )}
                      </div>
                      <input
                        id={`word-${meta.key}`}
                        type="text"
                        value={customI18n.words[meta.key]}
                        onChange={(e) => updateWord(meta.key, e.target.value)}
                        className="w-full px-3 py-1.5 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                      />
                      <div className="mt-1 text-[11px] font-mono text-gray-400">{meta.en}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2.5">
                底栏设置状态词（9 项 · MODEL 386）
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CPL_WORD_META.filter((m) => m.group === 'settings').map((meta) => {
                  const modified = customI18n.words[meta.key] !== defaults.words[meta.key];
                  return (
                    <div
                      key={meta.key}
                      className={`p-3 rounded-lg border ${
                        modified ? 'border-[#1C69D4]/40 bg-[#1C69D4]/[0.03]' : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <label htmlFor={`word-${meta.key}`} className="font-medium text-gray-900">
                          {meta.labelZh}
                        </label>
                        {modified && (
                          <button
                            type="button"
                            onClick={() => updateWord(meta.key, defaults.words[meta.key])}
                            className="text-[11px] text-[#1C69D4] hover:underline cursor-pointer"
                          >
                            还原
                          </button>
                        )}
                      </div>
                      {meta.key === 'setAuto' ? (
                        <div className="flex items-stretch rounded-md border border-gray-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#1C69D4]/25 focus-within:border-[#1C69D4]">
                          <span
                            className="inline-flex items-center gap-1 px-2.5 text-xs font-medium text-gray-600 bg-gray-100 border-r border-gray-200 whitespace-nowrap select-none"
                            title="固定菜单译者署名，不可通过页面修改"
                          >
                            <Lock className="w-3 h-3 text-gray-400" />
                            {MENU_TRANSLATOR_PREFIX}
                          </span>
                          <input
                            id={`word-${meta.key}`}
                            type="text"
                            value={customI18n.words[meta.key]}
                            onChange={(e) => updateWord(meta.key, e.target.value)}
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-sm bg-white focus:outline-none"
                          />
                        </div>
                      ) : (
                        <input
                          id={`word-${meta.key}`}
                          type="text"
                          value={customI18n.words[meta.key]}
                          onChange={(e) => updateWord(meta.key, e.target.value)}
                          className="w-full px-3 py-1.5 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                        />
                      )}
                      <div className="mt-1 text-[11px] text-gray-400 flex items-center justify-between">
                        <span>{meta.note}</span>
                        <span className="font-mono">{JSON.stringify(meta.en)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: ZIP Loader, Options, Verification Report & File List */}
        {subTab === 'package' && (
          <div className="p-5 sm:p-6 space-y-5">
            {inspect && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200/80">
                  <div className="text-[11px] text-gray-500">当前载入安装包</div>
                  <div className="mt-1 text-xs font-semibold font-mono text-gray-900 truncate" title={inspect.filename}>
                    {inspect.filename}
                  </div>
                  <div className="mt-0.5 text-[11px] text-gray-500 font-mono">
                    {inspect.version ? `v${inspect.version} · ` : ''}{inspect.entries.length} 文件 · {formatBytes(inspect.totalBytes)}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200/80">
                  <div className="text-[11px] text-gray-500">状态词条匹配 (kCplTr)</div>
                  <div className="mt-1 text-sm font-semibold font-mono text-gray-900 tabular-nums">
                    {inspect.trMatchedCount} / {inspect.trTotalCount}
                  </div>
                  <div className={`mt-0.5 text-[11px] ${inspect.trMissingIds.length === 0 ? 'text-green-700' : 'text-amber-700'}`}>
                    {inspect.trMissingIds.length === 0 ? '全部匹配原版 7 语槽位' : `${inspect.trMissingIds.length} 条未匹配原版`}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200/80">
                  <div className="text-[11px] text-gray-500">按键词条容量 (kCplWords)</div>
                  <div
                    className={`mt-1 text-sm font-semibold font-mono tabular-nums ${
                      wordsReport.overflow
                        ? 'text-red-700'
                        : wordsReport.fitsAll8
                          ? 'text-gray-900'
                          : 'text-amber-700'
                    }`}
                  >
                    {wordsReport.usedBytes} / {CPL_WORDS_BUFFER_BYTES} B
                  </div>
                  <div className="mt-0.5 text-[11px] text-gray-500">
                    单行 {wordsReport.lineBytes} B · {wordsReport.copiesFitted}/8 槽位
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-gray-50 border border-gray-200/80">
                  <div className="text-[11px] text-gray-500">SH4 语言通道锁定</div>
                  <div className="mt-1 text-sm font-semibold text-gray-900 flex items-center gap-1.5">
                    {inspect.libSo.sh4SigState === 'orig' && inspect.libSo.cicLangState === 'orig' ? (
                      <>
                        <ShieldCheck className="w-4 h-4 text-green-600" />
                        <span>{customI18n.forceLangChannel ? '打包时锁定' : '未启用'}</span>
                      </>
                    ) : inspect.libSo.sh4SigState === 'patched' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#1C69D4]" />
                        <span>包内已锁定</span>
                      </>
                    ) : (
                      <span className="text-amber-700">未匹配签名</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[11px] text-gray-500">锁定 lang=1 (DE 槽位)</div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onLoadBuiltinZip('standard')}
                    disabled={loadingZip}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-lg disabled:opacity-50 cursor-pointer ${
                      builtinVariant === 'standard'
                        ? 'border-[#1C69D4] text-[#1C69D4] bg-[#1C69D4]/5'
                        : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <PackageOpen className="w-3.5 h-3.5" />
                    {loadingZip
                      ? t('解析中...', 'Loading...')
                      : t('内置标准版', 'Built-in Standard')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadBuiltinZip('nosvs')}
                    disabled={loadingZip}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-lg disabled:opacity-50 cursor-pointer ${
                      builtinVariant === 'nosvs'
                        ? 'border-[#1C69D4] text-[#1C69D4] bg-[#1C69D4]/5'
                        : 'border-gray-300 text-gray-700 bg-white hover:bg-gray-50'
                    }`}
                  >
                    <PackageOpen className="w-3.5 h-3.5" />
                    {t('内置无 SVS 版', 'Built-in No-SVS')}
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {t('上传本地 ZIP', 'Upload Local ZIP')}
                    <input
                      type="file"
                      accept=".zip,application/zip"
                      onChange={onUploadZip}
                      className="sr-only"
                    />
                  </label>
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-gray-200 bg-gray-50/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customI18n.forceLangChannel}
                    onChange={(e) => {
                      onClearPatchResult();
                      onChangeCustomI18n({ ...customI18n, forceLangChannel: e.target.checked });
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#1C69D4] focus:ring-[#1C69D4]"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-gray-900">强制锁定中文语言通道（推荐 · SH4 指令补丁）</div>
                    <p className="mt-1 text-gray-600 leading-relaxed">
                      将 <span className="font-mono">CPPlugin.so</span> 与 <span className="font-mono">libcicplay.so</span> 的{' '}
                      <span className="font-mono">kCicLang</span> 表与越界分支统一锁定为 <span className="font-mono">lang=1</span>，确保任意区域代码车机均完整显示 92 条中文状态提示，同时 <span className="font-mono">plugin.log</span> 保持英文。
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3.5 rounded-lg border border-gray-200 bg-gray-50/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={customI18n.patchXml}
                    onChange={(e) => {
                      onClearPatchResult();
                      onChangeCustomI18n({ ...customI18n, patchXml: e.target.checked });
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#1C69D4] focus:ring-[#1C69D4]"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-gray-900">
                      同步更新 <span className="font-mono">CPL/CPPlugin.xml</span>
                    </div>
                    <p className="mt-1 text-gray-600 leading-relaxed">
                      写入多媒体菜单标题（<span className="font-mono">{customI18n.pluginTitle || DEFAULT_PLUGIN_TITLE}</span>）与 4 个按钮的 XML 回退文案。
                    </p>
                  </div>
                </label>

                {cplStickConfig && (
                  <div className="p-3.5 rounded-lg border border-[#1C69D4]/25 bg-[#1C69D4]/[0.04] text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-900">
                        已自动同步打包 <span className="font-mono">CPLSET/</span>（{cplStickFileCount ?? 0} 个文件）
                      </div>
                      <p className="mt-0.5 text-gray-600 font-mono text-[11px] truncate">
                        {cplStickConfig.name} · {cplStickConfig.maxFps}fps · {cplStickConfig.driveSide === 0 ? 'LHD' : 'RHD'} · 日志{cplStickConfig.logs ? '开' : '关'}{cplStickConfig.nosvs ? ' · nosvs' : ''}
                      </p>
                    </div>
                    {onOpenCarPlayStick && (
                      <button
                        type="button"
                        onClick={onOpenCarPlayStick}
                        className="px-2.5 py-1.5 rounded-md border border-[#1C69D4]/30 bg-white text-[#1C69D4] hover:bg-[#1C69D4]/5 whitespace-nowrap cursor-pointer"
                      >
                        修改 U 盘配置
                      </button>
                    )}
                  </div>
                )}

                <div
                  data-testid="locked-signature-box"
                  className="p-3.5 rounded-lg border border-gray-200 bg-gray-100/80 text-xs flex items-center justify-between gap-3 select-none"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-gray-500" />
                    <div className="min-w-0">
                      <div className="font-semibold text-gray-900">
                        固定签名：<span className="tracking-wide">{APP_SIGNATURE}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-gray-600">
                        已锁定，页面不可修改；每次导出 ZIP 都会自动写入 <span className="font-mono">{SIGNATURE_FILE_PATH}</span> 和 <span className="font-mono">{INSTALL_GUIDE_FILE_PATH}</span>。
                      </p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-white border border-gray-200 text-[11px] font-medium text-gray-500 shrink-0">
                    只读
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="output-zip-name" className="block text-xs font-semibold text-gray-900">
                    导出文件名
                  </label>
                  <input
                    id="output-zip-name"
                    type="text"
                    value={outputName}
                    onChange={(e) => onChangeOutputName(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onBuildAndDownload(false)}
                    disabled={!inspect || packing || hasHardOverflow}
                    className="px-4 py-2 text-xs font-medium text-gray-800 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                  >
                    仅执行打包校验
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuildAndDownload(true)}
                    disabled={!inspect || packing || hasHardOverflow}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1C69D4] rounded-lg hover:bg-[#1658B3] disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {packing ? '打包中...' : '打包并下载汉化 ZIP'}
                  </button>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3">
                <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <FileArchive className="w-4 h-4 text-[#1C69D4]" />
                  打包校验报告
                </h3>

                {!patchResult ? (
                  <div className="p-6 rounded-lg border border-dashed border-gray-300 text-center text-xs text-gray-500">
                    点击「仅执行打包校验」或「打包并下载汉化 ZIP」后，此处会显示 ELF 等长校验、槽位覆盖统计及警告信息。
                  </div>
                ) : (
                  <div className="space-y-3">
                    {patchResult.errors.length === 0 ? (
                      <div className="p-3.5 rounded-lg bg-green-50 border border-green-200 text-xs text-green-800 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-green-600" />
                        <div>
                          <div className="font-semibold">
                            校验通过：{patchResult.outputFilename}（{formatBytes(patchResult.outputBytes.byteLength)}）
                          </div>
                          <div className="mt-1">
                            已汉化 <span className="font-mono">{patchResult.trPatchedCount}</span> 条状态提示（全 7 槽:{patchResult.trAll7Count}，部分槽:{patchResult.trPartialCount}），
                            按键词条填充 <span className="font-mono">{patchResult.wordsReport.copiesFitted}/8</span> 槽位。
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
                        {patchResult.errors.map((err) => (
                          <div key={err}>• {err}</div>
                        ))}
                      </div>
                    )}

                    {patchResult.warnings.length > 0 && (
                      <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                        {patchResult.warnings.map((w) => (
                          <div key={w}>• {w}</div>
                        ))}
                      </div>
                    )}

                    <div className="border border-gray-200 rounded-lg divide-y divide-gray-100">
                      {patchResult.fileReports.map((fr) => (
                        <div key={fr.path} className="p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono font-medium text-gray-900">{fr.path}</div>
                            <div className="text-[11px] text-gray-500 mt-0.5">{fr.detail}</div>
                          </div>
                          <div className="text-right font-mono text-[11px] shrink-0">
                            <span
                              className={
                                fr.status === 'patched'
                                  ? 'text-green-700 font-medium'
                                  : fr.status === 'warning'
                                    ? 'text-amber-700 font-medium'
                                    : 'text-gray-500'
                              }
                            >
                              {fr.status === 'patched' ? '已汉化' : fr.status === 'warning' ? '警告' : '未改动'}
                            </span>
                            <div className="text-gray-400">
                              {fr.beforeBytes.toLocaleString()} → {fr.afterBytes.toLocaleString()} B
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {inspect && (
              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    包内文件清单（{inspect.entries.length} 个文件）
                  </h3>
                  <span className="text-[11px] text-gray-400">未标记的文件原样保留</span>
                </div>
                <div className="max-h-52 overflow-y-auto border border-gray-200 rounded-lg divide-y divide-gray-100 text-xs">
                  {inspect.entries.map((entry) => {
                    const isTarget =
                      entry.role === 'cp-xml' || entry.role === 'cp-so' || entry.role === 'lib-so';
                    return (
                      <div
                        key={entry.path}
                        className={`px-3.5 py-2 flex items-center justify-between gap-2 ${
                          isTarget ? 'bg-[#1C69D4]/[0.03]' : ''
                        }`}
                      >
                        <span className="font-mono text-gray-800 truncate">{entry.path}</span>
                        <div className="flex items-center gap-3 shrink-0">
                          {isTarget && <span className="text-[11px] text-[#1C69D4] font-medium">汉化目标</span>}
                          <span className="font-mono text-[11px] text-gray-500 tabular-nums w-20 text-right">
                            {formatBytes(entry.size)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
