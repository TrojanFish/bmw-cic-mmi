/**
 * Byte-compatible TypeScript port of aa/tools/encdec_sh.py (EncDecSH.cpp).
 *
 * The BMW CIC head unit runs /fs/usb0/copie_scr.sh XOR-obfuscated with a
 * deterministic 32-bit PRNG seeded at 0x001BE3AC (first value discarded).
 * Because it is a stream XOR, transformCicScript is its own inverse.
 */

export const CIC_PRNG_INITIAL_SEED = 0x001be3ac;

export function transformCicScript(data: Uint8Array): Uint8Array {
  let seed = CIC_PRNG_INITIAL_SEED >>> 0;

  const prngRand = (): number => {
    const previous = seed;
    const r1a = ((seed >>> 1) | ((seed << 31) >>> 0)) >>> 0;
    const r3 = (((r1a >>> 16) & 0xff) + r1a) >>> 0;
    const r1b = (((r3 >>> 8) & 0xff) << 16) >>> 0;
    seed = (r3 - r1b) >>> 0;
    return previous;
  };

  prngRand(); // Discards first return value to match EncDecSH.cpp

  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    out[i] = data[i] ^ (prngRand() & 0xff);
  }
  return out;
}

export function encodeScriptText(plainText: string): Uint8Array {
  // Normalize CRLF -> LF so QNX ksh never sees stray carriage returns
  const normalized = plainText.replace(/\r\n/g, '\n');
  const bytes = new TextEncoder().encode(normalized);
  return transformCicScript(bytes);
}

export function decodeScriptBytes(encoded: Uint8Array): string {
  const plainBytes = transformCicScript(encoded);
  return new TextDecoder('utf-8', { fatal: false }).decode(plainBytes);
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const cleaned = hex.replace(/[^0-9a-fA-F]/g, '');
  if (cleaned.length % 2 !== 0) {
    throw new Error('Hex input must contain an even number of hexadecimal characters.');
  }
  const out = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function formatHexDump(bytes: Uint8Array, maxBytes = 256): string {
  const limit = Math.min(bytes.length, maxBytes);
  const lines: string[] = [];
  for (let offset = 0; offset < limit; offset += 16) {
    const slice = bytes.slice(offset, Math.min(offset + 16, limit));
    const addr = offset.toString(16).padStart(6, '0');
    const hexPart = Array.from(slice, (b) => b.toString(16).padStart(2, '0'))
      .join(' ')
      .padEnd(47, ' ');
    const asciiPart = Array.from(slice, (b) =>
      b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : '.'
    ).join('');
    lines.push(`${addr}  ${hexPart}  |${asciiPart}|`);
  }
  if (bytes.length > maxBytes) {
    lines.push(`... (${bytes.length - maxBytes} additional bytes not shown)`);
  }
  return lines.join('\n');
}

export interface ScriptPreset {
  id: string;
  name: string;
  sourcePath: string;
  description: string;
  content: string;
}

export const SCRIPT_PRESETS: ScriptPreset[] = [
  {
    id: 'cpl-install',
    name: 'CarPlay Installer',
    sourcePath: 'cpl/installer/copie_scr.plain.sh',
    description: 'Installs CPPlugin, libcicplay, CPLSET settings, and reboots CIC only if files changed.',
    content: `#!/bin/ksh
# CarPlay (CPPlugin) installer for the BMW CIC HIGH (encoded as /fs/usb0/copie_scr.sh).
PATH=/bin:/usr/bin:/sbin:/usr/sbin:/opt/bin:/mnt/EFS_RO/opt/bin:/mnt/EFS_RO/bin:/proc/boot
export PATH
umask 022
USB=/fs/usb0
PAY="$USB/CPL"
LOG="$USB/CPLINSTALL.TXT"
PLUG=/mnt/EFS_RO/Hmi/data/ro/Plugins
V=/tmp/cpl_dspload
[ -d "$PAY" ] || exit 0
VER=
[ -f "$USB/VERSION" ] && read VER <"$USB/VERSION"
echo "CarPlay installer \${VER:-(no VERSION on the stick)}" >"$LOG" || exit 80
exec >>"$LOG" 2>&1
cp "$PAY/dspload" "$V" && chmod 755 "$V" || exit 81
"$V" verify "$V" "$PAY/dspload" || exit 81
. "$PAY/install.sh"
if [ "$CHANGED" = 1 ]; then
    echo "INSTALLED_REBOOTING"
    "$V" sysreboot
else
    echo "UP_TO_DATE_NO_REBOOT"
fi
exit 0
`,
  },
  {
    id: 'aa-install',
    name: 'Android Auto Installer',
    sourcePath: 'aa/installer/copie_scr.plain.sh',
    description: 'Saves AALOGS/, installs AAPlugin + libcicaa + optional settings, patches DM642 DSP image.',
    content: `#!/bin/ksh
# AAPlugin installer for the BMW CIC HIGH (encoded as /fs/usb0/copie_scr.sh).
PATH=/bin:/usr/bin:/sbin:/usr/sbin:/opt/bin:/mnt/EFS_RO/opt/bin:/mnt/EFS_RO/bin:/proc/boot
export PATH
umask 022
USB=/fs/usb0
PAY="$USB/AAP"
LOG="$USB/AAINSTALL.TXT"
DIR=/mnt/hbdebug/aap
PLUG=/mnt/EFS_RO/Hmi/data/ro/Plugins
[ -d "$PAY" ] || exit 0
echo "AAPlugin installer" > "$LOG" || exit 80
exec >> "$LOG" 2>&1
mkdir -p "$DIR" || exit 82
for N in geom keymap vlead_ms video driver gps fullscreen; do
  [ -f "$USB/$N.txt" ] && cp "$USB/$N.txt" "$DIR/$N.txt"
done
sync
exit 0
`,
  },
  {
    id: 'fs0-dump',
    name: 'Read-Only FS0 Dump',
    sourcePath: 'cpl/tools/fs0_copie_scr.plain.sh',
    description: 'Read-only diagnostic stick that copies /dev/fs0 to CICVER/fs0.img to extract HmiMain and dvd_dm642.bin.',
    content: `#!/bin/ksh
# Read-only CIC flash dump (do NOT write to /dev/fs0*).
PATH=/bin:/usr/bin:/sbin:/usr/sbin:/proc/boot
export PATH
USB=/fs/usb0
OUT="$USB/CICVER"
mkdir -p "$OUT"
echo "Starting read-only /dev/fs0 dump" > "$USB/CICVER.TXT"
cp /dev/fs0 "$OUT/fs0.img" >> "$USB/CICVER.TXT" 2>&1
sync
echo "Dump complete" >> "$USB/CICVER.TXT"
exit 0
`,
  },
];
