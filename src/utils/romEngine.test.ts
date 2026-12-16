import test from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_PROFILES } from '../data/hyperosCatalog';
import {
  calculateOptimizationSummary,
  getPresetSelection,
  parseBuildProp,
  parsePackageListText,
  validatePropKey,
} from './romParser';
import {
  generateDesktopExeArtifacts,
  normalizeSemverVersion,
} from './desktopExeBuilder';
import { generateRomArtifacts } from './scriptGenerator';
import { buildZipArchive, computeCrc32 } from './zipBuilder';

test('parseBuildProp extracts Xiaomi HyperOS metadata accurately', () => {
  const sample = `
# Sample HyperOS build.prop
ro.product.marketname=Xiaomi 14
ro.product.device=houji
ro.board.platform=pineapple
ro.mi.os.version.name=OS1.0.24.0.UNCCNXM
ro.build.version.release=14
ro.build.version.sdk=34
ro.miui.region=CN
ro.boot.dynamic_partitions=true
  `;

  const parsed = parseBuildProp(sample);
  assert.equal(parsed.detectedModel, 'Xiaomi 14');
  assert.equal(parsed.detectedCodename, 'houji');
  assert.equal(parsed.detectedSoc, 'pineapple');
  assert.equal(parsed.detectedHyperOs, 'OS1.0.24.0.UNCCNXM');
  assert.equal(parsed.detectedAndroid, '14');
  assert.equal(parsed.detectedSdk, 34);
  assert.equal(parsed.detectedRegion, 'CN');
  assert.equal(parsed.dynamicPartitions, true);
  assert.equal(parsed.totalLinesParsed, 8);
});

test('parsePackageListText handles pm list packages and -f output formats', () => {
  const input = `
package:com.miui.msa.global
package:com.miui.analytics
package:/data/app/~~xyz==/com.custom.vendor/base.apk=com.xiaomi.joyose
package:com.example.userapp
invalid_line_ignored
package:com.miui.analytics
  `;

  const parsed = parsePackageListText(input);
  assert.equal(parsed.totalDetected, 4);
  assert.deepEqual(parsed.matchedBloatPackages, [
    'com.miui.msa.global',
    'com.miui.analytics',
    'com.xiaomi.joyose',
  ]);
  assert.deepEqual(parsed.unknownPackages, ['com.example.userapp']);
});

test('calculateOptimizationSummary flags critical packages and sums storage', () => {
  const preset = getPresetSelection('balanced');
  const safeSummary = calculateOptimizationSummary({
    selectedPackages: preset.packages,
    customPackages: [],
    selectedTweaks: preset.tweaks,
    customProps: [{ id: '1', key: 'persist.custom.test', value: '1' }],
  });

  assert.equal(safeSummary.overallRisk, 'safe');
  assert.equal(safeSummary.criticalRemovedCount, 0);
  assert.ok(safeSummary.freedStorageMb > 200);
  assert.ok(safeSummary.activePropCount > 5);

  const riskySummary = calculateOptimizationSummary({
    selectedPackages: [...preset.packages, 'com.xiaomi.finddevice'],
    customPackages: [{ packageName: 'com.vendor.extra', apkPath: '/product/app/Extra', sizeMb: 12 }],
    selectedTweaks: preset.tweaks,
    customProps: [],
  });

  assert.equal(riskySummary.overallRisk, 'critical');
  assert.equal(riskySummary.criticalRemovedCount, 1);
  assert.equal(riskySummary.warnings.length, 1);
});

