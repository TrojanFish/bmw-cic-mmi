import { Suspense, lazy, useEffect, useState } from 'react';
import {
  ChevronDown,
  Cpu,
  FileCode2,
  Languages,
  Lock,
  Menu,
  Monitor,
  Sliders,
  Tv,
  X,
} from 'lucide-react';
import { CicMenuPreview } from './components/CicMenuPreview';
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
import { UiLangProvider, useUiLang } from './lib/uiLang';

const CompatibilityView = lazy(() =>
  import('./components/CompatibilityView').then((m) => ({ default: m.CompatibilityView })),
);
const AaGeometryView = lazy(() =>
  import('./components/AaGeometryView').then((m) => ({ default: m.AaGeometryView })),
);
const CarPlayStickView = lazy(() =>
  import('./components/CarPlayStickView').then((m) => ({ default: m.CarPlayStickView })),
);
const ScriptCodecView = lazy(() =>
  import('./components/ScriptCodecView').then((m) => ({ default: m.ScriptCodecView })),
);

type WorkbenchTab = 'cic-preview' | 'compatibility' | 'android-auto' | 'carplay' | 'codec';

interface NavItem {
  id: WorkbenchTab;
  labelZh: string;
  labelEn: string;
  breadcrumbZh: string;
  breadcrumbEn: string;
  subtitleZh: string;
  subtitleEn: string;
  icon: typeof Cpu;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  {
    id: 'cic-preview',
    labelZh: '车机预览与汉化',
    labelEn: 'Preview & Patcher',
    breadcrumbZh: 'BMW CIC 车机预览与汉化打包',
    breadcrumbEn: 'BMW CIC Preview & ZIP Patcher',
    subtitleZh: '模拟宝马 CIC HIGH (1280×480) 原厂 iDrive 界面，直接在屏下客制化词条并打包汉化版 cic_install-*.zip。',
    subtitleEn: 'Simulate the BMW CIC HIGH (1280×480) iDrive menu, customize strings live, and build patched cic_install-*.zip packages.',
    icon: Tv,
  },
  {
    id: 'carplay',
    labelZh: 'CarPlay U盘配置',
    labelEn: 'CarPlay USB Config',
    breadcrumbZh: 'CarPlay CPLSET U 盘配置生成',
    breadcrumbEn: 'CarPlay CPLSET USB Configuration',
    subtitleZh: '配置 iDrive / 方向盘按键映射、帧率上限以及开关文件，支持单独导出 CPLSET.zip 或同步打入汉化 ZIP。',
    subtitleEn: 'Configure iDrive and steering-wheel bindings, max FPS, and switches. Export CPLSET.zip or bundle into the patched ZIP.',
    icon: Sliders,
  },
  {
    id: 'compatibility',
    labelZh: '固件兼容与刷写',
    labelEn: 'Compatibility & Coding',
    breadcrumbZh: 'HmiMain 固件兼容与编码清单',
    breadcrumbEn: 'HmiMain Compatibility & Coding',
    subtitleZh: '查看支持的 HmiMain 固件版本、DM642 DSP 镜像及 CIC 必备编码（REMOTE_HMI / SVS）。',
    subtitleEn: 'Browse supported HmiMain builds, DM642 DSP images, and required CIC coding (REMOTE_HMI / SVS).',
    icon: Cpu,
  },
];

