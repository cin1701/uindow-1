import { GeneratedFile } from '../types/rom';

export type GithubTriggerMode = 'tag_and_main' | 'tag_only' | 'manual_only';

export interface DesktopExeInput {
  appName: string;
  versionTag: string;
  appUrl: string;
  githubTriggerMode?: GithubTriggerMode;
  githubPrerelease?: boolean;
  includePortableWebZip?: boolean;
}

export function normalizeSemverVersion(rawVersion: string): string {
  const cleaned = rawVersion.trim().replace(/^v/i, '');
  if (/^\d+\.\d+\.\d+(-[a-zA-Z0-9.-]+)?$/.test(cleaned)) {
    return cleaned;
  }
  const majorMinor = cleaned.match(/^(\d+)\.(\d+)$/);
  if (majorMinor) {
    return `${majorMinor[1]}.${majorMinor[2]}.0`;
  }
  return '1.0.0';
}

export function generateDesktopExeArtifacts(
  input: DesktopExeInput
): GeneratedFile[] {
  const safeName = input.appName.trim() || 'HyperOS ROM Studio';
  const safeUrl =
    input.appUrl.trim() || 'https://hyperos-rom-studio.local';
  const semver = normalizeSemverVersion(input.versionTag);
  const gitTag = `v${semver}`;
  const triggerMode: GithubTriggerMode =
    input.githubTriggerMode ?? 'tag_and_main';
  const prerelease = input.githubPrerelease ?? false;
  const includePortableWebZip = input.includePortableWebZip ?? true;

  const csharpLauncher = `using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;

namespace HyperOSStudioLauncher
{
    internal static class Program
    {
        private static readonly string FallbackUrl = "${safeUrl.replace(/"/g, '\\"')}";

        [STAThread]
        private static void Main()
        {
            try
            {
                string exeDir = AppDomain.CurrentDomain.BaseDirectory;
                string distDir = Path.Combine(exeDir, "dist");
                string targetUrl = FallbackUrl;

                if (Directory.Exists(distDir) && File.Exists(Path.Combine(distDir, "index.html")))
                {
                    int port = StartStaticServer(distDir);
                    targetUrl = "http://127.0.0.1:" + port + "/";
                }

                string profileDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "HyperOSStudio",
                    "WebAppProfile"
                );
                Directory.CreateDirectory(profileDir);

                string browserPath = FindChromiumAppBrowser();
                if (!string.IsNullOrEmpty(browserPath))
                {
                    ProcessStartInfo psi = new ProcessStartInfo
                    {
                        FileName = browserPath,
                        Arguments = "--app=\\"" + targetUrl + "\\" --user-data-dir=\\"" + profileDir + "\\" --window-size=1360,860",
                        UseShellExecute = true
                    };
                    Process proc = Process.Start(psi);
                    if (Directory.Exists(distDir) && proc != null)
                    {
                        proc.WaitForExit();
                    }
                }
                else
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = targetUrl,
                        UseShellExecute = true
                    });
                }
            }
            catch (Exception ex)
            {
                MessageBox.Show(
                    "Khong the khoi chay ${safeName.replace(/"/g, '\\"')}: " + ex.Message,
                    "${safeName.replace(/"/g, '\\"')}",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error
                );
            }
        }

        private static string FindChromiumAppBrowser()
        {
            string[] candidates = new[]
            {
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Microsoft", "Edge", "Application", "msedge.exe"),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Microsoft", "Edge", "Application", "msedge.exe"),
                pathCombineChrome(),
                Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Google", "Chrome", "Application", "chrome.exe")
            };
            foreach (string c in candidates)
            {
                if (!string.IsNullOrEmpty(c) && File.Exists(c)) return c;
            }
            return null;
        }

        private static string pathCombineChrome()
        {
            return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "Google", "Chrome", "Application", "chrome.exe");
        }

        private static int StartStaticServer(string rootDir)
        {
            TcpListener probe = new TcpListener(IPAddress.Loopback, 0);
            probe.Start();
            int port = ((IPEndPoint)probe.LocalEndpoint).Port;
            probe.Stop();

            HttpListener listener = new HttpListener();
            listener.Prefixes.Add("http://127.0.0.1:" + port + "/");
            listener.Start();

            Thread serverThread = new Thread(() =>
            {
                while (listener.IsListening)
                {
                    try
                    {
                        HttpListenerContext ctx = listener.GetContext();
                        string reqPath = ctx.Request.Url.AbsolutePath.TrimStart('/');
                        if (string.IsNullOrEmpty(reqPath)) reqPath = "index.html";
                        string fullPath = Path.GetFullPath(Path.Combine(rootDir, reqPath.Replace('/', Path.DirectorySeparatorChar)));
                        if (!fullPath.StartsWith(Path.GetFullPath(rootDir), StringComparison.OrdinalIgnoreCase) || !File.Exists(fullPath))
                        {
                            fullPath = Path.Combine(rootDir, "index.html");
                        }

                        byte[] data = File.ReadAllBytes(fullPath);
                        ctx.Response.ContentType = GetMimeType(fullPath);
                        ctx.Response.ContentLength64 = data.Length;
                        ctx.Response.OutputStream.Write(data, 0, data.Length);
                        ctx.Response.OutputStream.Close();
                    }
                    catch
                    {
                        // Ignore closed socket on shutdown
                    }
                }
            });
            serverThread.IsBackground = true;
            serverThread.Start();
            return port;
        }

        private static string GetMimeType(string filePath)
        {
            string ext = Path.GetExtension(filePath).ToLowerInvariant();
            if (ext == ".html") return "text/html; charset=utf-8";
            if (ext == ".js" || ext == ".mjs") return "application/javascript; charset=utf-8";
            if (ext == ".css") return "text/css; charset=utf-8";
            if (ext == ".json") return "application/json; charset=utf-8";
            if (ext == ".svg") return "image/svg+xml";
            if (ext == ".png") return "image/png";
            return "application/octet-stream";
        }
    }
}
`;

  const pushTriggerLines =
    triggerMode === 'manual_only'
      ? []
      : triggerMode === 'tag_only'
        ? ['  push:', '    tags:', "      - 'v*'"]
        : ['  push:', '    branches:', '      - main', '    tags:', "      - 'v*'"];

  const githubWorkflowYml = [
    `name: Auto Build & Release Windows EXE (${safeName})`,
    '',
    'on:',
    '  workflow_dispatch:',
    '    inputs:',
    '      release_version:',
    `        description: 'Số phiên bản phát hành (ví dụ: ${semver})'`,
    '        required: false',
    `        default: '${semver}'`,
    '      prerelease:',
    "        description: 'Đánh dấu là bản thử nghiệm (Pre-release)'",
    '        type: boolean',
    `        default: ${prerelease ? 'true' : 'false'}`,
    ...pushTriggerLines,
    '',
    'permissions:',
    '  contents: write',
    '',
    'jobs:',
    '  build-and-release:',
    '    runs-on: windows-latest',
    '    steps:',
    '      - name: Checkout repository',
    '        uses: actions/checkout@v4',
    '        with:',
    '          fetch-depth: 0',
    '',
    '      - name: Setup Node.js',
    '        uses: actions/setup-node@v4',
    '        with:',
    '          node-version: 22',
    '',
    '      - name: Resolve version & release tag',
    '        id: meta',
    '        shell: pwsh',
    '        run: |',
    '          $pkg = Get-Content -Raw -Path package.json | ConvertFrom-Json',
    '          $pkgVer = $pkg.version',
    '          $inputVer = "${{ github.event.inputs.release_version }}".Trim().TrimStart(\'v\')',
    '          $refName = "${{ github.ref_name }}"',
    '',
    '          if ("${{ github.ref }}" -like "refs/tags/v*") {',
    '            $ver = $refName.TrimStart(\'v\')',
    '            $tag = $refName',
    '          } elseif ($inputVer -ne "") {',
    '            $ver = $inputVer',
    '            $tag = "v$ver"',
    '          } else {',
    '            $ver = $pkgVer',
    '            $tag = "v$pkgVer-build.${{ github.run_number }}"',
    '          }',
    '',
    '          npm version $ver --no-git-tag-version --allow-same-version',
    '          "version=$ver" | Out-File -FilePath $env:GITHUB_OUTPUT -Append',
    '          "tag=$tag" | Out-File -FilePath $env:GITHUB_OUTPUT -Append',
    '',
    '      - name: Install dependencies & Electron Builder',
    '        run: |',
    '          npm install --no-audit --no-fund',
    '          npm install -D electron electron-builder --no-audit --no-fund',
    '',
    '      - name: Run TypeScript lint & unit tests',
    '        run: |',
    '          npm run lint',
    '          npx --yes tsx --test src/utils/romEngine.test.ts',
    '',
    '      - name: Build web assets and Windows EXE (Setup + Portable)',
    '        env:',
    '          CSC_IDENTITY_AUTO_DISCOVERY: false',
    '        run: npm run build:exe',
    ...(includePortableWebZip
      ? [
          '',
          '      - name: Package Web Dist Portable ZIP',
          '        shell: pwsh',
          '        run: |',
          '          Compress-Archive -Path dist/* -DestinationPath "release/HyperOS-ROM-Studio-$($env:VERSION)-web-dist.zip" -Force',
          '        env:',
          '          VERSION: ${{ steps.meta.outputs.version }}',
        ]
      : []),
    '',
    '      - name: Upload workflow artifacts',
    '        uses: actions/upload-artifact@v4',
    '        with:',
    '          name: HyperOS-ROM-Studio-${{ steps.meta.outputs.tag }}-win-x64',
    '          path: |',
    '            release/*.exe',
    '            release/*.exe.blockmap',
    '            release/*.yml',
    ...(includePortableWebZip ? ['            release/*-web-dist.zip'] : []),
    '',
    '      - name: Publish GitHub Release',
    '        uses: softprops/action-gh-release@v2',
    '        with:',
    '          tag_name: ${{ steps.meta.outputs.tag }}',
    `          name: ${safeName} \${{ steps.meta.outputs.tag }}`,
    '          draft: false',
    `          prerelease: \${{ github.event.inputs.prerelease || ${prerelease ? 'true' : 'false'} }}`,
    '          generate_release_notes: true',
    '          files: |',
    '            release/*.exe',
    '            release/*.exe.blockmap',
    '            release/*.yml',
    ...(includePortableWebZip ? ['            release/*-web-dist.zip'] : []),
    '        env:',
    '          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}',
    '',
  ].join('\n');

  const githubReleaseBat = [
    '@echo off',
    'chcp 65001 >nul',
    'setlocal',
    `title Phat hanh phien ban ${gitTag} len GitHub Actions`,
    '',
    'echo ================================================================',
    `echo   ${safeName} - GitHub Auto-Build ^& Release (${gitTag})`,
    'echo ================================================================',
    'echo.',
    '',
    `set "REL_TAG=${gitTag}"`,
    `set /p "INPUT_TAG=Nhap tag phien ban (Enter de dung ${gitTag}): "`,
    'if not "%INPUT_TAG%"=="" set "REL_TAG=%INPUT_TAG%"',
    '',
    'set "SEMVER=%REL_TAG:v=%"',
    'echo [1/4] Cap nhat version trong package.json thanh %SEMVER%...',
    'call npm version %SEMVER% --no-git-tag-version --allow-same-version',
    '',
    'echo [2/4] Luu thay doi va gan tag %REL_TAG%...',
    'git add package.json package-lock.json .github/workflows/build-windows-exe.yml 2>nul',
    'git commit -m "chore(release): %REL_TAG%" 2>nul || echo (Khong co thay doi moi can commit)',
    'git tag -f "%REL_TAG%"',
    'if errorlevel 1 goto :err',
    '',
    'echo [3/4] Day code va tag len GitHub de kich hoat build .EXE...',
    'git push origin HEAD',
    'git push -f origin "%REL_TAG%"',
    'if errorlevel 1 goto :err',
    '',
    'echo [4/4] Hoan tat! Hay mo tab Actions va Releases tren GitHub de tai file .exe.',
    'pause',
    'exit /b 0',
    '',
    ':err',
    'echo [THAT BAI] Kiem tra lai git remote origin hoac quyen push len GitHub.',
    'pause',
    'exit /b 1',
    '',
  ].join('\r\n');

  const compileExeBat = [
    '@echo off',
    'chcp 65001 >nul',
    'setlocal',
    `title Tao file HyperOS_ROM_Studio.exe tren Windows PC`,
    '',
    'echo ================================================================',
    `echo   ${safeName} (${gitTag}) - Windows .EXE Builder`,
    'echo ================================================================',
    'echo.',
    '',
    'set "CSC=%WINDIR%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe"',
    'if not exist "%CSC%" set "CSC=%WINDIR%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe"',
    '',
    'if not exist "%CSC%" (',
    '  echo [LOI] Khong tim thay trinh bien dich .NET csc.exe tren Windows nay.',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    'echo [1/2] Dang bien dich ma nguon C# thanh file HyperOS_ROM_Studio.exe...',
    '"%CSC%" /nologo /target:winexe /optimize /out:"%~dp0HyperOS_ROM_Studio.exe" /reference:System.Windows.Forms.dll "%~dp0HyperOSStudioLauncher.cs"',
    'if errorlevel 1 (',
    '  echo [LOI] Bien dich file .exe that bai!',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    'echo [2/2] Thanh cong! Da tao file HyperOS_ROM_Studio.exe tai:',
    'echo       %~dp0HyperOS_ROM_Studio.exe',
    'echo.',
    'echo Dang mo ung dung HyperOS ROM Studio...',
    'start "" "%~dp0HyperOS_ROM_Studio.exe"',
    'exit /b 0',
    '',
  ].join('\r\n');

  const electronBuildBat = [
    '@echo off',
    'chcp 65001 >nul',
    'setlocal',
    `title Dong goi Electron Offline Installer (.exe) - ${safeName}`,
    '',
    'echo ================================================================',
    `echo   ${safeName} - Electron Windows EXE Builder (NSIS + Portable)`,
    'echo ================================================================',
    'echo.',
    '',
    'where node >nul 2>&1',
    'if errorlevel 1 (',
    '  echo [LOI] Can cai dat Node.js LTS (https://nodejs.org) de dong goi ban Electron offline.',
    '  echo Goi y: Neu khong muon cai Node.js, hay chay file Tao_HyperOS_Studio_EXE.bat!',
    '  pause',
    '  exit /b 1',
    ')',
    '',
    'echo [1/4] Cai dat thu vien du an...',
    'call npm install',
    'if errorlevel 1 goto :err',
    '',
    'echo [2/4] Cai dat Electron va Electron-Builder cho Windows...',
    'call npm install -D electron electron-builder',
    'if errorlevel 1 goto :err',
    '',
    'echo [3/4] Bien dich giao dien web va dong goi file .exe (x64)...',
    'call npm run build:exe',
    'if errorlevel 1 goto :err',
    '',
    'echo [4/4] Hoan tat! Cac file .exe da duoc tao trong thu muc release\\',
    'if exist "%~dp0release" explorer "%~dp0release"',
    'pause',
    'exit /b 0',
    '',
    ':err',
    'echo.',
    'echo [THAT BAI] Co loi khi dong goi Electron EXE. Kiem tra ket noi mang va Node.js.',
    'pause',
    'exit /b 1',
    '',
  ].join('\r\n');

  const guideTxt = [
    `${safeName} (${gitTag}) — HƯỚNG DẪN TỰ BUILD APP TRÊN GITHUB & TẠO PHIÊN BẢN RELEASE`,
    '===================================================================================',
    '',
    'PHƯƠNG ÁN A: TỰ ĐỘNG BUILD .EXE & TẠO GITHUB RELEASE (KHÔNG CẦN CÀI ELECTRON TRÊN MÁY)',
    '-----------------------------------------------------------------------------------',
    '1. Đưa mã nguồn lên GitHub (bao gồm tệp .github/workflows/build-windows-exe.yml).',
    '2. Trên GitHub Repository -> Settings -> Actions -> General -> Workflow permissions:',
    '   Chọn "Read and write permissions" để GitHub Actions tạo được mục Releases.',
    `3. Đẩy tag phiên bản (hoặc chạy tệp Phat_Hanh_Phien_Ban_GitHub.bat với tag ${gitTag}):`,
    `     git tag ${gitTag}`,
    `     git push origin ${gitTag}`,
    '   Hoặc vào tab Actions -> "Auto Build & Release Windows EXE" -> bấm "Run workflow".',
    '4. Sau ~2 phút, mục Releases trên GitHub sẽ tự động có phiên bản mới kèm:',
    `   - HyperOS-ROM-Studio-${semver}-win-x64-Setup.exe (Bộ cài đặt Windows)`,
    `   - HyperOS-ROM-Studio-${semver}-win-x64-Portable.exe (Bản chạy liền)`,
    ...(includePortableWebZip
      ? [`   - HyperOS-ROM-Studio-${semver}-web-dist.zip`]
      : []),
    '',
    'PHƯƠNG ÁN B: TẠO FILE HYPEROS_ROM_STUDIO.EXE TRONG 2 GIÂY TRÊN WINDOWS PC',
    '-----------------------------------------------------------------------------------',
    '1. Giải nén gói ZIP này vào C:\\HyperOS_Studio.',
    '2. Chạy tệp Tao_HyperOS_Studio_EXE.bat (dùng .NET csc.exe có sẵn trên Windows 10/11).',
    '3. Nếu đặt thêm thư mục dist\\ cạnh HyperOS_ROM_Studio.exe, app sẽ chạy offline hoàn toàn.',
    '',
  ].join('\n');

  return [
    {
      path: '.github/workflows/build-windows-exe.yml',
      description:
        'Workflow GitHub Actions tự kiểm thử, build Setup/Portable .exe trên windows-latest và tạo GitHub Release tự động',
      content: githubWorkflowYml,
    },
    {
      path: 'Phat_Hanh_Phien_Ban_GitHub.bat',
      description: `Script Windows tự cập nhật version ${semver}, gắn tag ${gitTag} và push lên GitHub để tạo Release`,
      content: githubReleaseBat,
    },
    {
      path: 'Tao_HyperOS_Studio_EXE.bat',
      description:
        'Chạy trên Windows 10/11 để tự biên dịch ra HyperOS_ROM_Studio.exe trong 2 giây (không cần cài Node.js)',
      content: compileExeBat,
    },
    {
      path: 'HyperOSStudioLauncher.cs',
      description:
        'Mã nguồn C# (.NET Framework) khởi chạy cửa sổ Desktop độc lập và phục vụ dist/ offline nếu có',
      content: csharpLauncher,
    },
    {
      path: 'build_electron_exe.bat',
      description:
        'Script đóng gói bản Electron hoàn chỉnh (Setup .exe & Portable .exe) trên máy Windows có Node.js',
      content: electronBuildBat,
    },
    {
      path: 'HUONG_DAN_TAO_EXE_PC.txt',
      description:
        'Hướng dẫn cấu hình GitHub Actions Auto-Release và tạo file .exe trên Windows PC',
      content: guideTxt,
    },
  ];
}
