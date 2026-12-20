import { useEffect, useState } from 'react';
import {
  ChevronDown,
  Cpu,
  FileCode2,
  Lock,
  Menu,
  Monitor,
  Sliders,
  Tv,
  X,
} from 'lucide-react';
import { CicMenuPreview } from './components/CicMenuPreview';
import { CompatibilityView } from './components/CompatibilityView';
import { AaGeometryView } from './components/AaGeometryView';
import { CarPlayStickView } from './components/CarPlayStickView';
import { ScriptCodecView } from './components/ScriptCodecView';
import {
  clearCustomI18nDraft,
  createDefaultCustomI18n,
  loadCustomI18nDraft,
  saveCustomI18nDraft,
  type CplCustomI18n,
} from './lib/zipPatcher';
import {
  loadCplStickConfig,
  saveCplStickConfig,
  type CplStickConfig,
} from './lib/cplConfig';
import { APP_SIGNATURE } from './lib/signature';

type WorkbenchTab = 'cic-preview' | 'compatibility' | 'android-auto' | 'carplay' | 'codec';

interface NavItem {
  id: WorkbenchTab;
  label: string;
  breadcrumb: string;
  subtitle: string;
  icon: typeof Cpu;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    id: 'cic-preview',
    label: '车机预览与汉化',
    breadcrumb: 'BMW CIC 车机预览与汉化打包',
    subtitle: '模拟宝马 CIC HIGH (1280×480) 原厂 iDrive 界面，直接在屏下客制化词条并打包汉化版 cic_install-*.zip。',
    icon: Tv,
  },
  {
    id: 'carplay',
    label: 'CarPlay U盘配置',
    breadcrumb: 'CarPlay CPLSET U 盘配置生成',
    subtitle: '配置 iDrive / 方向盘按键映射、帧率上限以及开关文件，自动同步打入汉化 ZIP。',
    icon: Sliders,
  },
  {
    id: 'compatibility',
    label: '固件兼容与刷写',
    breadcrumb: 'HmiMain 固件兼容与编码清单',
    subtitle: '查看支持的 HmiMain 固件版本、DM642 DSP 镜像及 CIC 必备编码（REMOTE_HMI / SVS）。',
    icon: Cpu,
  },
];

const ADVANCED_NAV_ITEMS: NavItem[] = [
  {
    id: 'android-auto',
    label: 'Android Auto 画面',
    breadcrumb: 'Android Auto 画面几何模拟',
    subtitle: '仅适用于 Android Auto：模拟 1280×480 宽屏缩放比例并生成 geom.txt、video.txt 与 vlead_ms.txt。',
    icon: Monitor,
  },
  {
    id: 'codec',
    label: '脚本加解密',
    breadcrumb: 'CIC copie_scr.sh 加解密工具',
    subtitle: '仅进阶排障使用：加密明文 ksh 安装脚本或解密 CIC U 盘启动脚本（PRNG 0x001BE3AC）。',
    icon: FileCode2,
  },
];

const ALL_NAV_ITEMS: NavItem[] = [...PRIMARY_NAV_ITEMS, ...ADVANCED_NAV_ITEMS];

