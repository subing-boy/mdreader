import { app, BrowserWindow, ipcMain, dialog, Menu, shell } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

let mainWindow: BrowserWindow | null = null;

interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  children?: FileItem[];
}

async function readDirTree(dirPath: string, maxDepth: number = 4, currentDepth: number = 0): Promise<FileItem[]> {
  if (currentDepth > maxDepth) return [];
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    const items: FileItem[] = [];

    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }

      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        const children = await readDirTree(fullPath, maxDepth, currentDepth + 1);
        items.push({
          name: entry.name,
          path: fullPath,
          isDirectory: true,
          children,
        });
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (['.md', '.markdown', '.mdown', '.mkd', '.txt'].includes(ext)) {
          items.push({
            name: entry.name,
            path: fullPath,
            isDirectory: false,
          });
        }
      }
    }

    // Sort: directories first, then alphabetical
    return items.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
    });
  } catch (err) {
    console.error('Failed to read directory:', dirPath, err);
    return [];
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 500,
    title: 'mdreader - Typora Style Markdown Reader',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
    backgroundColor: '#ffffff',
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Setup application menu
  const menuTemplate: Electron.MenuItemConstructorOptions[] = [
    {
      label: '文件 (File)',
      submenu: [
        {
          label: '新建文件 (New File)',
          accelerator: 'CmdOrCtrl+N',
          click: () => mainWindow?.webContents.send('menu:action', 'new-file'),
        },
        {
          label: '打开文件... (Open File)',
          accelerator: 'CmdOrCtrl+O',
          click: () => mainWindow?.webContents.send('menu:action', 'open-file'),
        },
        {
          label: '打开文件夹... (Open Folder)',
          accelerator: 'CmdOrCtrl+Shift+O',
          click: () => mainWindow?.webContents.send('menu:action', 'open-folder'),
        },
        { type: 'separator' },
        {
          label: '保存 (Save)',
          accelerator: 'CmdOrCtrl+S',
          click: () => mainWindow?.webContents.send('menu:action', 'save-file'),
        },
        { type: 'separator' },
        { role: 'quit', label: '退出 (Exit)' },
      ],
    },
    {
      label: '编辑 (Edit)',
      submenu: [
        { role: 'undo', label: '撤销' },
        { role: 'redo', label: '重做' },
        { type: 'separator' },
        { role: 'cut', label: '剪切' },
        { role: 'copy', label: '复制' },
        { role: 'paste', label: '粘贴' },
        { role: 'selectAll', label: '全选' },
      ],
    },
    {
      label: '视图 (View)',
      submenu: [
        {
          label: '切换侧边栏 (Toggle Sidebar)',
          accelerator: 'CmdOrCtrl+Shift+L',
          click: () => mainWindow?.webContents.send('menu:action', 'toggle-sidebar'),
        },
        {
          label: '切换大纲 (Toggle Outline)',
          accelerator: 'CmdOrCtrl+Shift+1',
          click: () => mainWindow?.webContents.send('menu:action', 'toggle-outline'),
        },
        { type: 'separator' },
        { role: 'reload', label: '重新加载' },
        { role: 'toggleDevTools', label: '开发者工具' },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(menuTemplate);
  Menu.setApplicationMenu(menu);
}

// IPC Handlers
ipcMain.handle('dialog:openFolder', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const folderPath = result.filePaths[0];
  const tree = await readDirTree(folderPath);
  return { path: folderPath, tree };
});

ipcMain.handle('dialog:openFile', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Markdown Documents', extensions: ['md', 'markdown', 'mdown', 'mkd', 'txt'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const filePath = result.filePaths[0];
  const content = await fs.promises.readFile(filePath, 'utf-8');
  return {
    path: filePath,
    name: path.basename(filePath),
    content,
  };
});

ipcMain.handle('fs:readDirectory', async (_, dirPath: string) => {
  return await readDirTree(dirPath);
});

ipcMain.handle('fs:readFile', async (_, filePath: string) => {
  return await fs.promises.readFile(filePath, 'utf-8');
});

ipcMain.handle('fs:saveFile', async (_, filePath: string, content: string) => {
  await fs.promises.writeFile(filePath, content, 'utf-8');
  return true;
});

ipcMain.handle('fs:createFile', async (_, folderPath: string, fileName: string) => {
  const cleanName = fileName.endsWith('.md') ? fileName : `${fileName}.md`;
  const filePath = path.join(folderPath, cleanName);
  if (!fs.existsSync(filePath)) {
    await fs.promises.writeFile(filePath, '# ' + cleanName.replace(/\.md$/, '') + '\n\n', 'utf-8');
  }
  return { path: filePath, name: cleanName };
});

ipcMain.handle('shell:showInFolder', async (_, filePath: string) => {
  shell.showItemInFolder(filePath);
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
