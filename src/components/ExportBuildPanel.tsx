import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  FileJson,
  FolderOutput,
  PackageCheck,
  Terminal,
} from 'lucide-react';
import {
  CustomAddonEntry,
  CustomPackageEntry,
  CustomPropEntry,
  DeviceProfile,
  FastbootOptions,
  OptimizationSummary,
  OutputFormat,
} from '../types/rom';
import { generateRomArtifacts } from '../utils/scriptGenerator';
import { buildZipArchive } from '../utils/zipBuilder';

interface ExportBuildPanelProps {
  romName: string;
  versionTag: string;
  maintainer: string;
  device: DeviceProfile;
  selectedPackages: string[];
  customPackages: CustomPackageEntry[];
  selectedTweaks: string[];
  customProps: CustomPropEntry[];
  selectedAddons: string[];
  customAddons: CustomAddonEntry[];
  outputFormat: OutputFormat;
  fastbootOptions: FastbootOptions;
  summary: OptimizationSummary;
  onChangeFormat: (format: OutputFormat) => void;
  onChangeFastbootOptions: (next: FastbootOptions) => void;
  onExportJsonPreset: () => void;
}

const FORMAT_OPTIONS: Array<{
  id: OutputFormat;
  title: string;
  subtitle: string;
  requirement: string;
}> = [
  {
    id: 'fastboot_bat',
    title: 'Cài ROM Fastboot (.bat) trên Bootloader',
    subtitle:
      'Sinh 2 file .bat cho Windows (Cài sạch Format Data & Cập nhật giữ dữ liệu) kèm kiểm tra mã máy, vá vbmeta và flash phân vùng động.',
    requirement: 'Yêu cầu: Đã mở khóa Bootloader · Windows Fastboot',
  },
  {
    id: 'magisk_module',
    title: 'Module Magisk / KernelSU (.zip)',
    subtitle:
      'Flash trực tiếp trong Magisk, KernelSU hoặc APatch để gỡ bloatware systemless và tiêm system.prop không đụng phân vùng gốc.',
    requirement: 'Yêu cầu: Đã root bằng Magisk / KernelSU / APatch',
  },
  {
    id: 'kitchen_script',
    title: 'Bộ Script Kitchen đóng gói ROM (.zip)',
    subtitle:
      'Tự động bung payload.bin / super.img trên Linux hoặc WSL2, xóa vĩnh viễn APK khỏi phân vùng và nén lại thành ROM EROFS flash qua Fastboot.',
    requirement: 'Yêu cầu: Mở khóa Bootloader · Ubuntu / WSL2',
  },
  {
    id: 'adb_nonroot',
    title: 'Script ADB Debloat Không Cần Root (.zip)',
    subtitle:
      'Tạo script .sh (macOS/Linux) và .bat (Windows) tối ưu máy ngay lập tức qua cáp USB ADB mà không cần mở khóa Bootloader.',
    requirement: 'Yêu cầu: Bật Gỡ lỗi USB (USB Debugging)',
  },
];

