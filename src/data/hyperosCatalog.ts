import {
  DeviceProfile,
  OptimizationPresetId,
  RomAddonModule,
  RomTweak,
  SystemAppPackage,
} from '../types/rom';

export const PRESET_DEFINITIONS: Record<
  OptimizationPresetId,
  {
    id: OptimizationPresetId;
    name: string;
    shortDesc: string;
    detail: string;
  }
> = {
  balanced: {
    id: 'balanced',
    name: 'Cân bằng hàng ngày',
    shortDesc: 'Gỡ quảng cáo & bloatware thừa, giữ AI và hệ sinh thái.',
    detail:
      'Phù hợp dùng máy chính: xóa MSA, Analytics, Joyose throttle nhẹ, giữ Mi Cloud, Notes, Weather và dịch vụ thanh toán.',
  },
  gaming: {
    id: 'gaming',
    name: 'Gaming & FPS ổn định',
    shortDesc: 'Mở giới hạn FPS Joyose, ưu tiên render GPU và độ nhạy chạm.',
    detail:
      'Tối ưu SurfaceFlinger, Scheduler big-core, tắt kiểm soát FPS nền của PowerKeeper và giảm tiến trình ngầm.',
  },
  battery: {
    id: 'battery',
    name: 'Tiết kiệm pin & Mát máy',
    shortDesc: 'Giảm tiến trình nền, tối ưu Doze và tần số quét thích ứng.',
    detail:
      'Gỡ ứng dụng chạy ngầm ngốn pin, bật ngủ sâu hung hãn hơn và giới hạn wakelock không cần thiết.',
  },
  minimal_debloat: {
    id: 'minimal_debloat',
    name: 'Gọn nhẹ tối đa',
    shortDesc: 'Xóa tối đa app Xiaomi thừa & dịch vụ đối tác để ROM sạch.',
    detail:
      'Dành cho người dùng cài ứng dụng Google thay thế, giải phóng dung lượng phân vùng /product tối đa.',
  },
};

