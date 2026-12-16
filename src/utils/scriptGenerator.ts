import {
  CATEGORY_LABELS,
  HYPEROS_ADDONS,
  HYPEROS_PACKAGES,
  HYPEROS_TWEAKS,
} from '../data/hyperosCatalog';
import {
  CustomAddonEntry,
  CustomPackageEntry,
  CustomPropEntry,
  DeviceProfile,
  FastbootOptions,
  GeneratedFile,
  OutputFormat,
  RomAddonModule,
} from '../types/rom';

export const DEFAULT_FASTBOOT_OPTIONS: FastbootOptions = {
  partitionMode: 'fastbootd_subpartitions',
  disableAvbVbmeta: true,
  flashPatchedBoot: false,
  bootPartitionName: 'init_boot',
  verifyCodename: true,
  setSlotA: true,
};

export interface ScriptGenerationInput {
  romName: string;
  maintainer: string;
  versionTag: string;
  device: DeviceProfile;
  selectedPackages: string[];
  customPackages: CustomPackageEntry[];
  selectedTweaks: string[];
  customProps: CustomPropEntry[];
  selectedAddons?: string[];
  customAddons?: CustomAddonEntry[];
  outputFormat: OutputFormat;
  fastbootOptions?: FastbootOptions;
}

function sanitizeId(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'hyperos_custom_optimizer'
  );
}

export function collectMergedProps(input: ScriptGenerationInput): Array<{
  section: string;
  entries: Array<[string, string]>;
}> {
  const tweakMap = new Map(HYPEROS_TWEAKS.map((t) => [t.id, t]));
  const addonMap = new Map(HYPEROS_ADDONS.map((a) => [a.id, a]));
  const sections: Array<{ section: string; entries: Array<[string, string]> }> = [];

  for (const tweakId of input.selectedTweaks) {
    const tweak = tweakMap.get(tweakId);
    if (!tweak) continue;
    const entries = Object.entries(tweak.props);
    if (entries.length > 0) {
      sections.push({
        section: tweak.name,
        entries,
      });
    }
  }

  for (const addonId of input.selectedAddons ?? []) {
    const addon = addonMap.get(addonId);
    if (!addon || !addon.props) continue;
    const entries = Object.entries(addon.props);
    if (entries.length > 0) {
      sections.push({
        section: `Gói mở rộng: ${addon.name}`,
        entries,
      });
    }
  }

  const validCustom = input.customProps.filter(
    (p) => p.key.trim().length > 0 && p.value.trim().length > 0
  );
  if (validCustom.length > 0) {
    sections.push({
      section: 'Thuộc tính build.prop tùy chỉnh',
      entries: validCustom.map((p) => [p.key.trim(), p.value.trim()]),
    });
  }

  return sections;
}

function buildAddonsManifestContent(
  input: ScriptGenerationInput,
  selectedAddonObjects: RomAddonModule[],
  customAddons: CustomAddonEntry[]
): string {
  const lines: string[] = [
    `# ${input.romName} (${input.versionTag}) — Danh sách gói mở rộng tích hợp`,
    `# Thiết bị mục tiêu: ${input.device.model} (${input.device.codename})`,
    `# Tổng số gói mở rộng: ${selectedAddonObjects.length + customAddons.length}`,
    '',
  ];

  for (const addon of selectedAddonObjects) {
    const catLabel = CATEGORY_LABELS[addon.category] || addon.category;
    const modeLabel = addon.requiresRootOrKitchen ? 'Cần Root/Kitchen' : 'Hỗ trợ cả ADB';
    lines.push(`[${catLabel}] ${addon.name} (${addon.packageName})`);
    lines.push(`  - Đích phân vùng : ${addon.targetPath}`);
    lines.push(`  - Dung lượng     : +${addon.sizeMb} MB | Chế độ: ${modeLabel}`);
    if (addon.targetPath.endsWith('.apk') || !addon.targetPath.endsWith('build.prop')) {
      lines.push(`  - Đường dẫn tệp  : system${addon.targetPath}/`);
    }
    if (addon.permissions && addon.permissions.length > 0) {
      lines.push(`  - Quyền cần cấp  : ${addon.permissions.length} lệnh pm grant`);
    }
    lines.push('');
  }

  for (const custom of customAddons) {
    lines.push(`[App Mod tùy chỉnh] ${custom.name} (${custom.packageName})`);
    lines.push(`  - Đích phân vùng : ${custom.targetPath}`);
    lines.push(`  - Dung lượng     : +${custom.sizeMb} MB`);
    lines.push(`  - Đường dẫn tệp  : system${custom.targetPath}/`);
    lines.push('');
  }

  return lines.join('\n');
}

