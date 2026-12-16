import React, { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { PRESET_DEFINITIONS, RISK_LABELS } from '../data/hyperosCatalog';
import {
  DeviceProfile,
  OptimizationPresetId,
  OptimizationSummary,
  SavedRomPreset,
} from '../types/rom';

interface SidebarSummaryProps {
  device: DeviceProfile;
  romName: string;
  activePreset: OptimizationPresetId | null;
  summary: OptimizationSummary;
  savedPresets: SavedRomPreset[];
  onApplyPreset: (presetId: OptimizationPresetId) => void;
  onSavePreset: (name: string) => void;
  onLoadSavedPreset: (preset: SavedRomPreset) => void;
  onDeleteSavedPreset: (id: string) => void;
}

export const SidebarSummary: React.FC<SidebarSummaryProps> = ({
  device,
  romName,
  activePreset,
  summary,
  savedPresets,
  onApplyPreset,
  onSavePreset,
  onLoadSavedPreset,
  onDeleteSavedPreset,
}) => {
  const [presetInput, setPresetInput] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetInput.trim();
    if (!trimmed) {
      setSaveError('Vui lòng nhập tên cấu hình trước khi lưu.');
      return;
    }
    setSaveError(null);
    onSavePreset(trimmed);
    setPresetInput('');
  };

  return (
    <aside className="w-full lg:w-72 shrink-0 space-y-5 order-2 lg:order-1">
      {/* Device & ROM Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="space-y-1 pb-4 border-b border-slate-100">
          <p className="text-xs font-medium text-slate-500">Thiết bị mục tiêu</p>
          <h2 className="text-base font-semibold text-slate-900 truncate">
            {device.model}
          </h2>
          <p className="text-xs text-slate-600 font-mono truncate">
            {device.codename} · {device.region} · Android {device.androidVersion}
          </p>
          <p className="text-xs text-slate-500 font-mono truncate">
            {device.hyperOsVersion}
          </p>
        </div>

        <dl className="pt-4 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600">Bản ROM xuất</dt>
            <dd className="font-medium text-slate-900 truncate max-w-[140px]">
              {romName}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600">Gói hệ thống gỡ</dt>
            <dd className="font-mono font-semibold text-slate-900 tabular-nums">
              {summary.removedPackageCount} gói
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600">Dung lượng giải phóng</dt>
            <dd className="font-mono font-semibold text-slate-900 tabular-nums">
              {summary.freedStorageMb} MB
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600">RAM nền ước tính giảm</dt>
            <dd className="font-mono font-semibold text-slate-900 tabular-nums">
              ~{summary.estimatedRamSavedMb} MB
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600 whitespace-nowrap">Tinh chỉnh</dt>
            <dd className="font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
              {summary.activeTweakCount} nhóm · {summary.activePropCount} prop
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-slate-600 whitespace-nowrap">Gói mở rộng</dt>
            <dd className="font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
              {summary.addonCount} gói (+{summary.addonSizeMb} MB)
            </dd>
          </div>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <dt className="text-slate-600">Độ an toàn</dt>
            <dd className="inline-flex items-center gap-1.5 font-medium">
              {summary.overallRisk === 'safe' && (
                <span className="inline-flex items-center gap-1 text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{RISK_LABELS.safe}</span>
                </span>
              )}
              {summary.overallRisk === 'caution' && (
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  <span>{RISK_LABELS.caution}</span>
                </span>
              )}
              {summary.overallRisk === 'critical' && (
                <span className="inline-flex items-center gap-1 text-red-700">
                  <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                  <span>Rủi ro cao</span>
                </span>
              )}
            </dd>
          </div>
        </dl>
      </section>

      {/* Quick Auto-Optimize Profiles */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          Hồ sơ tối ưu tự động
        </h3>
        <div className="space-y-2">
          {(Object.keys(PRESET_DEFINITIONS) as OptimizationPresetId[]).map(
            (presetId) => {
              const preset = PRESET_DEFINITIONS[presetId];
              const isSelected = activePreset === presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                    isSelected
                      ? 'bg-orange-50 border-orange-300 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-sm font-semibold">{preset.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    {preset.shortDesc}
                  </div>
                </button>
              );
            }
          )}
        </div>
      </section>

      {/* Saved Configurations in localStorage */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="text-sm font-semibold text-slate-900 mb-3">
          Cấu hình đã lưu
        </h3>

        <form onSubmit={handleSaveSubmit} className="space-y-2 mb-3">
          <label htmlFor="save-preset-name" className="sr-only">
            Tên cấu hình cần lưu
          </label>
          <div className="flex gap-2">
            <input
              id="save-preset-name"
              type="text"
              value={presetInput}
              onChange={(e) => {
                setPresetInput(e.target.value);
                if (saveError) setSaveError(null);
              }}
              placeholder="Ví dụ: Xiaomi 14 Gaming"
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
            />
            <button
              type="submit"
              className="px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lưu
            </button>
          </div>
          {saveError && (
            <p className="text-xs text-red-600" role="alert">
              {saveError}
            </p>
          )}
        </form>

        {savedPresets.length === 0 ? (
          <p className="text-xs text-slate-500">
            Chưa có cấu hình nào được lưu trên trình duyệt này.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {savedPresets.map((item) => (
              <li
                key={item.id}
                className="py-2 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() => onLoadSavedPreset(item)}
                  className="flex-1 min-w-0 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded"
                >
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800 group-hover:text-orange-700 truncate">
                    <Bookmark className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{item.name}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    {item.selectedPackages.length} gói · {item.selectedTweaks.length} tinh chỉnh
                    {(item.selectedAddons?.length ?? 0) + (item.customAddons?.length ?? 0) > 0
                      ? ` · ${(item.selectedAddons?.length ?? 0) + (item.customAddons?.length ?? 0)} mở rộng`
                      : ''}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSavedPreset(item.id)}
                  aria-label={`Xóa cấu hình ${item.name}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
};
