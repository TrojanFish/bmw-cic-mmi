// Auto-synced from cpl/src/cic/cpl_i18n.h (CPL 2026.12.16) and aa/src/plugin/aap_i18n.h (AA 1.1.2).
// Keeps the BMW CIC menu preview 100% identical to the compiled head-unit strings.

export interface I18nEntry {
  id: string;
  en: string;
  zh: string;
}

export const CPL_VERSION = '2026.12.16';
export const AA_VERSION = '1.1.2';

export const CPL_WORDS = {
  en: {
    connect: 'Connect',
    disconnect: 'Disconnect',
    autoOpen: 'Auto-open',
    logging: 'Logging',
    setAuto: 'Auto:',
    setLog: ' Log:',
    on: 'on',
    off: 'off',
    wait: 'wait',
    crash: 'crash',
    noHmi: 'noHMI',
    noUsb: 'noUSB',
    pause: 'pause',
  },
  zh: {
    connect: '连接',
    disconnect: '断开连接',
    autoOpen: '自动打开',
    logging: '日志记录',
    setAuto: '自动:',
    setLog: ' 日志:',
    on: '开',
    off: '关',
    wait: '等待',
    crash: '崩溃',
    noHmi: '无HMI',
    noUsb: '无USB',
    pause: '暂停',
  },
} as const;

