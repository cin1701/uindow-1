import { HYPEROS_ADDONS, HYPEROS_PACKAGES, HYPEROS_TWEAKS } from '../data/hyperosCatalog';
import {
  CustomAddonEntry,
  CustomPackageEntry,
  CustomPropEntry,
  OptimizationPresetId,
  OptimizationSummary,
  PackageRiskLevel,
  ParsedBuildProp,
  ParsedPackageList,
  RomRegion,
} from '../types/rom';

export function parseBuildProp(rawText: string): ParsedBuildProp {
  const rawProps: Record<string, string> = {};
  const lines = rawText.split(/\r?\n/);
  let totalLinesParsed = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (key) {
      rawProps[key] = value;
      totalLinesParsed++;
    }
  }

  const detectedModel =
    rawProps['ro.product.marketname'] ||
    rawProps['ro.product.odm.marketname'] ||
    rawProps['ro.product.model'] ||
    rawProps['ro.product.system.model'] ||
    null;

  const detectedCodename =
    rawProps['ro.product.device'] ||
    rawProps['ro.product.system.device'] ||
    rawProps['ro.build.product'] ||
    null;

  const detectedSoc =
    rawProps['ro.board.platform'] ||
    rawProps['ro.hardware.chipname'] ||
    rawProps['ro.soc.model'] ||
    null;

  const detectedHyperOs =
    rawProps['ro.mi.os.version.name'] ||
    rawProps['ro.build.version.incremental'] ||
    rawProps['ro.miui.ui.version.name'] ||
    null;

  const detectedAndroid = rawProps['ro.build.version.release'] || null;
  const sdkRaw = rawProps['ro.build.version.sdk'];
  const parsedSdk = sdkRaw ? Number.parseInt(sdkRaw, 10) : NaN;
  const detectedSdk = Number.isFinite(parsedSdk) ? parsedSdk : null;

  const rawRegion = (rawProps['ro.miui.region'] || '').toUpperCase();
  let detectedRegion: RomRegion | null = null;
  if (rawRegion === 'CN') detectedRegion = 'CN';
  else if (rawRegion === 'GLOBAL' || rawRegion === 'MI') detectedRegion = 'Global';
  else if (rawRegion === 'EEA' || rawRegion === 'EU') detectedRegion = 'EEA';
  else if (rawRegion === 'VN') detectedRegion = 'VN';
  else if (rawRegion === 'IN') detectedRegion = 'IN';
  else if (rawRegion === 'ID') detectedRegion = 'ID';
  else if (rawRegion === 'TW') detectedRegion = 'TW';

  const dynamicPartitions =
    rawProps['ro.boot.dynamic_partitions'] === 'true' ||
    rawProps['ro.boot.super_partition'] !== undefined ||
    true;

  return {
    detectedModel,
    detectedCodename,
    detectedSoc,
    detectedHyperOs,
    detectedAndroid,
    detectedSdk,
    detectedRegion,
    dynamicPartitions,
    totalLinesParsed,
    rawProps,
  };
}

export function parsePackageListText(rawText: string): ParsedPackageList {
  const knownSet = new Set(HYPEROS_PACKAGES.map((p) => p.packageName));
  const seen = new Set<string>();
  const matchedBloatPackages: string[] = [];
  const unknownPackages: string[] = [];

  const lines = rawText.split(/\r?\n/);
  for (const line of lines) {
    let cleaned = line.trim();
    if (!cleaned || cleaned.startsWith('#')) continue;
    if (cleaned.startsWith('package:')) {
      cleaned = cleaned.slice('package:'.length).trim();
    }
    // Handle `package:/data/app/...=com.example.app` format from `pm list packages -f`
    const eqIdx = cleaned.lastIndexOf('=');
    if (eqIdx > -1 && cleaned.includes('/')) {
      cleaned = cleaned.slice(eqIdx + 1).trim();
    }
    // Basic Android package name validation
    if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(cleaned)) {
      continue;
    }
    if (seen.has(cleaned)) continue;
    seen.add(cleaned);

    if (knownSet.has(cleaned)) {
      matchedBloatPackages.push(cleaned);
    } else {
      unknownPackages.push(cleaned);
    }
  }

  return {
    totalDetected: seen.size,
    matchedBloatPackages,
    unknownPackages,
  };
}

