import React, { useState } from 'react';
import { ArrowRight, FileCode2, Smartphone, Upload, Usb } from 'lucide-react';
import { DEVICE_PROFILES } from '../data/hyperosCatalog';
import {
  DeviceProfile,
  ParsedBuildProp,
  ParsedPackageList,
  RomRegion,
} from '../types/rom';
import { parseBuildProp, parsePackageListText } from '../utils/romParser';

interface RomSourcePanelProps {
  selectedDevice: DeviceProfile;
  romName: string;
  versionTag: string;
  maintainer: string;
  onSelectDevice: (device: DeviceProfile) => void;
  onUpdateRomMeta: (fields: {
    romName?: string;
    versionTag?: string;
    maintainer?: string;
  }) => void;
  onImportParsedDevice: (parsed: ParsedBuildProp) => void;
  onImportDetectedPackages: (packages: string[]) => void;
  onNextStep: () => void;
}

export const RomSourcePanel: React.FC<RomSourcePanelProps> = ({
  selectedDevice,
  romName,
  versionTag,
  maintainer,
  onSelectDevice,
  onUpdateRomMeta,
  onImportParsedDevice,
  onImportDetectedPackages,
  onNextStep,
}) => {
  const [buildPropText, setBuildPropText] = useState(
    selectedDevice.sampleBuildProp
  );
  const [parsedProp, setParsedProp] = useState<ParsedBuildProp | null>(() =>
    parseBuildProp(selectedDevice.sampleBuildProp)
  );
  const [packageListText, setPackageListText] = useState('');
  const [parsedPackages, setParsedPackages] = useState<ParsedPackageList | null>(
    null
  );
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [usbStatus, setUsbStatus] = useState<string | null>(null);
  const [usbLoading, setUsbLoading] = useState(false);

  const isDesktopExe = Boolean(
    typeof window !== 'undefined' && window.hyperosDesktop?.isDesktop
  );

  const handleReadUsbAdb = async () => {
    if (!window.hyperosDesktop) return;
    setUsbLoading(true);
    setUsbStatus(null);
    try {
      const res = await window.hyperosDesktop.readConnectedAdbDevice();
      if (!res.ok || !res.buildPropText) {
        setUsbStatus(res.error || 'Không thể kết nối ADB qua USB.');
        return;
      }
      setBuildPropText(res.buildPropText);
      const parsed = parseBuildProp(res.buildPropText);
      setParsedProp(parsed);
      if (parsed.totalLinesParsed > 0) {
        onImportParsedDevice(parsed);
      }
      if (res.packageListText) {
        setPackageListText(res.packageListText);
        const pkgRes = parsePackageListText(res.packageListText);
        setParsedPackages(pkgRes);
        if (pkgRes.matchedBloatPackages.length > 0) {
          onImportDetectedPackages(pkgRes.matchedBloatPackages);
        }
      }
      setUsbStatus(
        `Đã đọc trực tiếp qua USB ADB (${res.deviceLabel || 'Xiaomi Device'}).`
      );
    } finally {
      setUsbLoading(false);
    }
  };

  const handleAnalyzeBuildProp = () => {
    const result = parseBuildProp(buildPropText);
    setParsedProp(result);
    if (result.totalLinesParsed > 0) {
      onImportParsedDevice(result);
      setImportFeedback(
        `Đã phân tích ${result.totalLinesParsed} thuộc tính từ build.prop${
          result.detectedModel ? ` (${result.detectedModel})` : ''
        }.`
      );
    } else {
      setImportFeedback('Không tìm thấy thuộc tính hợp lệ dạng key=value.');
    }
  };

  const handlePropFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setBuildPropText(text);
    const result = parseBuildProp(text);
    setParsedProp(result);
    if (result.totalLinesParsed > 0) {
      onImportParsedDevice(result);
      setImportFeedback(
        `Đã nạp tệp "${file.name}" (${result.totalLinesParsed} dòng cấu hình).`
      );
    }
  };

  const handleAnalyzePackageList = () => {
    const parsed = parsePackageListText(packageListText);
    setParsedPackages(parsed);
    if (parsed.matchedBloatPackages.length > 0) {
      onImportDetectedPackages(parsed.matchedBloatPackages);
    }
  };

  const handlePackageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setPackageListText(text);
    const parsed = parsePackageListText(text);
    setParsedPackages(parsed);
    if (parsed.matchedBloatPackages.length > 0) {
      onImportDetectedPackages(parsed.matchedBloatPackages);
    }
  };

  const handleDevicePick = (device: DeviceProfile) => {
    onSelectDevice(device);
    setBuildPropText(device.sampleBuildProp);
    setParsedProp(parseBuildProp(device.sampleBuildProp));
    setImportFeedback(null);
  };

  return (
    <div className="space-y-6">
      {/* Hero Workspace Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Biến ROM gốc Xiaomi HyperOS thành ROM tùy chỉnh gọn nhẹ
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Chọn máy Xiaomi từ thư viện hoặc nạp trực tiếp tệp{' '}
              <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
                build.prop
              </code>{' '}
              và danh sách gói từ ROM gốc để phân tích bloatware, tinh chỉnh
              hệ thống và xuất bộ cài tự động.
            </p>
          </div>
          <button
            type="button"
            onClick={onNextStep}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Tiếp tục chọn Bloatware</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* ROM Project Metadata Inputs */}
        <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="rom-name-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Tên ROM tùy chỉnh
            </label>
            <input
              id="rom-name-input"
              type="text"
              value={romName}
              onChange={(e) => onUpdateRomMeta({ romName: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
            />
          </div>
          <div>
            <label
              htmlFor="rom-version-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Phiên bản đóng gói
            </label>
            <input
              id="rom-version-input"
              type="text"
              value={versionTag}
              onChange={(e) => onUpdateRomMeta({ versionTag: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
            />
          </div>
          <div>
            <label
              htmlFor="rom-maintainer-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              Tác giả / Maintainer
            </label>
            <input
              id="rom-maintainer-input"
              type="text"
              value={maintainer}
              onChange={(e) => onUpdateRomMeta({ maintainer: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600 focus:border-orange-600"
            />
          </div>
        </div>
      </div>

      {/* Xiaomi Device Presets */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              1. Chọn thiết bị Xiaomi / Redmi / POCO
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tự động nạp thông số phân vùng động, nhân SoC và phiên bản HyperOS tương ứng.
            </p>
          </div>
          {isDesktopExe && (
            <button
              type="button"
              disabled={usbLoading}
              onClick={handleReadUsbAdb}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Usb className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {usbLoading
                  ? 'Đang quét USB ADB...'
                  : 'Đọc từ điện thoại (USB ADB)'}
              </span>
            </button>
          )}
        </div>

        {usbStatus && (
          <p className="mb-4 text-xs text-slate-700 font-medium">{usbStatus}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {DEVICE_PROFILES.map((device) => {
            const isSelected = selectedDevice.id === device.id;
            return (
              <button
                key={device.id}
                type="button"
                onClick={() => handleDevicePick(device)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                  isSelected
                    ? 'bg-orange-50/70 border-orange-400'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {device.model}
                  </span>
                  <Smartphone
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-orange-600' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-1.5 text-xs text-slate-600 font-mono">
                  {device.codename} · {device.region} · Android {device.androidVersion}
                </div>
                <div className="mt-1 text-xs text-slate-500 truncate">
                  {device.soc}
                </div>
                <div className="mt-1 text-[11px] font-mono text-slate-500 truncate">
                  {device.hyperOsVersion}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Real build.prop & pm list packages Analyzer */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                2. Phân tích tệp build.prop từ ROM gốc
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Dán nội dung hoặc tải tệp <code className="font-mono">build.prop</code> để nhận diện máy tự động.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors shrink-0">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tải .prop</span>
              <input
                type="file"
                accept=".prop,.txt"
                onChange={handlePropFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            aria-label="Nội dung build.prop"
            rows={7}
            value={buildPropText}
            onChange={(e) => setBuildPropText(e.target.value)}
            className="w-full font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-600"
            placeholder="ro.product.device=houji&#10;ro.mi.os.version.name=OS1.0.24.0.UNCCNXM"
          />

          <div className="mt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleAnalyzeBuildProp}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Phân tích build.prop</span>
            </button>

            {importFeedback && (
              <span className="text-xs text-emerald-700 font-medium">
                {importFeedback}
              </span>
            )}
          </div>

          {parsedProp && parsedProp.totalLinesParsed > 0 && (
            <dl className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-slate-500">Model / Mã máy</dt>
                <dd className="font-mono font-medium text-slate-900">
                  {parsedProp.detectedModel || '—'} ({parsedProp.detectedCodename || '—'})
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Phiên bản HyperOS</dt>
                <dd className="font-mono font-medium text-slate-900 truncate">
                  {parsedProp.detectedHyperOs || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Android / SDK</dt>
                <dd className="font-mono font-medium text-slate-900">
                  Android {parsedProp.detectedAndroid || '—'} (SDK {parsedProp.detectedSdk || '—'})
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Vùng / Phân vùng động</dt>
                <dd className="font-mono font-medium text-slate-900">
                  {(parsedProp.detectedRegion as RomRegion | null) || 'Global'} ·{' '}
                  {parsedProp.dynamicPartitions ? 'Dynamic (Super)' : 'Legacy'}
                </dd>
              </div>
            </dl>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                3. Quét danh sách gói từ thiết bị (ADB)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Chạy <code className="font-mono">adb shell pm list packages</code> rồi dán kết quả vào đây để tự động đánh dấu bloatware có sẵn trên máy.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors shrink-0">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tải .txt</span>
              <input
                type="file"
                accept=".txt,.log"
                onChange={handlePackageFileUpload}
                className="sr-only"
              />
            </label>
          </div>

          <textarea
            aria-label="Danh sách gói từ adb shell pm list packages"
            rows={7}
            value={packageListText}
            onChange={(e) => setPackageListText(e.target.value)}
            className="w-full font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg p-3 text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-600"
            placeholder="package:com.miui.msa.global&#10;package:com.miui.analytics&#10;package:com.xiaomi.joyose&#10;package:com.miui.daemon"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAnalyzePackageList}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Quét & tự đánh dấu bloatware
              </button>
              <button
                type="button"
                onClick={() =>
                  setPackageListText(
                    'package:com.miui.msa.global\npackage:com.miui.analytics\npackage:com.miui.daemon\npackage:com.xiaomi.joyose\npackage:com.miui.hybrid\npackage:com.mi.globalbrowser\npackage:com.facebook.system'
                  )
                }
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Nạp mẫu thử
              </button>
            </div>
          </div>

          {parsedPackages && (
            <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-700 space-y-1">
              <p className="font-medium text-slate-900 tabular-nums">
                Đã quét {parsedPackages.totalDetected} gói · Khớp{' '}
                {parsedPackages.matchedBloatPackages.length} bloatware HyperOS
              </p>
              {parsedPackages.matchedBloatPackages.length > 0 ? (
                <p className="text-emerald-700">
                  Đã tự động chọn {parsedPackages.matchedBloatPackages.length} gói tương ứng trong tab Gỡ Bloatware.
                </p>
              ) : (
                <p className="text-slate-500">
                  Không phát hiện gói bloatware nào khớp với danh mục hoặc văn bản chưa đúng định dạng package.
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
