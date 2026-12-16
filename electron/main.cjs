const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { execFile } = require('child_process');

function resolveBinary(toolName) {
  const ext = process.platform === 'win32' ? '.exe' : '';
  const candidates = [
    path.join(process.resourcesPath || '', 'platform-tools', `${toolName}${ext}`),
    path.join(app.getAppPath(), 'platform-tools', `${toolName}${ext}`),
    path.join(process.cwd(), 'platform-tools', `${toolName}${ext}`),
  ];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return `${toolName}${ext}`;
}

function execTool(toolName, args, timeoutMs = 12000) {
  return new Promise((resolve) => {
    const bin = resolveBinary(toolName);
    execFile(bin, args, { timeout: timeoutMs, windowsHide: true }, (err, stdout, stderr) => {
      if (err) {
        resolve({
          ok: false,
          stdout: String(stdout || ''),
          stderr: String(stderr || err.message || ''),
        });
        return;
      }
      resolve({
        ok: true,
        stdout: String(stdout || ''),
        stderr: String(stderr || ''),
      });
    });
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 1024,
    minHeight: 700,
    title: 'HyperOS ROM Studio',
    autoHideMenuBar: true,
    backgroundColor: '#f8fafc',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('hyperos:read-adb-device', async () => {
  const devicesRes = await execTool('adb', ['devices', '-l']);
  if (!devicesRes.ok) {
    return {
      ok: false,
      error:
        'Không tìm thấy adb.exe trên máy hoặc thư mục platform-tools/. Hãy cài Android Platform-Tools hoặc đặt cạnh tệp .exe.',
    };
  }

  const lines = devicesRes.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('List of devices'));
  const onlineLine = lines.find((l) => /\bdevice\b/.test(l));
  if (!onlineLine) {
    return {
      ok: false,
      error:
        'Chưa thấy thiết bị ở trạng thái ADB device. Hãy bật USB Debugging và bấm Cho phép trên điện thoại.',
    };
  }

  const [propsRes, pkgsRes] = await Promise.all([
    execTool('adb', ['shell', 'getprop']),
    execTool('adb', ['shell', 'pm', 'list', 'packages']),
  ]);

  if (!propsRes.ok) {
    return {
      ok: false,
      error: propsRes.stderr || 'Không thể đọc thông số getprop qua ADB.',
    };
  }

  // Convert `[key]: [value]` format from `adb shell getprop` into `key=value`
  const propLines = [];
  for (const raw of propsRes.stdout.split(/\r?\n/)) {
    const match = raw.match(/^\[([^\]]+)\]:\s*\[(.*)\]$/);
    if (match) {
      propLines.push(`${match[1]}=${match[2]}`);
    }
  }

  return {
    ok: true,
    deviceLabel: onlineLine,
    buildPropText: propLines.join('\n'),
    packageListText: pkgsRes.ok ? pkgsRes.stdout : '',
  };
});

ipcMain.handle('hyperos:check-fastboot', async () => {
  const devRes = await execTool('fastboot', ['devices']);
  if (!devRes.ok) {
    return {
      ok: false,
      error:
        'Không tìm thấy fastboot.exe trên máy hoặc thư mục platform-tools/.',
    };
  }
  const line = devRes.stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find(Boolean);
  if (!line) {
    return {
      ok: false,
      error:
        'Chưa phát hiện thiết bị ở chế độ Fastboot. Hãy giữ Nguồn + Giảm âm lượng để vào Fastboot.',
    };
  }
  const prodRes = await execTool('fastboot', ['getvar', 'product']);
  const combined = `${prodRes.stdout}\n${prodRes.stderr}`;
  const match = combined.match(/product:\s*([a-zA-Z0-9_-]+)/i);

  return {
    ok: true,
    deviceId: line.split(/\s+/)[0],
    productCodename: match ? match[1] : null,
  };
});

ipcMain.handle('hyperos:save-zip', async (_event, payload) => {
  const { defaultName, bytes } = payload || {};
  const result = await dialog.showSaveDialog({
    title: 'Lưu gói ROM tối ưu (.zip)',
    defaultPath: defaultName || 'hyperos_custom.zip',
    filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
  });
  if (result.canceled || !result.filePath) {
    return { ok: false, canceled: true };
  }
  fs.writeFileSync(result.filePath, Buffer.from(bytes));
  return { ok: true, filePath: result.filePath };
});

ipcMain.handle('hyperos:save-folder', async (_event, payload) => {
  const { files } = payload || {};
  const result = await dialog.showOpenDialog({
    title: 'Chọn thư mục giải nén trực tiếp bộ cài ROM (.bat / scripts)',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (result.canceled || !result.filePaths?.[0]) {
    return { ok: false, canceled: true };
  }
  const targetDir = path.resolve(result.filePaths[0]);
  let writtenCount = 0;

  for (const file of files || []) {
    const cleanRel = String(file.path || '').replace(/^\/+/, '');
    if (!cleanRel || cleanRel.includes('..')) continue;
    const outPath = path.resolve(targetDir, cleanRel);
    if (!outPath.startsWith(targetDir + path.sep) && outPath !== targetDir) {
      continue;
    }
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, String(file.content || ''), 'utf8');
    writtenCount++;
  }

  await shell.openPath(targetDir);
  return { ok: true, folderPath: targetDir, writtenCount };
});
