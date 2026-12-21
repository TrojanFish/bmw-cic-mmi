import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, PackageOpen, RotateCcw } from 'lucide-react';
import {
  CPL_BUTTON_FIELDS,
  CPL_BUTTON_PRESETS,
  DEFAULT_CPL_CONFIG,
  SINGLE_BUTTON_ACTIONS,
  SKIP_BUTTON_ACTIONS,
  buildStandaloneCplSetZip,
  generateCplStickFiles,
  validateCplConfig,
  type CplButtonMapping,
  type CplStickConfig,
  type SingleButtonAction,
  type SkipButtonAction,
} from '../lib/cplConfig';
import { useUiLang } from '../lib/uiLang';
import { downloadBinaryFile, downloadTextFile } from '../utils/download';

interface CarPlayStickViewProps {
  config: CplStickConfig;
  onChangeConfig: (next: CplStickConfig) => void;
  onOpenZipPacker?: () => void;
}

const BUTTON_LABEL_ZH: Record<keyof CplButtonMapping, string> = {
  menu: 'MENU 键',
  option: 'OPTION 键',
  media: 'CD / MEDIA 键',
  radio: 'RADIO 键',
  tel: 'TEL 电话键',
  nav: 'NAV 导航键',
  mfl_voice: '方向盘语音键',
  mfl_tel: '方向盘电话键',
  mfl_skip: '方向盘切歌键',
  panel_skip: '中控切歌键',
  mfl_wheel: '方向盘滚轮上下',
  mfl_wheel_press: '方向盘滚轮按压',
  mfl_wheel_inverted: '滚轮方向反转',
};

function buttonsEqual(a: CplButtonMapping, b: CplButtonMapping): boolean {
  return (Object.keys(a) as Array<keyof CplButtonMapping>).every((k) => a[k] === b[k]);
}

