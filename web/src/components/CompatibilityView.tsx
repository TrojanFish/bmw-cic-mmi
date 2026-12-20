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

export function CompatibilityView() {
  const [query, setQuery] = useState('');
  const [dspImage, setDspImage] = useState<DspImageSize | 'all'>('all');
  const [series, setSeries] = useState<CicSeries | 'all'>('all');
  const [plugin, setPlugin] = useState<PluginSupportFilter>('all');
  const [micWiring, setMicWiring] = useState<MicWiring>('most');
  const [copiedCoding, setCopiedCoding] = useState(false);

  const filteredBuilds = useMemo(
    () => filterHmiBuilds(HMIMAIN_BUILDS, { query, dspImage, series, plugin }),
    [query, dspImage, series, plugin]
  );

  const codingItems = useMemo(() => getCicCodingChecklist(micWiring), [micWiring]);

  const handleCopyCoding = async () => {
    const text = codingItems
      .map((item) => `${item.parameter} = ${item.value}  # ${item.reason}`)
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
      <section aria-label="Platform summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500">Target Head Unit</p>
          <p className="mt-1.5 text-lg font-semibold text-gray-900">BMW CIC HIGH</p>
          <p className="mt-1 text-xs text-gray-500">SuperH SH4 · QNX 6.3.2 · TI DM642</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500">CarPlay HmiMain Builds</p>
          <p className="mt-1.5 text-2xl font-semibold text-gray-900 font-mono tabular-nums">{carPlayCount}</p>
          <p className="mt-1 text-xs text-gray-500">L6 &amp; L5 builds · 5 DSP images</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500">Android Auto Profiles</p>
          <p className="mt-1.5 text-2xl font-semibold text-gray-900 font-mono tabular-nums">{androidAutoCount}</p>
          <p className="mt-1 text-xs text-gray-500">C1A &amp; C16A · DSP 2363004</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500">Wireless Dongle Chipset</p>
          <p className="mt-1.5 text-lg font-semibold text-gray-900 font-mono">RTL8821CU</p>
          <p className="mt-1 text-xs text-gray-500">Wi-Fi + BT · e.g. Archer T2UB Nano</p>
        </div>
      </section>

      {/* Required CIC Coding Section */}
      <section aria-labelledby="coding-heading" className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="min-w-0">
            <h2 id="coding-heading" className="text-base font-semibold text-gray-900">
              Required CIC Coding Parameters
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Code <span className="font-mono text-gray-800">CIC / HU_CIC</span> with NCS Expert (E-series) or E-Sys / BimmerCode (F-series).
            </p>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Microphone wiring configuration"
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
                Mic via MOST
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
                Mic Direct to CIC
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopyCoding}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedCoding ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCoding ? 'Copied' : 'Copy Coding'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-500">
                <th className="py-3 px-6">Parameter</th>
                <th className="py-3 px-6">Target Value</th>
                <th className="py-3 px-6">Requirement</th>
                <th className="py-3 px-6">Purpose</th>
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
                    {item.required ? 'Mandatory' : 'Match vehicle wiring'}
                  </td>
                  <td className="py-3.5 px-6 text-gray-600">{item.reason}</td>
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
                Supported HmiMain &amp; DM642 DSP Firmware Matrix
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                Showing{' '}
                <span className="font-mono tabular-nums font-medium text-gray-900">
                  {filteredBuilds.length}
                </span>{' '}
                of{' '}
                <span className="font-mono tabular-nums">{HMIMAIN_BUILDS.length}</span> known builds. NBT, EVO, and CIC MID are not supported.
              </p>
            </div>
            {(query || dspImage !== 'all' || series !== 'all' || plugin !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50 whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear Filters
              </button>
            )}
          </div>

          {/* Filter controls */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <label htmlFor="hmi-search" className="sr-only">
                Search HmiMain build or chassis
              </label>
              <input
                id="hmi-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search build (e.g. 1121A, C16A, E60, 2356132)..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
              />
            </div>

            <div
              role="group"
              aria-label="Filter by plugin support"
              className="inline-flex items-center p-1 bg-gray-100 rounded-lg overflow-x-auto"
            >
              {(
                [
                  { id: 'all', label: 'All Builds' },
                  { id: 'carplay', label: 'CarPlay' },
                  { id: 'android-auto', label: 'Android Auto' },
                  { id: 'both', label: 'Both Plugins' },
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
                Filter by DSP image size
              </label>
              <select
                id="dsp-filter"
                value={dspImage}
                onChange={(e) => setDspImage(e.target.value as DspImageSize | 'all')}
                className="px-3 py-2 text-xs font-medium bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
              >
                <option value="all">All DSP Images</option>
                {DSP_IMAGE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    DSP {size} bytes
                  </option>
                ))}
              </select>

              <label htmlFor="series-filter" className="sr-only">
                Filter by CIC series
              </label>
              <select
                id="series-filter"
                value={series}
                onChange={(e) => setSeries(e.target.value as CicSeries | 'all')}
                className="px-3 py-2 text-xs font-medium bg-white border border-gray-300 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
              >
                <option value="all">All Series</option>
                <option value="L6">L6 (E-series)</option>
                <option value="L5">L5 (F-series)</option>
              </select>
            </div>
          </div>
        </div>

        {filteredBuilds.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-gray-900">No HmiMain builds match your filters</p>
            <p className="mt-1 text-xs text-gray-500">
              Try clearing your search query or dump your car&apos;s <span className="font-mono">/dev/fs0</span> using the read-only FS0 script in Script Codec.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#1C69D4] rounded-lg hover:bg-[#1658B3] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse" data-testid="compatibility-table">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-xs font-medium text-gray-500">
                  <th className="py-3 px-6">HmiMain Build</th>
                  <th className="py-3 px-4">Series</th>
                  <th className="py-3 px-4">Build Date</th>
                  <th className="py-3 px-4 text-right">DSP Image (bytes)</th>
                  <th className="py-3 px-4">CarPlay</th>
                  <th className="py-3 px-4">Android Auto</th>
                  <th className="py-3 px-6">Notes</th>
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
                        <span className="font-medium text-green-700">Supported</span>
                      ) : (
                        <span className="text-gray-400">Not listed</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {row.androidAutoSupported ? (
                        <span className="font-medium text-green-700">Supported</span>
                      ) : (
                        <span className="text-gray-400">Shift profile</span>
                      )}
                    </td>
                    <td className="py-3 px-6 text-xs text-gray-600 max-w-xs">
                      {row.notes}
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
