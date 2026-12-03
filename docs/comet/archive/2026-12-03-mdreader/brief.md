# 目标

模仿 Typora 构建一个极简、优雅的桌面端 Markdown 阅读与无缝编辑器应用 **mdreader**。具备无缝“所见即所得”（WYSIWYG）的 Markdown 编辑/阅读体验，支持管理本地文件树与大纲目录。

# 范围

1. **桌面应用框架 (Electron + React + Vite + TypeScript)**:
   - 搭建 Electron 主进程、Preload 脚本与 React 渲染进程架构。
   - 极简无边框/优雅边框原生窗口，沉浸式白纸阅读排版（Typora 风格）。

2. **本地文件系统交互 (IPC & File I/O)**:
   - 支持通过原生对话框打开本地文件夹或单文件。
   - 读取文件夹目录结构并递归显示在侧边栏。
   - 异步读取 Markdown 文件内容，并支持 Ctrl/Cmd + S 快捷键写回本地文件。

3. **所见即所得 Markdown 核心体验 (Editor)**:
   - 集成基于 ProseMirror 的 Markdown 编辑内核（Milkdown），实现 Typora 标志性的无缝渲染：输入 Markdown 标记后失去焦点自动渲染为富文本，光标置于其上时可直观编辑。
   - 支持 GFM 语法（标题、加粗、斜体、列表、任务列表、引用、表格、代码高亮等）。

4. **侧边栏与导航 (Sidebar & Outline)**:
   - 左侧侧边栏支持“文件列表树”与“文章大纲（TOC）”切换。
   - 点击文件树项平滑切换当前编辑/阅读文档。
   - 动态提取当前文档标题层级大纲，点击可快速跳转定位。

## 目录结构

### 新建
- `electron/`: Electron 主进程与 Preload 脚本
  - `main.ts`: 窗口创建、原生菜单、IPC 处理器（openFolder, readFile, saveFile 等）
  - `preload.ts`: 安全暴露文件操作 API 至渲染进程
- `src/`: React 渲染进程源码
  - `components/Editor/`: 所见即所得 Markdown 编辑组件及样式
  - `components/Sidebar/`: 文件树与目录大纲侧边栏
  - `components/Header/`: 极简顶部工具栏（打开文件夹、保存状态、大纲切换）
  - `styles/`: Typora 极简主题样式（Github / Newsprint 风格 CSS）
  - `types/`: IPC 与文件节点类型定义
- `package.json`, `vite.config.ts`, `tsconfig.json`: 项目构建与依赖配置

# 非目标

- 云端多端同步与账户登录系统（纯本地隐私安全模式）。
- 复杂的第三方插件市场与扩展插件运行时。
- 协作在线实时多人协同编辑（CRDT / OT）。

# 验收示例

1. **环境与应用运行**: 项目构建通过，执行开发或启动命令能拉起桌面窗口。
2. **本地文件操作**: 能够调用系统选择框打开指定目录，左侧侧边栏完整展示目录树；点击任意 `.md` 文件可在编辑区打开。
3. **Typora 核心无缝渲染**: 输入 `# 标题` 或 `**粗体**` 等 Markdown 标记，光标移开即渲染为富文本，光标进入可继续编辑；支持代码高亮与表格展示。
4. **保存变更**: 在编辑器中修改内容，按 Ctrl/Cmd + S 或通过保存功能，本地磁盘文件内容被正确更新。
5. **大纲导航**: 切换至大纲面板时，自动根据 Markdown 标题渲染文档结构，点击可快速跳转。