export function CarPlayStickView({
  config,
  onChangeConfig,
  onOpenZipPacker,
}: CarPlayStickViewProps) {
  const { lang, t } = useUiLang();
  const [selectedFilePath, setSelectedFilePath] = useState<string>('CPLSET/buttons.txt');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [exportingZip, setExportingZip] = useState(false);

  const stickFiles = useMemo(() => generateCplStickFiles(config), [config]);
  const warnings = useMemo(() => validateCplConfig(config, lang), [config, lang]);

  const activeFile =
    stickFiles.find((f) => f.path === selectedFilePath) ?? stickFiles[0];

  const updateButton = <K extends keyof CplButtonMapping>(
    key: K,
    value: CplButtonMapping[K],
  ) => {
    onChangeConfig({
      ...config,
      buttons: {
        ...config.buttons,
        [key]: value,
      },
    });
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
    onChangeConfig(DEFAULT_CPL_CONFIG);
    setSelectedFilePath('CPLSET/buttons.txt');
  };

  const handleDownloadCplSetZip = async () => {
    setExportingZip(true);
    try {
      const bytes = await buildStandaloneCplSetZip(config);
      downloadBinaryFile('CPLSET.zip', bytes);
    } finally {
      setExportingZip(false);
    }
  };

  const idriveFields = CPL_BUTTON_FIELDS.filter((f) => f.group === 'idrive');
  const steeringFields = CPL_BUTTON_FIELDS.filter((f) => f.group === 'steering');

  return (
    <div className="space-y-6">
      {/* Auto-sync banner */}
      <div className="rounded-xl border border-[#1C69D4]/25 bg-[#1C69D4]/5 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-800">
        <div className="flex items-center gap-2 min-w-0">
          <PackageOpen className="w-4 h-4 text-[#1C69D4] shrink-0" />
          <span>
            {t(
              '此处修改的 CPLSET/ 配置已自动保存，打包汉化 ZIP 时会同步写入；也可直接单独导出 CPLSET.zip。',
              'Changes to CPLSET/ auto-save and bundle into the patched ZIP; you can also export a standalone CPLSET.zip below.',
            )}
          </span>
        </div>
        {onOpenZipPacker && (
          <button
            type="button"
            onClick={onOpenZipPacker}
            className="px-3 py-1.5 rounded-md bg-[#1C69D4] text-white hover:bg-[#1658B3] whitespace-nowrap cursor-pointer"
          >
            {t('前往打包汉化 ZIP', 'Go to ZIP Packer')}
          </button>
        )}
      </div>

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
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-gray-200">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  {t('核心 ', 'Core ')}
                  <span className="font-mono">CPLSET/</span>
                  {t(' U 盘参数', ' USB Stick Settings')}
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {t(
                    '控制车机接收端名称、DM642 帧率上限、驾驶位方向及功能开关。',
                    'Configure receiver name, DM642 frame-rate cap, drive side, and switch flags.',
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('恢复默认', 'Reset')}
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="cpl-name" className="block text-xs font-medium text-gray-700 mb-1">
                  {t('接收端名称', 'Receiver Name')} (<span className="font-mono">name.txt</span>)
                </label>
                <input
                  id="cpl-name"
                  type="text"
                  maxLength={32}
                  value={config.name}
                  onChange={(e) => onChangeConfig({ ...config, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                />
              </div>

              <div>
                <label htmlFor="cpl-maxfps" className="block text-xs font-medium text-gray-700 mb-1">
                  {t('帧率上限', 'Max FPS')} (<span className="font-mono">maxfps.txt</span>)
                </label>
                <input
                  id="cpl-maxfps"
                  type="number"
                  min={15}
                  max={30}
                  value={config.maxFps}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      maxFps: Number.parseInt(e.target.value, 10) || 25,
                    })
                  }
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-gray-700 mb-1">
                  {t('驾驶位方向', 'Drive Side')} (<span className="font-mono">drive.txt</span>)
                </span>
                <div className="inline-flex w-full p-1 bg-gray-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, driveSide: 0 })}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      config.driveSide === 0
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {t('左舵 (0)', 'LHD (0)')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, driveSide: 1 })}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      config.driveSide === 1
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    {t('右舵 (1)', 'RHD (1)')}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-5 border-t border-gray-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  {
                    key: 'autostart',
                    title: t('自动启动 CarPlay', 'Auto-start CarPlay'),
                    fileOn: 'autostart.on',
                    fileOff: 'autostart.off',
                    desc: t(
                      '检测到 iPhone 连接后自动进入 CarPlay 画面。',
                      'Automatically enter CarPlay when an iPhone connects.',
                    ),
                  },
                  {
                    key: 'mirror',
                    title: t('AirPlay 屏幕镜像', 'AirPlay Mirroring'),
                    fileOn: 'mirror.on',
                    fileOff: 'mirror.off',
                    desc: t(
                      '在 CarPlay 之外同时允许 AirPlay 镜像投屏。',
                      'Enable AirPlay screen mirroring alongside CarPlay.',
                    ),
                  },
                  {
                    key: 'logs',
                    title: t('诊断日志记录', 'Diagnostic Logs'),
                    fileOn: 'logs.on',
                    fileOff: 'logs.off',
                    desc: t(
                      '记录 plugin.log 以便排障并支持复制到 U 盘。',
                      'Record plugin.log for troubleshooting and USB export.',
                    ),
                  },
                  {
                    key: 'nosvs',
                    title: t('语音兼容修复 (nosvs.on)', 'No-SVS Override (nosvs.on)'),
                    fileOn: 'nosvs.on',
                    fileOff: t('不生成', 'Omitted'),
                    desc: t(
                      'Siri 或通话报“语音连接被拒绝”时勾选启用。',
                      'Enable if Siri or calls report voice connection refused.',
                    ),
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
                        onChangeConfig({ ...config, [sw.key]: e.target.checked })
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

          <section className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 space-y-3">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  {t('按键映射', 'Button Mappings')} (<span className="font-mono">CPLSET/buttons.txt</span>)
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  {t(
                    '在 CarPlay 界面且非倒车影像状态下生效；方向盘切歌键仅在 CarPlay 音源激活时接管。',
                    'Active when CarPlay is visible and reverse camera is off; skip keys apply while CarPlay is the audio source.',
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-gray-500 mr-1">
                  {t('快捷方案：', 'Presets:')}
                </span>
                {CPL_BUTTON_PRESETS.map((preset) => {
                  const isActive = buttonsEqual(config.buttons, preset.buttons);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={lang === 'en' ? preset.descEn : preset.descZh}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          buttons: { ...preset.buttons },
                        })
                      }
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#1C69D4] text-white border-[#1C69D4]'
                          : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {lang === 'en' ? preset.nameEn : preset.nameZh}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h3 className="text-xs font-semibold text-gray-700 pb-2 border-b border-gray-100">
                  {t('iDrive 面板实体按键', 'iDrive Panel Hardkeys')}
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {idriveFields.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`btn-${field.key}`}
                        className="block text-xs font-medium text-gray-800 mb-1"
                      >
                        {lang === 'en' ? field.label : BUTTON_LABEL_ZH[field.key]}{' '}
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
                            {opt.label} — {lang === 'en' ? opt.description : opt.descriptionZh}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-gray-700 pb-2 border-b border-gray-100">
                  {t('方向盘多功能按键 (MFL) 与中控按键', 'Steering Wheel (MFL) & Console Keys')}
                </h3>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {steeringFields.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`btn-${field.key}`}
                        className="block text-xs font-medium text-gray-800 mb-1"
                      >
                        {lang === 'en' ? field.label : BUTTON_LABEL_ZH[field.key]}{' '}
                        <span className="font-mono text-gray-400">({field.key})</span>
                      </label>
                      {field.kind === 'invert' ? (
                        <select
                          id={`btn-${field.key}`}
                          value={String(config.buttons.mfl_wheel_inverted)}
                          onChange={(e) =>
                            updateButton(
                              'mfl_wheel_inverted',
                              (e.target.value === '1' ? 1 : 0) as 0 | 1,
                            )
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                        >
                          <option value="0">
                            {t('0 — 向下=下一曲 / 向上=上一曲（默认）', '0 — down=next / up=prev (default)')}
                          </option>
                          <option value="1">
                            {t('1 — 向上=下一曲 / 向下=上一曲（反转）', '1 — up=next / down=prev (inverted)')}
                          </option>
                        </select>
                      ) : field.kind === 'skip' ? (
                        <select
                          id={`btn-${field.key}`}
                          value={String(config.buttons[field.key])}
                          onChange={(e) =>
                            updateButton(
                              field.key as 'mfl_skip' | 'panel_skip' | 'mfl_wheel',
                              e.target.value as SkipButtonAction,
                            )
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                        >
                          {SKIP_BUTTON_ACTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label} — {lang === 'en' ? opt.description : opt.descriptionZh}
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
                              e.target.value as SingleButtonAction,
                            )
                          }
                          className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                        >
                          {SINGLE_BUTTON_ACTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label} — {lang === 'en' ? opt.description : opt.descriptionZh}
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

        <section className="lg:col-span-5 bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-gray-900">
                {t('生成的 ', 'Generated ')}
                <span className="font-mono">CPLSET/</span>
                {t(' 文件清单', ' Files')}
              </h2>
              <p className="mt-0.5 text-xs text-gray-500">
                {t(
                  '点击任意文件预览或单独下载，也可一键导出完整 CPLSET.zip。',
                  'Click any file to preview or download, or export a standalone CPLSET.zip.',
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={exportingZip}
              onClick={() => void handleDownloadCplSetZip()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1C69D4] rounded-md hover:bg-[#1658B3] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {exportingZip
                ? t('正在打包...', 'Packing...')
                : t('下载 CPLSET.zip', 'Download CPLSET.zip')}
            </button>
          </div>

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
                    {file.content.length === 0
                      ? t('开关文件 (0 B)', 'flag (0 B)')
                      : `${file.content.length} B`}
                  </span>
                </button>
              );
            })}
          </div>

          {activeFile && (
            <div className="p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div>
                  <div className="text-xs font-mono font-semibold text-gray-900">
                    {activeFile.path}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {lang === 'en' ? activeFile.purpose : activeFile.purposeZh}
                  </p>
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
                    {copiedPath === activeFile.path ? t('已复制', 'Copied') : t('复制', 'Copy')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        activeFile.path.split('/').pop() || 'config.txt',
                        activeFile.content,
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#1C69D4] rounded-md hover:bg-[#1658B3] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {t('下载', 'Download')}
                  </button>
                </div>
              </div>

              <pre
                data-testid="cpl-file-preview"
                className="mt-3 p-4 rounded-lg bg-gray-900 text-gray-100 text-xs font-mono overflow-x-auto max-h-[380px] leading-relaxed"
              >
                {activeFile.content.length > 0
                  ? activeFile.content
                  : t(
                      '# （空开关文件 — 放在 U 盘 CPLSET/ 目录下即生效）',
                      '# (Empty switch file — presence in CPLSET/ enables it)',
                    )}
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
