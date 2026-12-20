export const APP_SIGNATURE = '抖音SR' as const;
export const MENU_TRANSLATOR_TAG = 'SR翻译' as const;
export const MENU_TRANSLATOR_PREFIX = `${MENU_TRANSLATOR_TAG} · ` as const;
export const SIGNATURE_FILE_PATH = 'SIGNATURE.txt' as const;
export const INSTALL_GUIDE_FILE_PATH = '安装说明.txt' as const;

export const LOCKED_SIGNATURE_META = Object.freeze({
  signature: APP_SIGNATURE,
  menuTranslator: MENU_TRANSLATOR_TAG,
  filePath: SIGNATURE_FILE_PATH,
  editable: false as const,
});

export function buildSignatureFileContent(sourceFilename?: string): string {
  const lines = [
    `签名：${APP_SIGNATURE}`,
    '来源：BMW CIC MMI 中文工作台',
  ];
  if (sourceFilename) {
    lines.push(`源安装包：${sourceFilename}`);
  }
  return `${lines.join('\n')}\n`;
}

export interface InstallGuideOptions {
  sourceFilename: string;
  outputFilename: string;
  pluginTitle: string;
  trPatchedCount: number;
  trTotalCount: number;
  forceLangChannel: boolean;
  cplStickFiles?: ReadonlyArray<{ path: string; content: string }>;
}

function readStickValue(
  files: ReadonlyArray<{ path: string; content: string }>,
  filePath: string,
): string | null {
  const found = files.find((f) => f.path === filePath);
  return found ? found.content.trim() : null;
}

export function buildInstallGuideContent(opts: InstallGuideOptions): string {
  const lines: string[] = [
    '====================================',
    `BMW CIC CarPlay 汉化安装包说明`,
    `签名：${APP_SIGNATURE}`,
    '====================================',
    '',
    '【一、安装包信息】',
    `- 源安装包：${opts.sourceFilename}`,
    `- 导出文件名：${opts.outputFilename}`,
    `- 菜单入口标题：${opts.pluginTitle}`,
    `- 中文状态词条：${opts.trPatchedCount}/${opts.trTotalCount} 条`,
    `- 语言通道锁定：${opts.forceLangChannel ? '已锁定 lang=1（所有区域 CIC 均显示中文）' : '未锁定（按原厂语言槽匹配）'}`,
    `- 固定签名：${APP_SIGNATURE}（详见根目录 ${SIGNATURE_FILE_PATH}）`,
    '',
    '【二、装前必查：CIC 编码】',
    '安装前或安装后，请使用 NCS Expert（E 系）/ E-Sys / BimmerCode（F 系）确认以下编码：',
    '- REMOTE_HMI = aktiv          （必须：让插件出现在多媒体菜单）',
    '- SVS        = aktiv          （必须：语音与通话音频/麦克风）',
    '- MIC_OVER_MOST               （按原车麦克风接线二选一）',
    '    * 经 Combox/TCU/ULF MOST 总线：aktiv',
    '    * 直连 CIC 主机：nicht_aktiv',
    '',
    '【三、U 盘刷入简要步骤】',
    '1. 准备一个 FAT32 格式 U 盘，将本压缩包内全部文件和文件夹解压到 U 盘根目录。',
    '   （根目录应直接看到 copie_scr.sh、CPL/、CPLSET/、INSTMENU/ 等）',
    '2. 插入手套箱 USB 接口（注意是手套箱，不是扶手箱），在菜单中选择安装 CarPlay。',
    '3. 安装完成后按提示重启 CIC 主机，进入「多媒体」菜单即可看到插件入口。',
  ];

  if (opts.cplStickFiles && opts.cplStickFiles.length > 0) {
    const name = readStickValue(opts.cplStickFiles, 'CPLSET/name.txt') ?? '默认';
    const maxFps = readStickValue(opts.cplStickFiles, 'CPLSET/maxfps.txt') ?? '默认';
    const drive = readStickValue(opts.cplStickFiles, 'CPLSET/drive.txt');
    const driveLabel = drive === '1' ? '右舵 (RHD)' : drive === '0' ? '左舵 (LHD)' : '默认';
    const autoStart = opts.cplStickFiles.some((f) => f.path === 'CPLSET/autostart.on')
      ? '开'
      : opts.cplStickFiles.some((f) => f.path === 'CPLSET/autostart.off')
        ? '关'
        : '默认';
    const logs = opts.cplStickFiles.some((f) => f.path === 'CPLSET/logs.on')
      ? '开'
      : opts.cplStickFiles.some((f) => f.path === 'CPLSET/logs.off')
        ? '关'
        : '默认';
    const nosvs = opts.cplStickFiles.some((f) => f.path === 'CPLSET/nosvs.on') ? '已启用 (nosvs.on)' : '未启用';

    lines.push(
      '',
      `【四、已随包同步的 CPLSET/ U 盘配置（${opts.cplStickFiles.length} 个文件）】`,
      `- 蓝牙/Wi-Fi 名称：${name}`,
      `- 最高帧率上限：${maxFps} fps`,
      `- 方向盘舵向：${driveLabel}`,
      `- 自动启动：${autoStart}`,
      `- 诊断日志：${logs}`,
      `- 无 SVS 回退：${nosvs}`,
      '- 按键映射：已写入 CPLSET/buttons.txt',
    );
  } else {
    lines.push(
      '',
      '【四、CPLSET/ U 盘配置】',
      '- 保留源安装包原有 CPLSET/ 设置，未做改动。',
    );
  }

  lines.push(
    '',
    '【五、注意事项】',
    '- 如无声音或菜单未显示，请先复核 REMOTE_HMI、SVS 与 MIC_OVER_MOST 编码。',
    '- 严禁随意删除或替换包内 .so 文件；本包已通过 ELF 等长校验。',
    `- 汉化与打包签名：${APP_SIGNATURE}`,
    '',
  );

  return lines.join('\n');
}
