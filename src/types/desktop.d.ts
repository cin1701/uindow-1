export interface HyperOsDesktopBridge {
  isDesktop: boolean;
  platform: string;
  readConnectedAdbDevice: () => Promise<{
    ok: boolean;
    deviceLabel?: string;
    buildPropText?: string;
    packageListText?: string;
    error?: string;
  }>;
  checkFastbootDevice: () => Promise<{
    ok: boolean;
    deviceId?: string;
    productCodename?: string | null;
    error?: string;
  }>;
  saveZipToDisk: (
    defaultName: string,
    bytes: Uint8Array
  ) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>;
  saveFilesToFolder: (
    files: Array<{ path: string; content: string }>
  ) => Promise<{
    ok: boolean;
    folderPath?: string;
    writtenCount?: number;
    canceled?: boolean;
  }>;
}

declare global {
  interface Window {
    hyperosDesktop?: HyperOsDesktopBridge;
  }
}

export {};
