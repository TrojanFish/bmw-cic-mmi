import { useEffect, useMemo, useState } from 'react';
import {
  Bluetooth,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Disc3,
  Globe,
  Home,
  LayoutPanelLeft,
  Radio,
  RotateCcw,
  RotateCw,
  Search,
  Signal,
  Smartphone,
  Usb,
  Volume2,
  Wifi,
} from 'lucide-react';
import {
  AA_TEXT_ENTRIES,
  AA_VERSION,
  CPL_STATUS_ENTRIES,
  CPL_VERSION,
} from '../lib/cicI18nData';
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

export function CicMenuPreview() {
  const [sim, setSim] = useState<CicSimState>(INITIAL_CIC_STATE);
  const [dictTab, setDictTab] = useState<'carplay' | 'android-auto'>('carplay');
  const [search, setSearch] = useState('');

  const menuItems = useMemo(() => getScreenMenuItems(sim), [sim]);
  const cplStatusText = useMemo(
    () => translateCplStatus(sim.cplStatusKey, sim.lang),
    [sim.cplStatusKey, sim.lang],
  );
  const cplSettingsLine = useMemo(() => formatCplSettingsLine(sim), [sim]);
  const aaScreenLine = useMemo(() => formatAaScreenLine(sim), [sim]);
  const aaStatusText = useMemo(
    () => translateAaText(sim.aaStatusEn, sim.lang),
    [sim.aaStatusEn, sim.lang],
  );

  // Keyboard support for authentic iDrive-like navigation when not typing in search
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

  const switchScreen = (screen: CicScreen) => {
    setSim((s) => ({
      ...s,
      screen,
      focusIndex: screen === 'multimedia' ? 3 : 0,
    }));
    if (screen === 'carplay' || screen === 'android-auto') {
      setDictTab(screen);
    }
  };

  const filteredEntries = useMemo(() => {
    const list = dictTab === 'carplay' ? CPL_STATUS_ENTRIES : AA_TEXT_ENTRIES;
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.zh.toLowerCase().includes(q) ||
        item.en.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q),
    );
  }, [dictTab, search]);

  const breadcrumb =
    sim.screen === 'multimedia'
      ? sim.lang === 'zh'
        ? '多媒体'
        : 'Multimedia'
      : sim.screen === 'carplay'
        ? sim.lang === 'zh'
          ? '多媒体 › Apple CarPlay · SR译'
          : 'Multimedia › Apple CarPlay'
        : sim.lang === 'zh'
          ? '多媒体 › Android Auto · SR译'
          : 'Multimedia › Android Auto';

  const currentZoomLabel = translateAaText(
    AA_ZOOM_MODES[sim.aaZoomIndex] ?? 'Normal',
    sim.lang,
  );

  return (
    <div className="space-y-6">
      {/* Top Control Strip */}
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
          {/* Language Before/After Switch */}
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
            {/* Inner recessed aluminum rim */}
            <div className="rounded-xl p-[2px] bg-gradient-to-b from-[#495160] via-[#262B35] to-[#3B424F]">
              {/* 1280×480 BMW CIC Screen Viewport (unclipped for 6-button AA & Multimedia) */}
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

                  {/* CIC Right Icons + Clock */}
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

                {/* CIC Main Content Area (Left Menu + Optional Split Screen) */}
                <div className="flex-1 min-h-0 flex">
                  {/* Left Primary Column */}
                  <div
                    className={`${
                      sim.splitScreen ? 'w-full md:w-[63%] border-r border-[#2E3440]' : 'w-full'
                    } flex flex-col justify-between p-3 sm:p-4 min-w-0`}
                  >
                    {/* Menu Button Stack (Exact CPPlugin.xml / AAPlugin.xml order) */}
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

                    {/* RHMI Bottom Status & Settings Labels (Exact CIC Plugin Layout) */}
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

                  {/* Right Split-Screen Pane (Classic BMW CIC Split Screen) */}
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
                                ? 'Apple CarPlay'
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

                        {/* Contextual live indicators */}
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

            {/* Subtle Bezel Footer Caption */}
            <div className="mt-2.5 px-1 flex items-center justify-between text-[11px] text-gray-400">
              <span>BMW CIC HIGH 8.8&quot; 宽屏界面模拟 · 支持滚轮 / 键盘 ↑↓ Enter Esc / 直接点击</span>
              <span className="font-mono text-gray-500">
                CPL {CPL_VERSION} · AA {AA_VERSION}
              </span>
            </div>
          </div>

          {/* Horizontal Quick Scenarios Bar (balances left/right column height cleanly) */}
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
                    setDictTab(sc.screen);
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

            {/* Rotary Knob Dial */}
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

            {/* Hardkeys: MENU / BACK */}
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

            {/* CarPlay Auto-Open Sub-state Previewer */}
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

          {/* Keyboard & Hardware Legend */}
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

      {/* Full Localization Dictionary & Live Click-to-Preview Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              全部车机汉化词条检验（点击任意词条实时显示到上方车机屏）
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              与源码 <span className="font-mono">cpl_i18n.h</span>（{CPL_STATUS_ENTRIES.length} 条）和{' '}
              <span className="font-mono">aap_i18n.h</span>（{AA_TEXT_ENTRIES.length} 条）完全同步
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5">
              <button
                type="button"
                onClick={() => setDictTab('carplay')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  dictTab === 'carplay' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
                }`}
              >
                CarPlay ({CPL_STATUS_ENTRIES.length})
              </button>
              <button
                type="button"
                onClick={() => setDictTab('android-auto')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  dictTab === 'android-auto' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600'
                }`}
              >
                Android Auto ({AA_TEXT_ENTRIES.length})
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="搜索中文或英文..."
                className="pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded-lg w-48 sm:w-56 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/30"
              />
            </div>
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
          {filteredEntries.map((entry) => {
            const isSelected =
              dictTab === 'carplay'
                ? sim.screen === 'carplay' && sim.cplStatusKey === entry.id
                : sim.screen === 'android-auto' && sim.aaStatusEn === entry.en;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  if (dictTab === 'carplay') {
                    setSim((s) => ({
                      ...s,
                      screen: 'carplay',
                      cplStatusKey: entry.id,
                    }));
                  } else {
                    setSim((s) => ({
                      ...s,
                      screen: 'android-auto',
                      aaStatusEn: entry.en,
                    }));
                  }
                }}
                className={`w-full text-left px-4 sm:px-5 py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-center text-xs transition-colors cursor-pointer ${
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
          {filteredEntries.length === 0 && (
            <div className="p-8 text-center text-xs text-gray-500">未找到匹配的汉化词条</div>
          )}
        </div>
      </div>
    </div>
  );
}