export function getPresetSelection(presetId: OptimizationPresetId): {
  packages: string[];
  tweaks: string[];
} {
  const packages = HYPEROS_PACKAGES.filter((p) =>
    p.presetTags.includes(presetId)
  ).map((p) => p.packageName);

  const tweaks = HYPEROS_TWEAKS.filter((t) =>
    t.presetTags.includes(presetId)
  ).map((t) => t.id);

  return { packages, tweaks };
}

export function calculateOptimizationSummary(params: {
  selectedPackages: string[];
  customPackages: CustomPackageEntry[];
  selectedTweaks: string[];
  customProps: CustomPropEntry[];
  selectedAddons?: string[];
  customAddons?: CustomAddonEntry[];
}): OptimizationSummary {
  const pkgMap = new Map(HYPEROS_PACKAGES.map((p) => [p.packageName, p]));
  const tweakMap = new Map(HYPEROS_TWEAKS.map((t) => [t.id, t]));
  const addonMap = new Map(HYPEROS_ADDONS.map((a) => [a.id, a]));

  let safeRemovedCount = 0;
  let cautionRemovedCount = 0;
  let criticalRemovedCount = 0;
  let freedStorageMb = 0;
  const warnings: string[] = [];

  for (const pkgName of params.selectedPackages) {
    const pkg = pkgMap.get(pkgName);
    if (pkg) {
      freedStorageMb += pkg.sizeMb;
      if (pkg.riskLevel === 'safe') safeRemovedCount++;
      else if (pkg.riskLevel === 'caution') cautionRemovedCount++;
      else {
        criticalRemovedCount++;
        warnings.push(
          `Gói cốt lõi "${pkg.displayName}" (${pkg.packageName}) đang được chọn xóa — có thể gây bootloop hoặc lỗi hệ thống.`
        );
      }
    }
  }

  for (const custom of params.customPackages) {
    freedStorageMb += custom.sizeMb;
    cautionRemovedCount++;
  }

  let activePropCount = 0;
  let hasCautionTweak = false;
  for (const tweakId of params.selectedTweaks) {
    const tweak = tweakMap.get(tweakId);
    if (tweak) {
      activePropCount += Object.keys(tweak.props).length;
      if (tweak.riskLevel === 'caution') {
        hasCautionTweak = true;
      }
      if (tweak.riskLevel === 'critical') {
        warnings.push(`Tinh chỉnh "${tweak.name}" có mức rủi ro cao.`);
      }
    }
  }

  const validCustomProps = params.customProps.filter(
    (p) => p.key.trim().length > 0 && p.value.trim().length > 0
  );
  activePropCount += validCustomProps.length;

  let addonCount = 0;
  let addonSizeMb = 0;
  let hasCautionAddon = false;
  const seenAddons = new Set<string>();

  for (const addonId of params.selectedAddons ?? []) {
    if (seenAddons.has(addonId)) continue;
    const addon = addonMap.get(addonId);
    if (addon) {
      seenAddons.add(addonId);
      addonCount++;
      addonSizeMb += addon.sizeMb;
      if (addon.props) {
        activePropCount += Object.keys(addon.props).length;
      }
      if (addon.riskLevel === 'caution') {
        hasCautionAddon = true;
      }
      if (addon.riskLevel === 'critical') {
        warnings.push(`Gói mở rộng "${addon.name}" có mức rủi ro cao.`);
      }
    }
  }

  for (const customAddon of params.customAddons ?? []) {
    addonCount++;
    addonSizeMb += customAddon.sizeMb;
    hasCautionAddon = true;
  }

  // Estimate RAM freed conservatively (~4.5MB per background/service app + 6MB per cloud/AI service)
  const removedPackageCount =
    params.selectedPackages.length + params.customPackages.length;
  const estimatedRamSavedMb = Math.round(
    safeRemovedCount * 14 + cautionRemovedCount * 22 + criticalRemovedCount * 18
  );

  let overallRisk: PackageRiskLevel = 'safe';
  if (criticalRemovedCount > 0) {
    overallRisk = 'critical';
  } else if (cautionRemovedCount > 0 || hasCautionTweak || hasCautionAddon) {
    overallRisk = 'caution';
  }

  return {
    removedPackageCount,
    safeRemovedCount,
    cautionRemovedCount,
    criticalRemovedCount,
    freedStorageMb,
    addonCount,
    addonSizeMb,
    estimatedRamSavedMb,
    activeTweakCount: params.selectedTweaks.length,
    activePropCount,
    overallRisk,
    warnings,
  };
}

export function validatePropKey(key: string): boolean {
  return /^[a-zA-Z0-9_.-]+$/.test(key.trim());
}