export const CPL_STATUS_ENTRIES: I18nEntry[] = [
  {
    "id": "CPL_MSG_LOGS_ON",
    "en": "Logs ON",
    "zh": "日志已开启"
  },
  {
    "id": "CPL_MSG_LOGS_OFF",
    "en": "Logs OFF",
    "zh": "日志已关闭"
  },
  {
    "id": "CPL_MSG_LIB_MISSING",
    "en": "Corrupt Install",
    "zh": "安装文件损坏"
  },
  {
    "id": "CPL_MSG_LIB_INCOMPATIBLE",
    "en": "Unsupported Install",
    "zh": "安装版本不支持"
  },
  {
    "id": "CPL_MSG_UNSUPPORTED_VERSION",
    "en": "Unsupported Version",
    "zh": "不支持当前 CIC 版本"
  },
  {
    "id": "CPL_MSG_CONNECT_USB",
    "en": "Connect iPhone via USB",
    "zh": "请通过 USB 连接 iPhone"
  },
  {
    "id": "CPL_MSG_CONNECT_AUTO",
    "en": "Starting CarPlay...",
    "zh": "正在启动 CarPlay..."
  },
  {
    "id": "CPL_MSG_ALREADY_RUNNING",
    "en": "Already running",
    "zh": "已在运行中"
  },
  {
    "id": "CPL_MSG_START_ERROR",
    "en": "CarPlay failed to start",
    "zh": "CarPlay 启动失败"
  },
  {
    "id": "CPL_MSG_THREAD_ERROR",
    "en": "Thread error",
    "zh": "线程出错"
  },
  {
    "id": "CPL_MSG_CLOSING",
    "en": "Closing...",
    "zh": "正在关闭..."
  },
  {
    "id": "CPL_MSG_DSP_LINK_FAILED",
    "en": "Video link failed",
    "zh": "视频通道连接失败"
  },
  {
    "id": "CPL_MSG_CIC_NOT_RESPONDING_RETRY",
    "en": "Not responding, try again",
    "zh": "车机无响应，请重试"
  },
  {
    "id": "CPL_MSG_CIC_NOT_RESPONDING",
    "en": "Not responding",
    "zh": "车机无响应"
  },
  {
    "id": "CPL_MSG_CIC_NO_COMMUNICATION",
    "en": "Cannot communicate",
    "zh": "无法与车机通信"
  },
  {
    "id": "CPL_MSG_CIC_THREAD",
    "en": "CIC thread error",
    "zh": "CIC 线程出错"
  },
  {
    "id": "CPL_MSG_HMI_THREAD",
    "en": "HMI thread error",
    "zh": "HMI 线程出错"
  },
  {
    "id": "CPL_MSG_WRONG_HMI_THREAD",
    "en": "Wrong HMI thread",
    "zh": "HMI 线程不匹配"
  },
  {
    "id": "CPL_MSG_HMIMAIN_DIFFERENT",
    "en": "HmiMain not compatible",
    "zh": "HmiMain 版本不兼容"
  },
  {
    "id": "CPL_MSG_AUDIO_SERVICE_MISSING",
    "en": "No audio service",
    "zh": "缺少音频服务"
  },
  {
    "id": "CPL_MSG_SERVICE_LAYOUT",
    "en": "Audio service mismatch",
    "zh": "音频服务结构不匹配"
  },
  {
    "id": "CPL_MSG_LISTENER_FAILED",
    "en": "Listener failed",
    "zh": "事件监听注册失败"
  },
  {
    "id": "CPL_MSG_ACTION_THREAD",
    "en": "Wrong thread (action)",
    "zh": "操作线程不匹配"
  },
  {
    "id": "CPL_MSG_CALLBACK_THREAD",
    "en": "Wrong thread (callback)",
    "zh": "回调线程不匹配"
  },
  {
    "id": "CPL_MSG_SOURCE_REFUSED",
    "en": "Video source refused",
    "zh": "视频源被拒绝"
  },
  {
    "id": "CPL_MSG_SOURCE_NO_ANSWER",
    "en": "Video source timeout",
    "zh": "视频源无响应"
  },
  {
    "id": "CPL_MSG_SOURCE_IN_USE",
    "en": "Video source in use, pick another source",
    "zh": "视频源被占用，请切换其他音源"
  },
  {
    "id": "CPL_MSG_INPUT_FAILED",
    "en": "Video input failed",
    "zh": "视频输入失败"
  },
  {
    "id": "CPL_MSG_INPUT_NOT_READY",
    "en": "Video input not ready, try again",
    "zh": "视频输入未就绪，请重试"
  },
  {
    "id": "CPL_MSG_SOURCE_LATE",
    "en": "Video source late, try again",
    "zh": "视频源响应超时，请重试"
  },
  {
    "id": "CPL_MSG_DISC_PLAYING",
    "en": "Disc playing, pick another source",
    "zh": "正在播放光盘，请切换其他音源"
  },
  {
    "id": "CPL_MSG_CIC_SLOW",
    "en": "CIC slow, try again",
    "zh": "车机响应较慢，请重试"
  },
  {
    "id": "CPL_MSG_OPERATION_FAILED",
    "en": "Operation failed",
    "zh": "操作失败"
  },
  {
    "id": "CPL_MSG_LIVE_START_FAILED",
    "en": "Video helper failed",
    "zh": "视频服务启动失败"
  },
  {
    "id": "CPL_MSG_LIVE_ENDED",
    "en": "Video helper ended",
    "zh": "视频服务已退出"
  },
  {
    "id": "CPL_MSG_LIVE_OTHER",
    "en": "Video in use",
    "zh": "视频通道正被其他程序占用"
  },
  {
    "id": "CPL_MSG_LAYER_BUSY",
    "en": "Video layer busy",
    "zh": "视频图层被占用"
  },
  {
    "id": "CPL_MSG_PIC_NO_ROUTE",
    "en": "No picture: no DSP route",
    "zh": "无画面: 缺少 DSP 通道"
  },
  {
    "id": "CPL_MSG_PIC_NO_LAYERMGR",
    "en": "No picture: no layer manager",
    "zh": "无画面: 缺少图层管理"
  },
  {
    "id": "CPL_MSG_PIC_SETUP_FAILED",
    "en": "No picture: setup failed",
    "zh": "无画面: 图层初始化失败"
  },
  {
    "id": "CPL_MSG_PIC_LAYER_REFUSED",
    "en": "No picture: layer refused",
    "zh": "无画面: 视频图层被拒绝"
  },
  {
    "id": "CPL_MSG_PIC_TIMEOUT",
    "en": "No picture: timeout",
    "zh": "无画面: 等待超时"
  },
  {
    "id": "CPL_MSG_PIC_LOST",
    "en": "Picture lost",
    "zh": "视频画面已丢失"
  },
  {
    "id": "CPL_MSG_PIC_NONE",
    "en": "No picture",
    "zh": "无画面输出"
  },
  {
    "id": "CPL_MSG_PLAYER_STOPPED",
    "en": "Stopped",
    "zh": "已停止"
  },
  {
    "id": "CPL_MSG_PLAYER_ERROR",
    "en": "Stopped (error)",
    "zh": "出错已停止"
  },
  {
    "id": "CPL_MSG_PLAYER_STOPPING",
    "en": "Stopping...",
    "zh": "正在停止..."
  },
  {
    "id": "CPL_MSG_PLAYER_PREPARING",
    "en": "Preparing...",
    "zh": "正在准备..."
  },
  {
    "id": "CPL_MSG_PLAYER_AUDIO",
    "en": "Connecting audio...",
    "zh": "正在连接音频..."
  },
  {
    "id": "CPL_MSG_PLAYER_PICTURE",
    "en": "Preparing picture...",
    "zh": "正在加载画面..."
  },
  {
    "id": "CPL_MSG_PLAYER_WAIT",
    "en": "Waiting for CIC...",
    "zh": "正在等待车机..."
  },
  {
    "id": "CPL_MSG_PLAYER_UNKNOWN",
    "en": "Unknown player",
    "zh": "未知播放器"
  },
  {
    "id": "CPL_MSG_PLAYER_STILL_CLOSING",
    "en": "Still closing, try again",
    "zh": "仍在关闭中，请重试"
  },
  {
    "id": "CPL_MSG_PLAYER_CLOSE_PENDING",
    "en": "Close pending",
    "zh": "等待关闭"
  },
  {
    "id": "CPL_MSG_PLAYER_CLOSE_UNCONFIRMED",
    "en": "Close not confirmed, try again",
    "zh": "关闭未确认，请重试"
  },
  {
    "id": "CPL_MSG_PLAYER_CLOSE_REFUSED",
    "en": "Close refused, try again",
    "zh": "关闭被拒绝，请重试"
  },
  {
    "id": "CPL_MSG_PLAYER_CONFIRM_TIMEOUT",
    "en": "CIC timeout",
    "zh": "车机确认超时"
  },
  {
    "id": "CPL_MSG_PLAYER_HELPER_ERROR",
    "en": "Player error",
    "zh": "播放器出错"
  },
  {
    "id": "CPL_MSG_PLAYER_PREPARE_TIMEOUT",
    "en": "Video timeout",
    "zh": "视频通道无响应"
  },
  {
    "id": "CPL_MSG_NOTE_NO_CAMERA_GUARD",
    "en": "No camera guard",
    "zh": "无倒车影像避让"
  },
  {
    "id": "CPL_MSG_NOTE_MIC_REFUSED",
    "en": "Microphone refused",
    "zh": "麦克风被拒绝"
  },
  {
    "id": "CPL_MSG_NOTE_SOUND_LOST",
    "en": "Sound lost, reopen CarPlay",
    "zh": "声音中断，请重新打开 CarPlay"
  },
  {
    "id": "CPL_MSG_NOTE_DECODER_NO_START",
    "en": "No sound: decoder did not start",
    "zh": "无声音: 解码器未启动"
  },
  {
    "id": "CPL_MSG_NOTE_DECODER_FAILED",
    "en": "No sound: decoder failed",
    "zh": "无声音: 解码器故障"
  },
  {
    "id": "CPL_MSG_STATE_WAITING",
    "en": "Waiting for iPhone",
    "zh": "正在等待 iPhone"
  },
  {
    "id": "CPL_MSG_STATE_CONNECTED",
    "en": "iPhone connected",
    "zh": "iPhone 已连接"
  },
  {
    "id": "CPL_MSG_STATE_VERIFIED",
    "en": "iPhone verified",
    "zh": "iPhone 验证通过"
  },
  {
    "id": "CPL_MSG_STATE_SETTING_UP",
    "en": "Setting up...",
    "zh": "正在配置连接..."
  },
  {
    "id": "CPL_MSG_STATE_RUNNING",
    "en": "CarPlay running",
    "zh": "CarPlay 运行中"
  },
  {
    "id": "CPL_MSG_STATE_DISCONNECTED",
    "en": "iPhone disconnected",
    "zh": "iPhone 已断开"
  },
  {
    "id": "CPL_MSG_USB_RESTARTING",
    "en": "Restarting USB...",
    "zh": "正在重启 USB..."
  },
  {
    "id": "CPL_MSG_NO_IPHONE",
    "en": "No iPhone",
    "zh": "未检测到 iPhone"
  },
  {
    "id": "CPL_MSG_MFI_MISSING",
    "en": "Invalid Certificate",
    "zh": "证书无效"
  },
  {
    "id": "CPL_MSG_AIRPLAY_ERROR",
    "en": "Connection error",
    "zh": "连接失败"
  },
  {
    "id": "CPL_MSG_IPHONE_NO_CONNECT",
    "en": "iPhone did not connect",
    "zh": "iPhone 未建立连接"
  },
  {
    "id": "CPL_MSG_SESSION_ENDED",
    "en": "Session ended",
    "zh": "会话已结束"
  },
  {
    "id": "CPL_MSG_WL_STARTING",
    "en": "Starting wireless...",
    "zh": "正在启动无线模式..."
  },
  {
    "id": "CPL_MSG_WL_USB_ERROR",
    "en": "Wireless USB error",
    "zh": "无线网卡 USB 故障"
  },
  {
    "id": "CPL_MSG_WL_START_ERROR",
    "en": "Wireless error",
    "zh": "无线模式启动失败"
  },
  {
    "id": "CPL_MSG_WL_WAITING",
    "en": "Waiting for iPhone...",
    "zh": "正在等待 iPhone 连接..."
  },
  {
    "id": "CPL_MSG_WL_BT_CONNECTED",
    "en": "Bluetooth connected",
    "zh": "蓝牙已连接"
  },
  {
    "id": "CPL_MSG_WL_JOINED",
    "en": "iPhone joined Wi-Fi",
    "zh": "iPhone 已连入 Wi-Fi"
  },
  {
    "id": "CPL_MSG_WL_HAS_ADDRESS",
    "en": "Looking for CarPlay...",
    "zh": "正在搜索 CarPlay..."
  },
  {
    "id": "CPL_MSG_WL_NOT_STARTED",
    "en": "CarPlay did not start",
    "zh": "CarPlay 未启动"
  },
  {
    "id": "CPL_MSG_WL_ASKING",
    "en": "Starting CarPlay on iPhone...",
    "zh": "正在请求 iPhone 启动 CarPlay..."
  },
  {
    "id": "CPL_MSG_RESULT_NO_DSP_ROUTE",
    "en": "No DSP route",
    "zh": "缺少 DSP 通道"
  },
  {
    "id": "CPL_MSG_RESULT_WL_DONGLE",
    "en": "Wi-Fi dongle failed",
    "zh": "无线网卡故障"
  },
  {
    "id": "CPL_MSG_RESULT_WL_BT",
    "en": "Bluetooth USB failed",
    "zh": "蓝牙 USB 故障"
  },
  {
    "id": "CPL_MSG_RESULT_WL_FAILED",
    "en": "Wireless failed: %s",
    "zh": "无线连接失败: %s"
  },
  {
    "id": "CPL_MSG_RESULT_NO_IPHONE",
    "en": "No iPhone in CarPlay mode",
    "zh": "未找到支持 CarPlay 的 iPhone"
  },
  {
    "id": "CPL_MSG_RESULT_NO_AIRPLAY_WL",
    "en": "iPhone did not connect (Wi-Fi)",
    "zh": "iPhone 未建立连接 (Wi-Fi)"
  },
  {
    "id": "CPL_MSG_RESULT_NO_AIRPLAY_USB",
    "en": "iPhone did not connect (USB)",
    "zh": "iPhone 未建立连接 (USB)"
  }
];

