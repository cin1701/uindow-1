import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  GitBranch,
  Monitor,
  PackageCheck,
  Terminal,
} from 'lucide-react';
import {
  generateDesktopExeArtifacts,
  GithubTriggerMode,
  normalizeSemverVersion,
} from '../utils/desktopExeBuilder';
import { buildZipArchive } from '../utils/zipBuilder';

interface DesktopExePanelProps {
  romName: string;
  versionTag: string;
}

export const DesktopExePanel: React.FC<DesktopExePanelProps> = ({
  romName,
  versionTag,
}) => {
  const [appUrl, setAppUrl] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  );
  const [releaseVersion, setReleaseVersion] = useState<string>(
    () => `v${normalizeSemverVersion(versionTag)}`
  );
  const [githubTriggerMode, setGithubTriggerMode] =
    useState<GithubTriggerMode>('tag_and_main');
  const [githubPrerelease, setGithubPrerelease] = useState(false);
  const [includePortableWebZip, setIncludePortableWebZip] = useState(true);

  const [activeFilePath, setActiveFilePath] = useState<string>(
    '.github/workflows/build-windows-exe.yml'
  );
  const [copied, setCopied] = useState(false);
  const [downloadedName, setDownloadedName] = useState<string | null>(null);

  const isRunningInExe = Boolean(
    typeof window !== 'undefined' && window.hyperosDesktop?.isDesktop
  );

  const files = useMemo(
    () =>
      generateDesktopExeArtifacts({
        appName: 'HyperOS ROM Studio',
        versionTag: releaseVersion,
        appUrl,
        githubTriggerMode,
        githubPrerelease,
        includePortableWebZip,
      }),
    [
      releaseVersion,
      appUrl,
      githubTriggerMode,
      githubPrerelease,
      includePortableWebZip,
    ]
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

  const handleDownloadDesktopKit = async () => {
    const zipBytes = buildZipArchive(files);
    const cleanTag = `v${normalizeSemverVersion(releaseVersion)}`;
    const fileName = `HyperOS_ROM_Studio_${cleanTag}_GitHub_PC_EXE.zip`;

    if (window.hyperosDesktop?.isDesktop) {
      const res = await window.hyperosDesktop.saveZipToDisk(fileName, zipBytes);
      if (res.ok && res.filePath) {
        setDownloadedName(res.filePath);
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
    setDownloadedName(fileName);
  };

  const normalizedSemver = normalizeSemverVersion(releaseVersion);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <Monitor className="w-5 h-5 text-orange-600 shrink-0" aria-hidden="true" />
              <h1 className="text-xl font-bold text-slate-900">
                Tự Build App trên GitHub &amp; Tạo Phiên Bản PC (.exe)
              </h1>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Cấu hình GitHub Actions để tự động kiểm thử, biên dịch bộ cài Windows (<code className="font-mono">Setup.exe</code> &amp; <code className="font-mono">Portable.exe</code>) và đăng lên mục <strong>GitHub Releases</strong> mỗi khi đẩy phiên bản mới, hoặc tạo nhanh file <code className="font-mono">.exe</code> trực tiếp trên Windows.
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownloadDesktopKit}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Tải bộ GitHub &amp; App PC (.zip)</span>
          </button>
        </div>

        {isRunningInExe && (
          <div
            role="status"
            className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800"
          >
            Ứng dụng đang chạy trong môi trường Desktop Windows (.exe). Kết nối USB ADB và xuất thẳng ra thư mục PC đã được kích hoạt tại tab Nguồn ROM và Xuất gói ROM.
          </div>
        )}

        {downloadedName && (
          <div
            role="status"
            className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2 text-xs text-emerald-800"
          >
            <PackageCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              Đã tải xuống gói cấu hình GitHub Release &amp; PC EXE:{' '}
              <strong className="font-mono">{downloadedName}</strong>.
            </span>
          </div>
        )}

        {/* GitHub Auto-Build & Release Configuration */}
        <div className="mt-5 p-4 rounded-xl border border-orange-200 bg-orange-50/35 space-y-4">
          <div className="flex items-start gap-2.5">
            <GitBranch className="w-4 h-4 text-orange-600 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Cấu hình GitHub Actions Auto-Build &amp; Tạo Release
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Tệp <code className="font-mono">.github/workflows/build-windows-exe.yml</code> đã được cài đặt sẵn trong mã nguồn dự án (kèm quyền <code className="font-mono">contents: write</code>).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="github-release-version"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Tag phiên bản phát hành (Release Tag)
                </label>
                <input
                  id="github-release-version"
                  type="text"
                  value={releaseVersion}
                  onChange={(e) => setReleaseVersion(e.target.value)}
                  placeholder="v1.0.0"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
                />
                <p className="text-[11px] text-slate-500 mt-1 font-mono">
                  Tên file xuất trên GitHub Release: HyperOS-ROM-Studio-{normalizedSemver}-win-x64-Setup.exe &amp; Portable.exe
                </p>
              </div>

              <div>
                <label
                  htmlFor="github-trigger-mode"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Chế độ kích hoạt build tự động
                </label>
                <select
                  id="github-trigger-mode"
                  value={githubTriggerMode}
                  onChange={(e) =>
                    setGithubTriggerMode(e.target.value as GithubTriggerMode)
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
                >
                  <option value="tag_and_main">
                    Tự tạo Release khi push lên main hoặc đẩy tag v*
                  </option>
                  <option value="tag_only">
                    Chỉ tạo Release khi đẩy tag phiên bản (v*)
                  </option>
                  <option value="manual_only">
                    Chỉ chạy thủ công (Run workflow trên GitHub Actions)
                  </option>
                </select>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-2 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePortableWebZip}
                    onChange={(e) => setIncludePortableWebZip(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                  />
                  <span>
                    <strong className="font-medium text-slate-900">
                      Đính kèm thêm gói Web Dist (.zip) lên GitHub Release
                    </strong>
                    <span className="block text-slate-500">
                      Cho phép người dùng giải nén <code className="font-mono">dist\</code> cạnh file <code className="font-mono">.exe</code> nhẹ để chạy offline.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={githubPrerelease}
                    onChange={(e) => setGithubPrerelease(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-slate-300 text-orange-600 focus:ring-orange-600"
                  />
                  <span>
                    <strong className="font-medium text-slate-900">
                      Đánh dấu là bản thử nghiệm (Pre-release) mặc định
                    </strong>
                    <span className="block text-slate-500">
                      Phù hợp khi test thử bản beta trước khi phát hành chính thức.
                    </span>
                  </span>
                </label>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-1 text-[11px] text-slate-600">
                <div className="font-semibold text-slate-900">
                  Lệnh đẩy phiên bản nhanh từ máy tính:
                </div>
                <pre className="font-mono text-slate-800 overflow-x-auto">
{`git tag v${normalizedSemver}
git push origin main --tags`}
                </pre>
              </div>
            </div>
          </div>
        </div>

        {/* Two desktop build explanations */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              Quy trình GitHub Actions (Tự động hoàn toàn)
            </div>
            <ul className="text-xs text-slate-700 list-disc pl-4 space-y-1">
              <li>Chạy trên máy chủ <code className="font-mono">windows-latest</code> của GitHub.</li>
              <li>Tự kiểm tra <code className="font-mono">npm run lint</code> và bộ test đơn vị trước khi đóng gói.</li>
              <li>Tạo GitHub Release kèm ghi chú thay đổi tự động và đính kèm cả bản Setup lẫn Portable <code className="font-mono">.exe</code>.</li>
            </ul>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
            <div className="text-sm font-semibold text-slate-900">
              Hoặc tạo nhanh HyperOS_ROM_Studio.exe tại máy (2 giây)
            </div>
            <ul className="text-xs text-slate-700 list-disc pl-4 space-y-1">
              <li>Chạy <code className="font-mono">Tao_HyperOS_Studio_EXE.bat</code> trên Windows 10/11 (không cần Node.js).</li>
              <li>Mở cửa sổ ứng dụng độc lập, giữ nguyên hồ sơ ROM hiện tại ({romName}).</li>
              <li>Tự chạy máy chủ nội bộ offline nếu đặt thư mục <code className="font-mono">dist\</code> bên cạnh file <code className="font-mono">.exe</code>.</li>
            </ul>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100">
          <label
            htmlFor="desktop-app-url"
            className="block text-xs font-medium text-slate-700 mb-1.5"
          >
            URL nhúng vào launcher HyperOS_ROM_Studio.exe (tự dùng dist\ offline nếu có)
          </label>
          <input
            id="desktop-app-url"
            type="url"
            value={appUrl}
            onChange={(e) => setAppUrl(e.target.value)}
            className="w-full max-w-xl px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-600"
          />
        </div>
      </section>

      {/* Code Inspector for Desktop EXE & GitHub Release Files */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              Kiểm tra mã nguồn GitHub Actions &amp; App PC ({files.length} tệp)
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

        <div
          role="tablist"
          aria-label="Danh sách tệp GitHub Release và App PC"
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
