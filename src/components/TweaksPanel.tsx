import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
} from 'lucide-react';
import { CATEGORY_LABELS, HYPEROS_TWEAKS } from '../data/hyperosCatalog';
import { CustomPropEntry, TweakCategory } from '../types/rom';
import { validatePropKey } from '../utils/romParser';

interface TweaksPanelProps {
  selectedTweaks: string[];
  customProps: CustomPropEntry[];
  onToggleTweak: (id: string) => void;
  onAddCustomProp: (key: string, value: string) => void;
  onRemoveCustomProp: (id: string) => void;
}

const TWEAK_CATEGORIES: Array<{ id: 'all' | TweakCategory; label: string }> = [
  { id: 'all', label: 'Tất cả tinh chỉnh' },
  { id: 'performance', label: 'Hiệu năng & Gaming' },
  { id: 'battery', label: 'Pin & Nhiệt độ' },
  { id: 'display_ui', label: 'Màn hình & 120Hz' },
  { id: 'network_privacy', label: 'Mạng & Quyền riêng tư' },
  { id: 'hyperos_unlock', label: 'Mở khóa HyperOS' },
];

export const TweaksPanel: React.FC<TweaksPanelProps> = ({
  selectedTweaks,
  customProps,
  onToggleTweak,
  onAddCustomProp,
  onRemoveCustomProp,
}) => {
  const [category, setCategory] = useState<'all' | TweakCategory>('all');
  const [expandedId, setExpandedId] = useState<string | null>('ui_smooth_120hz');
  const [propKey, setPropKey] = useState('');
  const [propVal, setPropVal] = useState('');
  const [propError, setPropError] = useState<string | null>(null);

  const selectedSet = useMemo(() => new Set(selectedTweaks), [selectedTweaks]);

  const filteredTweaks = useMemo(() => {
    return HYPEROS_TWEAKS.filter((t) =>
      category === 'all' ? true : t.category === category
    );
  }, [category]);

  const handlePropSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const k = propKey.trim();
    const v = propVal.trim();
    if (!validatePropKey(k)) {
      setPropError(
        'Khóa prop không hợp lệ (chỉ dùng chữ cái, số, dấu chấm, gạch dưới hoặc gạch nối).'
      );
      return;
    }
    if (!v) {
      setPropError('Vui lòng nhập giá trị cho thuộc tính.');
      return;
    }
    setPropError(null);
    onAddCustomProp(k, v);
    setPropKey('');
    setPropVal('');
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="pb-4 border-b border-slate-100">
          <h1 className="text-xl font-bold text-slate-900">
            Tinh chỉnh Hệ thống, Kernel & Mở khóa HyperOS
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Mỗi mô-đun tinh chỉnh sẽ tự động biên dịch các khóa{' '}
            <code className="font-mono">system.prop</code> và lệnh{' '}
            <code className="font-mono">settings/pm</code> chuẩn xác vào ROM tùy chỉnh của bạn.
          </p>
        </div>

        <div
          role="group"
          aria-label="Phân loại tinh chỉnh"
          className="pt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {TWEAK_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat.id
                  ? 'bg-orange-600 border-orange-600 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="mt-4 divide-y divide-slate-200 border border-slate-200 rounded-lg">
          {filteredTweaks.map((tweak) => {
            const isChecked = selectedSet.has(tweak.id);
            const isExpanded = expandedId === tweak.id;
            const propEntries = Object.entries(tweak.props);

            return (
              <div
                key={tweak.id}
                className={`p-4 transition-colors ${
                  isChecked ? 'bg-orange-50/35' : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id={`tweak-${tweak.id}`}
                    checked={isChecked}
                    onChange={() => onToggleTweak(tweak.id)}
                    className="w-4 h-4 mt-1 rounded border-slate-300 text-orange-600 focus:ring-orange-600 cursor-pointer"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={`tweak-${tweak.id}`}
                        className="text-sm font-semibold text-slate-900 cursor-pointer"
                      >
                        {tweak.name}
                      </label>

                      <div className="flex items-center gap-3 text-xs shrink-0">
                        <span className="text-slate-500 font-mono tabular-nums">
                          {CATEGORY_LABELS[tweak.category]} · {propEntries.length} prop
                        </span>
                        {tweak.riskLevel === 'safe' ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>An toàn</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Cẩn trọng</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {tweak.description}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : tweak.id)
                      }
                      aria-expanded={isExpanded}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <span>
                        {isExpanded
                          ? 'Ẩn mã build.prop & lệnh'
                          : 'Xem chi tiết prop sẽ tiêm'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>

                    {isExpanded && (
                      <pre className="mt-2.5 p-3 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
                        {propEntries
                          .map(([k, v]) => `${k}=${v}`)
                          .join('\n')}
                        {tweak.settingsCommands &&
                          tweak.settingsCommands.length > 0 &&
                          `\n\n# Runtime settings\n${tweak.settingsCommands.join('\n')}`}
                        {tweak.shellCommands &&
                          tweak.shellCommands.length > 0 &&
                          `\n\n# Shell commands\n${tweak.shellCommands.join('\n')}`}
                      </pre>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom build.prop Entries */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-1">
          Thêm thuộc tính build.prop tùy chỉnh
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Tất cả khóa thêm tại đây sẽ được nối trực tiếp vào tệp{' '}
          <code className="font-mono">system.prop</code> và{' '}
          <code className="font-mono">custom_build.prop</code> khi đóng gói.
        </p>

        <form
          onSubmit={handlePropSubmit}
          className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label
              htmlFor="custom-prop-key"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Khóa thuộc tính (Key)
            </label>
            <input
              id="custom-prop-key"
              type="text"
              value={propKey}
              onChange={(e) => setPropKey(e.target.value)}
              placeholder="Ví dụ: ro.vendor.display.default_fps"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="custom-prop-val"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Giá trị (Value)
            </label>
            <input
              id="custom-prop-val"
              type="text"
              value={propVal}
              onChange={(e) => setPropVal(e.target.value)}
              placeholder="Ví dụ: 120"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Thêm prop</span>
          </button>
        </form>

        {propError && (
          <p className="mt-2 text-xs text-red-600" role="alert">
            {propError}
          </p>
        )}

        {customProps.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {customProps.map((entry) => (
              <li
                key={entry.id}
                className="px-3 py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <span className="font-mono text-slate-900">
                  {entry.key}=<strong>{entry.value}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveCustomProp(entry.id)}
                  aria-label={`Xóa thuộc tính ${entry.key}`}
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
