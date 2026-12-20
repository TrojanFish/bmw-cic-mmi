import { useState } from 'react';
import {
  Cpu,
  FileCode2,
  Menu,
  Monitor,
  Sliders,
  X,
} from 'lucide-react';
import { CompatibilityView } from './components/CompatibilityView';
import { AaGeometryView } from './components/AaGeometryView';
import { CarPlayStickView } from './components/CarPlayStickView';
import { ScriptCodecView } from './components/ScriptCodecView';

type WorkbenchTab = 'compatibility' | 'android-auto' | 'carplay' | 'codec';

interface NavItem {
  id: WorkbenchTab;
  label: string;
  breadcrumb: string;
  subtitle: string;
  icon: typeof Cpu;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'compatibility',
    label: 'Compatibility',
    breadcrumb: 'Compatibility & Coding',
    subtitle: 'Supported HmiMain firmware builds, DM642 DSP images, and CIC coding requirements.',
    icon: Cpu,
  },
  {
    id: 'android-auto',
    label: 'Android Auto',
    breadcrumb: 'Android Auto Display',
    subtitle: 'Simulate 1280×480 CIC HIGH scaling and generate geom.txt, video.txt, and vlead_ms.txt.',
    icon: Monitor,
  },
  {
    id: 'carplay',
    label: 'CarPlay Stick',
    breadcrumb: 'CarPlay CPLSET Builder',
    subtitle: 'Configure iDrive & steering-wheel button mappings, frame rate cap, and USB switches.',
    icon: Sliders,
  },
  {
    id: 'codec',
    label: 'Script Codec',
    breadcrumb: 'CIC copie_scr.sh Codec',
    subtitle: 'Encode plaintext ksh installer scripts or decode CIC USB boot scripts (PRNG 0x001BE3AC).',
    icon: FileCode2,
  },
];

export function App() {
  const [activeTab, setActiveTab] = useState<WorkbenchTab>('compatibility');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  const handleSelectTab = (id: WorkbenchTab) => {
    setActiveTab(id);
    setMobileNavOpen(false);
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
        aria-label="Workbench navigation"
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
              aria-label="Close navigation menu"
              className="p-1.5 text-gray-500 hover:text-gray-900 rounded-md lg:hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1">
            {NAV_ITEMS.map((item) => {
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
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Repository scope note */}
        <div className="p-5 border-t border-gray-200 text-xs text-gray-500 space-y-1.5">
          <div className="font-medium text-gray-700">Repository Scope</div>
          <p className="leading-relaxed">
            Web workbench for <span className="font-mono text-gray-700">bmw-cic-mmi</span> configuration, display geometry, and script encoding.
          </p>
          <p className="text-[11px] text-gray-400">
            QNX 6.3.2 SH4 &amp; TI C6000 7.4.24 native builds remain in <span className="font-mono">aa/</span>, <span className="font-mono">cpl/</span>, and <span className="font-mono">com/</span>.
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
              aria-label="Open navigation menu"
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
            {activeTab !== 'codec' ? (
              <button
                type="button"
                onClick={() => handleSelectTab('codec')}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1C69D4] rounded-lg hover:bg-[#1658B3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Script Codec
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSelectTab('compatibility')}
                className="px-4 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Firmware Matrix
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

          {activeTab === 'compatibility' && <CompatibilityView />}
          {activeTab === 'android-auto' && <AaGeometryView />}
          {activeTab === 'carplay' && <CarPlayStickView />}
          {activeTab === 'codec' && <ScriptCodecView />}
        </main>
      </div>
    </div>
  );
}

export default App;