export const DEVICE_PROFILES: DeviceProfile[] = [
  {
    id: 'houji',
    model: 'Xiaomi 14',
    codename: 'houji',
    soc: 'Snapdragon 8 Gen 3 (SM8650)',
    hyperOsVersion: 'OS1.0.24.0.UNCCNXM',
    androidVersion: '14',
    sdkLevel: 34,
    region: 'CN',
    ramGb: 12,
    dynamicPartitions: true,
    sampleBuildProp: `ro.product.model=23127PN0CC
ro.product.device=houji
ro.product.marketname=Xiaomi 14
ro.board.platform=pineapple
ro.miui.ui.version.name=V816
ro.mi.os.version.name=OS1.0.24.0.UNCCNXM
ro.build.version.release=14
ro.build.version.sdk=34
ro.boot.dynamic_partitions=true
ro.miui.region=CN
persist.sys.miui_animator_sched.bigcores=4-7
ro.vendor.display.default_fps=120`,
  },
  {
    id: 'peridot',
    model: 'POCO F6 / Redmi Turbo 3',
    codename: 'peridot',
    soc: 'Snapdragon 8s Gen 3 (SM8635)',
    hyperOsVersion: 'OS1.0.9.0.UNPMIXM',
    androidVersion: '14',
    sdkLevel: 34,
    region: 'Global',
    ramGb: 12,
    dynamicPartitions: true,
    sampleBuildProp: `ro.product.model=24069PC21G
ro.product.device=peridot
ro.product.marketname=POCO F6
ro.board.platform=pineapple
ro.miui.ui.version.name=V816
ro.mi.os.version.name=OS1.0.9.0.UNPMIXM
ro.build.version.release=14
ro.build.version.sdk=34
ro.boot.dynamic_partitions=true
ro.miui.region=GLOBAL
ro.vendor.display.default_fps=120`,
  },
  {
    id: 'garnet',
    model: 'Redmi Note 13 Pro 5G',
    codename: 'garnet',
    soc: 'Snapdragon 7s Gen 2 (SM7435)',
    hyperOsVersion: 'OS1.0.14.0.UNRMIXM',
    androidVersion: '14',
    sdkLevel: 34,
    region: 'VN',
    ramGb: 8,
    dynamicPartitions: true,
    sampleBuildProp: `ro.product.model=2312DRA50G
ro.product.device=garnet
ro.product.marketname=Redmi Note 13 Pro 5G
ro.board.platform=parrot
ro.miui.ui.version.name=V816
ro.mi.os.version.name=OS1.0.14.0.UNRMIXM
ro.build.version.release=14
ro.build.version.sdk=34
ro.boot.dynamic_partitions=true
ro.miui.region=VN`,
  },
  {
    id: 'fuxi',
    model: 'Xiaomi 13',
    codename: 'fuxi',
    soc: 'Snapdragon 8 Gen 2 (SM8550)',
    hyperOsVersion: 'OS2.0.3.0.VMCEUXM',
    androidVersion: '15',
    sdkLevel: 35,
    region: 'EEA',
    ramGb: 12,
    dynamicPartitions: true,
    sampleBuildProp: `ro.product.model=2211133G
ro.product.device=fuxi
ro.product.marketname=Xiaomi 13
ro.board.platform=kalama
ro.miui.ui.version.name=V816
ro.mi.os.version.name=OS2.0.3.0.VMCEUXM
ro.build.version.release=15
ro.build.version.sdk=35
ro.boot.dynamic_partitions=true
ro.miui.region=EEA`,
  },
  {
    id: 'duchamp',
    model: 'POCO X6 Pro / Redmi K70E',
    codename: 'duchamp',
    soc: 'Dimensity 8300-Ultra (MT6897)',
    hyperOsVersion: 'OS1.0.11.0.UNLMIXM',
    androidVersion: '14',
    sdkLevel: 34,
    region: 'Global',
    ramGb: 12,
    dynamicPartitions: true,
    sampleBuildProp: `ro.product.model=2311DRK48G
ro.product.device=duchamp
ro.product.marketname=POCO X6 Pro
ro.board.platform=mt6897
ro.miui.ui.version.name=V816
ro.mi.os.version.name=OS1.0.11.0.UNLMIXM
ro.build.version.release=14
ro.build.version.sdk=34
ro.boot.dynamic_partitions=true
ro.miui.region=GLOBAL`,
  },
  {
    id: 'mondrian',
    model: 'POCO F5 Pro / Redmi K60',
    codename: 'mondrian',
    soc: 'Snapdragon 8+ Gen 1 (SM8475)',
    hyperOsVersion: 'OS1.0.10.0.UMNMIXM',
    androidVersion: '14',
    sdkLevel: 34,
    region: 'Global',
    ramGb: 12,
    dynamicPartitions: true,
    sampleBuildProp: `ro.product.model=23013PC75G
ro.product.device=mondrian
ro.product.marketname=POCO F5 Pro
ro.board.platform=taro
ro.miui.ui.version.name=V816
ro.mi.os.version.name=OS1.0.10.0.UMNMIXM
ro.build.version.release=14
ro.build.version.sdk=34
ro.boot.dynamic_partitions=true
ro.miui.region=GLOBAL`,
  },
];

