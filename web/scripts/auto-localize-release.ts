import fs from 'node:fs';
import path from 'node:path';
import {
  createDefaultCustomI18n,
  inspectZipPackage,
  patchZipPackage,
  suggestPatchedZipName,
} from '../src/lib/zipPatcher';
import { I18N_STYLE_PRESETS } from '../src/lib/i18nPresets';
import { APP_SIGNATURE } from '../src/lib/signature';

interface GhReleaseAsset {
  name: string;
  browser_download_url: string;
  url: string;
  size: number;
}

interface GhRelease {
  tag_name: string;
  name: string | null;
  html_url: string;
  assets: GhReleaseAsset[];
}

const REPO_PATTERN = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = 'true';
    }
  }
  return args;
}

function writeGhOutput(entries: Record<string, string>): void {
  const outPath = process.env.GITHUB_OUTPUT;
  if (!outPath) return;
  const lines = Object.entries(entries).map(([k, v]) => `${k}=${v.replace(/[\r\n]+/g, ' ')}`);
  fs.appendFileSync(outPath, `${lines.join('\n')}\n`, 'utf8');
}

function ghHeaders(accept = 'application/vnd.github+json'): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: accept,
    'User-Agent': 'bmw-cic-mmi-auto-localizer',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function resolvePreset(presetId: string) {
  const preset = I18N_STYLE_PRESETS.find((p) => p.id === presetId) ?? I18N_STYLE_PRESETS[0];
  return {
    preset,
    custom: preset.build(createDefaultCustomI18n()),
  };
}

function buildReleaseNotes(params: {
  sourceTag?: string;
  sourceRepo?: string;
  sourceUrl?: string;
  presetName: string;
  inputName: string;
  outputName: string;
  trPatchedCount: number;
  trTotalCount: number;
  trAll7Count: number;
  trPartialCount: number;
  copiesFitted: number;
  warnings: string[];
}): string {
  const lines = [
    `自动汉化发布包 · 签名：**${APP_SIGNATURE}**`,
    '',
  ];
  if (params.sourceRepo && params.sourceTag) {
    lines.push(
      `- 上游版本：\`${params.sourceRepo}\` \`${params.sourceTag}\`${params.sourceUrl ? ` ([查看原 Release](${params.sourceUrl}))` : ''}`,
    );
  }
  lines.push(
    `- 原始文件：\`${params.inputName}\``,
    `- 输出文件：\`${params.outputName}\``,
    `- 文案风格：${params.presetName}`,
    `- 汉化统计：状态提示 **${params.trPatchedCount}/${params.trTotalCount}**（全 7 槽 ${params.trAll7Count}，部分槽 ${params.trPartialCount}），按键槽位 **${params.copiesFitted}/8**`,
    `- 固定签名：\`${APP_SIGNATURE}\`（已写入包内 \`SIGNATURE.txt\`）`,
  );
  if (params.warnings.length > 0) {
    lines.push('', '### 注意事项', ...params.warnings.map((w) => `- ${w}`));
  }
  return `${lines.join('\n')}\n`;
}

async function patchBufferAndWrite(params: {
  rawBuffer: Uint8Array;
  inputFilename: string;
  outDir: string;
  presetId: string;
  outputName?: string;
  sourceTag?: string;
  sourceRepo?: string;
  sourceUrl?: string;
}) {
  const inspect = await inspectZipPackage(params.rawBuffer, path.basename(params.inputFilename));
  if (inspect.trMatchedCount === 0) {
    throw new Error(
      `安装包 ${params.inputFilename} 未匹配到任何可汉化的 kCplTr 词条（上游可能已更改二进制结构），已安全中止发布。`,
    );
  }

  const { preset, custom } = resolvePreset(params.presetId);
  const safeOutName = path.basename(
    params.outputName?.trim() || suggestPatchedZipName(inspect.filename),
  );
  const result = await patchZipPackage(inspect, custom, safeOutName);

  if (result.errors.length > 0) {
    throw new Error(`汉化打包校验失败：\n${result.errors.map((e) => `- ${e}`).join('\n')}`);
  }

  fs.mkdirSync(params.outDir, { recursive: true });
  const assetPath = path.join(params.outDir, path.basename(result.outputFilename));
  fs.writeFileSync(assetPath, result.outputBytes);

  const notes = buildReleaseNotes({
    sourceTag: params.sourceTag,
    sourceRepo: params.sourceRepo,
    sourceUrl: params.sourceUrl,
    presetName: preset.name,
    inputName: inspect.filename,
    outputName: result.outputFilename,
    trPatchedCount: result.trPatchedCount,
    trTotalCount: inspect.trTotalCount,
    trAll7Count: result.trAll7Count,
    trPartialCount: result.trPartialCount,
    copiesFitted: result.wordsReport.copiesFitted,
    warnings: result.warnings,
  });
  const notesPath = path.join(params.outDir, 'release-notes.md');
  fs.writeFileSync(notesPath, notes, 'utf8');

  console.log(
    `[OK] 已生成 ${assetPath}（${result.outputBytes.byteLength} B），汉化 ${result.trPatchedCount}/${inspect.trTotalCount} 条，签名：${result.signature}`,
  );
  if (result.warnings.length > 0) {
    for (const w of result.warnings) {
      console.warn(`[WARN] ${w}`);
    }
  }

  return { inspect, result, assetPath, notesPath, preset };
}

