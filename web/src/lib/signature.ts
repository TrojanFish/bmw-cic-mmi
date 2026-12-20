export const APP_SIGNATURE = '抖音SR' as const;
export const SIGNATURE_FILE_PATH = 'SIGNATURE.txt' as const;

export const LOCKED_SIGNATURE_META = Object.freeze({
  signature: APP_SIGNATURE,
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
