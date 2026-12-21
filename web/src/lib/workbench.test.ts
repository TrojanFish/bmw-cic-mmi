import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import JSZip from 'jszip';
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
  CPL_BUTTON_PRESETS,
  DEFAULT_CPL_CONFIG,
  buildStandaloneCplSetZip,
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
  getScreenMenuItems,
  goBackScreen,
  rotateFocus,
  translateAaText,
  translateCplStatus,
} from './cicSimulator';
import {
  buildCplWordsPayload,
  createDefaultCustomI18n,
  findSubarray,
  inspectZipPackage,
  patchZipPackage,
} from './zipPatcher';
import {
  I18N_STYLE_PRESETS,
  exportCustomI18nJson,
  parseCustomI18nJson,
} from './i18nPresets';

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
  assert.equal(formatCplSettingsLine(INITIAL_CIC_STATE), 'SR翻译 · 自动:开 日志:关');
  assert.equal(translateCplStatus('CPL_MSG_NOTE_DECODER_NO_START', 'zh'), '无声音: 解码器未启动');
  assert.equal(translateCplStatus('CPL_MSG_NOTE_DECODER_NO_START', 'en'), 'No sound: decoder did not start');

  // Toggle CarPlay logging button (index 3)
  let s = activateMenuItem(INITIAL_CIC_STATE, 3);
  assert.equal(s.cplLogs, true);
  assert.equal(formatCplSettingsLine(s), 'SR翻译 · 自动:开 日志:开');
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

test('zipPatcher localizes real cic_install-2026.12.16.zip with exact ELF size preservation and simulator sync', async () => {
  const raw = fs.readFileSync('cic_install-2026.12.16.zip');
  const inspect = await inspectZipPackage(raw, 'cic_install-2026.12.16.zip');
  assert.equal(inspect.version, '2026.12.16');
  assert.equal(inspect.trMatchedCount, 92);
  assert.equal(inspect.trMissingIds.length, 0);
  assert.equal(inspect.cpSo.wordsState, 'orig');
  assert.equal(inspect.libSo.wordsState, 'orig');
  assert.equal(inspect.cpSo.sh4SigState, 'orig');
  assert.equal(inspect.libSo.sh4SigState, 'orig');

  const custom = createDefaultCustomI18n();
  custom.pluginTitle = '苹果 CarPlay';
  custom.words.connect = '立即连接';
  custom.statuses.CPL_MSG_STATE_RUNNING = 'CarPlay 畅连中';

  // Verify live sync with CIC simulator
  assert.equal(translateCplStatus('CPL_MSG_STATE_RUNNING', 'zh', custom), 'CarPlay 畅连中');
  assert.equal(getScreenMenuItems(INITIAL_CIC_STATE, custom)[0].label, '立即连接');
  assert.equal(
    getScreenMenuItems({ ...INITIAL_CIC_STATE, screen: 'multimedia' }, custom)[3].label,
    '苹果 CarPlay',
  );

  // Patch real ZIP and verify outputs
  const result = await patchZipPackage(inspect, custom, 'cic_install-2026.12.16-zh.zip');
  assert.equal(result.errors.length, 0);
  assert.equal(result.trPatchedCount, 92);
  assert.equal(result.xmlPatched, true);
  assert.equal(result.sh4PatchedCp, true);
  assert.equal(result.sh4PatchedLib, true);

  const outZip = await JSZip.loadAsync(result.outputBytes);
  const outCp = await outZip.file('CPL/CPPlugin.so')!.async('uint8array');
  const outLib = await outZip.file('CPL/libcicplay.so')!.async('uint8array');
  const outXml = await outZip.file('CPL/CPPlugin.xml')!.async('text');

  // Exact ELF byte-length preservation
  assert.equal(outCp.byteLength, inspect.cpSo.size);
  assert.equal(outLib.byteLength, inspect.libSo.size);

  // Custom strings & locked translator prefix present in patched binaries and XML
  const enc = new TextEncoder();
  assert.ok(findSubarray(outCp, enc.encode('立即连接|')) !== -1);
  assert.ok(findSubarray(outLib, enc.encode('立即连接|')) !== -1);
  assert.ok(findSubarray(outCp, enc.encode('SR翻译 · 自动:')) !== -1);
  assert.ok(findSubarray(outLib, enc.encode('SR翻译 · 自动:')) !== -1);
  assert.ok(findSubarray(outLib, enc.encode('CarPlay 畅连中')) !== -1);
  assert.ok(outXml.includes('text="苹果 CarPlay"'));
  assert.ok(outXml.includes('text="立即连接"'));

  // Re-inspecting patched ZIP detects SH4 lang=1 already locked
  const reInspect = await inspectZipPackage(result.outputBytes, result.outputFilename);
  assert.equal(reInspect.cpSo.sh4SigState, 'patched');
  assert.equal(reInspect.libSo.sh4SigState, 'patched');
  assert.equal(reInspect.cpSo.cicLangState, 'patched');
  assert.equal(reInspect.libSo.cicLangState, 'patched');
});