function pickZipAsset(assets: GhReleaseAsset[]): GhReleaseAsset | null {
  const preferred = assets.find((a) => /^cic_install.*\.zip$/i.test(a.name) && !/-zh\.zip$/i.test(a.name));
  if (preferred) return preferred;
  const fallback = assets.find((a) => /\.zip$/i.test(a.name) && !/recovery/i.test(a.name) && !/-zh\.zip$/i.test(a.name));
  return fallback ?? null;
}

async function fetchJson<T>(url: string): Promise<T> {
  const resp = await fetch(url, { headers: ghHeaders() });
  if (!resp.ok) {
    throw new Error(`GitHub API 请求失败 (${resp.status}): ${url}`);
  }
  return (await resp.json()) as T;
}

async function releaseTagExists(repo: string, tag: string): Promise<boolean> {
  const url = `https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`;
  const resp = await fetch(url, { headers: ghHeaders() });
  if (resp.status === 404) return false;
  if (!resp.ok) {
    throw new Error(`检查目标 Release 失败 (${resp.status}): ${tag}`);
  }
  return true;
}

async function run(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const outDir = path.resolve(args.out || process.env.OUT_DIR || 'dist-release');
  const presetId = args.preset || process.env.PRESET || 'default-zh';

  // Local file mode: npm run localize-zip -- --input cic_install-2026.12.16.zip
  if (args.input) {
    const inputPath = path.resolve(args.input);
    const raw = fs.readFileSync(inputPath);
    await patchBufferAndWrite({
      rawBuffer: new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength),
      inputFilename: path.basename(inputPath),
      outDir,
      presetId,
      outputName: args['output-name'],
    });
    return;
  }

  // GitHub Release sync mode
  const upstreamRepo = (args.upstream || process.env.UPSTREAM_REPO || '').trim();
  const targetRepo = (args.target || process.env.TARGET_REPO || process.env.GITHUB_REPOSITORY || '').trim();
  const requestedTag = (args.tag || process.env.TAG || '').trim();
  const force = args.force === 'true' || process.env.FORCE === 'true';

  if (!upstreamRepo) {
    console.log('[SKIP] 未配置 UPSTREAM_REPO 仓库变量，请在 GitHub Settings → Actions → Variables 中设置源头仓库（如 owner/repo）。');
    writeGhOutput({ should_release: 'false', reason: 'missing_upstream_repo' });
    return;
  }
  if (!REPO_PATTERN.test(upstreamRepo)) {
    throw new Error(`UPSTREAM_REPO 格式无效：${upstreamRepo}（应为 owner/repo）`);
  }
  if (targetRepo && !REPO_PATTERN.test(targetRepo)) {
    throw new Error(`TARGET_REPO 格式无效：${targetRepo}（应为 owner/repo）`);
  }

  const releaseUrl = requestedTag
    ? `https://api.github.com/repos/${upstreamRepo}/releases/tags/${encodeURIComponent(requestedTag)}`
    : `https://api.github.com/repos/${upstreamRepo}/releases/latest`;
  const upstreamRelease = await fetchJson<GhRelease>(releaseUrl);

  const releaseTag = upstreamRelease.tag_name.endsWith('-zh')
    ? upstreamRelease.tag_name
    : `${upstreamRelease.tag_name}-zh`;

  if (targetRepo && !force) {
    const exists = await releaseTagExists(targetRepo, releaseTag);
    if (exists) {
      console.log(`[SKIP] 目标仓库 ${targetRepo} 已存在汉化版 Release: ${releaseTag}`);
      writeGhOutput({ should_release: 'false', release_tag: releaseTag, reason: 'already_exists' });
      return;
    }
  }

  const asset = pickZipAsset(upstreamRelease.assets);
  if (!asset) {
    console.log(`[SKIP] 上游 Release ${upstreamRelease.tag_name} 中未找到可汉化的 ZIP 安装包。`);
    writeGhOutput({ should_release: 'false', release_tag: releaseTag, reason: 'no_zip_asset' });
    return;
  }

  console.log(`[INFO] 正在下载上游安装包：${upstreamRepo} ${upstreamRelease.tag_name} / ${asset.name}`);
  const dlResp = await fetch(asset.url, {
    headers: ghHeaders('application/octet-stream'),
    redirect: 'follow',
  });
  if (!dlResp.ok) {
    throw new Error(`下载安装包失败 (${dlResp.status}): ${asset.name}`);
  }
  const arrayBuf = await dlResp.arrayBuffer();

  const { result, assetPath, notesPath } = await patchBufferAndWrite({
    rawBuffer: new Uint8Array(arrayBuf),
    inputFilename: asset.name,
    outDir,
    presetId,
    sourceTag: upstreamRelease.tag_name,
    sourceRepo: upstreamRepo,
    sourceUrl: upstreamRelease.html_url,
  });

  writeGhOutput({
    should_release: 'true',
    release_tag: releaseTag,
    release_title: `${upstreamRelease.name || upstreamRelease.tag_name} 汉化版 (${APP_SIGNATURE})`,
    asset_path: assetPath,
    asset_name: result.outputFilename,
    notes_path: notesPath,
  });
}

run().catch((err) => {
  console.error(`[ERROR] ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