export function generateRomArtifacts(input: ScriptGenerationInput): GeneratedFile[] {
  const pkgMap = new Map(HYPEROS_PACKAGES.map((p) => [p.packageName, p]));
  const tweakMap = new Map(HYPEROS_TWEAKS.map((t) => [t.id, t]));
  const addonMap = new Map(HYPEROS_ADDONS.map((a) => [a.id, a]));

  const replacePaths: string[] = [];
  const selectedPkgObjects: Array<{ packageName: string; apkPath: string; displayName: string }> = [];

  for (const pkgName of input.selectedPackages) {
    const found = pkgMap.get(pkgName);
    if (found) {
      replacePaths.push(found.apkPath);
      selectedPkgObjects.push({
        packageName: found.packageName,
        apkPath: found.apkPath,
        displayName: found.displayName,
      });
    }
  }
  for (const custom of input.customPackages) {
    replacePaths.push(custom.apkPath);
    selectedPkgObjects.push({
      packageName: custom.packageName,
      apkPath: custom.apkPath,
      displayName: custom.packageName,
    });
  }

  const selectedAddonObjects: RomAddonModule[] = [];
  const seenAddonIds = new Set<string>();
  for (const addonId of input.selectedAddons ?? []) {
    if (seenAddonIds.has(addonId)) continue;
    const found = addonMap.get(addonId);
    if (found) {
      seenAddonIds.add(addonId);
      selectedAddonObjects.push(found);
    }
  }
  const customAddons = input.customAddons ?? [];
  const totalAddonCount = selectedAddonObjects.length + customAddons.length;

  const addonAdbCommands: string[] = [];
  const addonPermissions: string[] = [];
  const addonBinaryTargets: Array<{ name: string; packageName: string; targetPath: string }> = [];

  for (const addon of selectedAddonObjects) {
    if (addon.adbCommands) addonAdbCommands.push(...addon.adbCommands);
    if (addon.permissions) addonPermissions.push(...addon.permissions);
    if (!addon.targetPath.endsWith('build.prop')) {
      addonBinaryTargets.push({
        name: addon.name,
        packageName: addon.packageName,
        targetPath: addon.targetPath,
      });
    }
  }
  for (const custom of customAddons) {
    addonBinaryTargets.push({
      name: custom.name,
      packageName: custom.packageName,
      targetPath: custom.targetPath,
    });
  }

  const propSections = collectMergedProps(input);
  const systemPropLines: string[] = [
    `# ${input.romName} (${input.versionTag}) — system.prop`,
    `# Thiết bị mục tiêu: ${input.device.model} (${input.device.codename}) - ${input.device.hyperOsVersion}`,
    `# Người đóng gói: ${input.maintainer}`,
    '',
  ];
  for (const sec of propSections) {
    systemPropLines.push(`# ${sec.section}`);
    for (const [k, v] of sec.entries) {
      systemPropLines.push(`${k}=${v}`);
    }
    systemPropLines.push('');
  }
  const systemPropContent = systemPropLines.join('\n');

  const runtimeShellCmds: string[] = [];
  const runtimeSettingsCmds: string[] = [];
  for (const tweakId of input.selectedTweaks) {
    const tweak = tweakMap.get(tweakId);
    if (!tweak) continue;
    if (tweak.shellCommands) runtimeShellCmds.push(...tweak.shellCommands);
    if (tweak.settingsCommands) runtimeSettingsCmds.push(...tweak.settingsCommands);
  }

  if (input.outputFormat === 'magisk_module') {
    const moduleId = sanitizeId(input.romName);
    const addonSuffix =
      totalAddonCount > 0 ? ` & tích hợp ${totalAddonCount} gói mở rộng` : '';
    const moduleProp = [
      `id=${moduleId}`,
      `name=${input.romName}`,
      `version=${input.versionTag}`,
      `versionCode=100`,
      `author=${input.maintainer}`,
      `description=Tối ưu hóa HyperOS (${input.device.codename}): gỡ ${selectedPkgObjects.length} bloatware systemless, áp dụng ${input.selectedTweaks.length} nhóm tinh chỉnh${addonSuffix}.`,
      '',
    ].join('\n');

    const customizeSh = [
      '#!/system/bin/sh',
      `# ${input.romName} — Magisk / KernelSU Systemless Debloat & Optimizer`,
      'SKIPUNZIP=0',
      '',
      'ui_print "*********************************************"',
      `ui_print "  ${input.romName} (${input.versionTag})"`,
      `ui_print "  Target: ${input.device.model} (${input.device.codename})"`,
      'ui_print "*********************************************"',
      '',
      'DEVICE=$(getprop ro.product.device)',
      `ui_print "- Thiết bị đang chạy: $DEVICE"`,
      '',
      '# Danh sách thư mục hệ thống được thay thế rỗng (Systemless Debloat)',
      'REPLACE="',
      ...replacePaths.map((p) => `${p}`),
      '"',
      '',
      'ui_print "- Đã đăng ký gỡ bỏ systemless ${#REPLACE} mục"',
      ...(addonBinaryTargets.length > 0
        ? [
            `ui_print "- Hỗ trợ ${addonBinaryTargets.length} gói mở rộng (Tiếng Việt / GMS / App Mod) trong $MODPATH/system"`,
            ...addonBinaryTargets.map(
              (a) =>
                `[ -d "$MODPATH/system${a.targetPath}" ] && ui_print "  + Nạp ${a.name} -> ${a.targetPath}"`
            ),
          ]
        : []),
      'set_perm_recursive "$MODPATH" 0 0 0755 0644',
      'if [ -f "$MODPATH/service.sh" ]; then',
      '  chmod 0755 "$MODPATH/service.sh"',
      'fi',
      'ui_print "- Hoàn tất! Khởi động lại thiết bị để áp dụng."',
      '',
    ].join('\n');

    const serviceSh = [
      '#!/system/bin/sh',
      '# Thực thi tinh chỉnh runtime sau khi Android hoàn tất boot',
      'MODDIR=${0%/*}',
      '',
      'while [ "$(getprop sys.boot_completed)" != "1" ]; do',
      '  sleep 2',
      'done',
      'sleep 5',
      '',
      '# Áp dụng tinh chỉnh hệ thống qua settings',
      ...(runtimeSettingsCmds.length > 0
        ? runtimeSettingsCmds
        : ['# Không có lệnh settings bổ sung']),
      '',
      '# Tinh chỉnh bổ sung & vô hiệu hóa gói nền',
      ...(runtimeShellCmds.length > 0
        ? runtimeShellCmds
        : ['# Không có lệnh shell bổ sung']),
      ...(addonAdbCommands.length > 0
        ? [
            '',
            '# Cấu hình Locale Tiếng Việt & IME từ gói mở rộng',
            ...addonAdbCommands.map((cmd) => `${cmd} 2>/dev/null || true`),
          ]
        : []),
      ...(addonPermissions.length > 0
        ? [
            '',
            '# Cấp quyền đặc quyền cho Dịch vụ Google (GMS) & gói mở rộng',
            ...addonPermissions.map((perm) => `${perm} 2>/dev/null || true`),
          ]
        : []),
      '',
      '# Gỡ/vô hiệu hóa mức người dùng để tránh cache gói cũ',
      ...selectedPkgObjects.map(
        (p) => `pm disable-user --user 0 ${p.packageName} 2>/dev/null || true`
      ),
      '',
    ].join('\n');

    const uninstallSh = [
      '#!/system/bin/sh',
      '# Khôi phục trạng thái gói đã vô hiệu hóa khi gỡ module',
      ...selectedPkgObjects.map(
        (p) => `pm enable ${p.packageName} 2>/dev/null || true`
      ),
      '',
    ].join('\n');

    const updaterScript = '#MAGISK\n';
    const updateBinary = [
      '#!/sbin/sh',
      '#################',
      '# Initialization',
      '#################',
      'umask 022',
      'OUTFD=$2',
      'ZIPFILE=$3',
      'mount /data 2>/dev/null',
      '[ -f /data/adb/magisk/util_functions.sh ] && . /data/adb/magisk/util_functions.sh || {',
      '  echo "Vui lòng flash qua ứng dụng Magisk / KernelSU / APatch Manager!" >&2',
      '  exit 1',
      '}',
      'install_module',
      'exit 0',
      '',
    ].join('\n');

    const magiskResult: GeneratedFile[] = [
      {
        path: 'module.prop',
        description: 'Thông tin định danh module cho Magisk, KernelSU và APatch',
        content: moduleProp,
      },
      {
        path: 'customize.sh',
        description: 'Script cài đặt liệt kê thư mục REPLACE để gỡ bloatware và nạp overlay/app mod systemless',
        content: customizeSh,
        executable: true,
      },
      {
        path: 'system.prop',
        description: 'Các thuộc tính build.prop tối ưu hiệu năng, pin, 120Hz, Tiếng Việt và GMS',
        content: systemPropContent,
      },
      {
        path: 'service.sh',
        description: 'Script chạy sau khi khởi động xong để cấu hình settings, cấp quyền GMS và pm disable',
        content: serviceSh,
        executable: true,
      },
      {
        path: 'uninstall.sh',
        description: 'Script tự động khôi phục các gói nếu người dùng gỡ bỏ module',
        content: uninstallSh,
        executable: true,
      },
      {
        path: 'META-INF/com/google/android/update-binary',
        description: 'Trình khởi chạy chuẩn Magisk Flashable ZIP',
        content: updateBinary,
        executable: true,
      },
      {
        path: 'META-INF/com/google/android/updater-script',
        description: 'Khai báo chuẩn #MAGISK cho Recovery / Manager',
        content: updaterScript,
      },
    ];

    if (totalAddonCount > 0) {
      magiskResult.push({
        path: 'addons_manifest.txt',
        description: 'Danh sách đường dẫn system/ cần chép file APK/Overlay nếu tự đóng gói module mở rộng',
        content: buildAddonsManifestContent(input, selectedAddonObjects, customAddons),
      });
    }

    return magiskResult;
  }

  if (input.outputFormat === 'kitchen_script') {
    const kitchenSh = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      `# ${input.romName} (${input.versionTag}) — HyperOS ROM Kitchen Repack Script`,
      `# Thiết bị: ${input.device.model} (${input.device.codename}) | SoC: ${input.device.soc}`,
      '# Yêu cầu công cụ trên Linux/WSL2: payload-dumper-go, lpunpack, lpmake, mkfs.erofs, fuse.erofs',
      '',
      'WORK_DIR="${1:-./hyperos_work}"',
      'ROM_ZIP="${2:-./stock_rom.zip}"',
      'OUT_DIR="./output_rom"',
      '',
      'mkdir -p "$WORK_DIR/images" "$WORK_DIR/mount_product" "$WORK_DIR/mount_system_ext" "$WORK_DIR/mount_mi_ext" "$OUT_DIR"',
      '',
      'echo "[1/5] Giải nén payload.bin từ ROM gốc: $ROM_ZIP"',
      'unzip -o "$ROM_ZIP" payload.bin -d "$WORK_DIR"',
      'payload-dumper-go -o "$WORK_DIR/images" "$WORK_DIR/payload.bin"',
      '',
      'echo "[2/5] Trích xuất phân vùng động (product, system_ext, mi_ext)..."',
      'if [ -f "$WORK_DIR/images/super.img" ]; then',
      '  lpunpack "$WORK_DIR/images/super.img" "$WORK_DIR/images"',
      'fi',
      '',
      'echo "[3/5] Gỡ bỏ bloatware khỏi cấu trúc phân vùng (chuyển sang thư mục trích xuất RW)..."',
      'extract_and_clean() {',
      '  local img="$1"',
      '  local target="$2"',
      '  if [ -f "$img" ]; then',
      '    fsck.erofs --extract="$target" "$img" || echo "Bỏ qua $img nếu không phải EROFS"',
      '  fi',
      '}',
      'extract_and_clean "$WORK_DIR/images/product.img" "$WORK_DIR/mount_product"',
      'extract_and_clean "$WORK_DIR/images/system_ext.img" "$WORK_DIR/mount_system_ext"',
      'extract_and_clean "$WORK_DIR/images/mi_ext.img" "$WORK_DIR/mount_mi_ext"',
      '',
      '# Danh sách đường dẫn bloatware sẽ bị xóa vĩnh viễn khỏi ROM tùy chỉnh:',
      ...selectedPkgObjects.map((p) => {
        const cleanSub = p.apkPath.replace(/^\/(product|system_ext|mi_ext|system)\//, '');
        if (p.apkPath.startsWith('/product/')) {
          return `rm -rf "$WORK_DIR/mount_product/${cleanSub}"`;
        }
        if (p.apkPath.startsWith('/system_ext/')) {
          return `rm -rf "$WORK_DIR/mount_system_ext/${cleanSub}"`;
        }
        if (p.apkPath.startsWith('/mi_ext/')) {
          return `rm -rf "$WORK_DIR/mount_mi_ext/${p.apkPath.replace(/^\/mi_ext\//, '')}"`;
        }
        return `# Xử lý thủ công: rm -rf "${p.apkPath}"`;
      }),
      '',
      'echo "[4/5] Tiêm cấu hình tối ưu build.prop vào product/etc/build.prop..."',
      'if [ -f "$WORK_DIR/mount_product/etc/build.prop" ]; then',
      '  cat ./custom_build.prop >> "$WORK_DIR/mount_product/etc/build.prop"',
      'fi',
      ...(addonBinaryTargets.length > 0
        ? [
            '',
            `echo "[4b/5] Chép ${addonBinaryTargets.length} gói mở rộng (Tiếng Việt / GMS / App Mod) từ ./addons_src..."`,
            ...addonBinaryTargets.map((item) => {
              const sub = item.targetPath.replace(/^\/(product|system_ext|mi_ext|system)\//, '');
              const mountRoot = item.targetPath.startsWith('/system_ext/')
                ? '$WORK_DIR/mount_system_ext'
                : item.targetPath.startsWith('/mi_ext/')
                  ? '$WORK_DIR/mount_mi_ext'
                  : '$WORK_DIR/mount_product';
              return `if [ -d "./addons_src${item.targetPath}" ]; then mkdir -p "${mountRoot}/${sub}" && cp -r "./addons_src${item.targetPath}/." "${mountRoot}/${sub}/" && chmod -R 0644 "${mountRoot}/${sub}" && chmod 0755 "${mountRoot}/${sub}"; fi # ${item.name}`;
            }),
          ]
        : []),
      '',
      'echo "[5/5] Đóng gói lại ảnh phân vùng EROFS (nén lz4hc tăng tốc độ đọc)..."',
      '[ -d "$WORK_DIR/mount_product" ] && mkfs.erofs -zlz4hc,9 "$OUT_DIR/product.img" "$WORK_DIR/mount_product"',
      '[ -d "$WORK_DIR/mount_system_ext" ] && mkfs.erofs -zlz4hc,9 "$OUT_DIR/system_ext.img" "$WORK_DIR/mount_system_ext"',
      '[ -d "$WORK_DIR/mount_mi_ext" ] && mkfs.erofs -zlz4hc,9 "$OUT_DIR/mi_ext.img" "$WORK_DIR/mount_mi_ext"',
      '',
      'echo "Hoàn tất đóng gói phân vùng tối ưu tại $OUT_DIR!"',
      '',
    ].join('\n');

    const fastbootFlashSh = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      `# Flash các phân vùng đã tùy biến bằng fastbootd cho ${input.device.codename}`,
      'adb reboot fastboot',
      'fastboot wait-for-device',
      '[ -f ./output_rom/product.img ] && fastboot flash product ./output_rom/product.img',
      '[ -f ./output_rom/system_ext.img ] && fastboot flash system_ext ./output_rom/system_ext.img',
      '[ -f ./output_rom/mi_ext.img ] && fastboot flash mi_ext ./output_rom/mi_ext.img',
      'echo "Khởi động lại thiết bị..."',
      'fastboot reboot',
      '',
    ].join('\n');

    const kitchenResult: GeneratedFile[] = [
      {
        path: 'rom_kitchen_build.sh',
        description: 'Script Linux/WSL2 tự động bung payload.bin, xóa APK khỏi phân vùng, chèn gói mở rộng, vá prop và nén lại EROFS',
        content: kitchenSh,
        executable: true,
      },
      {
        path: 'custom_build.prop',
        description: 'Tệp thuộc tính sẽ được nối vào /product/etc/build.prop của ROM tùy chỉnh',
        content: systemPropContent,
      },
      {
        path: 'fastboot_flash_custom.sh',
        description: 'Script nạp phân vùng product/system_ext/mi_ext đã đóng gói qua chế độ fastbootd',
        content: fastbootFlashSh,
        executable: true,
      },
      {
        path: 'README_KITCHEN.txt',
        description: 'Hướng dẫn từng bước chạy Kitchen để tạo ROM HyperOS tùy chỉnh từ ROM gốc',
        content: [
          `${input.romName} (${input.versionTag}) — Hướng dẫn Kitchen`,
          '========================================================',
          `Thiết bị: ${input.device.model} (${input.device.codename})`,
          `HyperOS gốc: ${input.device.hyperOsVersion} (Android ${input.device.androidVersion})`,
          '',
          '1. Tải ROM Recovery (.zip) hoặc Fastboot của máy về thư mục hiện tại và đặt tên stock_rom.zip.',
          '2. Cài đặt payload-dumper-go, erofs-utils và android-sdk-libsparse trên Ubuntu/WSL2.',
          ...(totalAddonCount > 0
            ? [
                '3. Đặt các tệp APK / RRO Overlay Tiếng Việt, GMS hoặc App Mod vào thư mục ./addons_src/ theo addons_manifest.txt.',
                '4. Chạy: chmod +x rom_kitchen_build.sh fastboot_flash_custom.sh',
                '5. Chạy: ./rom_kitchen_build.sh ./work ./stock_rom.zip',
                '6. Kết nối điện thoại đã mở khóa Bootloader và chạy ./fastboot_flash_custom.sh.',
              ]
            : [
                '3. Chạy: chmod +x rom_kitchen_build.sh fastboot_flash_custom.sh',
                '4. Chạy: ./rom_kitchen_build.sh ./work ./stock_rom.zip',
                '5. Kết nối điện thoại đã mở khóa Bootloader và chạy ./fastboot_flash_custom.sh.',
              ]),
          '',
        ].join('\n'),
      },
    ];

    if (totalAddonCount > 0) {
      kitchenResult.push({
        path: 'addons_manifest.txt',
        description: 'Cấu trúc thư mục ./addons_src/ cho gói Tiếng Việt, GMS và App Mod khi repack EROFS',
        content: buildAddonsManifestContent(input, selectedAddonObjects, customAddons),
      });
    }

    return kitchenResult;
  }

  if (input.outputFormat === 'fastboot_bat') {
    const fbOpts: FastbootOptions = {
      ...DEFAULT_FASTBOOT_OPTIONS,
      ...(input.fastbootOptions || {}),
    };

    const buildBatScript = (cleanInstall: boolean): string => {
      const lines: string[] = [
        '@echo off',
        'chcp 65001 >nul',
        'setlocal enabledelayedexpansion',
        `title ${input.romName} (${input.versionTag}) - Fastboot Installer [${input.device.codename}]`,
        '',
        'echo ================================================================',
        `echo   ${input.romName} ${input.versionTag} - Fastboot Bootloader Flasher`,
        `echo   Thiet bi muc tieu: ${input.device.model} (${input.device.codename})`,
        cleanInstall
          ? 'echo   Che do: CAI SACH ROM VA XOA TOAN BO DU LIEU (FORMAT DATA)'
          : 'echo   Che do: CAP NHAT ROM GIU NGUYEN DU LIEU (KEEP DATA)',
        'echo ================================================================',
        'echo.',
        '',
        'set "FASTBOOT=fastboot"',
        'if exist "%~dp0platform-tools\\fastboot.exe" set "FASTBOOT=%~dp0platform-tools\\fastboot.exe"',
        'if exist "%~dp0fastboot.exe" set "FASTBOOT=%~dp0fastboot.exe"',
        '',
        'echo [1/5] Dang cho thiet bi o che do Fastboot Bootloader...',
        '"%FASTBOOT%" wait-for-device',
        'if errorlevel 1 goto :error',
        '',
      ];

      if (fbOpts.verifyCodename) {
        lines.push(
          `echo [2/5] Kiem tra ma thiet bi phai la "${input.device.codename}"...`,
          `"%FASTBOOT%" getvar product 2>&1 | findstr /i "${input.device.codename}" >nul`,
          'if errorlevel 1 (',
          `  echo [LOI] Thiet bi khong khop ma "${input.device.codename}"! Huy qua trinh flash de tranh brick may.`,
          '  goto :error',
          ')',
          ''
        );
      } else {
        lines.push(
          'echo [2/5] Bo qua buoc kiem tra ma thiet bi (verifyCodename=off)...',
          ''
        );
      }

      if (cleanInstall) {
        lines.push(
          'echo [CANH BAO] Che do nay se XOA TOAN BO du lieu nguoi dung (anh, app, bo nho trong).',
          'set /p "CONFIRM=Nhap YES de tiep tuc flash va xoa du lieu: "',
          'if /i not "%CONFIRM%"=="YES" (',
          '  echo Da huy qua trinh cai dat ROM.',
          '  exit /b 0',
          ')',
          ''
        );
      }

      lines.push('echo [3/5] Kiem tra va flash phan vung khoi dong / bao mat...');
      if (fbOpts.disableAvbVbmeta) {
        lines.push(
          'if exist "%~dp0images\\vbmeta.img" (',
          '  "%FASTBOOT%" --disable-verity --disable-verification flash vbmeta "%~dp0images\\vbmeta.img"',
          '  if errorlevel 1 goto :error',
          ')',
          'if exist "%~dp0images\\vbmeta_system.img" (',
          '  "%FASTBOOT%" --disable-verity --disable-verification flash vbmeta_system "%~dp0images\\vbmeta_system.img"',
          '  if errorlevel 1 goto :error',
          ')'
        );
      }

      if (fbOpts.flashPatchedBoot) {
        const imgName = `${fbOpts.bootPartitionName}.img`;
        lines.push(
          `if exist "%~dp0images\\${imgName}" (`,
          `  "%FASTBOOT%" flash ${fbOpts.bootPartitionName} "%~dp0images\\${imgName}"`,
          '  if errorlevel 1 goto :error',
          ')'
        );
      }

      lines.push('');
      if (fbOpts.partitionMode === 'super_img') {
        lines.push(
          'echo [4/5] Flash anh super.img da toi uu truc tiep tren Fastboot Bootloader...',
          'if not exist "%~dp0images\\super.img" (',
          '  echo [LOI] Khong tim thay tep images\\super.img!',
          '  goto :error',
          ')',
          '"%FASTBOOT%" flash super "%~dp0images\\super.img"',
          'if errorlevel 1 goto :error',
          ''
        );
      } else {
        lines.push(
          'echo [4/5] Chuyen sang fastbootd de flash cac phan vung dong da toi uu...',
          '"%FASTBOOT%" reboot fastboot',
          'if errorlevel 1 goto :error',
          'timeout /t 4 /nobreak >nul',
          '"%FASTBOOT%" wait-for-device',
          'for %%P in (system product system_ext mi_ext vendor_dlkm) do (',
          '  if exist "%~dp0images\\%%P.img" (',
          '    echo  - Dang flash phan vung %%P...',
          '    "%FASTBOOT%" flash %%P "%~dp0images\\%%P.img"',
          '    if errorlevel 1 goto :error',
          '  )',
          ')',
          ''
        );
      }

      if (fbOpts.setSlotA) {
        lines.push(
          'echo Thiet lap khe khoi dong mac dinh sang slot A...',
          '"%FASTBOOT%" set_active a 2>nul',
          ''
        );
      }

      if (cleanInstall) {
        lines.push(
          'echo [5/5] Dang dinh dang lai phan vung du lieu (userdata)...',
          '"%FASTBOOT%" -w',
          'if errorlevel 1 (',
          '  "%FASTBOOT%" erase userdata',
          '  "%FASTBOOT%" erase metadata',
          ')',
          ''
        );
      } else {
        lines.push(
          'echo [5/5] Giu nguyen phan vung du lieu nguoi dung...',
          ''
        );
      }

      lines.push(
        'echo Hoan tat cai dat ROM! Dang khoi dong lai thiet bi...',
        '"%FASTBOOT%" reboot',
        'pause',
        'exit /b 0',
        '',
        ':error',
        'echo.',
        'echo [THAT BAI] Qua trinh flash gap loi. Vui long kiem tra cap USB, driver Fastboot va thu muc images\\.',
        'pause',
        'exit /b 1',
        ''
      );

      return lines.join('\r\n');
    };

    const linuxFastbootSh = [
      '#!/usr/bin/env bash',
      'set -euo pipefail',
      `# ${input.romName} (${input.versionTag}) — Fastboot Installer cho Linux/macOS`,
      `# Thiết bị: ${input.device.model} (${input.device.codename})`,
      'CLEAN_DATA="${1:-keep}"',
      '',
      'fastboot wait-for-device',
      ...(fbOpts.verifyCodename
        ? [
            `fastboot getvar product 2>&1 | grep -qi "${input.device.codename}" || { echo "Sai mã thiết bị (${input.device.codename})!"; exit 1; }`,
          ]
        : []),
      ...(fbOpts.disableAvbVbmeta
        ? [
            '[ -f ./images/vbmeta.img ] && fastboot --disable-verity --disable-verification flash vbmeta ./images/vbmeta.img',
            '[ -f ./images/vbmeta_system.img ] && fastboot --disable-verity --disable-verification flash vbmeta_system ./images/vbmeta_system.img',
          ]
        : []),
      ...(fbOpts.flashPatchedBoot
        ? [
            `[ -f ./images/${fbOpts.bootPartitionName}.img ] && fastboot flash ${fbOpts.bootPartitionName} ./images/${fbOpts.bootPartitionName}.img`,
          ]
        : []),
      ...(fbOpts.partitionMode === 'super_img'
        ? ['fastboot flash super ./images/super.img']
        : [
            'fastboot reboot fastboot',
            'sleep 4',
            'fastboot wait-for-device',
            'for p in system product system_ext mi_ext vendor_dlkm; do',
            '  [ -f "./images/${p}.img" ] && fastboot flash "$p" "./images/${p}.img"',
            'done',
          ]),
      ...(fbOpts.setSlotA ? ['fastboot set_active a || true'] : []),
      'if [ "$CLEAN_DATA" = "--clean" ]; then',
      '  fastboot -w || { fastboot erase userdata && fastboot erase metadata; }',
      'fi',
      'fastboot reboot',
      '',
    ].join('\n');

    const debloatListTxt = [
      `# Danh sách ${selectedPkgObjects.length} gói cần gỡ khỏi images/ trước khi chạy file .bat`,
      ...selectedPkgObjects.map((p) => `${p.packageName} => ${p.apkPath}`),
      '',
    ].join('\n');

    const fastbootGuideTxt = [
      `${input.romName} (${input.versionTag}) — HƯỚNG DẪN CÀI ROM BẰNG FILE .BAT TRÊN FASTBOOT BOOTLOADER`,
      '==================================================================================',
      `Thiết bị mục tiêu: ${input.device.model} (${input.device.codename})`,
      `Phiên bản HyperOS gốc: ${input.device.hyperOsVersion} (Android ${input.device.androidVersion})`,
      '',
      'CHUẨN BỊ TRÊN MÁY TÍNH WINDOWS:',
      '1. Giải nén gói .zip này vào một thư mục không dấu (ví dụ: C:\\HyperOS_Flash).',
      '2. Đặt các file phân vùng đã tối ưu (product.img, system_ext.img, mi_ext.img hoặc super.img,',
      '   cùng vbmeta.img / init_boot.img nếu có) vào thư mục con "images\\" bên cạnh file .bat.',
      '3. Đặt fastboot.exe (trong bộ Android Platform-Tools) vào cùng thư mục hoặc thư mục "platform-tools\\".',
      '',
      'ĐƯA ĐIỆN THOẠI VÀO FASTBOOT BOOTLOADER:',
      '- Tắt nguồn hoàn toàn, sau đó giữ đồng thời phím NGUỒN + GIẢM ÂM LƯỢNG đến khi hiện chữ FASTBOOT.',
      '- Kết nối cáp USB chuẩn vào cổng USB trên bo mạch chủ (tránh hub chuyển đổi kém chất lượng).',
      '',
      'CHỌN ĐÚNG FILE .BAT ĐỂ CHẠY:',
      '- windows_fastboot_first_install_format_data.bat : Dùng khi cài mới từ ROM khác hoặc bị treo logo (XÓA SẠCH DỮ LIỆU).',
      '- windows_fastboot_update_keep_data.bat          : Dùng khi nâng cấp cùng nhánh ROM (GIỮ NGUYÊN DỮ LIỆU).',
      ...(totalAddonCount > 0
        ? [
            '',
            `TÍCH HỢP GÓI MỞ RỘNG (${totalAddonCount} GÓI ĐÃ CHỌN):`,
            '- Trước khi đóng gói lại product.img / system_ext.img vào thư mục images\\, hãy nối custom_build.prop',
            '  (bao gồm cấu hình vi-VN & GMS) và chép các tệp APK/Overlay theo addons_manifest.txt.',
            ...selectedAddonObjects.map((a) => `  * ${a.name} -> ${a.targetPath}`),
            ...customAddons.map((c) => `  * ${c.name} -> ${c.targetPath}`),
          ]
        : []),
      '',
    ].join('\n');

    const fastbootResult: GeneratedFile[] = [
      {
        path: 'windows_fastboot_first_install_format_data.bat',
        description:
          'File .bat cài mới ROM trên Windows Fastboot Bootloader (tự kiểm tra mã máy và format userdata)',
        content: buildBatScript(true),
      },
      {
        path: 'windows_fastboot_update_keep_data.bat',
        description:
          'File .bat cập nhật ROM trên Windows Fastboot Bootloader (giữ nguyên toàn bộ dữ liệu)',
        content: buildBatScript(false),
      },
      {
        path: 'linux_macos_fastboot_install.sh',
        description:
          'Script tương đương cho Linux/macOS (truyền --clean nếu muốn format data)',
        content: linuxFastbootSh,
        executable: true,
      },
      {
        path: 'custom_build.prop',
        description:
          'Thuộc tính tối ưu (gồm cấu hình Tiếng Việt & GMS nếu có) để nạp vào product/etc/build.prop',
        content: systemPropContent,
      },
      {
        path: 'debloat_packages.txt',
        description:
          'Danh sách gói & đường dẫn phân vùng đã chọn gỡ bỏ trong bản ROM tùy chỉnh',
        content: debloatListTxt,
      },
      {
        path: 'HUONG_DAN_FASTBOOT.txt',
        description:
          'Hướng dẫn chi tiết chuẩn bị thư mục images/, driver Fastboot và chạy file .bat an toàn',
        content: fastbootGuideTxt,
      },
    ];

    if (totalAddonCount > 0) {
      fastbootResult.push({
        path: 'addons_manifest.txt',
        description:
          'Danh sách gói Tiếng Việt, Dịch vụ Google & App Mod cần tích hợp vào phân vùng images/ trước khi flash',
        content: buildAddonsManifestContent(input, selectedAddonObjects, customAddons),
      });
    }

    return fastbootResult;
  }

  // adb_nonroot format
  const adbSh = [
    '#!/usr/bin/env bash',
    `# ${input.romName} — ADB Debloat & Tweak Script (Không cần Root)`,
    `# Thiết bị mục tiêu: ${input.device.model} (${input.device.codename})`,
    '',
    'echo "Kiểm tra kết nối ADB..."',
    'adb wait-for-device',
    'adb devices',
    '',
    `echo "Gỡ bỏ ${selectedPkgObjects.length} ứng dụng bloatware cho user 0..."`,
    ...selectedPkgObjects.map(
      (p) =>
        `echo " -> Gỡ ${p.displayName} (${p.packageName})" && adb shell pm uninstall -k --user 0 ${p.packageName} || true`
    ),
    '',
    'echo "Áp dụng tinh chỉnh hệ thống qua ADB Settings..."',
    ...(runtimeSettingsCmds.length > 0
      ? runtimeSettingsCmds.map((cmd) => `adb shell ${cmd}`)
      : ['echo "Không có lệnh settings được chọn."']),
    '',
    ...(runtimeShellCmds.length > 0
      ? [
          'echo "Áp dụng lệnh tối ưu runtime..."',
          ...runtimeShellCmds.map((cmd) => `adb shell "${cmd.replace(/"/g, '\\"')}"`),
        ]
      : []),
    ...(addonAdbCommands.length > 0
      ? [
          '',
          'echo "Áp dụng ngôn ngữ Tiếng Việt & bàn phím qua ADB..."',
          ...addonAdbCommands.map((cmd) => `adb shell ${cmd} || true`),
        ]
      : []),
    ...(addonBinaryTargets.length > 0
      ? [
          '',
          'echo "Cài đặt bổ sung APK từ thư mục ./addons/ (nếu có)..."',
          ...addonBinaryTargets.map(
            (a) =>
              `[ -f "./addons/${a.packageName}.apk" ] && adb install -r -d "./addons/${a.packageName}.apk" || true`
          ),
        ]
      : []),
    ...(addonPermissions.length > 0
      ? [
          '',
          'echo "Cấp quyền bổ sung cho Dịch vụ Google (GMS)..."',
          ...addonPermissions.map((perm) => `adb shell ${perm} || true`),
        ]
      : []),
    '',
    'echo "Hoàn tất tối ưu qua ADB! Hãy khởi động lại máy."',
    '',
  ].join('\n');

  const adbBat = [
    '@echo off',
    'chcp 65001 >nul',
    `echo ${input.romName} - ADB Debloat ^& Tweak (Windows)`,
    `echo Thiet bi muc tieu: ${input.device.model} (${input.device.codename})`,
    'adb wait-for-device',
    ...selectedPkgObjects.map(
      (p) => `adb shell pm uninstall -k --user 0 ${p.packageName}`
    ),
    ...runtimeSettingsCmds.map((cmd) => `adb shell ${cmd}`),
    ...addonAdbCommands.map((cmd) => `adb shell ${cmd}`),
    ...addonBinaryTargets.map(
      (a) =>
        `if exist "%~dp0addons\\${a.packageName}.apk" adb install -r -d "%~dp0addons\\${a.packageName}.apk"`
    ),
    ...addonPermissions.map((perm) => `adb shell ${perm}`),
    'echo Hoan tat toi uu! Vui long khoi dong lai dien thoai.',
    'pause',
    '',
  ].join('\r\n');

  const adbRestoreSh = [
    '#!/usr/bin/env bash',
    '# Khôi phục lại các gói hệ thống đã gỡ qua ADB (install-existing)',
    ...selectedPkgObjects.map(
      (p) => `adb shell cmd package install-existing ${p.packageName} || true`
    ),
    '',
  ].join('\n');

  const adbResult: GeneratedFile[] = [
    {
      path: 'adb_debloat.sh',
      description: 'Script Bash (Linux/macOS) gỡ bloatware, cài Tiếng Việt và cấu hình máy không cần Root',
      content: adbSh,
      executable: true,
    },
    {
      path: 'adb_debloat.bat',
      description: 'Script Batch (Windows) chạy trực tiếp bằng ADB không cần mở khóa Bootloader',
      content: adbBat,
    },
    {
      path: 'adb_restore.sh',
      description: 'Script khôi phục toàn bộ ứng dụng hệ thống nếu bạn muốn lấy lại app đã gỡ',
      content: adbRestoreSh,
      executable: true,
    },
    {
      path: 'system_props_reference.prop',
      description: 'Danh sách thuộc tính prop tham khảo (cần Root/Magisk để áp dụng vào hệ thống)',
      content: systemPropContent,
    },
  ];

  if (totalAddonCount > 0) {
    adbResult.push({
      path: 'addons_manifest.txt',
      description: 'Chi tiết các gói Tiếng Việt, GMS & App Mod (phân biệt gói chạy ADB và gói cần Root/Kitchen)',
      content: buildAddonsManifestContent(input, selectedAddonObjects, customAddons),
    });
  }

  return adbResult;
}