export const AA_TEXT_ENTRIES: I18nEntry[] = [
  {
    "id": "AA_01",
    "en": "Connect the phone via USB...",
    "zh": "请通过 USB 连接手机..."
  },
  {
    "id": "AA_02",
    "en": "Closing previous video, wait a few seconds",
    "zh": "正在关闭上一个视频，请稍候"
  },
  {
    "id": "AA_03",
    "en": "libcicaa.so missing (install)",
    "zh": "缺少 libcicaa.so (请重新安装)"
  },
  {
    "id": "AA_04",
    "en": "Could not load libcicaa.so",
    "zh": "无法加载 libcicaa.so"
  },
  {
    "id": "AA_05",
    "en": "libcicaa.so incompatible",
    "zh": "libcicaa.so 版本不兼容"
  },
  {
    "id": "AA_06",
    "en": "Already running",
    "zh": "已在运行中"
  },
  {
    "id": "AA_07",
    "en": "Error starting AA",
    "zh": "Android Auto 启动失败"
  },
  {
    "id": "AA_08",
    "en": "Error creating thread",
    "zh": "创建线程失败"
  },
  {
    "id": "AA_09",
    "en": "Could not load the patched DSP (reinstall)",
    "zh": "无法加载 DSP 补丁镜像 (请重新安装)"
  },
  {
    "id": "AA_10",
    "en": "Wrong HMI thread",
    "zh": "HMI 线程不匹配"
  },
  {
    "id": "AA_11",
    "en": "Different HmiMain: not compatible",
    "zh": "HmiMain 版本不兼容"
  },
  {
    "id": "AA_12",
    "en": "CIC video services missing",
    "zh": "缺少 CIC 视频服务"
  },
  {
    "id": "AA_13",
    "en": "Unexpected service layout",
    "zh": "服务结构不匹配"
  },
  {
    "id": "AA_14",
    "en": "Could not register listener",
    "zh": "注册监听器失败"
  },
  {
    "id": "AA_15",
    "en": "Property subscription failed",
    "zh": "属性订阅失败"
  },
  {
    "id": "AA_16",
    "en": "Video screen busy with another source",
    "zh": "视频画面被其他音源占用"
  },
  {
    "id": "AA_17",
    "en": "Unexpected video table",
    "zh": "视频表结构不匹配"
  },
  {
    "id": "AA_18",
    "en": "Waiting for video route",
    "zh": "正在等待视频通道"
  },
  {
    "id": "AA_19",
    "en": "Video route changed by another client",
    "zh": "视频通道已被其他程序切换"
  },
  {
    "id": "AA_20",
    "en": "Video restore failed; restart the CIC",
    "zh": "恢复视频失败，请重启 CIC 主机"
  },
  {
    "id": "AA_21",
    "en": "Could not start cicaalive",
    "zh": "无法启动 cicaalive 视频服务"
  },
  {
    "id": "AA_22",
    "en": "cicaalive ended before showing video",
    "zh": "视频显示前 cicaalive 已退出"
  },
  {
    "id": "AA_23",
    "en": "Action outside the HMI thread",
    "zh": "操作不在 HMI 线程中"
  },
  {
    "id": "AA_24",
    "en": "Callback outside the HMI thread",
    "zh": "回调不在 HMI 线程中"
  },
  {
    "id": "AA_25",
    "en": "cicaalive missing (reinstall)",
    "zh": "缺少 cicaalive (请重新安装)"
  },
  {
    "id": "AA_26",
    "en": "Video layer busy with another client",
    "zh": "视频图层被其他程序占用"
  },
  {
    "id": "AA_27",
    "en": "HMI thread not verified",
    "zh": "HMI 线程未验证"
  },
  {
    "id": "AA_28",
    "en": "CIC thread not verified.",
    "zh": "CIC 线程未验证。"
  },
  {
    "id": "AA_29",
    "en": "cicaalive not installed.",
    "zh": "未安装 cicaalive。"
  },
  {
    "id": "AA_30",
    "en": "CIC not responding; restart the CIC.",
    "zh": "CIC 主机无响应，请重启主机。"
  },
  {
    "id": "AA_31",
    "en": "CIC not responding.",
    "zh": "CIC 主机无响应。"
  },
  {
    "id": "AA_32",
    "en": "Cannot communicate with the CIC.",
    "zh": "无法与 CIC 主机通信。"
  },
  {
    "id": "AA_33",
    "en": "Could not complete the operation.",
    "zh": "无法完成此操作。"
  },
  {
    "id": "AA_34",
    "en": "Unknown player.",
    "zh": "未知播放器。"
  },
  {
    "id": "AA_35",
    "en": "A session is active or a close is pending. Press Stop.",
    "zh": "会话正在运行或等待关闭，请按断开连接。"
  },
  {
    "id": "AA_36",
    "en": "Cannot prepare another session: close pending.",
    "zh": "无法开启新会话: 上一次关闭尚未完成。"
  },
  {
    "id": "AA_37",
    "en": "Preparing player...",
    "zh": "正在准备播放器..."
  },
  {
    "id": "AA_38",
    "en": "Stopping and releasing resources...",
    "zh": "正在停止并释放资源..."
  },
  {
    "id": "AA_39",
    "en": "Error; resources released.",
    "zh": "出错，已释放资源。"
  },
  {
    "id": "AA_40",
    "en": "Stopped.",
    "zh": "已停止。"
  },
  {
    "id": "AA_41",
    "en": "Close not confirmed. Resources held; Stop retries.",
    "zh": "关闭未确认，资源仍被占用，请重试断开。"
  },
  {
    "id": "AA_42",
    "en": "The CIC refused the close. Resources held; check the logs.",
    "zh": "CIC 拒绝关闭，资源仍被占用，请检查日志。"
  },
  {
    "id": "AA_43",
    "en": "Timeout waiting for CIC confirmation.",
    "zh": "等待 CIC 确认超时。"
  },
  {
    "id": "AA_44",
    "en": "The player ended with an error; check the logs.",
    "zh": "播放器异常退出，请检查日志。"
  },
  {
    "id": "AA_45",
    "en": "Timeout preparing the video; closing the session.",
    "zh": "视频准备超时，正在关闭会话。"
  },
  {
    "id": "AA_46",
    "en": "Player started.",
    "zh": "播放器已启动。"
  },
  {
    "id": "AA_47",
    "en": "Connecting audio...",
    "zh": "正在连接音频..."
  },
  {
    "id": "AA_48",
    "en": "Opening video...",
    "zh": "正在打开视频..."
  },
  {
    "id": "AA_49",
    "en": "Connecting display...",
    "zh": "正在连接屏幕..."
  },
  {
    "id": "AA_50",
    "en": "Starting video...",
    "zh": "正在启动视频..."
  },
  {
    "id": "AA_51",
    "en": "Preparing picture...",
    "zh": "正在准备画面..."
  },
  {
    "id": "AA_52",
    "en": "Waiting for the CIC...",
    "zh": "正在等待 CIC 主机..."
  },
  {
    "id": "AA_53",
    "en": "Connect",
    "zh": "连接"
  },
  {
    "id": "AA_54",
    "en": "Disconnect",
    "zh": "断开连接"
  },
  {
    "id": "AA_55",
    "en": "Zoom Mode",
    "zh": "缩放模式"
  },
  {
    "id": "AA_56",
    "en": "Switch Audio",
    "zh": "切换音频"
  },
  {
    "id": "AA_57",
    "en": "Logging",
    "zh": "日志记录"
  },
  {
    "id": "AA_58",
    "en": "Autoconnect",
    "zh": "自动连接"
  },
  {
    "id": "AA_59",
    "en": "Screen: ",
    "zh": "画面: "
  },
  {
    "id": "AA_60",
    "en": "Normal",
    "zh": "标准"
  },
  {
    "id": "AA_61",
    "en": "Centred",
    "zh": "居中"
  },
  {
    "id": "AA_62",
    "en": "Left",
    "zh": "居左"
  },
  {
    "id": "AA_63",
    "en": "Right",
    "zh": "居右"
  },
  {
    "id": "AA_64",
    "en": "Full screen",
    "zh": "全屏"
  },
  {
    "id": "AA_65",
    "en": "Stretched",
    "zh": "拉伸"
  },
  {
    "id": "AA_66",
    "en": " | AA Audio",
    "zh": " | AA音频"
  },
  {
    "id": "AA_67",
    "en": " | BT Audio",
    "zh": " | 蓝牙音频"
  },
  {
    "id": "AA_68",
    "en": " | Auto",
    "zh": " | 自动"
  },
  {
    "id": "AA_69",
    "en": " | Logs ON",
    "zh": " | 日志开"
  },
  {
    "id": "AA_70",
    "en": "not started",
    "zh": "未启动"
  },
  {
    "id": "AA_71",
    "en": "starting...",
    "zh": "正在启动..."
  },
  {
    "id": "AA_72",
    "en": "error creating thread",
    "zh": "创建线程出错"
  },
  {
    "id": "AA_73",
    "en": "AA certificate missing",
    "zh": "缺少 AA 证书"
  },
  {
    "id": "AA_74",
    "en": "hu.crt/hu.key missing (put AAHU.CRT/AAHU.KEY on the USB stick and reinstall)",
    "zh": "缺少 hu.crt/hu.key (请将 AAHU.CRT/AAHU.KEY 放入 U 盘重新安装)"
  },
  {
    "id": "AA_75",
    "en": "Waiting for phone on USB...",
    "zh": "正在等待 USB 手机连接..."
  },
  {
    "id": "AA_76",
    "en": "No phone",
    "zh": "未检测到手机"
  },
  {
    "id": "AA_77",
    "en": "no Android Auto phone detected",
    "zh": "未检测到支持 Android Auto 的手机"
  },
  {
    "id": "AA_78",
    "en": "Session ended",
    "zh": "会话已结束"
  },
  {
    "id": "AA_79",
    "en": "Session ended with error",
    "zh": "会话异常结束"
  },
  {
    "id": "AA_80",
    "en": "AA: session active",
    "zh": "AA: 会话运行中"
  },
  {
    "id": "AA_81",
    "en": "AA: AOA accessory detected",
    "zh": "AA: 已检测到 AOA 配件"
  },
  {
    "id": "AA_82",
    "en": "AA: phone detected, switching to AOA",
    "zh": "AA: 已检测到手机，正在切换至 AOA"
  },
  {
    "id": "AA_83",
    "en": "AA: VERSION_REQUEST",
    "zh": "AA: 正在协商版本"
  },
  {
    "id": "AA_84",
    "en": "AA: TLS handshake",
    "zh": "AA: 正在进行 TLS 握手"
  }
];