test('generateRomArtifacts creates valid Magisk, Kitchen, and ADB packages', () => {
  const device = DEVICE_PROFILES[0];
  const preset = getPresetSelection('gaming');

  const magiskFiles = generateRomArtifacts({
    romName: 'HyperOS GamingVN',
    maintainer: 'DevVN',
    versionTag: 'v1.2',
    device,
    selectedPackages: preset.packages,
    customPackages: [],
    selectedTweaks: preset.tweaks,
    customProps: [{ id: 'c1', key: 'debug.custom.fps', value: '120' }],
    outputFormat: 'magisk_module',
  });

  const paths = magiskFiles.map((f) => f.path);
  assert.ok(paths.includes('module.prop'));
  assert.ok(paths.includes('customize.sh'));
  assert.ok(paths.includes('system.prop'));
  assert.ok(paths.includes('service.sh'));
  assert.ok(paths.includes('META-INF/com/google/android/updater-script'));

  const sysProp = magiskFiles.find((f) => f.path === 'system.prop')!;
  assert.ok(sysProp.content.includes('debug.custom.fps=120'));
  assert.ok(sysProp.content.includes('persist.sys.turbosched.enable=1'));

  const kitchenFiles = generateRomArtifacts({
    romName: 'HyperOS Kitchen',
    maintainer: 'DevVN',
    versionTag: 'v1.0',
    device,
    selectedPackages: ['com.miui.msa.global'],
    customPackages: [],
    selectedTweaks: ['ui_smooth_120hz'],
    customProps: [],
    outputFormat: 'kitchen_script',
  });
  const kitchenBuild = kitchenFiles.find((f) => f.path === 'rom_kitchen_build.sh')!;
  assert.ok(kitchenBuild.content.includes('mkfs.erofs'));
  assert.ok(kitchenBuild.content.includes('rm -rf "$WORK_DIR/mount_product/app/MSA-Global"'));

  const adbFiles = generateRomArtifacts({
    romName: 'HyperOS ADB',
    maintainer: 'DevVN',
    versionTag: 'v1.0',
    device,
    selectedPackages: ['com.miui.analytics'],
    customPackages: [],
    selectedTweaks: ['privacy_disable_ads_logs'],
    customProps: [],
    outputFormat: 'adb_nonroot',
  });
  const adbBat = adbFiles.find((f) => f.path === 'adb_debloat.bat')!;
  assert.ok(adbBat.content.includes('adb shell pm uninstall -k --user 0 com.miui.analytics'));
});

test('generateRomArtifacts creates Windows Fastboot .bat clean and keep-data installers', () => {
  const device = DEVICE_PROFILES[0]; // houji
  const fastbootSubFiles = generateRomArtifacts({
    romName: 'HyperOS FastbootVN',
    maintainer: 'DevVN',
    versionTag: 'v2.0',
    device,
    selectedPackages: ['com.miui.msa.global'],
    customPackages: [],
    selectedTweaks: ['ui_smooth_120hz'],
    customProps: [],
    outputFormat: 'fastboot_bat',
    fastbootOptions: {
      partitionMode: 'fastbootd_subpartitions',
      disableAvbVbmeta: true,
      flashPatchedBoot: true,
      bootPartitionName: 'init_boot',
      verifyCodename: true,
      setSlotA: true,
    },
  });

  const cleanBat = fastbootSubFiles.find(
    (f) => f.path === 'windows_fastboot_first_install_format_data.bat'
  )!;
  const keepBat = fastbootSubFiles.find(
    (f) => f.path === 'windows_fastboot_update_keep_data.bat'
  )!;

  assert.ok(cleanBat.content.includes('\r\n'));
  assert.ok(cleanBat.content.includes('findstr /i "houji"'));
  assert.ok(cleanBat.content.includes('--disable-verity --disable-verification flash vbmeta'));
  assert.ok(cleanBat.content.includes('flash init_boot'));
  assert.ok(cleanBat.content.includes('reboot fastboot'));
  assert.ok(cleanBat.content.includes('"%FASTBOOT%" -w'));
  assert.ok(!keepBat.content.includes('"%FASTBOOT%" -w'));
  assert.ok(!keepBat.content.includes('erase userdata'));

  const superFiles = generateRomArtifacts({
    romName: 'HyperOS Super',
    maintainer: 'DevVN',
    versionTag: 'v2.0',
    device,
    selectedPackages: [],
    customPackages: [],
    selectedTweaks: [],
    customProps: [],
    outputFormat: 'fastboot_bat',
    fastbootOptions: {
      partitionMode: 'super_img',
      disableAvbVbmeta: false,
      flashPatchedBoot: false,
      bootPartitionName: 'boot',
      verifyCodename: false,
      setSlotA: false,
    },
  });

  const superBat = superFiles.find(
    (f) => f.path === 'windows_fastboot_update_keep_data.bat'
  )!;
  assert.ok(superBat.content.includes('flash super "%~dp0images\\super.img"'));
  assert.ok(!superBat.content.includes('reboot fastboot'));
  assert.ok(!superBat.content.includes('--disable-verity'));
});

test('buildZipArchive produces valid PKZIP headers and CRC32 checksums', () => {
  const helloBytes = new TextEncoder().encode('123456789');
  // Standard CRC32 check vector for "123456789" is 0xCBF43926
  assert.equal(computeCrc32(helloBytes), 0xcbf43926);

  const device = DEVICE_PROFILES[0];
  const files = generateRomArtifacts({
    romName: 'HyperOS ZipTest',
    maintainer: 'Tester',
    versionTag: 'v1.0',
    device,
    selectedPackages: ['com.miui.msa.global'],
    customPackages: [],
    selectedTweaks: ['ui_smooth_120hz'],
    customProps: [],
    outputFormat: 'magisk_module',
  });

  const zip = buildZipArchive(files);
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

  // Local file header magic PK\x03\x04
  assert.equal(view.getUint32(0, true), 0x04034b50);
  // End of central directory magic PK\x05\x06 at tail (22 bytes)
  const eocdOffset = zip.length - 22;
  assert.equal(view.getUint32(eocdOffset, true), 0x06054b50);
  assert.equal(view.getUint16(eocdOffset + 8, true), files.length);
  assert.equal(view.getUint16(eocdOffset + 10, true), files.length);
});