export function App() {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('cic-preview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [customI18n, setCustomI18n] = useState<CplCustomI18n>(() => loadCustomI18nDraft());
  const [cplStickConfig, setCplStickConfig] = useState<CplStickConfig>(() => loadCplStickConfig());

  useEffect(() => {
    saveCustomI18nDraft(customI18n);
  }, [customI18n]);

  useEffect(() => {
    saveCplStickConfig(cplStickConfig);
  }, [cplStickConfig]);

  const currentNav = ALL_NAV_ITEMS.find((item) => item.id === activeTab) ?? PRIMARY_NAV_ITEMS[0];
  const isAdvancedActive = ADVANCED_NAV_ITEMS.some((item) => item.id === activeTab);

  const handleSelectTab = (id: WorkbenchTab) => {
    setActiveTab(id);
    setMobileNavOpen(false);
    if (ADVANCED_NAV_ITEMS.some((item) => item.id === id)) {
      setAdvancedOpen(true);
    }
  };

  const handleResetCustomI18n = () => {
    clearCustomI18nDraft();
    setCustomI18n(createDefaultCustomI18n());
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        aria-label="工作台导航"
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 flex flex-col justify-between transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-6 border-b border-gray-200 flex items-center justify-between">
            <span className="text-base font-bold tracking-tight text-gray-900 whitespace-nowrap">
              BMW CIC MMI
            </span>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="关闭导航菜单"
              className="p-1.5 text-gray-500 hover:text-gray-900 rounded-md lg:hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#1C69D4]/10 text-[#1C69D4]'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

            <div className="pt-3 mt-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setAdvancedOpen((prev) => !prev)}
                aria-expanded={advancedOpen || isAdvancedActive}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors cursor-pointer"
              >
                <span>高级工具</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    advancedOpen || isAdvancedActive ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {(advancedOpen || isAdvancedActive) && (
                <div className="mt-1 space-y-1 pl-1">
                  {ADVANCED_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'bg-[#1C69D4]/10 text-[#1C69D4]'
                            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Repository scope note & locked signature */}
        <div className="p-5 border-t border-gray-200 text-xs text-gray-500 space-y-2">
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-gray-100 border border-gray-200 text-gray-800 select-none">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-gray-500">
              <Lock className="w-3 h-3 shrink-0 text-gray-500" />
              固定签名
            </span>
            <span className="font-semibold text-xs tracking-wide">{APP_SIGNATURE}</span>
          </div>
          <div className="font-medium text-gray-700">当前源码版本</div>
          <p className="leading-relaxed">
            CarPlay <span className="font-mono text-gray-700">2026.12.16</span> (#17) · Android Auto{' '}
            <span className="font-mono text-gray-700">1.1.2</span>，均已完成简体中文汉化。
          </p>
          <p className="text-[11px] text-gray-400">
            车机原生源码保留在 <span className="font-mono">aa/</span>、<span className="font-mono">cpl/</span>、<span className="font-mono">com/</span>，网页代码隔离在 <span className="font-mono">web/</span>。
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-gray-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="打开导航菜单"
              className="p-2 -ml-2 text-gray-600 hover:text-gray-900 rounded-md lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-gray-500 whitespace-nowrap hidden sm:inline">BMW CIC MMI</span>
              <span className="text-gray-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-gray-900 truncate">{currentNav.breadcrumb}</span>
            </div>
          </div>

          <div className="shrink-0">
            {activeTab !== 'cic-preview' ? (
              <button
                type="button"
                onClick={() => handleSelectTab('cic-preview')}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1C69D4] rounded-lg hover:bg-[#1658B3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                返回车机预览
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectTab('carplay')}
                className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                生成 U 盘配置
              </button>
            )}
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1320px] w-full mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {currentNav.breadcrumb}
            </h1>
            <p className="mt-1 text-sm text-gray-600">{currentNav.subtitle}</p>
          </div>

          {activeTab === 'cic-preview' && (
            <CicMenuPreview
              customI18n={customI18n}
              onChangeCustomI18n={setCustomI18n}
              onResetCustom={handleResetCustomI18n}
              cplStickConfig={cplStickConfig}
              onOpenCarPlayStick={() => handleSelectTab('carplay')}
            />
          )}
          {activeTab === 'compatibility' && <CompatibilityView />}
          {activeTab === 'android-auto' && <AaGeometryView />}
          {activeTab === 'carplay' && (
            <CarPlayStickView
              config={cplStickConfig}
              onChangeConfig={setCplStickConfig}
              onOpenZipPacker={() => handleSelectTab('cic-preview')}
            />
          )}
          {activeTab === 'codec' && <ScriptCodecView />}
        </main>
      </div>
    </div>
  );
}

export default App;
