export interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileItem[];
}

export interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

export interface ElectronAPI {
  openFolder: () => Promise<{ path: string; tree: FileItem[] } | null>;
  openFile: () => Promise<{ path: string; name: string; content: string } | null>;
  readDirectory: (dirPath: string) => Promise<FileItem[]>;
  readFile: (filePath: string) => Promise<string>;
  saveFile: (filePath: string, content: string) => Promise<boolean>;
  createFile: (folderPath: string, fileName: string) => Promise<{ path: string; name: string } | null>;
  showInFolder?: (filePath: string) => Promise<void>;
  onMenuAction?: (callback: (action: string) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