test('validatePropKey rejects invalid whitespace or equals signs', () => {
  assert.equal(validatePropKey('persist.sys.miui.test_1'), true);
  assert.equal(validatePropKey('bad key'), false);
  assert.equal(validatePropKey('bad=key'), false);
  assert.equal(validatePropKey(''), false);
});

test('calculateOptimizationSummary counts Vietnamese pack, GMS, and modded apps accurately', () => {
  const summary = calculateOptimizationSummary({
    selectedPackages: ['com.miui.msa.global'],
    customPackages: [],
    selectedTweaks: ['ui_smooth_120hz'],
    customProps: [],
    selectedAddons: [
      'vi_locale_system_prop',
      'vi_hyperos_overlay_pack',
      'gms_core_playstore',
      'mod_theme_manager',
    ],
    customAddons: [
      {
        id: 'ca1',
        name: 'SystemUI Mod VN',
        packageName: 'com.android.systemui',
        targetPath: '/system_ext/priv-app/MiuiSystemUIMod',
        sizeMb: 25,
      },
    ],
  });

  // 4 catalog addons (1 + 28 + 185 + 44 = 258 MB) + 1 custom addon (25 MB) = 5 addons, 283 MB
  assert.equal(summary.addonCount, 5);
  assert.equal(summary.addonSizeMb, 283);
  // customAddon sets overallRisk to caution
  assert.equal(summary.overallRisk, 'caution');
  // 5 props from ui_smooth_120hz + 4 from vi_locale_system_prop + 1 from vi_hyperos_overlay_pack + 4 from gms_core_playstore = 14
  assert.equal(summary.activePropCount, 14);
});

test('generateRomArtifacts embeds Vietnamese locale, GMS permissions, and modded apps across formats', () => {
  const device = DEVICE_PROFILES[0];
  const selectedAddons = [
    'vi_locale_system_prop',
    'vi_hyperos_overlay_pack',
    'gms_core_playstore',
    'mod_theme_manager',
  ];
  const customAddons = [
    {
      id: 'ca1',
      name: 'ControlCenter Mod',
      packageName: 'miui.systemui.plugin',
      targetPath: '/product/priv-app/MiuiSystemUIPluginMod',
      sizeMb: 18,
    },
  ];

  // Magisk output
  const magiskFiles = generateRomArtifacts({
    romName: 'HyperOS VietGMS',
    maintainer: 'DevVN',
    versionTag: 'v3.0',
    device,
    selectedPackages: [],
    customPackages: [],
    selectedTweaks: [],
    customProps: [],
    selectedAddons,
    customAddons,
    outputFormat: 'magisk_module',
  });
  const sysProp = magiskFiles.find((f) => f.path === 'system.prop')!;
  const serviceSh = magiskFiles.find((f) => f.path === 'service.sh')!;
  const customizeSh = magiskFiles.find((f) => f.path === 'customize.sh')!;
  const manifest = magiskFiles.find((f) => f.path === 'addons_manifest.txt')!;

  assert.ok(sysProp.content.includes('ro.product.locale=vi-VN'));
  assert.ok(sysProp.content.includes('persist.sys.timezone=Asia/Ho_Chi_Minh'));
  assert.ok(sysProp.content.includes('persist.sys.gms.enable=true'));
  assert.ok(serviceSh.content.includes('settings put system system_locales vi-VN'));
  assert.ok(serviceSh.content.includes('pm grant com.google.android.gms'));
  assert.ok(customizeSh.content.includes('MIUIThemeManagerMod'));
  assert.ok(manifest.content.includes('ControlCenter Mod'));

  // Kitchen output
  const kitchenFiles = generateRomArtifacts({
    romName: 'HyperOS KitchenVN',
    maintainer: 'DevVN',
    versionTag: 'v3.0',
    device,
    selectedPackages: [],
    customPackages: [],
    selectedTweaks: [],
    customProps: [],
    selectedAddons,
    customAddons,
    outputFormat: 'kitchen_script',
  });
  const kitchenBuild = kitchenFiles.find((f) => f.path === 'rom_kitchen_build.sh')!;
  assert.ok(kitchenBuild.content.includes('./addons_src/product/priv-app/PrebuiltGmsCore'));
  assert.ok(kitchenBuild.content.includes('./addons_src/product/overlay/HyperOSVietnameseOverlay'));

  // Fastboot .bat output
  const fastbootFiles = generateRomArtifacts({
    romName: 'HyperOS FastbootVN',
    maintainer: 'DevVN',
    versionTag: 'v3.0',
    device,
    selectedPackages: [],
    customPackages: [],
    selectedTweaks: [],
    customProps: [],
    selectedAddons,
    customAddons,
    outputFormat: 'fastboot_bat',
  });
  const guide = fastbootFiles.find((f) => f.path === 'HUONG_DAN_FASTBOOT.txt')!;
  const fbProp = fastbootFiles.find((f) => f.path === 'custom_build.prop')!;
  assert.ok(guide.content.includes('TÍCH HỢP GÓI MỞ RỘNG (5 GÓI ĐÃ CHỌN)'));
  assert.ok(fbProp.content.includes('ro.product.locale=vi-VN'));

  // ADB non-root output
  const adbFiles = generateRomArtifacts({
    romName: 'HyperOS ADBVN',
    maintainer: 'DevVN',
    versionTag: 'v3.0',
    device,
    selectedPackages: [],
    customPackages: [],
    selectedTweaks: [],
    customProps: [],
    selectedAddons: ['vi_locale_system_prop', 'vi_keyboard_tts_pack', 'gms_core_playstore'],
    customAddons: [],
    outputFormat: 'adb_nonroot',
  });
  const adbSh = adbFiles.find((f) => f.path === 'adb_debloat.sh')!;
  assert.ok(adbSh.content.includes('adb shell settings put system system_locales vi-VN'));
  assert.ok(adbSh.content.includes('adb install -r -d "./addons/com.google.android.inputmethod.latin.apk"'));
  assert.ok(adbSh.content.includes('adb shell pm grant com.google.android.gms'));
});