export const ExportBuildPanel: React.FC<ExportBuildPanelProps> = ({
  romName,
  versionTag,
  maintainer,
  device,
  selectedPackages,
  customPackages,
  selectedTweaks,
  customProps,
  selectedAddons,
  customAddons,
  outputFormat,
  fastbootOptions,
  summary,
  onChangeFormat,
  onChangeFastbootOptions,
  onExportJsonPreset,
}) => {
  const files = useMemo(
    () =>
      generateRomArtifacts({
        romName,
        versionTag,
        maintainer,
        device,
        selectedPackages,
        customPackages,
        selectedTweaks,
        customProps,
        selectedAddons,
        customAddons,
        outputFormat,
        fastbootOptions,
      }),
    [
      romName,
      versionTag,
      maintainer,
      device,
      selectedPackages,
      customPackages,
      selectedTweaks,
      customProps,
      selectedAddons,
      customAddons,
      outputFormat,
      fastbootOptions,
    ]
  );

  const [activeFilePath, setActiveFilePath] = useState<string>(
    files[0]?.path || ''
  );
  const [copied, setCopied] = useState(false);
  const [lastDownloadName, setLastDownloadName] = useState<string | null>(null);
  const [desktopFolderSaved, setDesktopFolderSaved] = useState<string | null>(
    null
  );

  const isDesktopExe = Boolean(
    typeof window !== 'undefined' && window.hyperosDesktop?.isDesktop
  );

  useEffect(() => {
    if (!files.some((f) => f.path === activeFilePath)) {
      setActiveFilePath(files[0]?.path || '');
    }
  }, [files, activeFilePath]);

  const activeFile =
    files.find((f) => f.path === activeFilePath) || files[0] || null;

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadZip = async () => {
    const zipBytes = buildZipArchive(files);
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
    const fileName = `${slug || 'hyperos_custom'}_${device.codename}_${suffix}.zip`;

    if (window.hyperosDesktop?.isDesktop) {
      const res = await window.hyperosDesktop.saveZipToDisk(fileName, zipBytes);
      if (res.ok && res.filePath) {
        setLastDownloadName(res.filePath);
      }
      return;
    }

    const copy = new Uint8Array(zipBytes.length);
    copy.set(zipBytes);
    const blob = new Blob([copy.buffer], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setLastDownloadName(fileName);
  };

  const handleSaveToPcFolder = async () => {
    if (!window.hyperosDesktop?.isDesktop) return;
    const res = await window.hyperosDesktop.saveFilesToFolder(files);
    if (res.ok && res.folderPath) {
      setDesktopFolderSaved(
        `${res.folderPath} (${res.writtenCount ?? files.length} tệp)`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Format Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Biên dịch & Xuất gói tối ưu HyperOS
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Chọn định dạng đóng gói phù hợp với thiết bị và quyền hệ thống của bạn. Tệp tải về là gói ZIP chuẩn có thể dùng ngay.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onExportJsonPreset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <FileJson className="w-4 h-4" aria-hidden="true" />
              <span>Xuất JSON</span>
            </button>
            {isDesktopExe && (
              <button
                type="button"
                onClick={handleSaveToPcFolder}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <FolderOutput className="w-4 h-4" aria-hidden="true" />
                <span>Lưu ra thư mục PC</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Tải xuống gói (.zip)</span>
            </button>
          </div>
        </div>

        {desktopFolderSaved && (
          <div
            role="status"
            className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-xs text-emerald-800"
          >
            <FolderOutput className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Đã ghi trực tiếp bộ cài ra thư mục PC:{' '}
              <strong className="font-mono">{desktopFolderSaved}</strong>
            </span>
          </div>
        )}

        {lastDownloadName && (
          <div
            role="status"
            className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-xs text-emerald-800"
          >
            <PackageCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Đã đóng gói và tải xuống tệp{' '}
              <strong className="font-mono">{lastDownloadName}</strong> ({files.length}{' '}
              tệp cấu hình).
            </span>
          </div>
        )}

        {summary.warnings.length > 0 && (
          <div
            role="alert"
            className="mt-4 p-3.5 bg-red-50 border border-red-200 rounded-lg space-y-1 text-xs text-red-800"
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Cảnh báo an toàn trước khi flash ROM</span>
            </div>
            <ul className="list-disc pl-5 space-y-0.5">
              {summary.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {FORMAT_OPTIONS.map((opt) => {
            const isSelected = outputFormat === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeFormat(opt.id)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                  isSelected
                    ? 'bg-orange-50/70 border-orange-400'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900">
                  {opt.title}
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {opt.subtitle}
                </p>
                <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] font-medium text-slate-500">
                  {opt.requirement}
                </div>
              </button>
            );
          })}
        </div>

        {outputFormat === 'fastboot_bat' && (
          <div className="mt-5 pt-5 border-t border-slate-100 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Tùy chọn trình cài Fastboot Bootloader (.bat)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Cấu hình quy trình flash phân vùng trong 2 tệp <code className="font-mono">windows_fastboot_*.bat</code> được sinh ra.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  Phương thức ghi phân vùng động
                </span>
                <div
                  role="group"
                  aria-label="Phương thức ghi phân vùng động"
                  className="grid grid-cols-2 gap-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onChangeFastbootOptions({
                        ...fastbootOptions,
                        partitionMode: 'fastbootd_subpartitions',
                      })
                    }
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                      fastbootOptions.partitionMode === 'fastbootd_subpartitions'
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>Flash qua fastbootd</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        fastbootOptions.partitionMode === 'fastbootd_subpartitions'
                          ? 'text-slate-300'
                          : 'text-slate-500'
                      }`}
                    >
                      product / system_ext / mi_ext
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeFastbootOptions({
                        ...fastbootOptions,
                        partitionMode: 'super_img',
                      })
                    }
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors cursor-pointer ${
                      fastbootOptions.partitionMode === 'super_img'
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>Flash thẳng super.img</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        fastbootOptions.partitionMode === 'super_img'
                          ? 'text-slate-300'
                          : 'text-slate-500'
                      }`}
                    >
                      Trực tiếp ở Bootloader
                    </div>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fastbootOptions.verifyCodename}
                    onChange={(e) =>
                      onChangeFastbootOptions({
                        ...fastbootOptions,
                        verifyCodename: e.target.checked,
                      })
                    }
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                  />
                  <span>
                    <strong className="font-medium text-slate-900">
                      Kiểm tra mã máy (<code className="font-mono">getvar product == {device.codename}</code>)
                    </strong>
                    <span className="block text-slate-500">
                      Tự động dừng nếu cắm nhầm máy khác để tránh brick.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fastbootOptions.disableAvbVbmeta}
                    onChange={(e) =>
                      onChangeFastbootOptions({
                        ...fastbootOptions,
                        disableAvbVbmeta: e.target.checked,
                      })
                    }
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                  />
                  <span>
                    <strong className="font-medium text-slate-900">
                      Tắt kiểm tra AVB / dm-verity khi flash <code className="font-mono">vbmeta</code>
                    </strong>
                    <span className="block text-slate-500">
                      Thêm cờ <code className="font-mono">--disable-verity --disable-verification</code> chống treo logo.
                    </span>
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={fastbootOptions.flashPatchedBoot}
                      onChange={(e) =>
                        onChangeFastbootOptions({
                          ...fastbootOptions,
                          flashPatchedBoot: e.target.checked,
                        })
                      }
                      className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                    />
                    <span className="font-medium text-slate-900">
                      Flash kèm ảnh Root đã vá
                    </span>
                  </label>

                  {fastbootOptions.flashPatchedBoot && (
                    <select
                      aria-label="Chọn phân vùng ảnh boot"
                      value={fastbootOptions.bootPartitionName}
                      onChange={(e) =>
                        onChangeFastbootOptions({
                          ...fastbootOptions,
                          bootPartitionName: e.target.value as 'init_boot' | 'boot',
                        })
                      }
                      className="px-2.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900"
                    >
                      <option value="init_boot">images\init_boot.img (Android 13-15)</option>
                      <option value="boot">images\boot.img (Android 12 trở xuống)</option>
                    </select>
                  )}
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fastbootOptions.setSlotA}
                    onChange={(e) =>
                      onChangeFastbootOptions({
                        ...fastbootOptions,
                        setSlotA: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                  />
                  <span className="font-medium text-slate-900">
                    Đặt khe khởi động mặc định về Slot A (<code className="font-mono">set_active a</code>)
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Real-time Generated Code Inspector */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              Kiểm tra mã nguồn tệp được sinh tự động ({files.length} tệp)
            </h2>
          </div>

          {activeFile && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer self-start sm:self-auto"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sao chép tệp này</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* File Tabs */}
        <div
          role="tablist"
          aria-label="Danh sách tệp trong gói xuất"
          className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-1.5"
        >
          {files.map((file) => {
            const isActive = activeFile?.path === file.path;
            const shortName = file.path.split('/').pop() || file.path;
            return (
              <button
                key={file.path}
                type="button"
                role="tab"
                title={file.path}
                aria-selected={isActive}
                onClick={() => setActiveFilePath(file.path)}
                className={`px-3 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                }`}
              >
                {shortName}
              </button>
            );
          })}
        </div>

        {activeFile && (
          <div className="p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                <strong className="font-mono text-slate-900 mr-2">
                  {activeFile.path}
                </strong>
                {activeFile.description}
              </span>
              <span className="font-mono text-slate-500 tabular-nums">
                {activeFile.content.split('\n').length} dòng ·{' '}
                {new TextEncoder().encode(activeFile.content).length} bytes
              </span>
            </div>
            <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto max-h-[420px] leading-relaxed">
              {activeFile.content}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
};
