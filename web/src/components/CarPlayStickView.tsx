import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, RotateCcw } from 'lucide-react';
import {
  CPL_BUTTON_FIELDS,
  DEFAULT_CPL_CONFIG,
  SINGLE_BUTTON_ACTIONS,
  SKIP_BUTTON_ACTIONS,
  generateCplStickFiles,
  validateCplConfig,
  type CplButtonMapping,
  type CplStickConfig,
  type SingleButtonAction,
  type SkipButtonAction,
} from '../lib/cplConfig';
import { downloadTextFile } from '../utils/download';

export function CarPlayStickView() {
  const [config, setConfig] = useState<CplStickConfig>(DEFAULT_CPL_CONFIG);
  const [selectedFilePath, setSelectedFilePath] = useState<string>('CPLSET/buttons.txt');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const stickFiles = useMemo(() => generateCplStickFiles(config), [config]);
  const warnings = useMemo(() => validateCplConfig(config), [config]);

  const activeFile =
    stickFiles.find((f) => f.path === selectedFilePath) ?? stickFiles[0];

  const updateButton = <K extends keyof CplButtonMapping>(
    key: K,
    value: CplButtonMapping[K]
  ) => {
    setConfig((prev) => ({
      ...prev,
      buttons: {
        ...prev.buttons,
        [key]: value,
      },
    }));
  };

  const handleCopy = async (path: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedPath(path);
      setTimeout(() => setCopiedPath(null), 1600);
    } catch {
      // Clipboard may be restricted
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_CPL_CONFIG);
    setSelectedFilePath('CPLSET/buttons.txt');
  };

  const idriveFields = CPL_BUTTON_FIELDS.filter((f) => f.group === 'idrive');
  const steeringFields = CPL_BUTTON_FIELDS.filter((f) => f.group === 'steering');

  return (
    <div className="space-y-6">
      {warnings.length > 0 && (
        <div
          data-testid="cpl-warnings"
          className="bg-amber-50/80 border border-amber-200 rounded-lg p-4 space-y-1.5"
        >
          {warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Settings & Button Remapper */}
        <div className="lg:col-span-7 space-y-6">
          {/* Core CPLSET Options */}
          <section className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-gray-200">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Core <span className="font-mono">CPLSET/</span> Stick Settings
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Controls receiver identity, DM642 frame rate cap, cabin layout, and feature switches.
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Defaults
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="cpl-name" className="block text-xs font-medium text-gray-700 mb-1">
                  Receiver Name (<span className="font-mono">name.txt</span>)
                </label>
                <input
                  id="cpl-name"
                  type="text"
                  maxLength={32}
                  value={config.name}
                  onChange={(e) => setConfig((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                />
              </div>

              <div>
                <label htmlFor="cpl-maxfps" className="block text-xs font-medium text-gray-700 mb-1">
                  Max FPS (<span className="font-mono">maxfps.txt</span>)
                </label>
                <input
                  id="cpl-maxfps"
                  type="number"
                  min={15}
                  max={30}
                  value={config.maxFps}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      maxFps: Number.parseInt(e.target.value, 10) || 25,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-gray-700 mb-1">
                  Driver Side (<span className="font-mono">drive.txt</span>)
                </span>
                <div className="inline-flex w-full p-1 bg-gray-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, driveSide: 0 }))}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      config.driveSide === 0
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    LHD (0)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, driveSide: 1 }))}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      config.driveSide === 1
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    RHD (1)
                  </button>
                </div>
              </div>
            </div>

            {/* Feature switches */}
            <div className="mt-5 pt-5 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    key: 'autostart',
                    title: 'Auto-start CarPlay',
                    fileOn: 'autostart.on',
                    fileOff: 'autostart.off',
                    desc: 'Jump straight into CarPlay as soon as iPhone connects.',
                  },
                  {
                    key: 'mirror',
                    title: 'AirPlay Screen Mirroring',
                    fileOn: 'mirror.on',
                    fileOff: 'mirror.off',
                    desc: 'Allow AirPlay mirroring alongside CarPlay.',
                  },
                  {
                    key: 'logs',
                    title: 'Diagnostic Logging',
                    fileOn: 'logs.on',
                    fileOff: 'logs.off',
                    desc: 'Record plugin.log for troubleshooting and copy to stick.',
                  },
                  {
                    key: 'nosvs',
                    title: 'Voice Fix (nosvs.on)',
                    fileOn: 'nosvs.on',
                    fileOff: 'omitted',
                    desc: 'Enable if Siri or call audio fails with "voice connection refused".',
                  },
                ] as const
              ).map((sw) => {
                const checked = config[sw.key];
                return (
                  <label
                    key={sw.key}
                    className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50/70 transition-colors cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, [sw.key]: e.target.checked }))
                      }
                      className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#1C69D4] focus:ring-[#1C69D4]"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-gray-900">
                        {sw.title}{' '}
                        <span className="font-mono font-normal text-gray-500">
                          · {checked ? sw.fileOn : sw.fileOff}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-gray-500">{sw.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Button Remapper */}
          <section className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">
                Button Remapping (<span className="font-mono">CPLSET/buttons.txt</span>)
              </h2>
              <p className="mt-0.5 text-xs text-gray-500">
                Active while CarPlay is on screen (and not under PDC/camera). Steering skip keys belong to CarPlay only while CarPlay audio is active.
              </p>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-gray-700 pb-2 border-b border-gray-100">
                  iDrive Controller Hardkeys
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {idriveFields.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`btn-${field.key}`}
                        className="block text-xs font-medium text-gray-800 mb-1"
                      >
                        {field.label}{' '}
                        <span className="font-mono text-gray-400">({field.key})</span>
                      </label>
                      <select
                        id={`btn-${field.key}`}
                        value={String(config.buttons[field.key])}
                        onChange={(e) =>
                          updateButton(field.key, e.target.value as SingleButtonAction)
                        }
                        className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                      >
                        {SINGLE_BUTTON_ACTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label} — {opt.description}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-gray-700 pb-2 border-b border-gray-100">
                  Steering Wheel (MFL) &amp; Center Stack
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {steeringFields.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`btn-${field.key}`}
                        className="block text-xs font-medium text-gray-800 mb-1"
                      >
                        {field.label}{' '}
                        <span className="font-mono text-gray-400">({field.key})</span>
                      </label>
                      {field.kind === 'invert' ? (
                        <select
                          id={`btn-${field.key}`}
                          value={String(config.buttons.mfl_wheel_inverted)}
                          onChange={(e) =>
                            updateButton(
                              'mfl_wheel_inverted',
                              (e.target.value === '1' ? 1 : 0) as 0 | 1
                            )
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                        >
                          <option value="0">0 — down = next / up = prev (default)</option>
                          <option value="1">1 — up = next / down = prev (inverted)</option>
                        </select>
                      ) : field.kind === 'skip' ? (
                        <select
                          id={`btn-${field.key}`}
                          value={String(config.buttons[field.key])}
                          onChange={(e) =>
                            updateButton(
                              field.key as 'mfl_skip' | 'panel_skip' | 'mfl_wheel',
                              e.target.value as SkipButtonAction
                            )
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                        >
                          {SKIP_BUTTON_ACTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label} — {opt.description}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <select
                          id={`btn-${field.key}`}
                          value={String(config.buttons[field.key])}
                          onChange={(e) =>
                            updateButton(
                              field.key as 'mfl_voice' | 'mfl_tel' | 'mfl_wheel_press',
                              e.target.value as SingleButtonAction
                            )
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                        >
                          {SINGLE_BUTTON_ACTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label} — {opt.description}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Generated CPLSET Tree & File Preview */}
        <section className="lg:col-span-5 bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-sm font-semibold text-gray-900">
              Generated <span className="font-mono">CPLSET/</span> Stick Files
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Select any file below to inspect, copy, or download for your FAT32 CarPlay USB stick.
            </p>
          </div>

          {/* File list */}
          <div className="divide-y divide-gray-100 border-b border-gray-200" data-testid="cpl-file-list">
            {stickFiles.map((file) => {
              const isActive = activeFile?.path === file.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedFilePath(file.path)}
                  className={`w-full text-left px-6 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1C69D4]/8 text-[#1C69D4]'
                      : 'hover:bg-gray-50 text-gray-800'
                  }`}
                >
                  <span className="text-xs font-mono font-medium truncate">{file.path}</span>
                  <span className="text-[11px] font-mono tabular-nums text-gray-400 shrink-0">
                    {file.content.length === 0 ? 'flag file (0 B)' : `${file.content.length} B`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active file inspector */}
          {activeFile && (
            <div className="p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div>
                  <div className="text-xs font-mono font-semibold text-gray-900">
                    {activeFile.path}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{activeFile.purpose}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(activeFile.path, activeFile.content)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 cursor-pointer"
                  >
                    {copiedPath === activeFile.path ? (
                      <Check className="w-3.5 h-3.5 text-green-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedPath === activeFile.path ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        activeFile.path.split('/').pop() || 'config.txt',
                        activeFile.content
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#1C69D4] rounded-md hover:bg-[#1658B3] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                </div>
              </div>

              <pre
                data-testid="cpl-file-preview"
                className="mt-3 p-4 rounded-lg bg-gray-900 text-gray-100 text-xs font-mono overflow-x-auto max-h-[380px] leading-relaxed"
              >
                {activeFile.content.length > 0
                  ? activeFile.content
                  : '# (Empty flag file — presence on USB stick enables this switch)'}
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
