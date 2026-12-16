export type RomRegion = 'CN' | 'Global' | 'EEA' | 'VN' | 'IN' | 'ID' | 'TW';

export type PackageRiskLevel = 'safe' | 'caution' | 'critical';

export type PackageCategory =
  | 'ads_telemetry'
  | 'xiaomi_bloat'
  | 'google_partner'
  | 'ai_cloud'
  | 'core_system';

export type TweakCategory =
  | 'performance'
  | 'battery'
  | 'display_ui'
  | 'network_privacy'
  | 'hyperos_unlock';

export type OptimizationPresetId =
  | 'balanced'
  | 'gaming'
  | 'battery'
  | 'minimal_debloat';

export type OutputFormat =
  | 'magisk_module'
  | 'kitchen_script'
  | 'adb_nonroot'
  | 'fastboot_bat';

export type FastbootPartitionMode = 'fastbootd_subpartitions' | 'super_img';

export interface FastbootOptions {
  partitionMode: FastbootPartitionMode;
  disableAvbVbmeta: boolean;
  flashPatchedBoot: boolean;
  bootPartitionName: 'init_boot' | 'boot';
  verifyCodename: boolean;
  setSlotA: boolean;
}

export interface DeviceProfile {
  id: string;
  model: string;
  codename: string;
  soc: string;
  hyperOsVersion: string;
  androidVersion: string;
  sdkLevel: number;
  region: RomRegion;
  ramGb: number;
  dynamicPartitions: boolean;
  sampleBuildProp: string;
}

export interface SystemAppPackage {
  packageName: string;
  displayName: string;
  partition: '/product/app' | '/product/priv-app' | '/system_ext/priv-app' | '/system/app' | '/mi_ext/product/app';
  apkPath: string;
  category: PackageCategory;
  riskLevel: PackageRiskLevel;
  sizeMb: number;
  description: string;
  presetTags: OptimizationPresetId[];
}

export interface CustomPackageEntry {
  packageName: string;
  apkPath: string;
  sizeMb: number;
}

export interface RomTweak {
  id: string;
  name: string;
  category: TweakCategory;
  riskLevel: PackageRiskLevel;
  description: string;
  props: Record<string, string>;
  shellCommands?: string[];
  settingsCommands?: string[];
  presetTags: OptimizationPresetId[];
}

export interface CustomPropEntry {
  id: string;
  key: string;
  value: string;
}

export interface ParsedBuildProp {
  detectedModel: string | null;
  detectedCodename: string | null;
  detectedSoc: string | null;
  detectedHyperOs: string | null;
  detectedAndroid: string | null;
  detectedSdk: number | null;
  detectedRegion: RomRegion | null;
  dynamicPartitions: boolean;
  totalLinesParsed: number;
  rawProps: Record<string, string>;
}

export interface ParsedPackageList {
  totalDetected: number;
  matchedBloatPackages: string[];
  unknownPackages: string[];
}

export type AddonCategory = 'vietnamese_pack' | 'google_services' | 'modded_apps';

export interface RomAddonModule {
  id: string;
  name: string;
  category: AddonCategory;
  packageName: string;
  targetPath: string;
  sizeMb: number;
  riskLevel: PackageRiskLevel;
  description: string;
  props?: Record<string, string>;
  adbCommands?: string[];
  permissions?: string[];
  requiresRootOrKitchen: boolean;
}

export interface CustomAddonEntry {
  id: string;
  name: string;
  packageName: string;
  targetPath: string;
  sizeMb: number;
}

export interface OptimizationSummary {
  removedPackageCount: number;
  safeRemovedCount: number;
  cautionRemovedCount: number;
  criticalRemovedCount: number;
  freedStorageMb: number;
  addonCount: number;
  addonSizeMb: number;
  estimatedRamSavedMb: number;
  activeTweakCount: number;
  activePropCount: number;
  overallRisk: PackageRiskLevel;
  warnings: string[];
}

export interface GeneratedFile {
  path: string;
  description: string;
  content: string;
  executable?: boolean;
}

export interface SavedRomPreset {
  id: string;
  name: string;
  createdAt: string;
  deviceId: string;
  romName: string;
  maintainer: string;
  selectedPackages: string[];
  customPackages: CustomPackageEntry[];
  selectedTweaks: string[];
  customProps: CustomPropEntry[];
  selectedAddons?: string[];
  customAddons?: CustomAddonEntry[];
  outputFormat: OutputFormat;
  fastbootOptions?: FastbootOptions;
}
