import { useMemo, useState } from 'react';
import { Check, Copy, Search, RotateCcw } from 'lucide-react';
import {
  DSP_IMAGE_OPTIONS,
  HMIMAIN_BUILDS,
  filterHmiBuilds,
  getCicCodingChecklist,
  type CicSeries,
  type DspImageSize,
  type MicWiring,
  type PluginSupportFilter,
} from '../lib/compatibility';
import { useUiLang } from '../lib/uiLang';

export function CompatibilityView() {
  const { lang, t } = useUiLang();
  const [query, setQuery] = useState('');
  const [dspImage, setDspImage] = useState<DspImageSize | 'all'>('all');
  const [series, setSeries] = useState<CicSeries | 'all'>('all');
  const [plugin, setPlugin] = useState<PluginSupportFilter>('all');
  const [micWiring, setMicWiring] = useState<MicWiring>('most');
  const [copiedCoding, setCopiedCoding] = useState(false);

  const filteredBuilds = useMemo(
    () => filterHmiBuilds(HMIMAIN_BUILDS, { query, dspImage, series, plugin }),
    [query, dspImage, series, plugin],
  );

  const codingItems = useMemo(() => getCicCodingChecklist(micWiring), [micWiring]);

  const handleCopyCoding = async () => {
    const text = codingItems
      .map(
        (item) =>
          `${item.parameter} = ${item.value}  # ${lang === 'en' ? item.reason : item.reasonZh}`,
      )
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCoding(true);
      setTimeout(() => setCopiedCoding(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const resetFilters = () => {
    setQuery('');
    setDspImage('all');
    setSeries('all');
    setPlugin('all');
  };

  const carPlayCount = HMIMAIN_BUILDS.filter((b) => b.carPlaySupported).length;
  const androidAutoCount = HMIMAIN_BUILDS.filter((b) => b.androidAutoSupported).length;

  return (
    <div className="space-y-8">
      {/* Summary metrics strip */}
      <section aria-label={t('平台概览', 'Platform Overview')} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500">{t('目标车机平台', 'Target Head Unit')}</p>
          <p className="mt-1.5 text-lg font-semibold text-gray-900">BMW CIC HIGH</p>
          <p className="mt-1 text-xs text-gray-500">SuperH SH4 · QNX 6.3.2 · TI DM642</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500">{t('CarPlay 兼容固件数', 'CarPlay Builds')}</p>
          <p className="mt-1.5 text-2xl font-semibold text-gray-900 font-mono tabular-nums">{carPlayCount}</p>
          <p className="mt-1 text-xs text-gray-500">
            {t('L6 & L5 版本 · 5 种 DSP 镜像', 'L6 & L5 builds · 5 DSP images')}
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500">{t('Android Auto 配置文件', 'Android Auto Profiles')}</p>
          <p className="mt-1.5 text-2xl font-semibold text-gray-900 font-mono tabular-nums">{androidAutoCount}</p>
          <p className="mt-1 text-xs text-gray-500">C1A &amp; C16A · DSP 2363004</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500">{t('无线网卡芯片', 'Wireless Chipset')}</p>
          <p className="mt-1.5 text-lg font-semibold text-gray-900 font-mono">RTL8821CU</p>
          <p className="mt-1 text-xs text-gray-500">
            {t('Wi-Fi + 蓝牙 · 例 Archer T2UB Nano', 'Wi-Fi + BT · e.g. Archer T2UB Nano')}
          </p>
        </div>
      </section>

      {/* Required CIC Coding Section */}
      <section aria-labelledby="coding-heading" className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="min-w-0">
            <h2 id="coding-heading" className="text-base font-semibold text-gray-900">
              {t('CIC 必备编码参数', 'Required CIC Coding')}
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {t(
                '使用 NCS Expert（E 系）或 E-Sys / BimmerCode（F 系）对 ',
                'Code with NCS Expert (E-series) or E-Sys / BimmerCode (F-series) on ',
              )}
              <span className="font-mono text-gray-800">CIC / HU_CIC</span>
              {t(' 进行编码。', '.')}
            </p>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label={t('麦克风接线方式', 'Microphone Wiring')}
              className="inline-flex items-center p-1 bg-gray-100 rounded-lg shrink-0"
            >
              <button
                type="button"
                onClick={() => setMicWiring('most')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  micWiring === 'most'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {t('经 MOST 光纤麦克风', 'Mic over MOST')}
              </button>
              <button
                type="button"
                onClick={() => setMicWiring('direct')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  micWiring === 'direct'
                    ? 'bg-white text-gray-900 shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {t('直连 CIC 主机麦克风', 'Direct CIC Mic')}
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopyCoding}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCoding ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCoding ? t('已复制', 'Copied') : t('复制编码清单', 'Copy Checklist')}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-500">
                <th className="py-3 px-6">{t('编码参数', 'Parameter')}</th>
                <th className="py-3 px-6">{t('目标值', 'Value')}</th>
                <th className="py-3 px-6">{t('要求', 'Requirement')}</th>
                <th className="py-3 px-6">{t('说明', 'Description')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {codingItems.map((item) => (
                <tr key={item.parameter} className="hover:bg-gray-50/60 transition-colors">
                  <td className="py-3.5 px-6 font-mono font-medium text-gray-900 whitespace-nowrap">
                    {item.parameter}
                  </td>
                  <td className="py-3.5 px-6 font-mono text-[#1C69D4] font-medium whitespace-nowrap">
                    {item.value}
                  </td>
                  <td className="py-3.5 px-6 text-xs text-gray-600 whitespace-nowrap">
                    {item.required
                      ? t('必改', 'Required')
                      : t('按实车接线匹配', 'Match Wiring')}
                  </td>
                  <td className="py-3.5 px-6 text-gray-600">
                    {lang === 'en' ? item.reason : item.reasonZh}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Supported HmiMain & DM642 DSP Matrix */}
      <section aria-labelledby="matrix-heading" className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 id="matrix-heading" className="text-base font-semibold text-gray-900">
                {t('支持的 HmiMain 与 DM642 DSP 固件列表', 'Supported HmiMain & DM642 DSP Builds')}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {t('当前显示 ', 'Showing ')}{' '}
                <span className="font-mono tabular-nums font-medium text-gray-900">
                  {filteredBuilds.length}
                </span>{' '}
                / <span className="font-mono tabular-nums">{HMIMAIN_BUILDS.length}</span>{' '}
                {t(
                  '个已知版本。不支持 NBT、EVO 与 CIC MID。',
                  'known builds. NBT, EVO, and CIC MID are not supported.',
                )}
              </p>
            </div>
            {(query || dspImage !== 'all' || series !== 'all' || plugin !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t('清空筛选', 'Clear Filters')}
              </button>
            )}
          </div>

          {/* Filter controls */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="hmi-search" className="sr-only">
                {t('搜索 HmiMain 版本或车型', 'Search HmiMain build or chassis')}
              </label>
              <input
                id="hmi-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t(
                  '搜索版本号或车型（如 1121A、C16A、E60、2356132）...',
                  'Search build or chassis (e.g. 1121A, C16A, E60, 2356132)...',
                )}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
              />
            </div>

            <div
              role="group"
              aria-label={t('按插件支持筛选', 'Filter by plugin support')}
              className="inline-flex items-center p-1 bg-gray-100 rounded-lg overflow-x-auto"
            >
              {(
                [
                  { id: 'all', label: t('全部版本', 'All') },
                  { id: 'carplay', label: 'CarPlay' },
                  { id: 'android-auto', label: 'Android Auto' },
                  { id: 'both', label: t('双插件兼容', 'Both') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPlugin(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    plugin === tab.id
                      ? 'bg-white text-gray-900 shadow-xs'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="dsp-filter" className="sr-only">
                {t('按 DSP 镜像大小筛选', 'Filter by DSP image size')}
              </label>
              <select
                id="dsp-filter"
                value={dspImage}
                onChange={(e) => setDspImage(e.target.value as DspImageSize | 'all')}
                className="px-3 py-2 text-xs font-medium bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
              >
                <option value="all">{t('全部 DSP 镜像', 'All DSP Images')}</option>
                {DSP_IMAGE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {t(`DSP ${size} 字节`, `DSP ${size} B`)}
                  </option>
                ))}
              </select>

              <label htmlFor="series-filter" className="sr-only">
                {t('按 CIC 系列筛选', 'Filter by CIC series')}
              </label>
              <select
                id="series-filter"
                value={series}
                onChange={(e) => setSeries(e.target.value as CicSeries | 'all')}
                className="px-3 py-2 text-xs font-medium bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
              >
                <option value="all">{t('全部系列', 'All Series')}</option>
                <option value="L6">{t('L6 (E 系)', 'L6 (E-Series)')}</option>
                <option value="L5">{t('L5 (F 系)', 'L5 (F-Series)')}</option>
              </select>
            </div>
          </div>
        </div>

        {filteredBuilds.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-gray-900">
              {t('未找到符合条件的 HmiMain 版本', 'No matching HmiMain builds found')}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {t(
                '可尝试清空筛选条件，或在「脚本加解密」页面使用只读 FS0 提取脚本导出现车 /dev/fs0。',
                'Clear filters or use the read-only FS0 dump script on the Codec page to inspect /dev/fs0.',
              )}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1C69D4] rounded-lg hover:bg-[#1658B3] transition-colors cursor-pointer"
            >
              {t('重置筛选', 'Reset Filters')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="compatibility-table">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-500">
                  <th className="py-3 px-6">{t('HmiMain 版本', 'HmiMain Build')}</th>
                  <th className="py-3 px-4">{t('系列', 'Series')}</th>
                  <th className="py-3 px-4">{t('构建日期', 'Release Date')}</th>
                  <th className="py-3 px-4 text-right">{t('DSP 镜像 (字节)', 'DSP Image (B)')}</th>
                  <th className="py-3 px-4">CarPlay</th>
                  <th className="py-3 px-4">Android Auto</th>
                  <th className="py-3 px-6">{t('备注', 'Notes')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 text-sm">
                {filteredBuilds.map((row) => (
                  <tr key={row.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="py-3 px-6 font-mono text-xs font-medium text-gray-900 whitespace-nowrap">
                      {row.buildName}
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-600 font-mono whitespace-nowrap">
                      {row.series}
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-600 font-mono tabular-nums whitespace-nowrap">
                      {row.releaseDate}
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-900 font-mono tabular-nums text-right whitespace-nowrap">
                      {row.dspImage}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {row.carPlaySupported ? (
                        <span className="font-medium text-green-700">{t('支持', 'Yes')}</span>
                      ) : (
                        <span className="text-gray-400">{t('未列出', 'Unlisted')}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {row.androidAutoSupported ? (
                        <span className="font-medium text-green-700">{t('支持', 'Yes')}</span>
                      ) : (
                        <span className="text-gray-400">{t('偏移配置', 'Offset profile')}</span>
                      )}
                    </td>
                    <td className="py-3 px-6 text-xs text-gray-600 max-w-xs">
                      {lang === 'en' ? row.notes : row.notesZh}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
