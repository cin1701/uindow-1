/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AddonsPanel } from './components/AddonsPanel';
import { DebloatPanel } from './components/DebloatPanel';
import { DesktopExePanel } from './components/DesktopExePanel';
import { ExportBuildPanel } from './components/ExportBuildPanel';
import { RomSourcePanel } from './components/RomSourcePanel';
import { SidebarSummary } from './components/SidebarSummary';
import { TopBar, WorkspaceTab } from './components/TopBar';
import { TweaksPanel } from './components/TweaksPanel';
import { DEVICE_PROFILES, HYPEROS_PACKAGES } from './data/hyperosCatalog';
import {
  CustomAddonEntry,
  CustomPackageEntry,
  CustomPropEntry,
  DeviceProfile,
  FastbootOptions,
  OptimizationPresetId,
  OutputFormat,
  ParsedBuildProp,
  SavedRomPreset,
} from './types/rom';
import {
  calculateOptimizationSummary,
  getPresetSelection,
} from './utils/romParser';
import {
  DEFAULT_FASTBOOT_OPTIONS,
  generateRomArtifacts,
} from './utils/scriptGenerator';
import { buildZipArchive } from './utils/zipBuilder';

const STORAGE_PRESETS_KEY = 'hyperos_studio_saved_presets_v1';
const STORAGE_STATE_KEY = 'hyperos_studio_active_draft_v1';

interface PersistedDraft {
  deviceId: string;
  customDevice?: DeviceProfile;
  romName: string;
  versionTag: string;
  maintainer: string;
  activePreset: OptimizationPresetId | null;
  selectedPackages: string[];
  customPackages: CustomPackageEntry[];
  selectedTweaks: string[];
  customProps: CustomPropEntry[];
  selectedAddons: string[];
  customAddons: CustomAddonEntry[];
  outputFormat: OutputFormat;
  fastbootOptions: FastbootOptions;
}

function loadInitialDraft(): PersistedDraft {
  const defaultPreset = getPresetSelection('balanced');
  const fallback: PersistedDraft = {
    deviceId: DEVICE_PROFILES[0].id,
    romName: 'HyperOS LiteVN',
    versionTag: 'v1.0',
    maintainer: 'HyperOS Builder',
    activePreset: 'balanced',
    selectedPackages: defaultPreset.packages,
    customPackages: [],
    selectedTweaks: defaultPreset.tweaks,
    customProps: [],
    selectedAddons: ['vi_locale_system_prop'],
    customAddons: [],
    outputFormat: 'magisk_module',
    fastbootOptions: DEFAULT_FASTBOOT_OPTIONS,
  };

  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedDraft>;
    return {
      ...fallback,
      ...parsed,
      selectedPackages: Array.isArray(parsed.selectedPackages)
        ? parsed.selectedPackages
        : fallback.selectedPackages,
      customPackages: Array.isArray(parsed.customPackages)
        ? parsed.customPackages
        : [],
      selectedTweaks: Array.isArray(parsed.selectedTweaks)
        ? parsed.selectedTweaks
        : fallback.selectedTweaks,
      customProps: Array.isArray(parsed.customProps) ? parsed.customProps : [],
      selectedAddons: Array.isArray(parsed.selectedAddons)
        ? parsed.selectedAddons
        : fallback.selectedAddons,
      customAddons: Array.isArray(parsed.customAddons) ? parsed.customAddons : [],
      fastbootOptions: parsed.fastbootOptions
        ? { ...DEFAULT_FASTBOOT_OPTIONS, ...parsed.fastbootOptions }
        : DEFAULT_FASTBOOT_OPTIONS,
    };
  } catch {
    return fallback;
  }
}

