import { FileItem } from '../types/electron';

// Demo files for web preview / fallback
export const DEMO_FILES: Record<string, string> = {
  '/demo/Typora-Features.md': `# Typora 风格所见即所得编辑器

欢迎使用 **mdreader**！这是一个深度模仿 Typora 体验的现代化 Markdown 阅读与编辑器。

## 核心特性

- **所见即所得 (WYSIWYG)**: 无需分屏对比，实时渲染，聚焦文本本身。
- **智能块级元素**: 输入 Markdown 标记后失去焦点自动渲染为格式化文本。
- **大纲导航**: 自动提取文章标题并在左侧生成目录大纲，点击即可定位。
- **本地文件管理**: 支持打开本地文件夹，管理并切换 Markdown 文档。

---

## 常用排版演示

### 1. 任务列表 (Task Lists)
- [x] 支持标题渲染与自动折叠
- [x] 支持 GFM 表格与对齐
- [x] 代码高亮与行号
- [ ] 导出 PDF 与 HTML 打印

### 2. 引用 (Blockquote)
> "Writing is the painting of the voice."
> — Voltaire

### 3. 表格 (GFM Tables)

| 功能 | mdreader | 传统编辑器 |
| :--- | :---: | :---: |
| 极简无边框 | ✅ | ❌ |
| 无缝渲染 | ✅ | ❌ |
| 大纲目录 | ✅ | ✅ |
| 本地文件读写 | ✅ | ✅ |

### 4. 代码高亮 (Code Blocks)

\`\`\`typescript
interface MarkdownDocument {
  title: string;
  wordCount: number;
  headings: string[];
}

function renderTyporaStyle(doc: MarkdownDocument): void {
  console.log(\`Rendering \${doc.title} with pure elegance.\`);
}
\`\`\`

---

*按 \`Ctrl + S\` 可以随时保存当前修改！*
`,

  '/demo/README.md': `# 关于 mdreader

**mdreader** 是一款专注于沉浸式阅读与无干扰写作的 Markdown 工具。

### 快捷键支持
- **Ctrl / Cmd + S**: 保存当前修改
- **Ctrl / Cmd + N**: 新建文档
- **Ctrl / Cmd + O**: 打开本地文件
- **Ctrl / Cmd + Shift + O**: 打开本地文件夹

祝你写作愉快！
`,

  '/demo/QuickStart.md': `# 快速上手指南

1. **新建或打开文档**: 点击左上角的“打开文件夹”或“打开文件”按钮。
2. **编辑文档**: 直接在中央白纸区域输入文字。
3. **查看大纲**: 点击顶部的“大纲”图标切换左侧侧边栏，即可查阅长文目录。
`
};

export const DEMO_TREE: FileItem[] = [
  {
    name: 'demo',
    path: '/demo',
    isDirectory: true,
    children: [
      { name: 'Typora-Features.md', path: '/demo/Typora-Features.md', isDirectory: false },
      { name: 'README.md', path: '/demo/README.md', isDirectory: false },
      { name: 'QuickStart.md', path: '/demo/QuickStart.md', isDirectory: false },
    ],
  },
];

class FileSystemService {
  private inMemoryStorage: Map<string, string> = new Map(Object.entries(DEMO_FILES));

  isElectron(): boolean {
    return typeof window !== 'undefined' && !!window.electronAPI;
  }

  async openFolder(): Promise<{ path: string; tree: FileItem[] } | null> {
    if (this.isElectron()) {
      return await window.electronAPI!.openFolder();
    }
    // Web Fallback: Try File System Access API if supported
    if ('showDirectoryPicker' in window) {
      try {
        const dirHandle = await (window as any).showDirectoryPicker();
        const tree = await this.readWebDirectory(dirHandle, dirHandle.name);
        return { path: dirHandle.name, tree };
      } catch (e) {
        console.warn('User cancelled directory picker or not supported', e);
      }
    }
    // Fallback to demo tree
    return { path: '/demo', tree: DEMO_TREE };
  }

  async openFile(): Promise<{ path: string; name: string; content: string } | null> {
    if (this.isElectron()) {
      return await window.electronAPI!.openFile();
    }
    if ('showOpenFilePicker' in window) {
      try {
        const [fileHandle] = await (window as any).showOpenFilePicker({
          types: [
            {
              description: 'Markdown Files',
              accept: { 'text/markdown': ['.md', '.markdown', '.txt'] },
            },
          ],
        });
        const file = await fileHandle.getFile();
        const content = await file.text();
        this.inMemoryStorage.set(file.name, content);
        return { path: file.name, name: file.name, content };
      } catch (e) {
        console.warn('User cancelled file picker', e);
      }
    }
    return {
      path: '/demo/Typora-Features.md',
      name: 'Typora-Features.md',
      content: this.inMemoryStorage.get('/demo/Typora-Features.md') || '',
    };
  }

  async readFile(filePath: string): Promise<string> {
    if (this.isElectron()) {
      return await window.electronAPI!.readFile(filePath);
    }
    return this.inMemoryStorage.get(filePath) || '';
  }

  async saveFile(filePath: string, content: string): Promise<boolean> {
    if (this.isElectron()) {
      return await window.electronAPI!.saveFile(filePath, content);
    }
    this.inMemoryStorage.set(filePath, content);
    return true;
  }

  async createFile(folderPath: string, fileName: string): Promise<{ path: string; name: string } | null> {
    const cleanName = fileName.endsWith('.md') ? fileName : `${fileName}.md`;
    if (this.isElectron()) {
      return await window.electronAPI!.createFile(folderPath, cleanName);
    }
    const fullPath = `${folderPath}/${cleanName}`;
    const initialContent = `# ${cleanName.replace(/\.md$/, '')}\n\n`;
    this.inMemoryStorage.set(fullPath, initialContent);
    return { path: fullPath, name: cleanName };
  }

  private async readWebDirectory(dirHandle: any, parentPath: string): Promise<FileItem[]> {
    const items: FileItem[] = [];
    for await (const entry of dirHandle.values()) {
      const entryPath = `${parentPath}/${entry.name}`;
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      if (entry.kind === 'directory') {
        const children = await this.readWebDirectory(entry, entryPath);
        items.push({ name: entry.name, path: entryPath, isDirectory: true, children });
      } else if (entry.kind === 'file') {
        if (entry.name.endsWith('.md') || entry.name.endsWith('.txt')) {
          items.push({ name: entry.name, path: entryPath, isDirectory: false });
        }
      }
    }
    return items.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });
  }
}

export const fileSystem = new FileSystemService();
