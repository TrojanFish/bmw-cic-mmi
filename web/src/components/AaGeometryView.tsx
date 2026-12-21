import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Download, RotateCcw } from 'lucide-react';
import {
  AA_PRESETS,
  AA_STREAM_HEIGHT,
  AA_STREAM_WIDTH,
  CIC_SCREEN_HEIGHT,
  CIC_SCREEN_WIDTH,
  DEFAULT_AA_CONFIG,
  analyzeAaConfig,
  buildAaTelnetCommand,
  generateAaStickFiles,
  type AaConfig,
} from '../lib/aaGeometry';
import { useUiLang } from '../lib/uiLang';
import { downloadTextFile } from '../utils/download';

export function AaGeometryView() {
  const { t } = useUiLang();
  const [config, setConfig] = useState<AaConfig>(DEFAULT_AA_CONFIG);
  const [activePresetId, setActivePresetId] = useState<string>('normal');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const metrics = useMemo(() => analyzeAaConfig(config), [config]);
  const files = useMemo(() => generateAaStickFiles(config), [config]);
  const telnetCommand = useMemo(() => buildAaTelnetCommand(config), [config]);

  const applyPreset = (presetId: string) => {
    const preset = AA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    setConfig((prev) => ({ ...prev, ...preset.config }));
  };

  const updateNum = (field: keyof AaConfig, raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    setActivePresetId('custom');
    setConfig((prev) => ({
      ...prev,
      [field]: Number.isNaN(parsed) ? 0 : parsed,
    }));
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard may be restricted
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_AA_CONFIG);
    setActivePresetId('normal');
  };

  const destLeftPct = Math.max(0, Math.min(100, (config.dx / CIC_SCREEN_WIDTH) * 100));
  const destTopPct = Math.max(0, Math.min(100, (config.dy / CIC_SCREEN_HEIGHT) * 100));
  const destWidthPct = Math.max(0, Math.min(100 - destLeftPct, (config.dw / CIC_SCREEN_WIDTH) * 100));
  const destHeightPct = Math.max(0, Math.min(100 - destTopPct, (config.dh / CIC_SCREEN_HEIGHT) * 100));

  const aaLeftPct = Math.max(0, Math.min(100, (metrics.activeAaX / AA_STREAM_WIDTH) * 100));
  const aaTopPct = Math.max(0, Math.min(100, (metrics.activeAaY / AA_STREAM_HEIGHT) * 100));
  const aaWidthPct = Math.max(0, Math.min(100 - aaLeftPct, (metrics.activeAaWidth / AA_STREAM_WIDTH) * 100));
  const aaHeightPct = Math.max(0, Math.min(100 - aaTopPct, (metrics.activeAaHeight / AA_STREAM_HEIGHT) * 100));

  const cropLeftPct = Math.max(0, Math.min(100, (config.sx / AA_STREAM_WIDTH) * 100));
  const cropTopPct = Math.max(0, Math.min(100, (config.sy / AA_STREAM_HEIGHT) * 100));
  const cropWidthPct = Math.max(0, Math.min(100 - cropLeftPct, (config.sw / AA_STREAM_WIDTH) * 100));
  const cropHeightPct = Math.max(0, Math.min(100 - cropTopPct, (config.sh / AA_STREAM_HEIGHT) * 100));

  const circleScaleX = Math.max(0.5, Math.min(2.0, metrics.aspectDistortion));

  return (
    <div className="space-y-6">
      {/* Preset selector bar */}
      <section aria-label={t('画面几何预设', 'Display Geometry Presets')} className="bg-white border border-gray-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              {t('显示与缩放预设', 'Display & Scaling Presets')}
            </h2>
            <p className="mt-0.5 text-sm text-gray-600">
              {t(
                '选择 AAPlugin 内置画面模式，或使用适合 E60 LCI 的 8:3 等比全屏方案。',
                'Pick a built-in AAPlugin mode or the proportional 8:3 full-screen profile for E60 LCI.',
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {t('恢复默认', 'Reset')}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {AA_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#1C69D4] bg-[#1C69D4]/5'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="text-xs font-semibold text-gray-900">{preset.label}</div>
                <p className="mt-1 text-xs text-gray-600 leading-relaxed">{preset.summary}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live 1280x480 CIC HIGH + 800x480 Stream Visualizer */}
      <section aria-labelledby="screen-sim-heading" className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-5">
          <div>
            <h2 id="screen-sim-heading" className="text-base font-semibold text-gray-900">
              BMW CIC HIGH 1280×480 实时画面模拟
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              8:3 原生宽屏视口 · 有效 AA 区域{' '}
              <span className="font-mono tabular-nums text-gray-800">
                {metrics.activeAaWidth}×{metrics.activeAaHeight}
              </span>{' '}
              · 缩放倍率{' '}
              <span className="font-mono tabular-nums text-gray-800">
                {metrics.scaleX.toFixed(2)}× 横 / {metrics.scaleY.toFixed(2)}× 纵
              </span>
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-gray-700">
            比例畸变系数：{' '}
            <span
              data-testid="aa-distortion-value"
              className={metrics.isProportional ? 'font-semibold text-green-700' : 'font-semibold text-amber-700'}
            >
              {metrics.aspectDistortion.toFixed(2)}×（{metrics.isProportional ? '等比例' : '已拉伸'}）
            </span>
          </div>
        </div>

        <div className="bg-[#0F172A] rounded-lg p-4 border border-slate-800 max-w-[860px]">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
            <span>CIC HIGH 屏幕 · 1280 × 480 (8:3)</span>
            <span className="tabular-nums">
              画面占比：{metrics.screenCoveragePct.toFixed(0)}% · 导航栏：{config.driverSide === 'right' ? '右侧 (右舵)' : '左侧 (左舵)'}
            </span>
          </div>

          <div
            data-testid="cic-screen-canvas"
            className="relative w-full bg-[#050811] border border-slate-700 overflow-hidden rounded"
            style={{ aspectRatio: '1280 / 480' }}
          >
            <div
              className="absolute inset-0 opacity-20 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(148,163,184,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.25) 1px, transparent 1px)',
                backgroundSize: '12.5% 25%',
              }}
            />

            <div
              className="absolute bg-[#111C33] border border-[#3B82F6] transition-all duration-150 flex"
              style={{
                left: `${destLeftPct}%`,
                top: `${destTopPct}%`,
                width: `${destWidthPct}%`,
                height: `${destHeightPct}%`,
                flexDirection: config.driverSide === 'right' ? 'row-reverse' : 'row',
              }}
            >
              <div className="w-[10%] min-w-[28px] max-w-[56px] bg-[#0B1221] border-x border-slate-700/80 flex flex-col items-center justify-between py-2">
                <div className="w-3.5 h-3.5 rounded-full border border-sky-400/80" />
                <div className="space-y-1.5">
                  <div className="w-3 h-3 rounded-xs bg-slate-600" />
                  <div className="w-3 h-3 rounded-xs bg-slate-700" />
                  <div className="w-3 h-3 rounded-xs bg-slate-700" />
                </div>
                <div className="text-[9px] font-mono text-slate-400 tabular-nums">12:00</div>
              </div>

              <div className="flex-1 p-3 flex items-center justify-between gap-3 overflow-hidden">
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-medium text-slate-100 truncate">
                    Android Auto ({config.dw}×{config.dh})
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums truncate">
                    源 {config.sx},{config.sy} {config.sw}×{config.sh} → 目标 {config.dx},{config.dy}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    DPI {config.useCustomVideo ? config.dpi : 140} · GPS {config.useCicGps ? '车机' : '手机'}
                  </div>
                </div>

                <div className="hidden sm:flex flex-col items-center shrink-0 pr-2">
                  <div className="w-12 h-12 flex items-center justify-center">
                    <div
                      className="w-8 h-8 rounded-full border-2 border-sky-400 bg-sky-500/15 transition-transform duration-150"
                      style={{ transform: `scaleX(${circleScaleX})` }}
                      title="圆形图标变形预览"
                    />
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                    {metrics.isProportional ? '1:1 正圆' : `${metrics.aspectDistortion.toFixed(2)}× 椭圆`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <div className="text-xs font-medium text-gray-700 mb-2">
              手机 800×480 H.264 码流与裁剪区域
            </div>
            <div
              className="relative w-full bg-slate-900 rounded border border-slate-700 overflow-hidden"
              style={{ aspectRatio: '800 / 480' }}
            >
              <div
                className="absolute bg-sky-500/20 border border-sky-400/70"
                style={{
                  left: `${aaLeftPct}%`,
                  top: `${aaTopPct}%`,
                  width: `${aaWidthPct}%`,
                  height: `${aaHeightPct}%`,
                }}
              >
                <span className="block px-1.5 py-0.5 text-[10px] font-mono text-sky-200 tabular-nums">
                  AA UI {metrics.activeAaWidth}×{metrics.activeAaHeight}
                </span>
              </div>

              <div
                className="absolute border-2 border-dashed border-amber-400 pointer-events-none"
                style={{
                  left: `${cropLeftPct}%`,
                  top: `${cropTopPct}%`,
                  width: `${cropWidthPct}%`,
                  height: `${cropHeightPct}%`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
              <span>蓝色实框：手机 AA 有效界面</span>
              <span aria-hidden="true">·</span>
              <span>琥珀虚框：geom.txt 裁剪区</span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="text-xs font-medium text-gray-700">校验与硬件限制检查</div>
            {metrics.issues.length === 0 ? (
              <div className="p-3.5 rounded-lg border border-green-200 bg-green-50/60 text-xs text-green-900">
                <span className="font-semibold">配置有效：</span>裁剪与目标坐标均在 800×480 与 1280×480 范围内，无 E60 缩放器冲突。
              </div>
            ) : (
              <ul className="space-y-2" data-testid="aa-validation-list">
                {metrics.issues.map((issue, idx) => (
                  <li
                    key={`${issue.field}-${idx}`}
                    className={`p-3 rounded-lg border text-xs flex items-start gap-2.5 ${
                      issue.severity === 'error'
                        ? 'border-red-200 bg-red-50/70 text-red-900'
                        : 'border-amber-200 bg-amber-50/70 text-amber-900'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-mono font-semibold">{issue.field}</span>{' '}
                      <span className="font-semibold">
                        （{issue.severity === 'error' ? '错误' : '警告'}）：
                      </span>{' '}
                      {issue.message}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-2">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-gray-700">
                  CIC Telnet 实时测试命令（重新连接 AA 后生效）
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('telnet', telnetCommand)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1C69D4] hover:text-[#1658B3] cursor-pointer"
                >
                  {copiedKey === 'telnet' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'telnet' ? '已复制' : '复制'}
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-gray-900 text-gray-100 text-xs font-mono overflow-x-auto">
                {telnetCommand}
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Parameter Editor + Generated Files */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-gray-200 rounded-lg divide-y divide-gray-200">
          <div className="p-6">
            <h3 className="text-sm font-semibold text-gray-900">
              视口与裁剪几何（<span className="font-mono">geom.txt</span>）
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              定义 800×480 源画面裁剪区（<span className="font-mono">sx sy sw sh</span>）到 CIC 屏幕坐标（<span className="font-mono">dx dy dw dh</span>）的映射。
            </p>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  { key: 'sx', label: '源 X (sx)' },
                  { key: 'sy', label: '源 Y (sy)' },
                  { key: 'sw', label: '源宽 (sw)' },
                  { key: 'sh', label: '源高 (sh)' },
                  { key: 'dx', label: '目标 X (dx)' },
                  { key: 'dy', label: '目标 Y (dy)' },
                  { key: 'dw', label: '目标宽 (dw)' },
                  { key: 'dh', label: '目标高 (dh)' },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={`aa-${field.key}`}
                    className="block text-xs font-medium text-gray-700 mb-1"
                  >
                    {field.label}
                  </label>
                  <input
                    id={`aa-${field.key}`}
                    type="number"
                    value={config[field.key]}
                    onChange={(e) => updateNum(field.key, e.target.value)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  手机码流边距与 DPI（<span className="font-mono">video.txt</span>）
                </h3>
                <p className="mt-0.5 text-xs text-gray-500">
                  启用后手机会将 UI 居中绘制，而非默认贴左上角。
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-800 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={config.useCustomVideo}
                  onChange={(e) => {
                    setActivePresetId('custom');
                    setConfig((prev) => ({ ...prev, useCustomVideo: e.target.checked }));
                  }}
                  className="w-4 h-4 rounded border-gray-300 text-[#1C69D4] focus:ring-[#1C69D4]"
                />
                生成 video.txt
              </label>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="aa-marginW" className="block text-xs font-medium text-gray-700 mb-1">
                  margin_w (0–600)
                </label>
                <input
                  id="aa-marginW"
                  type="number"
                  disabled={!config.useCustomVideo}
                  value={config.marginW}
                  onChange={(e) => updateNum('marginW', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white disabled:bg-gray-100 disabled:text-gray-400 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                />
              </div>
              <div>
                <label htmlFor="aa-marginH" className="block text-xs font-medium text-gray-700 mb-1">
                  margin_h (0–320)
                </label>
                <input
                  id="aa-marginH"
                  type="number"
                  disabled={!config.useCustomVideo}
                  value={config.marginH}
                  onChange={(e) => updateNum('marginH', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white disabled:bg-gray-100 disabled:text-gray-400 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                />
              </div>
              <div>
                <label htmlFor="aa-dpi" className="block text-xs font-medium text-gray-700 mb-1">
                  DPI (60–400)
                </label>
                <input
                  id="aa-dpi"
                  type="number"
                  disabled={!config.useCustomVideo}
                  value={config.dpi}
                  onChange={(e) => updateNum('dpi', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white disabled:bg-gray-100 disabled:text-gray-400 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
                />
              </div>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">
                DSP 视频缓冲延时（<span className="font-mono">vlead_ms.txt</span>）
              </h3>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, leadMode: 'ms' }))}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    config.leadMode === 'ms'
                      ? 'bg-[#1C69D4] text-white border-[#1C69D4]'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  定时缓冲 (ms)
                </button>
                <button
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, leadMode: 'nopts' }))}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    config.leadMode === 'nopts'
                      ? 'bg-[#1C69D4] text-white border-[#1C69D4]'
                      : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  实验性 nopts
                </button>
              </div>
              {config.leadMode === 'ms' && (
                <div className="mt-3">
                  <label htmlFor="aa-vlead" className="block text-xs text-gray-600 mb-1">
                    缓冲时间：<span className="font-mono tabular-nums font-medium text-gray-900">{config.vleadMs} ms</span>
                  </label>
                  <input
                    id="aa-vlead"
                    type="range"
                    min={50}
                    max={500}
                    step={25}
                    value={config.vleadMs}
                    onChange={(e) => updateNum('vleadMs', e.target.value)}
                    className="w-full accent-[#1C69D4]"
                  />
                </div>
              )}
              <label className="mt-3 inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.dbg100}
                  onChange={(e) => setConfig((prev) => ({ ...prev, dbg100: e.target.checked }))}
                  className="w-4 h-4 rounded border-gray-300 text-[#1C69D4]"
                />
                附加 <span className="font-mono">dbg100</span>（前 8 秒输出 DSP 调试日志）
              </label>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  驾驶位方向（<span className="font-mono">driver.txt</span>）
                </h3>
                <div className="mt-2 inline-flex p-1 bg-gray-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, driverSide: 'left' }))}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      config.driverSide === 'left'
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    左舵 (LHD)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, driverSide: 'right' }))}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      config.driverSide === 'right'
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    右舵 (RHD)
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  原车 GPS 转发（<span className="font-mono">gps.txt</span>）
                </h3>
                <label className="mt-2 inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.useCicGps}
                    onChange={(e) => setConfig((prev) => ({ ...prev, useCicGps: e.target.checked }))}
                    className="w-4 h-4 rounded border-gray-300 text-[#1C69D4]"
                  />
                  将 CIC 惯导定位数据转发给手机
                </label>
              </div>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-900">
              生成的 U 盘根目录配置文件
            </h3>
            <p className="mt-0.5 text-xs text-gray-500">
              放入 FAT32 U 盘根目录与 <span className="font-mono">copie_scr.sh</span> 和 <span className="font-mono">AAP/</span> 同级，插上即同步至 <span className="font-mono">/mnt/hbdebug/aap/</span>（无需重启）。
            </p>
          </div>

          <div className="divide-y divide-gray-200">
            {files.map((file) => (
              <div key={file.filename} className="px-6 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-mono font-semibold text-gray-900">
                      {file.filename}
                    </span>
                    <span className="text-xs text-gray-400" aria-hidden="true">·</span>
                    <span className={`text-xs ${file.active ? 'text-[#1C69D4] font-medium' : 'text-gray-500'}`}>
                      {file.active ? '自定义' : '默认'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(file.filename, file.content)}
                      aria-label={`复制 ${file.filename}`}
                      className="p-1.5 text-gray-500 hover:text-gray-900 rounded hover:bg-gray-100 cursor-pointer"
                    >
                      {copiedKey === file.filename ? (
                        <Check className="w-3.5 h-3.5 text-green-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTextFile(file.filename, file.content)}
                      aria-label={`下载 ${file.filename}`}
                      className="p-1.5 text-gray-500 hover:text-gray-900 rounded hover:bg-gray-100 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <pre
                  data-testid={`aa-file-${file.filename}`}
                  className="mt-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-xs font-mono text-gray-800 overflow-x-auto"
                >
                  {file.content.trim()}
                </pre>
                <p className="mt-1.5 text-xs text-gray-500">{file.note}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