test('all built-in i18n style presets fit binary byte limits without overflow', async () => {
  const raw = fs.readFileSync('cic_install-2026.12.16.zip');
  const inspect = await inspectZipPackage(raw, 'cic_install-2026.12.16.zip');
  const base = createDefaultCustomI18n();

  assert.equal(I18N_STYLE_PRESETS.length, 5);
  for (const preset of I18N_STYLE_PRESETS) {
    const cfg = preset.build(base);
    const wordsPayload = buildCplWordsPayload(cfg.words);
    assert.equal(wordsPayload.overflow, false, `${preset.id} kCplWords overflowed`);

    const result = await patchZipPackage(inspect, cfg, `out-${preset.id}.zip`);
    assert.equal(result.errors.length, 0, `${preset.id} errors: ${result.errors.join('; ')}`);
    assert.equal(result.trPatchedCount, 92, `${preset.id} did not patch all 92 entries`);
  }
});

test('exportCustomI18nJson and parseCustomI18nJson round-trip custom strings', () => {
  const custom = createDefaultCustomI18n();
  custom.pluginTitle = '宝马 CarPlay';
  custom.words.connect = '连接手机';
  custom.statuses.CPL_MSG_STATE_RUNNING = 'CarPlay 运行中';
  custom.forceLangChannel = false;
  custom.patchXml = true;

  const json = exportCustomI18nJson(custom);
  assert.ok(json.includes('"signature": "抖音SR"'));
  const tamperedJson = json.replace('抖音SR', 'fake-sig');
  const restored = parseCustomI18nJson(tamperedJson);
  assert.deepEqual(restored, custom);
  assert.ok(exportCustomI18nJson(restored).includes('"signature": "抖音SR"'));
});

test('patchZipPackage bundles CPLSET config files and removes stale toggle flags', async () => {
  const raw = fs.readFileSync('cic_install-2026.12.16.zip');
  const inspect = await inspectZipPackage(raw, 'cic_install-2026.12.16.zip');
  const custom = createDefaultCustomI18n();
  const stickFiles = generateCplStickFiles({
    ...DEFAULT_CPL_CONFIG,
    logs: false,
    nosvs: true,
    maxFps: 30,
  });

  const result = await patchZipPackage(inspect, custom, 'cic_install-cplset.zip', stickFiles);
  assert.equal(result.errors.length, 0);

  const outZip = await JSZip.loadAsync(result.outputBytes);
  assert.equal(outZip.file('CPLSET/logs.on'), null);
  assert.ok(outZip.file('CPLSET/logs.off'));
  assert.ok(outZip.file('CPLSET/nosvs.on'));
  assert.ok(outZip.file('CPLSET/buttons.txt'));
  assert.equal(await outZip.file('CPLSET/maxfps.txt')!.async('text'), '30\n');
  assert.equal(result.signature, '抖音SR');
  const sigText = await outZip.file('SIGNATURE.txt')!.async('text');
  assert.ok(sigText.includes('抖音SR'));
  const guideText = await outZip.file('安装说明.txt')!.async('text');
  assert.ok(guideText.includes('抖音SR'));
  assert.ok(guideText.includes('REMOTE_HMI'));
  assert.ok(guideText.includes('SVS'));
  assert.ok(guideText.includes('MIC_OVER_MOST'));
  assert.ok(guideText.includes('30 fps'));
  assert.ok(guideText.includes('已启用 (nosvs.on)'));
  assert.ok(result.fileReports.some((r) => r.path === 'SIGNATURE.txt' && r.status === 'patched'));
  assert.ok(result.fileReports.some((r) => r.path === '安装说明.txt' && r.status === 'patched'));
  assert.ok(result.fileReports.some((r) => r.path === 'CPLSET/*' && r.status === 'patched'));
});

test('buildStandaloneCplSetZip packages CPLSET files and button presets stay valid', async () => {
  for (const preset of CPL_BUTTON_PRESETS) {
    const warnings = validateCplConfig({ ...DEFAULT_CPL_CONFIG, buttons: preset.buttons }, 'zh');
    assert.equal(warnings.length, 0, `${preset.id} produced warnings: ${warnings.join('; ')}`);
  }

  const zipBytes = await buildStandaloneCplSetZip({
    ...DEFAULT_CPL_CONFIG,
    nosvs: true,
    driveSide: 1,
    maxFps: 24,
  });
  const loaded = await JSZip.loadAsync(zipBytes);
  assert.ok(loaded.file('CPLSET/buttons.txt'));
  assert.ok(loaded.file('CPLSET/nosvs.on'));
  assert.equal(await loaded.file('CPLSET/drive.txt')!.async('text'), '1\n');
  assert.equal(await loaded.file('CPLSET/maxfps.txt')!.async('text'), '24\n');
});

test('built-in nosvs ZIP package inspects cleanly with matching entries', async () => {
  const raw = fs.readFileSync('cic_install-2026.12.16-nosvs.zip');
  const inspect = await inspectZipPackage(raw, 'cic_install-2026.12.16-nosvs.zip');
  assert.equal(inspect.trMatchedCount, inspect.trTotalCount);
});
