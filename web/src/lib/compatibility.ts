/**
 * Supported BMW CIC HIGH HmiMain firmware builds and DM642 DSP images
 * sourced directly from aa/README.md, cpl/README.md, and com/c64avc/README.md.
 */

export type DspImageSize = '2026684' | '2356132' | '2362232' | '2362340' | '2363004';
export type CicSeries = 'L6' | 'L5';
export type PluginSupportFilter = 'all' | 'carplay' | 'android-auto' | 'both';

export interface HmiMainBuild {
  id: string;
  buildName: string;
  series: CicSeries;
  releaseDate: string;
  dspImage: DspImageSize;
  carPlaySupported: boolean;
  androidAutoSupported: boolean;
  notes: string;
  notesZh: string;
}

export const HMIMAIN_BUILDS: HmiMainBuild[] = [
  {
    id: 'l6-0947b',
    buildName: 'CIC_L6_Release B1003-500-0947B Build 51',
    series: 'L6',
    releaseDate: '2009/11/13',
    dspImage: '2026684',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'Early CIC HIGH release (DSP Sep 4 2009).',
    notesZh: '早期 CIC HIGH 固件（2009 年 9 月 DSP 镜像）。',
  },
  {
    id: 'l6-1019c',
    buildName: 'CIC_L6_1009 B1009-500-1019C Build 91',
    series: 'L6',
    releaseDate: '2010/05/06',
    dspImage: '2356132',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1009 branch.',
    notesZh: 'L6 1009 分支固件。',
  },
  {
    id: 'l6-1023aj',
    buildName: 'CIC_L6_1009 B1009-500-1023AJ Build 100',
    series: 'L6',
    releaseDate: '2010/06/09',
    dspImage: '2356132',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1009 branch.',
    notesZh: 'L6 1009 分支固件。',
  },
  {
    id: 'l6-1023b',
    buildName: 'CIC_L6_1009 B1009-500-1023B Build 103',
    series: 'L6',
    releaseDate: '2010/06/14',
    dspImage: '2362232',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'DSP 3.92 image.',
    notesZh: 'DSP 3.92 镜像版本。',
  },
  {
    id: 'l6-1023bj',
    buildName: 'CIC_L6_1009 B1009-500-1023BJ Build 106',
    series: 'L6',
    releaseDate: '2010/07/01',
    dspImage: '2356132',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1009 branch.',
    notesZh: 'L6 1009 分支固件。',
  },
  {
    id: 'l6-1023c',
    buildName: 'CIC_L6_1009 B1009-500-1023C Build 107',
    series: 'L6',
    releaseDate: '2010/07/01',
    dspImage: '2362340',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'DSP 4.01 image.',
    notesZh: 'DSP 4.01 镜像版本。',
  },
  {
    id: 'l6-1048a',
    buildName: 'CIC_L6_1103 B1103-500-1048A Build 43',
    series: 'L6',
    releaseDate: '2010/11/26',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: true,
    notes: 'CIC C16A (E9x LCI). Supported by CarPlay and Android Auto.',
    notesZh: 'CIC C16A（E9x LCI），同时支持 CarPlay 与 Android Auto。',
  },
  {
    id: 'l6-1049a',
    buildName: 'CIC_L6_1103 B1103-500-1049A Build 44',
    series: 'L6',
    releaseDate: '2010/12/03',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1103 branch.',
    notesZh: 'L6 1103 分支固件。',
  },
  {
    id: 'l6-1121a',
    buildName: 'CIC_L6_1107 B1107-501-1121A Build 11',
    series: 'L6',
    releaseDate: '2011/05/20',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: true,
    notes: 'CIC C1A (tested on E60 LCI). Supported by CarPlay and Android Auto.',
    notesZh: 'CIC C1A（E60 LCI 实测），同时支持 CarPlay 与 Android Auto。',
  },
  {
    id: 'l6-1123b',
    buildName: 'CIC_L6_1107 B1107-501-1123B Build 14',
    series: 'L6',
    releaseDate: '2011/06/06',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1107 branch.',
    notesZh: 'L6 1107 分支固件。',
  },
  {
    id: 'l6-1123c',
    buildName: 'CIC_L6_1107 B1107-501-1123C Build 15',
    series: 'L6',
    releaseDate: '2011/07/12',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1107 branch.',
    notesZh: 'L6 1107 分支固件。',
  },
  {
    id: 'l6-1123i',
    buildName: 'CIC_L6_1107 B1107-501-1123I Build 23',
    series: 'L6',
    releaseDate: '2011/08/31',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1107 branch.',
    notesZh: 'L6 1107 分支固件。',
  },
  {
    id: 'l6-1123l',
    buildName: 'CIC_L6_1107 B1107-501-1123L Build 32',
    series: 'L6',
    releaseDate: '2011/10/21',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1107 branch.',
    notesZh: 'L6 1107 分支固件。',
  },
  {
    id: 'l6-1123q',
    buildName: 'CIC_L6_1107 B1107-501-1123Q Build 41',
    series: 'L6',
    releaseDate: '2012/01/12',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1107 branch.',
    notesZh: 'L6 1107 分支固件。',
  },
  {
    id: 'l6-1123s',
    buildName: 'CIC_L6_1107 B1107-501-1123S Build 46',
    series: 'L6',
    releaseDate: '2012/04/05',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1107 branch.',
    notesZh: 'L6 1107 分支固件。',
  },
  {
    id: 'l6-1135a',
    buildName: 'CIC_L6_1203 B1203-490-1135A Build 68',
    series: 'L6',
    releaseDate: '2011/08/31',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1203 branch.',
    notesZh: 'L6 1203 分支固件。',
  },
  {
    id: 'l6-1143a',
    buildName: 'CIC_L6_1203 B1203-490-1143A Build 72',
    series: 'L6',
    releaseDate: '2011/10/21',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1203 branch.',
    notesZh: 'L6 1203 分支固件。',
  },
  {
    id: 'l6-1215a',
    buildName: 'CIC_L6_1203 B1203-490-1215A Build 105',
    series: 'L6',
    releaseDate: '2012/04/05',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'L6 1203 branch.',
    notesZh: 'L6 1203 分支固件。',
  },
  {
    id: 'l5-1121a',
    buildName: 'CIC_L5_1107 B1107-501-1121A Build 12',
    series: 'L5',
    releaseDate: '2011/05/20',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'F-series L5 1107 build.',
    notesZh: 'F 系 L5 1107 固件。',
  },
  {
    id: 'l5-1207a',
    buildName: 'CIC_L5_1203 B1203-490-1207A Build 77',
    series: 'L5',
    releaseDate: '2012/02/09',
    dspImage: '2363004',
    carPlaySupported: true,
    androidAutoSupported: false,
    notes: 'F-series L5 1203 build.',
    notesZh: 'F 系 L5 1203 固件。',
  },
  {
    id: 'e9x-9283417a',
    buildName: 'HmiMain 9283417A (CIC C1A Reference)',
    series: 'L6',
    releaseDate: '2011/05/20',
    dspImage: '2363004',
    carPlaySupported: false,
    androidAutoSupported: true,
    notes: 'Primary AAPlugin reference build tested on E9x (includes MMI language proxy addresses).',
    notesZh: 'AAPlugin 主参考固件（E9x 实测，含 MMI 语言代理地址）。',
  },
];