function loadSavedPresets(): SavedRomPreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const initialDraft = useMemo(() => loadInitialDraft(), []);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('source');
  const [selectedDevice, setSelectedDevice] = useState<DeviceProfile>(() => {
    if (initialDraft.customDevice) return initialDraft.customDevice;
    return (
      DEVICE_PROFILES.find((d) => d.id === initialDraft.deviceId) ||
      DEVICE_PROFILES[0]
    );
  });
  const [romName, setRomName] = useState(initialDraft.romName);
  const [versionTag, setVersionTag] = useState(initialDraft.versionTag);
  const [maintainer, setMaintainer] = useState(initialDraft.maintainer);
  const [activePreset, setActivePreset] = useState<OptimizationPresetId | null>(
    initialDraft.activePreset
  );
  const [selectedPackages, setSelectedPackages] = useState<string[]>(
    initialDraft.selectedPackages
  );
  const [customPackages, setCustomPackages] = useState<CustomPackageEntry[]>(
    initialDraft.customPackages
  );
  const [selectedTweaks, setSelectedTweaks] = useState<string[]>(
    initialDraft.selectedTweaks
  );
  const [customProps, setCustomProps] = useState<CustomPropEntry[]>(
    initialDraft.customProps
  );
  const [selectedAddons, setSelectedAddons] = useState<string[]>(
    initialDraft.selectedAddons
  );
  const [customAddons, setCustomAddons] = useState<CustomAddonEntry[]>(
    initialDraft.customAddons
  );
  const [outputFormat, setOutputFormat] = useState<OutputFormat>(
    initialDraft.outputFormat
  );
  const [fastbootOptions, setFastbootOptions] = useState<FastbootOptions>(
    initialDraft.fastbootOptions
  );
  const [savedPresets, setSavedPresets] = useState<SavedRomPreset[]>(() =>
    loadSavedPresets()
  );

  // Sync active draft to localStorage
  useEffect(() => {
    const draft: PersistedDraft = {
      deviceId: selectedDevice.id,
      customDevice:
        selectedDevice.id === 'custom_imported' ? selectedDevice : undefined,
      romName,
      versionTag,
      maintainer,
      activePreset,
      selectedPackages,
      customPackages,
      selectedTweaks,
      customProps,
      selectedAddons,
      customAddons,
      outputFormat,
      fastbootOptions,
    };
    try {
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore quota errors
    }
  }, [
    selectedDevice,
    romName,
    versionTag,
    maintainer,
    activePreset,
    selectedPackages,
    customPackages,
    selectedTweaks,
    customProps,
    selectedAddons,
    customAddons,
    outputFormat,
    fastbootOptions,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(savedPresets));
    } catch {
      // Ignore quota errors
    }
  }, [savedPresets]);

  const summary = useMemo(
    () =>
      calculateOptimizationSummary({
        selectedPackages,
        customPackages,
        selectedTweaks,
        customProps,
        selectedAddons,
        customAddons,
      }),
    [
      selectedPackages,
      customPackages,
      selectedTweaks,
      customProps,
      selectedAddons,
      customAddons,
    ]
  );

  const handleApplyPreset = (presetId: OptimizationPresetId) => {
    const selection = getPresetSelection(presetId);
    setActivePreset(presetId);
    setSelectedPackages(selection.packages);
    setSelectedTweaks(selection.tweaks);
  };

  const handleTogglePackage = (packageName: string) => {
    setActivePreset(null);
    setSelectedPackages((prev) =>
      prev.includes(packageName)
        ? prev.filter((p) => p !== packageName)
        : [...prev, packageName]
    );
  };

  const handleSelectSafeAll = () => {
    setActivePreset(null);
    const safeList = HYPEROS_PACKAGES.filter((p) => p.riskLevel === 'safe').map(
      (p) => p.packageName
    );
    setSelectedPackages(safeList);
  };

  const handleClearAllPackages = () => {
    setActivePreset(null);
    setSelectedPackages([]);
  };

  const handleAddCustomPackage = (entry: CustomPackageEntry) => {
    setActivePreset(null);
    setCustomPackages((prev) => [...prev, entry]);
  };

  const handleRemoveCustomPackage = (packageName: string) => {
    setActivePreset(null);
    setCustomPackages((prev) =>
      prev.filter((item) => item.packageName !== packageName)
    );
  };

  const handleToggleTweak = (id: string) => {
    setActivePreset(null);
    setSelectedTweaks((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleAddCustomProp = (key: string, value: string) => {
    setActivePreset(null);
    setCustomProps((prev) => [
      ...prev,
      { id: `prop_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, key, value },
    ]);
  };

  const handleRemoveCustomProp = (id: string) => {
    setActivePreset(null);
    setCustomProps((prev) => prev.filter((p) => p.id !== id));
  };

  const handleToggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectChinaVietGmsBundle = () => {
    setSelectedAddons((prev) => {
      const next = new Set(prev);
      next.add('vi_locale_system_prop');
      next.add('vi_hyperos_overlay_pack');
      next.add('vi_keyboard_tts_pack');
      next.add('gms_core_playstore');
      next.add('gms_sync_contacts_calendar');
      return Array.from(next);
    });
  };

  const handleClearAddons = () => {
    setSelectedAddons([]);
  };

  const handleAddCustomAddon = (entry: Omit<CustomAddonEntry, 'id'>) => {
    setCustomAddons((prev) => [
      ...prev,
      {
        ...entry,
        id: `addon_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      },
    ]);
  };

  const handleRemoveCustomAddon = (id: string) => {
    setCustomAddons((prev) => prev.filter((item) => item.id !== id));
  };

  const handleImportParsedDevice = (parsed: ParsedBuildProp) => {
    const matched = parsed.detectedCodename
      ? DEVICE_PROFILES.find(
          (d) =>
            d.codename.toLowerCase() === parsed.detectedCodename?.toLowerCase()
        )
      : undefined;

    if (matched) {
      setSelectedDevice({
        ...matched,
        hyperOsVersion: parsed.detectedHyperOs || matched.hyperOsVersion,
        androidVersion: parsed.detectedAndroid || matched.androidVersion,
        sdkLevel: parsed.detectedSdk || matched.sdkLevel,
        region: parsed.detectedRegion || matched.region,
      });
      return;
    }

    setSelectedDevice({
      id: 'custom_imported',
      model: parsed.detectedModel || 'Thiết bị Xiaomi tùy chỉnh',
      codename: parsed.detectedCodename || 'xiaomi_device',
      soc: parsed.detectedSoc || 'Qualcomm / MediaTek',
      hyperOsVersion: parsed.detectedHyperOs || 'HyperOS Custom',
      androidVersion: parsed.detectedAndroid || '14',
      sdkLevel: parsed.detectedSdk || 34,
      region: parsed.detectedRegion || 'Global',
      ramGb: 12,
      dynamicPartitions: parsed.dynamicPartitions,
      sampleBuildProp: '',
    });
  };

  const handleImportDetectedPackages = (packages: string[]) => {
    setActivePreset(null);
    setSelectedPackages((prev) => Array.from(new Set([...prev, ...packages])));
  };

  const handleSavePreset = (name: string) => {
    const newPreset: SavedRomPreset = {
      id: `preset_${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
      deviceId: selectedDevice.id,
      romName,
      maintainer,
      selectedPackages,
      customPackages,
      selectedTweaks,
      customProps,
      selectedAddons,
      customAddons,
      outputFormat,
      fastbootOptions,
    };
    setSavedPresets((prev) => [newPreset, ...prev]);
  };

  const handleLoadSavedPreset = (preset: SavedRomPreset) => {
    const dev = DEVICE_PROFILES.find((d) => d.id === preset.deviceId);
    if (dev) setSelectedDevice(dev);
    setRomName(preset.romName);
    setMaintainer(preset.maintainer);
    setSelectedPackages(preset.selectedPackages);
    setCustomPackages(preset.customPackages);
    setSelectedTweaks(preset.selectedTweaks);
    setCustomProps(preset.customProps);
    setSelectedAddons(Array.isArray(preset.selectedAddons) ? preset.selectedAddons : []);
    setCustomAddons(Array.isArray(preset.customAddons) ? preset.customAddons : []);
    setOutputFormat(preset.outputFormat);
    if (preset.fastbootOptions) {
      setFastbootOptions(preset.fastbootOptions);
    }
    setActivePreset(null);
  };

  const handleDeleteSavedPreset = (id: string) => {
    setSavedPresets((prev) => prev.filter((item) => item.id !== id));
  };

  const handleExportJsonPreset = () => {
    const payload = {
      romName,
      versionTag,
      maintainer,
      device: selectedDevice,
      selectedPackages,
      customPackages,
      selectedTweaks,
      customProps,
      selectedAddons,
      customAddons,
      outputFormat,
      fastbootOptions,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hyperos_config_${selectedDevice.codename}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleQuickExportZip = () => {
    const files = generateRomArtifacts({
      romName,
      versionTag,
      maintainer,
      device: selectedDevice,
      selectedPackages,
      customPackages,
      selectedTweaks,
      customProps,
      selectedAddons,
      customAddons,
      outputFormat,
      fastbootOptions,
    });
    const zipBytes = buildZipArchive(files);
    const copy = new Uint8Array(zipBytes.length);
    copy.set(zipBytes);
    const blob = new Blob([copy.buffer], { type: 'application/zip' });
    const slug = romName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const suffix =
      outputFormat === 'magisk_module'
        ? 'magisk_ksu'
        : outputFormat === 'kitchen_script'
          ? 'kitchen'
          : outputFormat === 'fastboot_bat'
            ? 'fastboot_bat'
            : 'adb';
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug || 'hyperos_custom'}_${selectedDevice.codename}_${suffix}.zip`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setActiveTab('export');
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickExport={handleQuickExportZip}
      />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <SidebarSummary
            device={selectedDevice}
            romName={romName}
            activePreset={activePreset}
            summary={summary}
            savedPresets={savedPresets}
            onApplyPreset={handleApplyPreset}
            onSavePreset={handleSavePreset}
            onLoadSavedPreset={handleLoadSavedPreset}
            onDeleteSavedPreset={handleDeleteSavedPreset}
          />

          <div className="flex-1 min-w-0 w-full order-1 lg:order-2">
            {activeTab === 'source' && (
              <RomSourcePanel
                selectedDevice={selectedDevice}
                romName={romName}
                versionTag={versionTag}
                maintainer={maintainer}
                onSelectDevice={setSelectedDevice}
                onUpdateRomMeta={(fields) => {
                  if (fields.romName !== undefined) setRomName(fields.romName);
                  if (fields.versionTag !== undefined)
                    setVersionTag(fields.versionTag);
                  if (fields.maintainer !== undefined)
                    setMaintainer(fields.maintainer);
                }}
                onImportParsedDevice={handleImportParsedDevice}
                onImportDetectedPackages={handleImportDetectedPackages}
                onNextStep={() => setActiveTab('debloat')}
              />
            )}

            {activeTab === 'debloat' && (
              <DebloatPanel
                selectedPackages={selectedPackages}
                customPackages={customPackages}
                onTogglePackage={handleTogglePackage}
                onSelectSafeAll={handleSelectSafeAll}
                onClearAllPackages={handleClearAllPackages}
                onAddCustomPackage={handleAddCustomPackage}
                onRemoveCustomPackage={handleRemoveCustomPackage}
              />
            )}

            {activeTab === 'tweaks' && (
              <TweaksPanel
                selectedTweaks={selectedTweaks}
                customProps={customProps}
                onToggleTweak={handleToggleTweak}
                onAddCustomProp={handleAddCustomProp}
                onRemoveCustomProp={handleRemoveCustomProp}
              />
            )}

            {activeTab === 'addons' && (
              <AddonsPanel
                selectedAddons={selectedAddons}
                customAddons={customAddons}
                onToggleAddon={handleToggleAddon}
                onSelectChinaVietGmsBundle={handleSelectChinaVietGmsBundle}
                onClearAddons={handleClearAddons}
                onAddCustomAddon={handleAddCustomAddon}
                onRemoveCustomAddon={handleRemoveCustomAddon}
              />
            )}

            {activeTab === 'export' && (
              <ExportBuildPanel
                romName={romName}
                versionTag={versionTag}
                maintainer={maintainer}
                device={selectedDevice}
                selectedPackages={selectedPackages}
                customPackages={customPackages}
                selectedTweaks={selectedTweaks}
                customProps={customProps}
                selectedAddons={selectedAddons}
                customAddons={customAddons}
                outputFormat={outputFormat}
                fastbootOptions={fastbootOptions}
                summary={summary}
                onChangeFormat={setOutputFormat}
                onChangeFastbootOptions={setFastbootOptions}
                onExportJsonPreset={handleExportJsonPreset}
              />
            )}

            {activeTab === 'desktop_exe' && (
              <DesktopExePanel romName={romName} versionTag={versionTag} />
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>HyperOS Studio · Trình tạo cấu hình tối ưu ROM Xiaomi HyperOS</span>
          <span>Khuyến nghị sao lưu dữ liệu quan trọng trước khi flash phân vùng hệ thống.</span>
        </div>
      </footer>
    </div>
  );
}
