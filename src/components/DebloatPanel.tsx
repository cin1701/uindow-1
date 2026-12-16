import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  HYPEROS_PACKAGES,
  RISK_LABELS,
} from '../data/hyperosCatalog';
import {
  CustomPackageEntry,
  PackageCategory,
  PackageRiskLevel,
} from '../types/rom';

interface DebloatPanelProps {
  selectedPackages: string[];
  customPackages: CustomPackageEntry[];
  onTogglePackage: (packageName: string) => void;
  onSelectSafeAll: () => void;
  onClearAllPackages: () => void;
  onAddCustomPackage: (entry: CustomPackageEntry) => void;
  onRemoveCustomPackage: (packageName: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | PackageCategory; label: string }> = [
  { id: 'all', label: 'Tất cả nhóm' },
  { id: 'ads_telemetry', label: 'Quảng cáo & Theo dõi' },
  { id: 'xiaomi_bloat', label: 'Ứng dụng Xiaomi thừa' },
  { id: 'google_partner', label: 'Google & Đối tác' },
  { id: 'ai_cloud', label: 'AI & Đám mây' },
  { id: 'core_system', label: 'Hệ thống cốt lõi' },
];

export const DebloatPanel: React.FC<DebloatPanelProps> = ({
  selectedPackages,
  customPackages,
  onTogglePackage,
  onSelectSafeAll,
  onClearAllPackages,
  onAddCustomPackage,
  onRemoveCustomPackage,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | PackageCategory>('all');
  const [riskFilter, setRiskFilter] = useState<'all' | PackageRiskLevel>('all');

  const [newPkgName, setNewPkgName] = useState('');
  const [newApkPath, setNewApkPath] = useState('/product/app/CustomApp');
  const [newSizeMb, setNewSizeMb] = useState('15');
  const [customError, setCustomError] = useState<string | null>(null);

  const selectedSet = useMemo(() => new Set(selectedPackages), [selectedPackages]);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HYPEROS_PACKAGES.filter((pkg) => {
      if (categoryFilter !== 'all' && pkg.category !== categoryFilter) {
        return false;
      }
      if (riskFilter !== 'all' && pkg.riskLevel !== riskFilter) {
        return false;
      }
      if (
        q &&
        !pkg.packageName.toLowerCase().includes(q) &&
        !pkg.displayName.toLowerCase().includes(q) &&
        !pkg.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [searchQuery, categoryFilter, riskFilter]);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const pkg = newPkgName.trim();
    const path = newApkPath.trim();
    const size = Number.parseInt(newSizeMb, 10);

    if (!/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+)+$/.test(pkg)) {
      setCustomError('Tên package không hợp lệ (ví dụ: com.miui.weather2).');
      return;
    }
    if (!path.startsWith('/')) {
      setCustomError('Đường dẫn phân vùng phải bắt đầu bằng dấu /.');
      return;
    }
    if (
      HYPEROS_PACKAGES.some((p) => p.packageName === pkg) ||
      customPackages.some((c) => c.packageName === pkg)
    ) {
      setCustomError('Gói này đã tồn tại trong danh sách.');
      return;
    }

    setCustomError(null);
    onAddCustomPackage({
      packageName: pkg,
      apkPath: path,
      sizeMb: Number.isFinite(size) && size > 0 ? size : 10,
    });
    setNewPkgName('');
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Danh sách ứng dụng hệ thống HyperOS (Debloat)
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Chọn các gói cần loại bỏ khỏi phân vùng hệ thống hoặc vô hiệu hóa qua ADB. Các gói màu đỏ có nguy cơ gây bootloop nếu xóa nhầm.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSelectSafeAll}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Chọn tất cả gói An toàn
            </button>
            <button
              type="button"
              onClick={onClearAllPackages}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Bỏ chọn hết
            </button>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="pt-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Tìm theo tên ứng dụng hoặc package"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo tên ứng dụng hoặc package (ví dụ: analytics, joyose)..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
              />
            </div>

            <div
              role="group"
              aria-label="Lọc mức độ an toàn"
              className="inline-flex items-center p-1 bg-slate-100 rounded-lg shrink-0"
            >
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'safe', label: 'An toàn' },
                  { id: 'caution', label: 'Cẩn trọng' },
                  { id: 'critical', label: 'Cốt lõi' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRiskFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    riskFilter === item.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div
            role="group"
            aria-label="Lọc theo phân loại"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === cat.id
                    ? 'bg-orange-600 border-orange-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* High-density Package Table */}
        <div className="mt-4 overflow-x-auto border border-slate-200 rounded-lg">
          {filteredPackages.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Không tìm thấy gói hệ thống nào khớp với bộ lọc hiện tại.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3 w-10 whitespace-nowrap">Gỡ</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Ứng dụng & Package</th>
                  <th className="py-2.5 px-3 hidden md:table-cell whitespace-nowrap">Phân vùng</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Dung lượng</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Mức an toàn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredPackages.map((pkg) => {
                  const isChecked = selectedSet.has(pkg.packageName);
                  return (
                    <tr
                      key={pkg.packageName}
                      className={`transition-colors ${
                        isChecked ? 'bg-orange-50/40' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-3 align-top">
                        <input
                          type="checkbox"
                          id={`pkg-${pkg.packageName}`}
                          checked={isChecked}
                          onChange={() => onTogglePackage(pkg.packageName)}
                          aria-label={`Chọn gỡ ${pkg.displayName}`}
                          className="w-4 h-4 mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 px-3 align-top">
                        <label
                          htmlFor={`pkg-${pkg.packageName}`}
                          className="font-medium text-slate-900 cursor-pointer block"
                        >
                          {pkg.displayName}
                        </label>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">
                          {pkg.packageName} · {CATEGORY_LABELS[pkg.category]}
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-xl">
                          {pkg.description}
                        </p>
                      </td>
                      <td className="py-3 px-3 align-top hidden md:table-cell font-mono text-xs text-slate-600 whitespace-nowrap">
                        {pkg.apkPath}
                      </td>
                      <td className="py-3 px-3 align-top text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {pkg.sizeMb} MB
                      </td>
                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        {pkg.riskLevel === 'safe' && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{RISK_LABELS.safe}</span>
                          </span>
                        )}
                        {pkg.riskLevel === 'caution' && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{RISK_LABELS.caution}</span>
                          </span>
                        )}
                        {pkg.riskLevel === 'critical' && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
                            <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{RISK_LABELS.critical}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {/* Custom Package Adder */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-slate-900 mb-1">
          Thêm gói tùy chỉnh cần gỡ bỏ
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Nếu ROM gốc của bạn có thêm app nhà mạng hoặc app khu vực khác, hãy thêm tên package và đường dẫn APK tại đây.
        </p>

        <form
          onSubmit={handleAddCustom}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="sm:col-span-2">
            <label
              htmlFor="custom-pkg-name"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Tên Package
            </label>
            <input
              id="custom-pkg-name"
              type="text"
              value={newPkgName}
              onChange={(e) => setNewPkgName(e.target.value)}
              placeholder="Ví dụ: com.miui.weather2"
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>
          <div>
            <label
              htmlFor="custom-pkg-path"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Đường dẫn phân vùng
            </label>
            <input
              id="custom-pkg-path"
              type="text"
              value={newApkPath}
              onChange={(e) => setNewApkPath(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
            />
          </div>
          <div className="flex gap-2">
            <div className="w-20">
              <label
                htmlFor="custom-pkg-size"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                MB
              </label>
              <input
                id="custom-pkg-size"
                type="number"
                min={1}
                value={newSizeMb}
                onChange={(e) => setNewSizeMb(e.target.value)}
                className="w-full px-2.5 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
              />
            </div>
            <button
              type="submit"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Thêm</span>
            </button>
          </div>
        </form>

        {customError && (
          <p className="mt-2 text-xs text-red-600" role="alert">
            {customError}
          </p>
        )}

        {customPackages.length > 0 && (
          <ul className="mt-4 divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {customPackages.map((item) => (
              <li
                key={item.packageName}
                className="px-3 py-2.5 flex items-center justify-between gap-4 text-xs"
              >
                <div>
                  <span className="font-mono font-semibold text-slate-900">
                    {item.packageName}
                  </span>
                  <span className="text-slate-500 font-mono ml-3">
                    {item.apkPath} · {item.sizeMb} MB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveCustomPackage(item.packageName)}
                  aria-label={`Xóa gói tùy chỉnh ${item.packageName}`}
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
