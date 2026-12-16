import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  HYPEROS_ADDONS,
  RISK_LABELS,
} from '../data/hyperosCatalog';
import { AddonCategory, CustomAddonEntry } from '../types/rom';

interface AddonsPanelProps {
  selectedAddons: string[];
  customAddons: CustomAddonEntry[];
  onToggleAddon: (id: string) => void;
  onSelectChinaVietGmsBundle: () => void;
  onClearAddons: () => void;
  onAddCustomAddon: (entry: Omit<CustomAddonEntry, 'id'>) => void;
  onRemoveCustomAddon: (id: string) => void;
}

const ADDON_CATEGORIES: Array<{ id: 'all' | AddonCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'vietnamese_pack', label: 'Gói Tiếng Việt' },
  { id: 'google_services', label: 'Dịch vụ Google (GMS)' },
  { id: 'modded_apps', label: 'App Mod HyperOS' },
];

export const AddonsPanel: React.FC<AddonsPanelProps> = ({
  selectedAddons,
  customAddons,
  onToggleAddon,
  onSelectChinaVietGmsBundle,
  onClearAddons,
  onAddCustomAddon,
  onRemoveCustomAddon,
}) => {
  const [category, setCategory] = useState<'all' | AddonCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(
    'vi_locale_system_prop'
  );

  const [customName, setCustomName] = useState('');
  const [customPkg, setCustomPkg] = useState('');
  const [customPath, setCustomPath] = useState('/product/priv-app/CustomModApp');
  const [customSizeMb, setCustomSizeMb] = useState('32');
  const [customError, setCustomError] = useState<string | null>(null);

  const selectedSet = useMemo(() => new Set(selectedAddons), [selectedAddons]);

  const filteredAddons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HYPEROS_ADDONS.filter((addon) => {
      if (category !== 'all' && addon.category !== category) {
        return false;
      }
      if (
        q &&
        !addon.name.toLowerCase().includes(q) &&
        !addon.packageName.toLowerCase().includes(q) &&
        !addon.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [category, searchQuery]);

  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    const pkg = customPkg.trim();
    const targetPath = customPath.trim();
    const size = Number.parseInt(customSizeMb, 10);

    if (!name) {
      setCustomError('Vui lòng nhập tên App Mod.');
      return;
    }
    if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(pkg)) {
      setCustomError('Tên package không hợp lệ (ví dụ: com.miui.home).');
      return;
    }
    if (!targetPath.startsWith('/')) {
      setCustomError('Đường dẫn hệ thống phải bắt đầu bằng dấu /.');
      return;
    }

    setCustomError(null);
    onAddCustomAddon({
      name,
      packageName: pkg,
      targetPath,
      sizeMb: Number.isFinite(size) && size > 0 ? size : 20,
    });
    setCustomName('');
    setCustomPkg('');
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Gói Tiếng Việt, Dịch vụ Google (GMS) & App Mod HyperOS
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Việt hóa ROM nội địa, bổ sung dịch vụ Google Play và tích hợp các ứng dụng hệ thống HyperOS đã mở khóa tính năng vào bản build.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSelectChinaVietGmsBundle}
              className="px-3 py-1.5 text-xs font-medium text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Gói Tiếng Việt + GMS (ROM China)
            </button>
            <button
              type="button"
              onClick={onClearAddons}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Bỏ chọn gói mở rộng
            </button>
          </div>
        </div>

        {/* Search & Category Tabs */}
        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Phân loại gói mở rộng"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
          >
            {ADDON_CATEGORIES.map((cat) => (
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

          <div className="relative w-full sm:w-64 shrink-0">
            <label htmlFor="addon-search" className="sr-only">
              Tìm kiếm gói mở rộng
            </label>
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="addon-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm Tiếng Việt, GMS, Launcher..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>
        </div>

        {/* Addons Catalog List */}
        <div className="mt-4 divide-y divide-slate-200 border border-slate-200 rounded-lg">
          {filteredAddons.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              Không tìm thấy gói mở rộng phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            filteredAddons.map((addon) => {
              const isChecked = selectedSet.has(addon.id);
              const isExpanded = expandedId === addon.id;
              const propEntries = Object.entries(addon.props || {});
              const hasDetails =
                propEntries.length > 0 ||
                (addon.adbCommands?.length ?? 0) > 0 ||
                (addon.permissions?.length ?? 0) > 0;

              return (
                <div
                  key={addon.id}
                  className={`p-4 transition-colors ${
                    isChecked ? 'bg-orange-50/35' : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      id={`addon-${addon.id}`}
                      checked={isChecked}
                      onChange={() => onToggleAddon(addon.id)}
                      className="w-4 h-4 mt-1 rounded border-slate-300 text-orange-600 focus:ring-orange-600 cursor-pointer"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor={`addon-${addon.id}`}
                          className="text-sm font-semibold text-slate-900 cursor-pointer"
                        >
                          {addon.name}
                        </label>

                        <div className="flex items-center gap-3 text-xs shrink-0">
                          <span className="text-slate-500 font-mono tabular-nums">
                            {CATEGORY_LABELS[addon.category]} · +{addon.sizeMb} MB ·{' '}
                            {addon.requiresRootOrKitchen
                              ? 'Cần Root/Kitchen'
                              : 'Hỗ trợ cả ADB'}
                          </span>
                          {addon.riskLevel === 'safe' ? (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                              <CheckCircle2
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>{RISK_LABELS.safe}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                              <AlertTriangle
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>{RISK_LABELS.caution}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {addon.description}
                      </p>

                      <div className="mt-1.5 text-[11px] font-mono text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>Package: {addon.packageName}</span>
                        <span>Đích: {addon.targetPath}</span>
                      </div>

                      {hasDetails && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(isExpanded ? null : addon.id)
                          }
                          aria-expanded={isExpanded}
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          <span>
                            {isExpanded
                              ? 'Ẩn cấu hình prop & lệnh tích hợp'
                              : 'Xem cấu hình prop & lệnh tích hợp'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      )}

                      {isExpanded && hasDetails && (
                        <pre className="mt-2.5 p-3 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto leading-relaxed">
                          {[
                            propEntries.length > 0
                              ? `# build.prop\n${propEntries
                                  .map(([k, v]) => `${k}=${v}`)
                                  .join('\n')}`
                              : null,
                            addon.adbCommands && addon.adbCommands.length > 0
                              ? `# Lệnh ADB / Shell\n${addon.adbCommands.join('\n')}`
                              : null,
                            addon.permissions && addon.permissions.length > 0
                              ? `# Cấp quyền hệ thống\n${addon.permissions.join('\n')}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join('\n\n')}
                        </pre>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Custom Modded App Entry */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-1">
          Thêm App Mod hoặc Overlay tùy chỉnh
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Khai báo thêm tệp APK mod ngoài danh mục (ví dụ: SystemUI Mod, Bàn phím mod hoặc RRO Overlay riêng) để đưa vào{' '}
          <code className="font-mono">addons_manifest.txt</code> và script cài đặt.
        </p>

        <form
          onSubmit={handleAddCustomSubmit}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-3">
            <label
              htmlFor="custom-addon-name"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Tên App Mod
            </label>
            <input
              id="custom-addon-name"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Ví dụ: SystemUI ControlCenter Mod"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="custom-addon-pkg"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Tên Package
            </label>
            <input
              id="custom-addon-pkg"
              type="text"
              value={customPkg}
              onChange={(e) => setCustomPkg(e.target.value)}
              placeholder="com.android.systemui"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="custom-addon-path"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Đường dẫn hệ thống
            </label>
            <input
              id="custom-addon-path"
              type="text"
              value={customPath}
              onChange={(e) => setCustomPath(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>

          <div className="sm:col-span-1">
            <label
              htmlFor="custom-addon-size"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              MB
            </label>
            <input
              id="custom-addon-size"
              type="number"
              min={1}
              max={1024}
              value={customSizeMb}
              onChange={(e) => setCustomSizeMb(e.target.value)}
              className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Thêm App Mod</span>
            </button>
          </div>
        </form>

        {customError && (
          <p className="mt-2 text-xs text-red-600" role="alert">
            {customError}
          </p>
        )}

        {customAddons.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {customAddons.map((item) => (
              <li
                key={item.id}
                className="px-3 py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-slate-900 mr-2">
                    {item.name}
                  </span>
                  <span className="font-mono text-slate-500">
                    {item.packageName} · {item.targetPath} · +{item.sizeMb} MB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveCustomAddon(item.id)}
                  aria-label={`Xóa App Mod ${item.name}`}
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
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
