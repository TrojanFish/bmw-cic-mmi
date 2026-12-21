import { useMemo, useState, type ChangeEvent } from 'react';
import { ArrowLeftRight, Check, Copy, Download, Upload } from 'lucide-react';
import {
  CIC_PRNG_INITIAL_SEED,
  SCRIPT_PRESETS,
  bytesToHex,
  decodeScriptBytes,
  encodeScriptText,
  formatHexDump,
  hexToBytes,
} from '../lib/encdec';
import { useUiLang } from '../lib/uiLang';
import { downloadBinaryFile, downloadTextFile } from '../utils/download';

export function ScriptCodecView() {
  const { t } = useUiLang();
  const [plainScript, setPlainScript] = useState<string>(SCRIPT_PRESETS[0].content);
  const [activePresetId, setActivePresetId] = useState<string>(SCRIPT_PRESETS[0].id);
  const [hexInput, setHexInput] = useState<string>('');
  const [decodeError, setDecodeError] = useState<string | null>(null);
  const [copiedHex, setCopiedHex] = useState(false);
  const [roundTripStatus, setRoundTripStatus] = useState<string | null>(null);

  const encodedBytes = useMemo(() => encodeScriptText(plainScript), [plainScript]);
  const hexDump = useMemo(() => formatHexDump(encodedBytes, 320), [encodedBytes]);
  const fullHex = useMemo(() => bytesToHex(encodedBytes), [encodedBytes]);

  const loadPreset = (id: string) => {
    const preset = SCRIPT_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setActivePresetId(id);
    setPlainScript(preset.content);
    setDecodeError(null);
    setRoundTripStatus(null);
  };

  const handleVerifyRoundTrip = () => {
    const decoded = decodeScriptBytes(encodedBytes);
    const normalized = plainScript.replace(/\r\n/g, '\n');
    if (decoded === normalized) {
      setRoundTripStatus(
        t(
          `校验通过：${encodedBytes.length} 字节已使用种子 0x${CIC_PRNG_INITIAL_SEED.toString(16).toUpperCase().padStart(8, '0')} 完成往返加解密且完全一致。`,
          `Verified: ${encodedBytes.length} bytes round-tripped identically with seed 0x${CIC_PRNG_INITIAL_SEED.toString(16).toUpperCase().padStart(8, '0')}.`,
        ),
      );
    } else {
      setRoundTripStatus(
        t('往返校验发现差异，请检查输入内容。', 'Round-trip mismatch detected; please check input.'),
      );
    }
  };

  const handleDecodeFromHex = () => {
    setDecodeError(null);
    if (!hexInput.trim()) {
      setDecodeError(t('请先粘贴已加密的 copie_scr.sh 十六进制字节。', 'Paste encrypted copie_scr.sh hex bytes first.'));
      return;
    }
    try {
      const bytes = hexToBytes(hexInput);
      const decoded = decodeScriptBytes(bytes);
      setPlainScript(decoded);
      setActivePresetId('custom');
      setRoundTripStatus(
        t(
          `已从十六进制输入解密 ${bytes.length} 字节到左侧明文编辑器。`,
          `Decoded ${bytes.length} bytes from hex into the plaintext editor.`,
        ),
      );
    } catch (err) {
      setDecodeError(err instanceof Error ? err.message : t('十六进制格式无效。', 'Invalid hex input.'));
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDecodeError(null);
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const looksPlain = bytes.length >= 2 && bytes[0] === 0x23 && bytes[1] === 0x21;
    if (looksPlain) {
      setPlainScript(new TextDecoder().decode(bytes));
      setRoundTripStatus(
        t(
          `已载入明文脚本「${file.name}」（${bytes.length} 字节）。`,
          `Loaded plaintext script "${file.name}" (${bytes.length} bytes).`,
        ),
      );
    } else {
      const decoded = decodeScriptBytes(bytes);
      setPlainScript(decoded);
      setRoundTripStatus(
        t(
          `已使用 CIC PRNG 解密二进制脚本「${file.name}」（${bytes.length} 字节）。`,
          `Decoded binary script "${file.name}" (${bytes.length} bytes) with CIC PRNG.`,
        ),
      );
    }
    setActivePresetId('custom');
    e.target.value = '';
  };

  const handleCopyHex = async () => {
    try {
      await navigator.clipboard.writeText(fullHex);
      setCopiedHex(true);
      setTimeout(() => setCopiedHex(false), 1600);
    } catch {
      // Clipboard may be restricted
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              BMW CIC <span className="font-mono">copie_scr.sh</span>{' '}
              {t('脚本加解密工具', 'Script Codec')}
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              字节级移植自 <span className="font-mono text-gray-800">aa/tools/encdec_sh.py</span>（PRNG 初始种子{' '}
              <span className="font-mono text-gray-800">0x001BE3AC</span>，丢弃首字）。可将明文 QNX{' '}
              <span className="font-mono">ksh</span> 脚本加密为 U 盘启动脚本，或解密已有脚本。
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto">
            <Upload className="w-3.5 h-3.5" />
            载入 .sh 文件
            <input
              type="file"
              accept=".sh,.txt,application/octet-stream"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          {SCRIPT_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => loadPreset(preset.id)}
                className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1C69D4] bg-[#1C69D4]/5'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="text-xs font-semibold text-gray-900">{preset.name}</div>
                <div className="mt-0.5 text-[11px] font-mono text-gray-500">{preset.sourcePath}</div>
                <p className="mt-1.5 text-xs text-gray-600">{preset.description}</p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-6 bg-white border border-gray-200 rounded-lg p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <label htmlFor="plain-script-editor" className="text-sm font-semibold text-gray-900">
                明文脚本（<span className="font-mono">copie_scr.plain.sh</span>）
              </label>
              <p className="text-xs text-gray-500">
                加密前会自动将换行符规范化为 Unix LF（<span className="font-mono">\n</span>）。
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadTextFile('copie_scr.plain.sh', plainScript.replace(/\r\n/g, '\n'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              保存明文
            </button>
          </div>

          <textarea
            id="plain-script-editor"
            value={plainScript}
            onChange={(e) => {
              setPlainScript(e.target.value);
              setActivePresetId('custom');
              setRoundTripStatus(null);
            }}
            spellCheck={false}
            rows={16}
            className="flex-1 w-full p-4 font-mono text-xs leading-relaxed bg-gray-50 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4] resize-y"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
            <span className="font-mono tabular-nums">
              {encodedBytes.length} 字节 · {plainScript.split('\n').length} 行
            </span>
            <button
              type="button"
              onClick={handleVerifyRoundTrip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1C69D4] hover:bg-[#1C69D4]/8 rounded-md transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              往返加解密校验
            </button>
          </div>

          {roundTripStatus && (
            <p
              data-testid="codec-roundtrip-status"
              className="mt-2 text-xs font-medium text-green-700"
            >
              {roundTripStatus}
            </p>
          )}
        </section>

        <section className="lg:col-span-6 bg-white border border-gray-200 rounded-lg p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-gray-900">
                  加密输出（<span className="font-mono">copie_scr.sh</span>）
                </h3>
                <p className="text-xs text-gray-500">
                  置于 FAT32 U 盘根目录 · XOR 密钥流预览
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyHex}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-700 border border-gray-300 rounded-md hover:bg-gray-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedHex ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedHex ? '已复制' : '复制 Hex'}
                </button>
                <button
                  type="button"
                  onClick={() => downloadBinaryFile('copie_scr.sh', encodedBytes)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1C69D4] rounded-md hover:bg-[#1658B3] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  下载脚本
                </button>
              </div>
            </div>

            <pre
              data-testid="codec-hexdump"
              className="p-4 rounded-lg bg-gray-900 text-gray-100 text-[11px] font-mono tabular-nums overflow-x-auto leading-relaxed max-h-[260px]"
            >
              {hexDump || '（输入为空）'}
            </pre>
          </div>

          <div className="pt-5 border-t border-gray-200">
            <label htmlFor="hex-decode-input" className="block text-xs font-semibold text-gray-900 mb-1">
              从十六进制字节解密为明文
            </label>
            <p className="text-xs text-gray-500 mb-2">
              粘贴已加密 <span className="font-mono">copie_scr.sh</span> 的 Hex 字节（例如{' '}
              <span className="font-mono text-gray-700">c05e6668a1604fd5a417bf</span> 会解密为{' '}
              <span className="font-mono text-gray-700">#!/bin/ksh</span>）。
            </p>
            <div className="flex gap-2">
              <input
                id="hex-decode-input"
                type="text"
                value={hexInput}
                onChange={(e) => {
                  setHexInput(e.target.value);
                  setDecodeError(null);
                }}
                placeholder="粘贴十六进制字节（自动忽略空格）..."
                className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-gray-300 rounded-md text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1C69D4]/25 focus:border-[#1C69D4]"
              />
              <button
                type="button"
                onClick={handleDecodeFromHex}
                className="px-3.5 py-2 text-xs font-medium text-white bg-gray-900 rounded-md hover:bg-gray-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                解密 Hex
              </button>
            </div>
            {decodeError && (
              <p className="mt-2 text-xs text-red-700 font-medium" role="alert">
                {decodeError}
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