export const HYPEROS_PACKAGES: SystemAppPackage[] = [
  // Quảng cáo & Theo dõi
  {
    packageName: 'com.miui.msa.global',
    displayName: 'MSA (MIUI System Ads)',
    partition: '/product/app',
    apkPath: '/product/app/MSA-Global',
    category: 'ads_telemetry',
    riskLevel: 'safe',
    sizeMb: 18,
    description: 'Dịch vụ phân phối quảng cáo hệ thống trong Trình quản lý tệp, Bảo mật, Nhạc.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.miui.analytics',
    displayName: 'MIUI Analytics',
    partition: '/system_ext/priv-app',
    apkPath: '/system_ext/priv-app/MIUIAnalytics',
    category: 'ads_telemetry',
    riskLevel: 'safe',
    sizeMb: 14,
    description: 'Thu thập nhật ký sử dụng và gửi telemetry nền về máy chủ phân tích.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.miui.daemon',
    displayName: 'MIUI Daemon',
    partition: '/system_ext/priv-app',
    apkPath: '/system_ext/priv-app/MIUIDaemon',
    category: 'ads_telemetry',
    riskLevel: 'safe',
    sizeMb: 22,
    description: 'Tiến trình chạy ngầm thu thập thống kê hiệu năng và chẩn đoán thiết bị.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.miui.bugreport',
    displayName: 'Báo cáo lỗi & Phản hồi (Services & Feedback)',
    partition: '/product/app',
    apkPath: '/product/app/MIUIBugReport',
    category: 'ads_telemetry',
    riskLevel: 'safe',
    sizeMb: 26,
    description: 'Công cụ gửi log lỗi hệ thống; không ảnh hưởng ổn định ROM khi gỡ.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.miui.hybrid',
    displayName: 'Quick Apps Service Framework',
    partition: '/product/app',
    apkPath: '/product/app/MIUIHybrid',
    category: 'ads_telemetry',
    riskLevel: 'safe',
    sizeMb: 34,
    description: 'Nền tảng chạy ứng dụng nhanh không cần cài đặt; thường tự kích hoạt ngầm.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.xiaomi.joyose',
    displayName: 'Joyose (Game Thermal & Telemetry)',
    partition: '/product/app',
    apkPath: '/product/app/Joyose',
    category: 'ads_telemetry',
    riskLevel: 'caution',
    sizeMb: 16,
    description: 'Quản lý giới hạn FPS/nhiệt game và telemetry cloud. Gỡ giúp bỏ bóp FPS nhưng máy có thể nóng hơn khi chơi nặng.',
    presetTags: ['gaming'],
  },
  // Bloatware Xiaomi
  {
    packageName: 'com.miui.yellowpage',
    displayName: 'Trang vàng & Tra cứu số (Yellow Pages)',
    partition: '/system_ext/priv-app',
    apkPath: '/system_ext/priv-app/MIUIYellowPage',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 28,
    description: 'Danh bạ số dịch vụ tích hợp trong trình gọi điện; an toàn khi gỡ.',
    presetTags: ['balanced', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.xiaomi.mipicks',
    displayName: 'GetApps (Kho ứng dụng Xiaomi)',
    partition: '/product/priv-app',
    apkPath: '/product/priv-app/MIUIGetApps',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 52,
    description: 'Kho ứng dụng mặc định của Xiaomi, hay gửi thông báo gợi ý cài app.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.mi.globalbrowser',
    displayName: 'Trình duyệt Mi Browser',
    partition: '/product/app',
    apkPath: '/product/app/MiBrowserGlobal',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 118,
    description: 'Trình duyệt mặc định kèm tin tức và quảng cáo; có thể thay bằng Chrome/Brave.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.miui.player',
    displayName: 'Mi Music',
    partition: '/product/app',
    apkPath: '/product/app/MIUIMusic',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 68,
    description: 'Trình phát nhạc mặc định tích hợp quảng cáo trực tuyến.',
    presetTags: ['minimal_debloat', 'battery'],
  },
  {
    packageName: 'com.miui.videoplayer',
    displayName: 'Mi Video',
    partition: '/product/app',
    apkPath: '/product/app/MIUIVideo',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 74,
    description: 'Trình xem video tích hợp feed ngắn; có thể thay bằng VLC hoặc MX Player.',
    presetTags: ['minimal_debloat', 'battery', 'gaming'],
  },
  {
    packageName: 'com.xiaomi.glgm',
    displayName: 'Game Center / App Vault Games',
    partition: '/product/app',
    apkPath: '/product/app/XiaomiGames',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 42,
    description: 'Cổng game gợi ý và thông báo khuyến mãi trò chơi.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.miui.mishare.connectivity',
    displayName: 'Xiaomi Share',
    partition: '/product/priv-app',
    apkPath: '/product/priv-app/MiShare',
    category: 'xiaomi_bloat',
    riskLevel: 'caution',
    sizeMb: 24,
    description: 'Chia sẻ tệp tốc độ cao với máy Xiaomi/OPPO/vivo; giữ lại nếu thường xuyên dùng.',
    presetTags: ['minimal_debloat'],
  },
  {
    packageName: 'com.miui.compass',
    displayName: 'La bàn (Mi Compass)',
    partition: '/product/app',
    apkPath: '/product/app/MIUICompass',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 11,
    description: 'Ứng dụng la bàn cơ bản, dễ dàng cài lại từ cửa hàng.',
    presetTags: ['minimal_debloat'],
  },
  {
    packageName: 'com.miui.notes',
    displayName: 'Ghi chú (Mi Notes)',
    partition: '/product/app',
    apkPath: '/product/app/MIUINotes',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 38,
    description: 'Ứng dụng ghi chú mặc định; giữ lại ở cấu hình cân bằng.',
    presetTags: ['minimal_debloat'],
  },
  {
    packageName: 'com.mi.android.globalminusscreen',
    displayName: 'App Vault (-1 Screen)',
    partition: '/product/priv-app',
    apkPath: '/product/priv-app/PersonalAssistant',
    category: 'xiaomi_bloat',
    riskLevel: 'safe',
    sizeMb: 46,
    description: 'Màn hình widget bên trái màn hình chính; gỡ giúp launcher cuộn mượt hơn.',
    presetTags: ['gaming', 'battery', 'minimal_debloat'],
  },
  // Google & Đối tác
  {
    packageName: 'com.facebook.system',
    displayName: 'Meta App Installer',
    partition: '/product/app',
    apkPath: '/product/app/FacebookSystem',
    category: 'google_partner',
    riskLevel: 'safe',
    sizeMb: 6,
    description: 'Dịch vụ cài đặt ngầm và cập nhật ứng dụng Meta.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.facebook.appmanager',
    displayName: 'Meta App Manager',
    partition: '/product/app',
    apkPath: '/product/app/FacebookAppManager',
    category: 'google_partner',
    riskLevel: 'safe',
    sizeMb: 8,
    description: 'Tiến trình nền quản lý cập nhật Facebook ngoài Play Store.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.facebook.services',
    displayName: 'Meta Services',
    partition: '/product/app',
    apkPath: '/product/app/FacebookServices',
    category: 'google_partner',
    riskLevel: 'safe',
    sizeMb: 7,
    description: 'Dịch vụ đồng bộ nền cho hệ sinh thái Meta.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.google.android.apps.tachyon',
    displayName: 'Google Meet (Legacy Duo)',
    partition: '/product/app',
    apkPath: '/product/app/Duo',
    category: 'google_partner',
    riskLevel: 'safe',
    sizeMb: 64,
    description: 'Ứng dụng gọi video cài sẵn trên ROM Global/EEA.',
    presetTags: ['minimal_debloat', 'gaming'],
  },
  {
    packageName: 'com.google.android.videos',
    displayName: 'Google TV',
    partition: '/product/app',
    apkPath: '/product/app/Videos',
    category: 'google_partner',
    riskLevel: 'safe',
    sizeMb: 48,
    description: 'Kho thuê phim Google TV cài sẵn.',
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    packageName: 'com.google.android.apps.subscriptions.red',
    displayName: 'Google One',
    partition: '/product/app',
    apkPath: '/product/app/GoogleOne',
    category: 'google_partner',
    riskLevel: 'safe',
    sizeMb: 29,
    description: 'Ứng dụng quản lý gói lưu trữ Google One.',
    presetTags: ['minimal_debloat'],
  },
  // AI & Cloud
  {
    packageName: 'com.xiaomi.aicr',
    displayName: 'Xiaomi AI Core / XiaoAI Engine',
    partition: '/mi_ext/product/app',
    apkPath: '/mi_ext/product/app/XiaoAICore',
    category: 'ai_cloud',
    riskLevel: 'caution',
    sizeMb: 145,
    description: 'Dịch vụ AI nội địa Trung Quốc (HyperMind/XiaoAI); giải phóng nhiều RAM nếu không dùng tiếng Trung.',
    presetTags: ['gaming', 'minimal_debloat'],
  },
  {
    packageName: 'com.miui.cloudservice',
    displayName: 'Xiaomi Cloud',
    partition: '/system_ext/priv-app',
    apkPath: '/system_ext/priv-app/CloudService',
    category: 'ai_cloud',
    riskLevel: 'caution',
    sizeMb: 36,
    description: 'Đồng bộ ảnh, tin nhắn, sao lưu Xiaomi Cloud. Không gỡ nếu dùng Tìm thiết bị Xiaomi.',
    presetTags: ['minimal_debloat'],
  },
  {
    packageName: 'com.miui.cloudbackup',
    displayName: 'Xiaomi Cloud Backup',
    partition: '/system_ext/priv-app',
    apkPath: '/system_ext/priv-app/CloudBackup',
    category: 'ai_cloud',
    riskLevel: 'caution',
    sizeMb: 19,
    description: 'Sao lưu tự động lên đám mây Xiaomi.',
    presetTags: ['battery', 'minimal_debloat'],
  },
  // Hệ thống cốt lõi (Cảnh báo)
  {
    packageName: 'com.miui.powerkeeper',
    displayName: 'PowerKeeper (Quản lý pin & tần số quét)',
    partition: '/system_ext/priv-app',
    apkPath: '/system_ext/priv-app/PowerKeeper',
    category: 'core_system',
    riskLevel: 'critical',
    sizeMb: 15,
    description: 'Cảnh báo: Gỡ hoàn toàn có thể làm mất đồng bộ chế độ Tiết kiệm pin trong Cài đặt. Nên giữ và chỉ tinh chỉnh qua script.',
    presetTags: [],
  },
  {
    packageName: 'com.miui.securitycenter',
    displayName: 'Security Center (Bảo mật hệ thống)',
    partition: '/system_ext/priv-app',
    apkPath: '/system_ext/priv-app/SecurityCenter',
    category: 'core_system',
    riskLevel: 'critical',
    sizeMb: 92,
    description: 'Cảnh báo: Gỡ ứng dụng này sẽ gây lỗi bootloop hoặc mất quyền ứng dụng, App Lock và Game Turbo.',
    presetTags: [],
  },
  {
    packageName: 'com.xiaomi.finddevice',
    displayName: 'Find Device (Tìm thiết bị)',
    partition: '/system_ext/priv-app',
    apkPath: '/system_ext/priv-app/FindDevice',
    category: 'core_system',
    riskLevel: 'critical',
    sizeMb: 12,
    description: 'Cảnh báo: Tuyệt đối không xóa trên ROM gốc chưa vá dịch vụ Mi Account — sẽ gây bootloop vào Recovery.',
    presetTags: [],
  },
];

export const HYPEROS_TWEAKS: RomTweak[] = [
  {
    id: 'ui_smooth_120hz',
    name: 'Mở khóa Render 120Hz & Giảm độ trễ chạm',
    category: 'display_ui',
    riskLevel: 'safe',
    description: 'Tối ưu SurfaceFlinger latch unsignaled, tắt bộ đếm rảnh hạ Hz đột ngột và ép pipeline đồ họa phản hồi nhanh.',
    props: {
      'debug.sf.latch_unsignaled': '1',
      'debug.sf.disable_backpressure': '1',
      'ro.surface_flinger.set_idle_timer_ms': '0',
      'ro.surface_flinger.set_touch_timer_ms': '0',
      'persist.sys.miui_animator_sched.bigcores': '4-7',
    },
    settingsCommands: [
      'settings put system min_refresh_rate 120.0',
      'settings put system peak_refresh_rate 120.0',
    ],
    presetTags: ['balanced', 'gaming'],
  },
  {
    id: 'hyperos_blur_unlock',
    name: 'Mở khóa Blur thời gian thực & Hiệu ứng HyperOS Flagship',
    category: 'hyperos_unlock',
    riskLevel: 'safe',
    description: 'Kích hoạt độ mờ nền Control Center, hoạt ảnh mở ứng dụng cao cấp cho dòng Redmi/POCO tầm trung.',
    props: {
      'persist.sys.background_blur_supported': 'true',
      'persist.sys.background_blur_status_default': 'true',
      'persist.sys.miui_advanced_texture': '1',
      'ro.miui.has_gmscore': '1',
    },
    presetTags: ['balanced', 'gaming'],
  },
  {
    id: 'gaming_scheduler_boost',
    name: 'Ưu tiên nhân hiệu năng & TurboSched Gaming',
    category: 'performance',
    riskLevel: 'caution',
    description: 'Đẩy luồng render game và cảm ứng lên cụm nhân lớn, giảm giật khung hình khi giao tranh.',
    props: {
      'persist.sys.turbosched.enable': '1',
      'persist.vendor.power.dfps.level': '3',
      'debug.performance.tuning': '1',
      'debug.egl.hw': '1',
      'debug.hwui.renderer': 'skiagl',
    },
    shellCommands: [
      'cmd power set-fixed-performance-mode-enabled true 2>/dev/null || true',
    ],
    presetTags: ['gaming'],
  },
  {
    id: 'disable_joyose_throttle',
    name: 'Vô hiệu hóa bóp hiệu năng nền của Joyose / Thermal',
    category: 'performance',
    riskLevel: 'caution',
    description: 'Ngăn dịch vụ cloud ép giảm xung FPS khi chơi game dài giờ; giữ bảo vệ quá nhiệt phần cứng mặc định.',
    props: {
      'persist.sys.joyose.cloud.control': '0',
      'ro.vendor.df.effect.conflict': '0',
    },
    shellCommands: [
      'pm disable-user --user 0 com.xiaomi.joyose 2>/dev/null || true',
    ],
    presetTags: ['gaming'],
  },
  {
    id: 'ram_zram_optimization',
    name: 'Tối ưu đa nhiệm RAM & Giảm nén ZRAM quá mức',
    category: 'performance',
    riskLevel: 'safe',
    description: 'Giảm tỷ lệ swap không cần thiết cho máy 8GB-12GB RAM, hạn chế tải lại ứng dụng khi chuyển tab.',
    props: {
      'persist.sys.miui.lmk.enable': 'true',
      'ro.vendor.qti.sys.fw.bservice_enable': 'true',
      'ro.vendor.qti.sys.fw.bservice_limit': '60',
      'dalvik.vm.heaputilization': '0.75',
    },
    presetTags: ['balanced', 'gaming', 'minimal_debloat'],
  },
  {
    id: 'battery_deep_doze',
    name: 'Tối ưu Doze & Ngủ sâu (Deep Sleep)',
    category: 'battery',
    riskLevel: 'safe',
    description: 'Rút ngắn thời gian vào trạng thái Doze khi tắt màn hình và giảm quét Wi-Fi nền.',
    props: {
      'pm.sleep_mode': '1',
      'ro.ril.disable.power.collapse': '0',
      'wifi.supplicant_scan_interval': '180',
      'persist.sys.miui.power.deep_sleep': '1',
    },
    settingsCommands: [
      'settings put global wifi_scan_always_enabled 0',
      'settings put global ble_scan_always_enabled 0',
    ],
    presetTags: ['balanced', 'battery', 'minimal_debloat'],
  },
  {
    id: 'battery_adaptive_refresh',
    name: 'Tần số quét thích ứng tiết kiệm pin (LTPO / 60-90Hz)',
    category: 'battery',
    riskLevel: 'safe',
    description: 'Hạ tần số quét khi đọc văn bản tĩnh để kéo dài thời gian On-Screen.',
    props: {
      'ro.surface_flinger.use_content_detection_for_refresh_rate': 'true',
      'ro.surface_flinger.set_idle_timer_ms': '1100',
      'ro.surface_flinger.set_touch_timer_ms': '1500',
    },
    presetTags: ['battery'],
  },
  {
    id: 'privacy_disable_ads_logs',
    name: 'Chặn quảng cáo cá nhân hóa & Nhật ký hệ thống',
    category: 'network_privacy',
    riskLevel: 'safe',
    description: 'Tắt MSA toàn cục qua Secure Settings, tắt gửi báo cáo lỗi và vô hiệu hóa profiling nền.',
    props: {
      'ro.config.nocheckin': '1',
      'profiler.force_disable_err_rpt': '1',
      'profiler.force_disable_ulog': '1',
      'persist.sys.miui.ads_disabled': '1',
      'logcat.live': 'disable',
    },
    settingsCommands: [
      'settings put global personalized_ad_enabled 0',
      'settings put secure upload_log_pref 0',
    ],
    presetTags: ['balanced', 'gaming', 'battery', 'minimal_debloat'],
  },
  {
    id: 'network_dns_tcp_tune',
    name: 'Tối ưu mạng Wi-Fi / 5G & Private DNS Cloudflare',
    category: 'network_privacy',
    riskLevel: 'safe',
    description: 'Thiết lập Private DNS tốc độ cao và tối ưu bộ đệm TCP giúp giảm ping khi chơi game.',
    props: {
      'net.tcp.buffersize.default': '4096,87380,256960,4096,16384,256960',
      'net.tcp.buffersize.wifi': '262144,524288,1048576,262144,524288,1048576',
      'persist.data.iwlan.enable': 'true',
    },
    settingsCommands: [
      'settings put global private_dns_mode hostname',
      'settings put global private_dns_specifier one.one.one.one',
    ],
    presetTags: ['balanced', 'gaming'],
  },
  {
    id: 'hyperos_unlock_eu_features',
    name: 'Mở khóa tính năng Camera & Thư viện AI mở rộng',
    category: 'hyperos_unlock',
    riskLevel: 'safe',
    description: 'Bật tùy chọn chụp ảnh song song (Parallel Processing), chất lượng JPEG 100% và chỉnh sửa AI Gallery.',
    props: {
      'persist.vendor.camera.parallel_enable': '1',
      'ro.media.enc.jpeg.quality': '100',
      'persist.sys.gallery.ai_edit_supported': 'true',
      'ro.miui.support_miui_ime_bottom': '1',
    },
    presetTags: ['balanced', 'minimal_debloat'],
  },
];

export const HYPEROS_ADDONS: RomAddonModule[] = [
  // Gói ngôn ngữ Tiếng Việt
  {
    id: 'vi_locale_system_prop',
    name: 'Ép Locale Tiếng Việt (vi-VN) & Múi giờ Việt Nam',
    category: 'vietnamese_pack',
    packageName: 'android.locale.vi_vn',
    targetPath: '/product/etc/build.prop',
    sizeMb: 1,
    riskLevel: 'safe',
    description:
      'Thiết lập ngôn ngữ khởi tạo mặc định là Tiếng Việt (vi-VN) và múi giờ Asia/Ho_Chi_Minh ngay sau khi flash ROM hoặc reset máy.',
    props: {
      'ro.product.locale': 'vi-VN',
      'persist.sys.locale': 'vi-VN',
      'ro.miui.region': 'VN',
      'persist.sys.timezone': 'Asia/Ho_Chi_Minh',
    },
    adbCommands: [
      'settings put system system_locales vi-VN',
      'settings put global auto_time_zone 0',
    ],
    requiresRootOrKitchen: false,
  },
  {
    id: 'vi_hyperos_overlay_pack',
    name: 'Gói Việt hóa Hệ thống HyperOS (RRO Overlay vi-VN)',
    category: 'vietnamese_pack',
    packageName: 'com.hyperos.vietnamese.overlay',
    targetPath: '/product/overlay/HyperOSVietnameseOverlay',
    sizeMb: 28,
    riskLevel: 'safe',
    description:
      'Chèn các tệp RRO Overlay dịch đầy đủ Cài đặt, Control Center, Bảo mật, Launcher và Trình quản lý tệp sang Tiếng Việt cho ROM China.',
    props: {
      'ro.miui.has_cust_partition': 'true',
    },
    requiresRootOrKitchen: true,
  },
  {
    id: 'vi_keyboard_tts_pack',
    name: 'Bộ gõ Tiếng Việt (Gboard) & Giọng nói Google TTS',
    category: 'vietnamese_pack',
    packageName: 'com.google.android.inputmethod.latin',
    targetPath: '/product/app/GboardVietnamese',
    sizeMb: 46,
    riskLevel: 'safe',
    description:
      'Thay thế bàn phím nội địa mặc định bằng Gboard hỗ trợ gõ Telex/VNI chuẩn xác cùng gói đọc văn bản Tiếng Việt.',
    adbCommands: [
      'ime enable com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME',
      'ime set com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME',
    ],
    requiresRootOrKitchen: false,
  },

  // Dịch vụ Google (GMS)
  {
    id: 'gms_core_playstore',
    name: 'Dịch vụ Google Play & CH Play (GMS Core + Phonesky)',
    category: 'google_services',
    packageName: 'com.google.android.gms',
    targetPath: '/product/priv-app/PrebuiltGmsCore',
    sizeMb: 185,
    riskLevel: 'safe',
    description:
      'Tích hợp Google Services Framework, GMS Core, Google Play Store và tệp privapp-permissions-google.xml hoàn chỉnh cho ROM China chưa có CH Play.',
    props: {
      'ro.com.google.gmsversion': '14_202402',
      'ro.setupwizard.mode': 'OPTIONAL',
      'persist.sys.gms.enable': 'true',
      'ro.com.google.clientidbase': 'android-xiaomi',
    },
    permissions: [
      'pm grant com.google.android.gms android.permission.ACCESS_FINE_LOCATION',
      'pm grant com.google.android.gms android.permission.READ_CONTACTS',
      'pm grant com.android.vending android.permission.WRITE_EXTERNAL_STORAGE',
    ],
    requiresRootOrKitchen: true,
  },
  {
    id: 'gms_sync_contacts_calendar',
    name: 'Đồng bộ Danh bạ, Lịch & Sao lưu tài khoản Google',
    category: 'google_services',
    packageName: 'com.google.android.syncadapters.contacts',
    targetPath: '/product/app/GoogleContactsSyncAdapter',
    sizeMb: 18,
    riskLevel: 'safe',
    description:
      'Bổ sung GoogleContactsSyncAdapter và GoogleCalendarSyncAdapter để đồng bộ danh bạ và lịch ngay trong ứng dụng hệ thống.',
    permissions: [
      'pm grant com.google.android.syncadapters.contacts android.permission.READ_CONTACTS',
      'pm grant com.google.android.syncadapters.contacts android.permission.WRITE_CONTACTS',
    ],
    requiresRootOrKitchen: true,
  },
  {
    id: 'gms_location_android_auto',
    name: 'Mở khóa Google Assistant, Timeline & Android Auto',
    category: 'google_services',
    packageName: 'com.google.android.projection.gearhead',
    targetPath: '/product/priv-app/AndroidAutoStub',
    sizeMb: 54,
    riskLevel: 'caution',
    description:
      'Kích hoạt quyền đặc quyền Google Assistant, chia sẻ lân cận Quick Share và kết nối màn hình ô tô Android Auto.',
    props: {
      'ro.opa.eligible_device': 'true',
      'persist.sys.google.auto.enabled': '1',
    },
    requiresRootOrKitchen: true,
  },

  // Các App Mod HyperOS
  {
    id: 'mod_hyperos_launcher',
    name: 'HyperOS Launcher Mod (Lưới 5x9, Icon lớn & Folder không giới hạn)',
    category: 'modded_apps',
    packageName: 'com.miui.home',
    targetPath: '/product/priv-app/MiuiHomeMod',
    sizeMb: 38,
    riskLevel: 'safe',
    description:
      'Bản mod MiuiHome mở khóa tùy chọn lưới màn hình, ẩn chữ dưới icon, mở khóa Blur và hiệu ứng cuộn mượt 120Hz.',
    props: {
      'persist.sys.miui_home.mod_grid': '1',
    },
    requiresRootOrKitchen: true,
  },
  {
    id: 'mod_package_installer',
    name: 'Trình cài đặt gói Mod (Hạ cấp APK & Tắt quét chặn Mi Account)',
    category: 'modded_apps',
    packageName: 'com.miui.packageinstaller',
    targetPath: '/system_ext/priv-app/MIUIPackageInstallerMod',
    sizeMb: 16,
    riskLevel: 'caution',
    description:
      'Cho phép cài đặt đè hạ phiên bản ứng dụng (downgrade) và bỏ qua màn hình yêu cầu đăng nhập tài khoản Xiaomi khi cài APK ngoài.',
    requiresRootOrKitchen: true,
  },
  {
    id: 'mod_theme_manager',
    name: 'Trình Chủ đề Mod (Nhập file .mtz & Mở khóa Theme trả phí)',
    category: 'modded_apps',
    packageName: 'com.android.thememanager',
    targetPath: '/product/priv-app/MIUIThemeManagerMod',
    sizeMb: 44,
    riskLevel: 'safe',
    description:
      'Mở khóa nút Nhập (Import) tệp giao diện .mtz từ bộ nhớ máy và áp dụng chủ đề bên thứ 3 không bị hoàn tác sau 5 phút.',
    requiresRootOrKitchen: true,
  },
  {
    id: 'mod_miui_gallery',
    name: 'Thư viện & AI Editor Mod (Mở khóa Xóa vật thể AI & Bokeh)',
    category: 'modded_apps',
    packageName: 'com.miui.gallery',
    targetPath: '/product/priv-app/MIUIGalleryMod',
    sizeMb: 96,
    riskLevel: 'safe',
    description:
      'Kích hoạt toàn bộ tính năng chỉnh sửa AI (Xóa vật thể, Thay bầu trời, Làm mờ hậu cảnh) cho mọi dòng máy Xiaomi/Redmi/POCO.',
    props: {
      'persist.sys.gallery.ai_edit_supported': 'true',
      'ro.miui.support_gallery_ai_eraser': '1',
    },
    requiresRootOrKitchen: true,
  },
  {
    id: 'mod_miui_dialer_recorder',
    name: 'Trình gọi điện & Ghi âm Xiaomi Mod (Không thông báo ghi âm)',
    category: 'modded_apps',
    packageName: 'com.android.contacts',
    targetPath: '/system_ext/priv-app/MiuiDialerMod',
    sizeMb: 34,
    riskLevel: 'caution',
    description:
      'Thay trình gọi điện Google trên ROM Global/VN bằng trình quay số Xiaomi hỗ trợ ghi âm cuộc gọi tự động im lặng.',
    requiresRootOrKitchen: true,
  },
  {
    id: 'mod_leica_camera',
    name: 'Máy ảnh Leica Mod (Watermark Leica & 4K60 đa ống kính)',
    category: 'modded_apps',
    packageName: 'com.android.camera',
    targetPath: '/product/priv-app/MiuiCameraMod',
    sizeMb: 128,
    riskLevel: 'caution',
    description:
      'Bổ sung bộ lọc màu Leica Vibrant/Authentic, khung watermark tùy biến và chụp ảnh song song trên máy không có bản quyền Leica mặc định.',
    props: {
      'persist.vendor.camera.leica_watermark': '1',
      'persist.vendor.camera.parallel_enable': '1',
    },
    requiresRootOrKitchen: true,
  },
];

export const CATEGORY_LABELS: Record<string, string> = {
  ads_telemetry: 'Quảng cáo & Theo dõi',
  xiaomi_bloat: 'Ứng dụng Xiaomi thừa',
  google_partner: 'Google & Đối tác',
  ai_cloud: 'AI & Đám mây',
  core_system: 'Hệ thống cốt lõi',
  performance: 'Hiệu năng & Gaming',
  battery: 'Pin & Nhiệt độ',
  display_ui: 'Màn hình & 120Hz',
  network_privacy: 'Mạng & Quyền riêng tư',
  hyperos_unlock: 'Mở khóa HyperOS',
  vietnamese_pack: 'Gói Tiếng Việt',
  google_services: 'Dịch vụ Google (GMS)',
  modded_apps: 'App Mod HyperOS',
};

export const RISK_LABELS: Record<'safe' | 'caution' | 'critical', string> = {
  safe: 'An toàn',
  caution: 'Cẩn trọng',
  critical: 'Không khuyến nghị',
};
