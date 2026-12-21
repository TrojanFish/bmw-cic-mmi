import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Bluetooth,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Disc3,
  Download,
  FileArchive,
  Globe,
  Home,
  LayoutPanelLeft,
  Lock,
  Radio,
  RotateCcw,
  RotateCw,
  Signal,
  Smartphone,
  Upload,
  Usb,
  Volume2,
  Wifi,
} from 'lucide-react';
import { AA_VERSION, CPL_VERSION } from '../lib/cicI18nData';
import {
  AA_ZOOM_MODES,
  CPL_AUTO_STATES,
  INITIAL_CIC_STATE,
  QUICK_SCENARIOS,
  activateMenuItem,
  formatAaScreenLine,
  formatCplSettingsLine,
  getScreenMenuItems,
  goBackScreen,
  rotateFocus,
  translateAaText,
  translateCplStatus,
  type CicScreen,
  type CicSimState,
  type CplAutoState,
} from '../lib/cicSimulator';
import {
  CPL_WORDS_BUFFER_BYTES,
  buildCplTrPayload,
  buildCplWordsPayload,
  countCustomOverrides,
  getOrigTrByteLimit,
  inspectZipPackage,
  patchZipPackage,
  suggestPatchedZipName,
  type CplCustomI18n,
  type ZipInspectResult,
  type ZipPatchResult,
} from '../lib/zipPatcher';
import { CPL_STATUS_ENTRIES } from '../lib/cicI18nData';
import { generateCplStickFiles, type CplStickConfig } from '../lib/cplConfig';
import { APP_SIGNATURE } from '../lib/signature';
import { downloadBinaryFile } from '../utils/download';
import { useUiLang } from '../lib/uiLang';
import { CicZipWorkbenchPanel, type BuiltinZipVariant, type WorkbenchSubTab } from './CicZipWorkbenchPanel';

const BUILTIN_ZIPS: Record<BuiltinZipVariant, { name: string; url: string }> = {
  standard: {
    name: 'cic_install-2026.12.16.zip',
    url: '/cic_install-2026.12.16.zip',
  },
  nosvs: {
    name: 'cic_install-2026.12.16-nosvs.zip',
    url: '/cic_install-2026.12.16-nosvs.zip',
  },
};

interface CicMenuPreviewProps {
  customI18n: CplCustomI18n;
  onChangeCustomI18n: (next: CplCustomI18n) => void;
  onResetCustom: () => void;
  cplStickConfig: CplStickConfig;
  onOpenCarPlayStick: () => void;
}