const ADVANCED_NAV_ITEMS: NavItem[] = [
  {
    id: 'android-auto',
    labelZh: 'Android Auto 画面',
    labelEn: 'AA Display Geometry',
    breadcrumbZh: 'Android Auto 画面几何模拟',
    breadcrumbEn: 'Android Auto Display Geometry',
    subtitleZh: '仅适用于 Android Auto：模拟 1280×480 宽屏缩放比例并生成 geom.txt、video.txt 与 vlead_ms.txt。',
    subtitleEn: 'Android Auto only: simulate 1280×480 scaling and generate geom.txt, video.txt, and vlead_ms.txt.',
    icon: Monitor,
  },
  {
    id: 'codec',
    labelZh: '脚本加解密',
    labelEn: 'Script Codec',
    breadcrumbZh: 'CIC copie_scr.sh 加解密工具',
    breadcrumbEn: 'CIC copie_scr.sh Codec',
    subtitleZh: '仅进阶排障使用：加密明文 ksh 安装脚本或解密 CIC U 盘启动脚本（PRNG 0x001BE3AC）。',
    subtitleEn: 'Advanced troubleshooting: encode plaintext ksh scripts or decode CIC USB boot scripts (PRNG 0x001BE3AC).',
    icon: FileCode2,
  },
];

const ALL_NAV_ITEMS: NavItem[] = [...PRIMARY_NAV_ITEMS, ...ADVANCED_NAV_ITEMS];

function WorkbenchShell() {
  const { lang, toggleLang, t } = useUiLang();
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
        aria-label={t('工作台导航', 'Workbench navigation')}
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
              aria-label={t('关闭导航菜单', 'Close navigation menu')}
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
                  <span className="truncate">{lang === 'en' ? item.labelEn : item.labelZh}</span>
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
                <span>{t('高级工具', 'Advanced Tools')}</span>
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
                        <span className="truncate">
                          {lang === 'en' ? item.labelEn : item.labelZh}
                        </span>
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
              {t('固定签名', 'Signature')}
            </span>
            <span className="font-semibold text-xs tracking-wide">{APP_SIGNATURE}</span>
          </div>
          <div className="font-medium text-gray-700">{t('当前源码版本', 'Source Versions')}</div>
          <p className="leading-relaxed">
            CarPlay <span className="font-mono text-gray-700">2026.12.16</span> (#17) · Android Auto{' '}
            <span className="font-mono text-gray-700">1.1.2</span>
            {t('，均已完成简体中文汉化。', ', localized for Chinese CIC.')}
          </p>
          <p className="text-[11px] text-gray-400">
            {t('车机原生源码保留在 ', 'Native sources stay in ')}
            <span className="font-mono">aa/</span>、<span className="font-mono">cpl/</span>、
            <span className="font-mono">com/</span>
            {t('，网页代码隔离在 ', '; web app in ')}
            <span className="font-mono">web/</span>.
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
              aria-label={t('打开导航菜单', 'Open navigation menu')}
              className="p-2 -ml-2 text-gray-600 hover:text-gray-900 rounded-md lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-gray-500 whitespace-nowrap hidden sm:inline">BMW CIC MMI</span>
              <span className="text-gray-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-gray-900 truncate">
                {lang === 'en' ? currentNav.breadcrumbEn : currentNav.breadcrumbZh}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t('切换为英文界面', 'Switch to Chinese UI')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{lang === 'zh' ? 'EN' : '中文'}</span>
            </button>

            {activeTab !== 'cic-preview' ? (
              <button
                type="button"
                onClick={() => handleSelectTab('cic-preview')}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1C69D4] rounded-lg hover:bg-[#1658B3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('返回车机预览', 'Back to Preview')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectTab('carplay')}
                className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t('生成 U 盘配置', 'USB Config')}
              </button>
            )}
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1320px] w-full mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {lang === 'en' ? currentNav.breadcrumbEn : currentNav.breadcrumbZh}
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              {lang === 'en' ? currentNav.subtitleEn : currentNav.subtitleZh}
            </p>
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

          {activeTab !== 'cic-preview' && (
            <Suspense
              fallback={
                <div className="bg-white border border-gray-200 rounded-lg p-12 text-center text-sm text-gray-500">
                  {t('正在加载模块...', 'Loading module...')}
                </div>
              }
            >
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
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
}

export function App() {
  return (
    <UiLangProvider>
      <WorkbenchShell />
    </UiLangProvider>
  );
}

export default App;