export const DSP_IMAGE_OPTIONS: DspImageSize[] = [
  '2363004',
  '2356132',
  '2362340',
  '2362232',
  '2026684',
];

export interface CompatibilityFilters {
  query: string;
  dspImage: DspImageSize | 'all';
  series: CicSeries | 'all';
  plugin: PluginSupportFilter;
}

export function filterHmiBuilds(
  builds: HmiMainBuild[],
  filters: CompatibilityFilters
): HmiMainBuild[] {
  const q = filters.query.trim().toLowerCase();
  return builds.filter((b) => {
    if (filters.dspImage !== 'all' && b.dspImage !== filters.dspImage) {
      return false;
    }
    if (filters.series !== 'all' && b.series !== filters.series) {
      return false;
    }
    if (filters.plugin === 'carplay' && !b.carPlaySupported) {
      return false;
    }
    if (filters.plugin === 'android-auto' && !b.androidAutoSupported) {
      return false;
    }
    if (filters.plugin === 'both' && !(b.carPlaySupported && b.androidAutoSupported)) {
      return false;
    }
    if (q) {
      const hay = `${b.buildName} ${b.releaseDate} ${b.dspImage} ${b.series} ${b.notes} ${b.notesZh}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export type MicWiring = 'most' | 'direct';

export interface CicCodingEntry {
  parameter: string;
  value: string;
  required: boolean;
  reason: string;
  reasonZh: string;
}

export function getCicCodingChecklist(micWiring: MicWiring): CicCodingEntry[] {
  return [
    {
      parameter: 'REMOTE_HMI',
      value: 'aktiv',
      required: true,
      reason: 'Required for HmiMain to load plugins (otherwise installed plugins do not appear in Multimedia).',
      reasonZh: '必须启用，否则 HmiMain 不会加载插件，多媒体菜单中不显示 CarPlay / AA 入口。',
    },
    {
      parameter: 'SVS',
      value: 'aktiv',
      required: true,
      reason: 'Required for voice/call audio and microphone routing in CarPlay.',
      reasonZh: 'CarPlay 语音、Siri 与通话音频/麦克风通道所需（未开通可改用 nosvs 安装包）。',
    },
    {
      parameter: 'MIC_OVER_MOST',
      value: micWiring === 'most' ? 'aktiv' : 'nicht_aktiv',
      required: false,
      reason:
        micWiring === 'most'
          ? 'Microphone connects through Combox / TCU / ULF over the MOST fiber bus.'
          : 'Microphone is wired directly to the BMW CIC head unit quadlock.',
      reasonZh:
        micWiring === 'most'
          ? '麦克风经 MOST 光纤总线连接至 Combox / TCU / ULF 模块。'
          : '麦克风直接接入宝马 CIC 主机后部四方插头。',
    },
  ];
}