export function CicMenuPreview({
  customI18n,
  onChangeCustomI18n,
  onResetCustom,
  cplStickConfig,
  onOpenCarPlayStick,
}: CicMenuPreviewProps) {
  const { t } = useUiLang();
  const [sim, setSim] = useState<CicSimState>(INITIAL_CIC_STATE);
  const [dictSource, setDictSource] = useState<'carplay' | 'android-auto'>('carplay');
  const [subTab, setSubTab] = useState<WorkbenchSubTab>('statuses');
  const [builtinVariant, setBuiltinVariant] = useState<BuiltinZipVariant>('standard');
  const workbenchRef = useRef<HTMLDivElement | null>(null);

  const jumpToWorkbench = (tab: WorkbenchSubTab) => {
    setSubTab(tab);
    workbenchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // ZIP package state lives here so the action bar & bottom workbench stay in sync
  const [inspect, setInspect] = useState<ZipInspectResult | null>(null);
  const [loadingZip, setLoadingZip] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [packing, setPacking] = useState(false);
  const [patchResult, setPatchResult] = useState<ZipPatchResult | null>(null);
  const [outputName, setOutputName] = useState('cic_install-2026.12.16-zh.zip');

  const overrideStats = useMemo(() => countCustomOverrides(customI18n), [customI18n]);
  const wordsReport = useMemo(
    () => buildCplWordsPayload(customI18n.words, CPL_WORDS_BUFFER_BYTES),
    [customI18n.words],
  );
  const hasHardOverflow = useMemo(() => {
    if (wordsReport.overflow) return true;
    for (const entry of CPL_STATUS_ENTRIES) {
      const limit = inspect?.trOffsets[entry.id]?.origLen ?? getOrigTrByteLimit(entry.id);
      if (limit > 0 && buildCplTrPayload(customI18n.statuses[entry.id] ?? entry.zh, limit).overflow) {
        return true;
      }
    }
    return false;
  }, [wordsReport.overflow, inspect, customI18n.statuses]);

  const loadBuiltinZip = async (variant: BuiltinZipVariant = builtinVariant) => {
    const target = BUILTIN_ZIPS[variant];
    setBuiltinVariant(variant);
    setLoadingZip(true);
    setLoadError(null);
    setPatchResult(null);
    try {
      const resp = await fetch(target.url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const buf = await resp.arrayBuffer();
      const parsed = await inspectZipPackage(buf, target.name);
      setInspect(parsed);
      setOutputName(suggestPatchedZipName(parsed.filename));
    } catch (err) {
      setLoadError(
        t(
          `未能自动载入内置 ${target.name}（${err instanceof Error ? err.message : '读取失败'}），请点击「上传新 ZIP」手动选择。`,
          `Could not auto-load built-in ${target.name} (${err instanceof Error ? err.message : 'fetch failed'}). Please upload a ZIP manually.`,
        ),
      );
    } finally {
      setLoadingZip(false);
    }
  };

  useEffect(() => {
    void loadBuiltinZip('standard');
  }, []);

  const handleUploadZip = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoadingZip(true);
    setLoadError(null);
    setPatchResult(null);
    try {
      const buf = await file.arrayBuffer();
      const parsed = await inspectZipPackage(buf, file.name);
      setInspect(parsed);
      setOutputName(suggestPatchedZipName(parsed.filename));
      setSubTab('package');
    } catch (err) {
      setLoadError(
        `无法解析 ZIP 文件 "${file.name}"：${err instanceof Error ? err.message : '格式无效'}`,
      );
    } finally {
      setLoadingZip(false);
      e.target.value = '';
    }
  };

  const cplStickFiles = useMemo(() => generateCplStickFiles(cplStickConfig), [cplStickConfig]);

  const handleBuildAndDownload = async (download: boolean) => {
    if (!inspect) return;
    setPacking(true);
    try {
      const result = await patchZipPackage(inspect, customI18n, outputName, cplStickFiles);
      setPatchResult(result);
      setSubTab('package');
      if (download && result.errors.length === 0) {
        downloadBinaryFile(result.outputFilename, result.outputBytes);
      }
    } finally {
      setPacking(false);
    }
  };

  const handleReset = () => {
    setPatchResult(null);
    onResetCustom();
  };

  const menuItems = useMemo(() => getScreenMenuItems(sim, customI18n), [sim, customI18n]);
  const cplStatusText = useMemo(
    () => translateCplStatus(sim.cplStatusKey, sim.lang, customI18n),
    [sim.cplStatusKey, sim.lang, customI18n],
  );
  const cplSettingsLine = useMemo(() => formatCplSettingsLine(sim, customI18n), [sim, customI18n]);
  const aaScreenLine = useMemo(() => formatAaScreenLine(sim), [sim]);
  const aaStatusText = useMemo(
    () => translateAaText(sim.aaStatusEn, sim.lang),
    [sim.aaStatusEn, sim.lang],
  );

  // Keyboard support for authentic iDrive-like navigation when not typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSim((s) => rotateFocus(s, 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSim((s) => rotateFocus(s, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        setSim((s) => activateMenuItem(s));
      } else if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        setSim((s) => goBackScreen(s));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const switchScreen = (screen: CicScreen, focusIndex?: number) => {
    setSim((s) => ({
      ...s,
      screen,
      focusIndex: focusIndex ?? (screen === 'multimedia' ? 3 : 0),
    }));
    if (screen === 'carplay' || screen === 'android-auto') {
      setDictSource(screen);
    }
  };

  const cplPluginTitle = sim.lang === 'zh' ? customI18n.pluginTitle : 'Apple CarPlay';

  const breadcrumb =
    sim.screen === 'multimedia'
      ? sim.lang === 'zh'
        ? '多媒体'
        : 'Multimedia'
      : sim.screen === 'carplay'
        ? sim.lang === 'zh'
          ? `多媒体 › ${cplPluginTitle}`
          : 'Multimedia › Apple CarPlay'
        : sim.lang === 'zh'
          ? '多媒体 › Android Auto'
          : 'Multimedia › Android Auto';

  const currentZoomLabel = translateAaText(
    AA_ZOOM_MODES[sim.aaZoomIndex] ?? 'Normal',
    sim.lang,
  );

  const step1Ready = Boolean(inspect && inspect.trMatchedCount > 0);
  const step1AllMatched = Boolean(inspect && inspect.trMatchedCount === inspect.trTotalCount);

  return (
    <div className="space-y-5">
      {/* Guided 3-Step Workflow Bar */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Step 1: Load Upstream ZIP */}
        <div
          className={`p-3.5 rounded-lg border flex flex-col justify-between gap-2.5 ${
            step1Ready && !step1AllMatched
              ? 'border-amber-200 bg-amber-50/50'
              : step1Ready
                ? 'border-green-200 bg-green-50/40'
                : 'border-[#1C69D4]/30 bg-[#1C69D4]/[0.03]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#1C69D4] text-white text-[11px] font-bold shrink-0">
                  1
                </span>
                <span>导入上游 ZIP</span>
              </div>
              <div className="mt-1.5 text-xs font-mono text-gray-800 truncate" title={inspect?.filename}>
                {inspect ? inspect.filename : loadingZip ? '正在解析内置包...' : '尚未载入'}
              </div>
              {inspect && (
                <div className={`mt-0.5 text-[11px] flex items-center gap-1 ${step1AllMatched ? 'text-green-700' : 'text-amber-700'}`}>
                  {step1AllMatched ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    匹配 {inspect.trMatchedCount}/{inspect.trTotalCount} 条词条
                    {!step1AllMatched ? '（新版可能含改动）' : ''}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1C69D4] rounded-lg hover:bg-[#1658B3] whitespace-nowrap cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {t('上传新 ZIP', 'Upload ZIP')}
              <input
                type="file"
                accept=".zip,application/zip"
                onChange={(e) => void handleUploadZip(e)}
                className="sr-only"
              />
            </label>
            <div
              role="group"
              aria-label={t('选择内置安装包版本', 'Built-in package variant')}
              className="inline-flex items-center p-0.5 bg-gray-100 border border-gray-200 rounded-lg"
            >
              <button
                type="button"
                onClick={() => void loadBuiltinZip('standard')}
                disabled={loadingZip}
                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer ${
                  builtinVariant === 'standard' && inspect?.filename === BUILTIN_ZIPS.standard.name
                    ? 'bg-white text-[#1C69D4] shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {t('标准版', 'Standard')}
              </button>
              <button
                type="button"
                onClick={() => void loadBuiltinZip('nosvs')}
                disabled={loadingZip}
                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-50 cursor-pointer ${
                  builtinVariant === 'nosvs' && inspect?.filename === BUILTIN_ZIPS.nosvs.name
                    ? 'bg-white text-[#1C69D4] shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {t('无 SVS', 'No-SVS')}
              </button>
            </div>
          </div>
        </div>

        {/* Step 2: Customize & Preview */}
        <div className="p-3.5 rounded-lg border border-gray-200 bg-gray-50/60 flex flex-col justify-between gap-2.5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-900 text-white text-[11px] font-bold shrink-0">
                2
              </span>
              <span>选风格 / 微调并预览</span>
            </div>
            <p className="mt-1.5 text-[11px] text-gray-600 leading-relaxed">
              上方实时查看车机屏效果；下方可一键切换文案风格、修改词条或标题。
              {overrideStats.total > 0 && (
                <span className="ml-1 font-medium text-[#1C69D4]">已自定义 {overrideStats.total} 项。</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => jumpToWorkbench('statuses')}
              className="px-2.5 py-1.5 text-xs font-medium text-gray-800 bg-white border border-gray-300 rounded-lg hover:border-[#1C69D4] hover:text-[#1C69D4] whitespace-nowrap cursor-pointer"
            >
              改词条与预设
            </button>
            <button
              type="button"
              onClick={() => jumpToWorkbench('words')}
              className="px-2.5 py-1.5 text-xs font-medium text-gray-800 bg-white border border-gray-300 rounded-lg hover:border-[#1C69D4] hover:text-[#1C69D4] whitespace-nowrap cursor-pointer"
            >
              改标题与按键
            </button>
            <button
              type="button"
              onClick={onOpenCarPlayStick}
              className="px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:border-[#1C69D4] hover:text-[#1C69D4] whitespace-nowrap cursor-pointer"
            >
              U盘配置 ({cplStickFiles.length})
            </button>
          </div>
        </div>

        {/* Step 3: Validate & Export */}
        <div className="p-3.5 rounded-lg border border-gray-200 bg-gray-50/60 flex flex-col justify-between gap-2.5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900">
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-gray-900 text-white text-[11px] font-bold shrink-0">
                  3
                </span>
                <span>校验并下载汉化包</span>
              </div>
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-gray-200 text-[11px] text-gray-600 font-medium select-none"
                title="固定签名，无法通过页面修改"
              >
                <Lock className="w-3 h-3 text-gray-400" />
                {APP_SIGNATURE}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-gray-600 leading-relaxed">
              自动同步 <span className="font-mono">CPLSET/</span>、写入 <span className="font-mono">SIGNATURE.txt</span> 与 <span className="font-mono">安装说明.txt</span>。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleBuildAndDownload(true)}
              disabled={!inspect || packing || hasHardOverflow}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1C69D4] rounded-lg hover:bg-[#1658B3] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {packing ? '打包中...' : '打包下载汉化 ZIP'}
            </button>
            <button
              type="button"
              onClick={() => jumpToWorkbench('package')}
              className="px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 whitespace-nowrap cursor-pointer"
            >
              查看校验报告
            </button>
          </div>
        </div>
      </div>

      {/* Screen Selector Strip */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="CIC 车机页面切换">
          {(
            [
              { id: 'multimedia', label: '多媒体主菜单' },
              { id: 'carplay', label: 'Apple CarPlay 插件页' },
              { id: 'android-auto', label: 'Android Auto 插件页' },
            ] as const
          ).map((tab) => {
            const active = sim.screen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => switchScreen(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1C69D4] text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
            <button
              type="button"
              onClick={() => setSim((s) => ({ ...s, lang: 'zh' }))}
              className={`px-3 py-1.5 text-xs font-medium rounded-md flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                sim.lang === 'zh'
                  ? 'bg-[#111827] text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              汉化后 (简体中文)
            </button>
            <button
              type="button"
              onClick={() => setSim((s) => ({ ...s, lang: 'en' }))}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                sim.lang === 'en'
                  ? 'bg-[#111827] text-white'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              原版 (English)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSim((s) => ({ ...s, splitScreen: !s.splitScreen }))}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              sim.splitScreen
                ? 'border-gray-300 bg-white text-gray-800 hover:bg-gray-50'
                : 'border-gray-200 bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            <LayoutPanelLeft className="w-3.5 h-3.5" />
            {sim.splitScreen ? '分屏: 开' : '分屏: 关'}
          </button>
        </div>
      </div>

      {/* Authentic BMW CIC HIGH 8.8" (1280×480) Display Bezel + iDrive Controller */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-9 flex flex-col gap-4">
          <div className="rounded-2xl bg-gradient-to-b from-[#232730] via-[#15181E] to-[#0D0F14] p-3 sm:p-4 border border-[#343A46] shadow-lg">
            <div className="rounded-xl p-[2px] bg-gradient-to-b from-[#495160] via-[#262B35] to-[#3B424F]">
              <div
                aria-label="BMW CIC 车机屏幕预览"
                onWheel={(e) => {
                  e.preventDefault();
                  setSim((s) => rotateFocus(s, e.deltaY > 0 ? 1 : -1));
                }}
                className="relative w-full min-h-[380px] sm:min-h-[404px] rounded-[10px] overflow-hidden bg-gradient-to-br from-[#12161E] via-[#0B0E14] to-[#171B24] text-white select-none flex flex-col"
              >
                {/* Classic BMW CIC Top Status Bar */}
                <div className="h-10 sm:h-11 px-4 sm:px-5 bg-gradient-to-b from-[#272D38] via-[#1A1E26] to-[#11141B] border-b border-[#3A414E] flex items-center justify-between gap-4 shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    {sim.screen !== 'multimedia' && (
                      <button
                        type="button"
                        onClick={() => setSim((s) => goBackScreen(s))}
                        aria-label="返回多媒体菜单"
                        className="p-1 -ml-1 rounded text-gray-300 hover:text-white hover:bg-white/10 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    )}
                    <span className="text-xs sm:text-sm font-semibold tracking-wide text-[#F3F4F6] truncate">
                      {breadcrumb}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] sm:text-xs text-gray-300 shrink-0 tabular-nums">
                    <span className="hidden sm:inline-flex items-center gap-1 text-[#FF7A2F]">
                      <Radio className="w-3.5 h-3.5" />
                      <span>{sim.lang === 'zh' ? '多媒体' : 'MEDIA'}</span>
                    </span>
                    <Bluetooth className="w-3.5 h-3.5 text-[#60A5FA]" />
                    <Signal className="w-3.5 h-3.5 text-gray-300" />
                    <span className="font-mono font-semibold text-white tracking-wider">21:50</span>
                  </div>
                </div>

                {/* CIC Main Content Area */}
                <div className="flex-1 min-h-0 flex">
                  <div
                    className={`${
                      sim.splitScreen ? 'w-full md:w-[63%] border-r border-[#2E3440]' : 'w-full'
                    } flex flex-col justify-between p-3 sm:p-4 min-w-0`}
                  >
                    <div className={menuItems.length > 4 ? 'space-y-1' : 'space-y-1.5'}>
                      {menuItems.map((item, idx) => {
                        const focused = sim.focusIndex === idx;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setSim((s) => ({ ...s, focusIndex: idx }))}
                            onClick={() => setSim((s) => activateMenuItem(s, idx))}
                            className={`w-full text-left px-3.5 ${
                              menuItems.length > 4 ? 'py-1.5' : 'py-2'
                            } rounded-[5px] flex items-center justify-between gap-3 cursor-pointer border outline-none ${
                              focused
                                ? 'bg-gradient-to-r from-[#8F2800]/80 via-[#5E1A00]/65 to-[#2D1108]/50 border-[#FF5A1F] shadow-[inset_0_1px_0_rgba(255,158,107,0.35),0_0_10px_rgba(255,90,31,0.28)] text-white'
                                : item.disabled
                                  ? 'bg-transparent border-transparent text-gray-500 hover:bg-white/[0.03]'
                                  : 'bg-white/[0.02] border-transparent text-gray-200 hover:bg-white/[0.05]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  focused
                                    ? 'bg-[#FF7338]'
                                    : item.highlight
                                      ? 'bg-[#60A5FA]'
                                      : 'bg-gray-600'
                                }`}
                              />
                              <span className="text-sm sm:text-[15px] font-medium tracking-wide truncate">
                                {item.label}
                              </span>
                            </div>

                            {item.sublabel ? (
                              <span className="text-[11px] font-mono text-gray-300/80 whitespace-nowrap shrink-0">
                                {item.sublabel}
                              </span>
                            ) : (
                              focused && (
                                <ChevronRight className="w-4 h-4 text-[#FF8A4C] shrink-0" />
                              )
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {sim.screen === 'carplay' && (
                      <div className="mt-3 pt-2.5 border-t border-[#282E3A] space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                          <span className="text-[#F8FAFC] font-medium truncate" title={cplStatusText}>
                            {cplStatusText}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500 shrink-0">
                            MODEL 382
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="text-[#FFB07C] font-mono tracking-wide truncate">
                            {cplSettingsLine}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500 shrink-0">
                            MODEL 386
                          </span>
                        </div>
                      </div>
                    )}

                    {sim.screen === 'android-auto' && (
                      <div className="mt-2.5 pt-2 border-t border-[#282E3A] space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                          <span className="text-[#FFB07C] font-medium truncate" title={aaScreenLine}>
                            {aaScreenLine}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500 shrink-0">
                            MODEL 186
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="text-gray-300 truncate" title={aaStatusText}>
                            {aaStatusText}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500 shrink-0">
                            MODEL 182
                          </span>
                        </div>
                      </div>
                    )}

                    {sim.screen === 'multimedia' && (
                      <div className="mt-2.5 pt-2 border-t border-[#282E3A] flex items-center justify-between text-[11px] text-gray-400">
                        <span>
                          {sim.lang === 'zh'
                            ? '滚轮或方向键选择，点击进入 Apple CarPlay / Android Auto'
                            : 'Rotate or click to open Apple CarPlay / Android Auto'}
                        </span>
                        <span className="font-mono text-gray-500">RHMI</span>
                      </div>
                    )}
                  </div>

                  {/* Right Split-Screen Pane */}
                  {sim.splitScreen && (
                    <div className="hidden md:flex md:w-[37%] flex-col justify-between p-4 bg-gradient-to-b from-[#151A24]/90 to-[#0B0E14]/95">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-gray-400 pb-2 border-b border-[#2B313D] flex items-center justify-between">
                          <span>{sim.lang === 'zh' ? '娱乐详情' : 'Entertainment details'}</span>
                          <span className="text-[#FF7338] font-mono">CIC HIGH</span>
                        </div>

                        <div className="mt-4 flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg bg-gradient-to-br from-[#2B3240] to-[#171B24] border border-[#3E4656] flex items-center justify-center shrink-0">
                            {sim.screen === 'multimedia' ? (
                              <Disc3 className="w-5 h-5 text-[#FF7A2F]" />
                            ) : (
                              <Smartphone className="w-5 h-5 text-[#FF7A2F]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {sim.screen === 'carplay'
                                ? cplPluginTitle
                                : sim.screen === 'android-auto'
                                  ? 'Android Auto'
                                  : sim.lang === 'zh'
                                    ? '多媒体系统'
                                    : 'Multimedia'}
                            </div>
                            <div className="text-xs text-gray-400 font-mono">
                              {sim.screen === 'carplay'
                                ? `v${CPL_VERSION}`
                                : sim.screen === 'android-auto'
                                  ? `v${AA_VERSION}`
                                  : 'QNX 6.3.2 · SH4'}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 space-y-2 text-xs text-gray-300">
                          {sim.screen === 'carplay' && (
                            <>
                              <div className="flex items-center justify-between py-1 border-b border-white/5">
                                <span className="text-gray-400 flex items-center gap-1.5">
                                  {sim.cplWireless ? (
                                    <Wifi className="w-3.5 h-3.5 text-[#60A5FA]" />
                                  ) : (
                                    <Usb className="w-3.5 h-3.5 text-[#60A5FA]" />
                                  )}
                                  {sim.lang === 'zh' ? '连接方式' : 'Link'}
                                </span>
                                <span className="text-white font-medium">
                                  {sim.cplWireless
                                    ? sim.lang === 'zh'
                                      ? '无线 (RTL8821CU)'
                                      : 'Wireless'
                                    : 'USB'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between py-1 border-b border-white/5">
                                <span className="text-gray-400">
                                  {sim.lang === 'zh' ? '界面语言' : 'UI Language'}
                                </span>
                                <span className="text-[#FFB07C] font-medium">
                                  {sim.lang === 'zh' ? '简体中文 (UTF-16)' : 'English (ASCII)'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between py-1">
                                <span className="text-gray-400">
                                  {sim.lang === 'zh' ? '日志状态' : 'Logging'}
                                </span>
                                <span className="text-white">
                                  {sim.cplLogs
                                    ? sim.lang === 'zh'
                                      ? '已开启'
                                      : 'ON'
                                    : sim.lang === 'zh'
                                      ? '已关闭'
                                      : 'OFF'}
                                </span>
                              </div>
                            </>
                          )}

                          {sim.screen === 'android-auto' && (
                            <>
                              <div className="flex items-center justify-between py-1 border-b border-white/5">
                                <span className="text-gray-400">
                                  {sim.lang === 'zh' ? '当前画面' : 'Screen'}
                                </span>
                                <span className="text-white font-medium">{currentZoomLabel}</span>
                              </div>
                              <div className="flex items-center justify-between py-1 border-b border-white/5">
                                <span className="text-gray-400 flex items-center gap-1.5">
                                  <Volume2 className="w-3.5 h-3.5 text-[#60A5FA]" />
                                  {sim.lang === 'zh' ? '音频通道' : 'Audio'}
                                </span>
                                <span className="text-white font-medium">
                                  {sim.aaAudioMode === 'aa'
                                    ? sim.lang === 'zh'
                                      ? 'AA 音频 (DSP)'
                                      : 'AA Audio'
                                    : sim.lang === 'zh'
                                      ? '蓝牙音频 (A2DP)'
                                      : 'BT Audio'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between py-1">
                                <span className="text-gray-400">
                                  {sim.lang === 'zh' ? '自动连接' : 'Autoconnect'}
                                </span>
                                <span className="text-[#FFB07C] font-medium">
                                  {sim.aaAutoConnect
                                    ? sim.lang === 'zh'
                                      ? '开'
                                      : 'ON'
                                    : sim.lang === 'zh'
                                      ? '关'
                                      : 'OFF'}
                                </span>
                              </div>
                            </>
                          )}

                          {sim.screen === 'multimedia' && (
                            <p className="text-gray-400 leading-relaxed">
                              {sim.lang === 'zh'
                                ? '已检测到两个原生 RHMI 插件（CPL 与 AAP）。请使用旋钮选择进入查看汉化后的按键和状态提示。'
                                : 'Two native RHMI plugins (CPL & AAP) detected. Select either entry to preview its UI.'}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#262C37] flex items-center justify-between text-[11px] text-gray-500 font-mono">
                        <span>1280×480</span>
                        <span>{sim.lang === 'zh' ? 'UTF-16 渲染' : 'EN 原版'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-2.5 px-1 flex items-center justify-between text-[11px] text-gray-400">
              <span>BMW CIC HIGH 8.8&quot; 宽屏界面模拟 · 支持滚轮 / 键盘 ↑↓ Enter Esc / 直接点击</span>
              <span className="font-mono text-gray-500">
                CPL {CPL_VERSION} · AA {AA_VERSION}
              </span>
            </div>
          </div>

          {/* Quick Scenarios Strip */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-gray-800">典型车机状态一键预览</span>
              <span className="text-[11px] text-gray-400">点击实时投屏到上方 CIC 屏幕</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_SCENARIOS.map((sc) => (
                <button
                  key={sc.label}
                  type="button"
                  onClick={() => {
                    setDictSource(sc.screen);
                    setSim((s) => ({
                      ...s,
                      screen: sc.screen,
                      focusIndex: 0,
                      cplStatusKey: sc.cplStatusKey ?? s.cplStatusKey,
                      cplAutoState: sc.cplAutoState ?? s.cplAutoState,
                      cplConnected: sc.cplConnected ?? s.cplConnected,
                      cplWireless: sc.cplWireless ?? s.cplWireless,
                      aaStatusEn: sc.aaStatusEn ?? s.aaStatusEn,
                      aaConnected: sc.aaConnected ?? s.aaConnected,
                    }));
                  }}
                  className="px-2.5 py-1.5 rounded-md border border-gray-200 bg-gray-50 hover:border-[#1C69D4] hover:text-[#1C69D4] text-xs text-gray-700 cursor-pointer"
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive iDrive Controller Panel */}
        <div className="xl:col-span-3 bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="w-full flex flex-col items-center gap-4">
            <div className="w-full flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-900">iDrive 旋钮操控</h2>
              <span className="text-[11px] font-mono text-gray-400">CIC CTRL</span>
            </div>

            <div className="flex items-center gap-3 my-2">
              <button
                type="button"
                onClick={() => setSim((s) => rotateFocus(s, -1))}
                title="逆时针旋转 (上一项)"
                aria-label="逆时针旋转上一项"
                className="w-10 h-10 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setSim((s) => activateMenuItem(s))}
                title="按下确认 (Enter)"
                className="w-24 h-24 rounded-full bg-gradient-to-b from-[#2E3440] via-[#1C2028] to-[#0F1217] border-4 border-[#9CA3AF] shadow-md hover:border-[#FF5A1F] active:scale-95 flex flex-col items-center justify-center text-white cursor-pointer"
              >
                <CornerDownLeft className="w-5 h-5 text-[#FF7A2F] mb-1" />
                <span className="text-[11px] font-semibold tracking-wider">按下确认</span>
              </button>

              <button
                type="button"
                onClick={() => setSim((s) => rotateFocus(s, 1))}
                title="顺时针旋转 (下一项)"
                aria-label="顺时针旋转下一项"
                className="w-10 h-10 rounded-full border border-gray-200 bg-gray-50 hover:bg-gray-100 text-gray-700 flex items-center justify-center cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>

            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => switchScreen('multimedia')}
                className="py-2 px-3 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                MENU
              </button>
              <button
                type="button"
                onClick={() => setSim((s) => goBackScreen(s))}
                className="py-2 px-3 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-800 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                BACK
              </button>
            </div>

            {sim.screen === 'carplay' && (
              <div className="w-full pt-3 border-t border-gray-100 space-y-2">
                <label
                  htmlFor="cpl-auto-state"
                  className="block text-xs font-medium text-gray-700"
                >
                  预览 CarPlay 自动打开状态词
                </label>
                <select
                  id="cpl-auto-state"
                  value={sim.cplAutoState}
                  onChange={(e) =>
                    setSim((s) => ({ ...s, cplAutoState: e.target.value as CplAutoState }))
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/30"
                >
                  {CPL_AUTO_STATES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.labelZh} ({st.labelEn})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="w-full pt-3 border-t border-gray-100 space-y-2 text-xs text-gray-500">
            <div className="font-medium text-gray-700">快捷操作提示</div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span>移动焦点</span>
                <span className="font-mono text-gray-700">↑ / ↓ / 滚轮</span>
              </div>
              <div className="flex items-center justify-between">
                <span>按下旋钮</span>
                <span className="font-mono text-gray-700">Enter / 点击</span>
              </div>
              <div className="flex items-center justify-between">
                <span>返回上级</span>
                <span className="font-mono text-gray-700">Esc / BACK</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Anchor + Compact Divider Summary before Editor Panel */}
      <div
        ref={workbenchRef}
        className="scroll-mt-20 flex flex-wrap items-center justify-between gap-2 px-1 pt-1 text-xs text-gray-500"
      >
        <div className="flex items-center gap-2">
          <FileArchive className="w-4 h-4 text-[#1C69D4] shrink-0" />
          <span className="font-semibold text-gray-800">词条与打包工作区</span>
          <span className="hidden sm:inline text-gray-400">· 点击或修改任意词条会实时投屏至上方车机屏</span>
        </div>
        {inspect && (
          <span className="font-mono text-[11px]">
            按键槽 {wordsReport.copiesFitted}/8 · 状态匹配 {inspect.trMatchedCount}/{inspect.trTotalCount} · 含 CPLSET ({cplStickFiles.length})
          </span>
        )}
      </div>

      {/* Unified Editable Localization Dictionary & ZIP Patcher Panel */}
      <CicZipWorkbenchPanel
        customI18n={customI18n}
        onChangeCustomI18n={onChangeCustomI18n}
        onResetCustom={handleReset}
        inspect={inspect}
        loadingZip={loadingZip}
        loadError={loadError}
        packing={packing}
        patchResult={patchResult}
        outputName={outputName}
        onChangeOutputName={setOutputName}
        builtinVariant={builtinVariant}
        onLoadBuiltinZip={(variant) => void loadBuiltinZip(variant)}
        onUploadZip={(e) => void handleUploadZip(e)}
        onBuildAndDownload={(dl) => void handleBuildAndDownload(dl)}
        onClearPatchResult={() => setPatchResult(null)}
        activeScreen={sim.screen}
        activeCplStatusKey={sim.cplStatusKey}
        activeAaStatusEn={sim.aaStatusEn}
        dictSource={dictSource}
        onChangeDictSource={setDictSource}
        onPreviewCplStatus={(id) =>
          setSim((s) => ({
            ...s,
            lang: 'zh',
            screen: 'carplay',
            cplStatusKey: id,
          }))
        }
        onPreviewAaStatus={(en) =>
          setSim((s) => ({
            ...s,
            lang: 'zh',
            screen: 'android-auto',
            aaStatusEn: en,
          }))
        }
        onPreviewScreen={(screen, focusIndex) => {
          setSim((s) => ({
            ...s,
            lang: 'zh',
            screen,
            focusIndex: focusIndex ?? s.focusIndex,
          }));
          if (screen === 'carplay' || screen === 'android-auto') {
            setDictSource(screen);
          }
        }}
        subTab={subTab}
        onChangeSubTab={setSubTab}
        cplStickConfig={cplStickConfig}
        cplStickFileCount={cplStickFiles.length}
        onOpenCarPlayStick={onOpenCarPlayStick}
      />
    </div>
  );
}
