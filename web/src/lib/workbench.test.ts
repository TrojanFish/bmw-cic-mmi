import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bytesToHex,
  decodeScriptBytes,
  encodeScriptText,
  hexToBytes,
  transformCicScript,
} from './encdec';
import {
  AA_PRESETS,
  DEFAULT_AA_CONFIG,
  analyzeAaConfig,
  buildAaTelnetCommand,
  generateAaStickFiles,
} from './aaGeometry';
import {
  DEFAULT_CPL_CONFIG,
  generateCplStickFiles,
  serializeButtonsTxt,
  validateCplConfig,
} from './cplConfig';
import {
  HMIMAIN_BUILDS,
  filterHmiBuilds,
  getCicCodingChecklist,
} from './compatibility';
import {
  AA_TEXT_ENTRIES,
  CPL_STATUS_ENTRIES,
} from './cicI18nData';
import {
  INITIAL_CIC_STATE,
  activateMenuItem,
  formatAaScreenLine,
  formatCplSettingsLine,
  goBackScreen,
  rotateFocus,
  translateAaText,
  translateCplStatus,
} from './cicSimulator';

test('transformCicScript matches aa/tools/encdec_sh.py golden vector byte-for-byte', () => {
  const input = new TextEncoder().encode('#!/bin/ksh\n');
  const encoded = transformCicScript(input);
  // Verified directly against python3 aa/tools/encdec_sh.py
  assert.equal(bytesToHex(encoded), 'c05e6668a1604fd5a417bf');
});

test('encodeScriptText and decodeScriptBytes round-trip cleanly with CRLF normalization', () => {
  const script = '#!/bin/ksh\r\necho "BMW CIC"\r\nexit 0\r\n';
  const encoded = encodeScriptText(script);
  const decoded = decodeScriptBytes(encoded);
  assert.equal(decoded, '#!/bin/ksh\necho "BMW CIC"\nexit 0\n');
  assert.deepEqual(hexToBytes(bytesToHex(encoded)), encoded);
});

test('AA E60 proportional preset yields proportional 8:3 scaling with zero errors', () => {
  const e60Preset = AA_PRESETS.find((p) => p.id === 'e60-proportional');
  assert.ok(e60Preset);
  const cfg = { ...DEFAULT_AA_CONFIG, ...e60Preset.config };
  const metrics = analyzeAaConfig(cfg);
  assert.equal(metrics.activeAaWidth, 600);
  assert.equal(metrics.activeAaHeight, 224);
  assert.equal(metrics.activeAaX, 100);
  assert.equal(metrics.activeAaY, 128);
  assert.equal(metrics.isProportional, true);
  assert.equal(metrics.issues.filter((i) => i.severity === 'error').length, 0);

  const files = generateAaStickFiles(cfg);
  assert.equal(files.find((f) => f.filename === 'video.txt')?.content, '200 256 96\n');
  assert.equal(files.find((f) => f.filename === 'geom.txt')?.content, '100 128 600 224 0 0 1280 480\n');
  assert.equal(
    buildAaTelnetCommand(cfg),
    'echo "100 128 600 224 0 0 1280 480" > /mnt/hbdebug/aap/geom.txt'
  );
});

test('AA validation flags E60 scaler limit and out-of-range video.txt margins', () => {
  const cfg = {
    ...DEFAULT_AA_CONFIG,
    useCustomVideo: true,
    marginW: 650,
    dpi: 450,
    sw: 720,
    dw: 1280,
  };
  const metrics = analyzeAaConfig(cfg);
  assert.ok(metrics.issues.some((i) => i.field === 'video.txt' && i.severity === 'error'));
  assert.ok(metrics.issues.some((i) => i.message.includes('E60 LCI scaler limit')));
});

test('CarPlay CPLSET generator serializes buttons.txt and optional nosvs.on switch', () => {
  const cfg = {
    ...DEFAULT_CPL_CONFIG,
    maxFps: 30,
    nosvs: true,
    buttons: { ...DEFAULT_CPL_CONFIG.buttons, menu: 'cic_home' as const },
  };
  const txt = serializeButtonsTxt(cfg.buttons);
  assert.ok(txt.includes('menu=cic_home'));
  assert.ok(txt.includes('mfl_wheel_press=play_pause'));

  const files = generateCplStickFiles(cfg);
  assert.ok(files.some((f) => f.path === 'CPLSET/nosvs.on'));
  assert.equal(files.find((f) => f.path === 'CPLSET/maxfps.txt')?.content, '30\n');
  assert.ok(validateCplConfig(cfg).some((w) => w.includes('above 25 fps')));
});

test('HmiMain compatibility filters and MIC_OVER_MOST coding checklist work accurately', () => {
  const both = filterHmiBuilds(HMIMAIN_BUILDS, {
    query: '',
    dspImage: 'all',
    series: 'all',
    plugin: 'both',
  });
  assert.equal(both.length, 2);

  const l5 = filterHmiBuilds(HMIMAIN_BUILDS, {
    query: '',
    dspImage: '2363004',
    series: 'L5',
    plugin: 'all',
  });
  assert.equal(l5.length, 2);

  const directChecklist = getCicCodingChecklist('direct');
  assert.equal(directChecklist.find((c) => c.parameter === 'MIC_OVER_MOST')?.value, 'nicht_aktiv');
  const mostChecklist = getCicCodingChecklist('most');
  assert.equal(mostChecklist.find((c) => c.parameter === 'MIC_OVER_MOST')?.value, 'aktiv');
});

test('CIC menu simulator tracks exact CarPlay 2026.12.16 and AA 1.1.2 Chinese translations', () => {
  assert.equal(CPL_STATUS_ENTRIES.length, 92);
  assert.equal(AA_TEXT_ENTRIES.length, 84);
  assert.equal(formatCplSettingsLine(INITIAL_CIC_STATE), '自动:开 日志:关');
  assert.equal(translateCplStatus('CPL_MSG_NOTE_DECODER_NO_START', 'zh'), '无声音: 解码器未启动');
  assert.equal(translateCplStatus('CPL_MSG_NOTE_DECODER_NO_START', 'en'), 'No sound: decoder did not start');

  // Toggle CarPlay logging button (index 3)
  let s = activateMenuItem(INITIAL_CIC_STATE, 3);
  assert.equal(s.cplLogs, true);
  assert.equal(formatCplSettingsLine(s), '自动:开 日志:开');
  assert.equal(translateCplStatus(s.cplStatusKey, 'zh'), '日志已开启');

  // Navigate back to Multimedia, rotate to Android Auto, open it, cycle Zoom Mode
  s = goBackScreen(s);
  assert.equal(s.screen, 'multimedia');
  s = rotateFocus(s, 1);
  s = activateMenuItem(s);
  assert.equal(s.screen, 'android-auto');
  assert.equal(formatAaScreenLine(s), '画面: 标准 | 蓝牙音频 | 自动');
  s = activateMenuItem(s, 2); // Zoom Mode -> Centred
  assert.equal(formatAaScreenLine(s), '画面: 居中 | 蓝牙音频 | 自动');
  assert.equal(translateAaText('stage 4/7: video', 'zh'), '阶段 4/7: video');
  assert.equal(translateAaText('AA: TLS handshake', 'zh'), 'AA: 正在进行 TLS 握手');
});