test('generateDesktopExeArtifacts builds Windows .NET csc.exe compiler, Electron, and GitHub Auto-Release files', () => {
  assert.equal(normalizeSemverVersion('v1.2'), '1.2.0');
  assert.equal(normalizeSemverVersion('2.3.4'), '2.3.4');

  const files = generateDesktopExeArtifacts({
    appName: 'HyperOS ROM Studio',
    versionTag: 'v1.2',
    appUrl: 'https://example.app',
    githubTriggerMode: 'tag_only',
    githubPrerelease: true,
    includePortableWebZip: true,
  });

  const paths = files.map((f) => f.path);
  assert.ok(paths.includes('.github/workflows/build-windows-exe.yml'));
  assert.ok(paths.includes('Phat_Hanh_Phien_Ban_GitHub.bat'));
  assert.ok(paths.includes('Tao_HyperOS_Studio_EXE.bat'));
  assert.ok(paths.includes('HyperOSStudioLauncher.cs'));
  assert.ok(paths.includes('build_electron_exe.bat'));
  assert.ok(paths.includes('HUONG_DAN_TAO_EXE_PC.txt'));

  const yml = files.find(
    (f) => f.path === '.github/workflows/build-windows-exe.yml'
  )!;
  const relBat = files.find((f) => f.path === 'Phat_Hanh_Phien_Ban_GitHub.bat')!;
  const bat = files.find((f) => f.path === 'Tao_HyperOS_Studio_EXE.bat')!;
  const cs = files.find((f) => f.path === 'HyperOSStudioLauncher.cs')!;
  const electronBat = files.find((f) => f.path === 'build_electron_exe.bat')!;

  assert.ok(yml.content.includes('contents: write'));
  assert.ok(!yml.content.includes('cache: npm'));
  assert.ok(yml.content.includes('softprops/action-gh-release@v2'));
  assert.ok(yml.content.includes("default: '1.2.0'"));
  assert.ok(yml.content.includes('default: true'));
  assert.ok(yml.content.includes("tags:\n      - 'v*'"));
  assert.ok(!yml.content.includes('branches:\n      - main'));
  assert.ok(relBat.content.includes('\r\n'));
  assert.ok(relBat.content.includes('REL_TAG=v1.2.0'));
  assert.ok(relBat.content.includes('git push -f origin "%REL_TAG%"'));
  assert.ok(bat.content.includes('\r\n'));
  assert.ok(bat.content.includes('/target:winexe'));
  assert.ok(cs.content.includes('https://example.app'));
  assert.ok(electronBat.content.includes('npm run build:exe'));
});



