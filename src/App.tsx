import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header/Header';
import { FileTree } from './components/Sidebar/FileTree';
import { Outline } from './components/Sidebar/Outline';
import { MarkdownEditor, MarkdownEditorRef } from './components/Editor/MarkdownEditor';
import { fileSystem, DEMO_FILES, DEMO_TREE } from './utils/fileSystem';
import { extractHeadings } from './utils/tocExtractor';
import { FileItem, HeadingItem } from './types/electron';
import './styles/typora-theme.css';
import './styles/app.css';

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'github' | 'night' | 'newsprint'>('github');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<'files' | 'outline'>('files');
  
  const [fileTree, setFileTree] = useState<FileItem[]>(DEMO_TREE);
  const [currentFilePath, setCurrentFilePath] = useState<string | null>('/demo/Typora-Features.md');
  const [currentFileName, setCurrentFileName] = useState<string | null>('Typora-Features.md');
  const [initialContent, setInitialContent] = useState<string>(DEMO_FILES['/demo/Typora-Features.md'] || '');
  const [headings, setHeadings] = useState<HeadingItem[]>(() => extractHeadings(DEMO_FILES['/demo/Typora-Features.md'] || ''));
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const editorRef = useRef<MarkdownEditorRef | null>(null);

  // Sync theme to root element dataset
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Handle Save File: pull markdown directly from editorRef
  const handleSave = useCallback(async () => {
    if (!currentFilePath) return;
    setIsSaving(true);
    try {
      const currentMarkdown = editorRef.current?.getMarkdown() ?? initialContent;
      await fileSystem.saveFile(currentFilePath, currentMarkdown);
      setIsDirty(false);
    } catch (err) {
      console.error('Failed to save file:', err);
    } finally {
      setIsSaving(false);
    }
  }, [currentFilePath, initialContent]);

  // Handle Open Folder
  const handleOpenFolder = useCallback(async () => {
    try {
      const res = await fileSystem.openFolder();
      if (res && res.tree.length > 0) {
        setFileTree(res.tree);
        const findFirstFile = (items: FileItem[]): FileItem | null => {
          for (const item of items) {
            if (!item.isDirectory) return item;
            if (item.children) {
              const found = findFirstFile(item.children);
              if (found) return found;
            }
          }
          return null;
        };
        const first = findFirstFile(res.tree);
        if (first) {
          const fileContent = await fileSystem.readFile(first.path);
          setCurrentFilePath(first.path);
          setCurrentFileName(first.name);
          setInitialContent(fileContent);
          setHeadings(extractHeadings(fileContent));
          setIsDirty(false);
        }
      }
    } catch (err) {
      console.error('Error opening folder:', err);
    }
  }, []);

  // Handle Open File
  const handleOpenFile = useCallback(async () => {
    try {
      const res = await fileSystem.openFile();
      if (res) {
        setCurrentFilePath(res.path);
        setCurrentFileName(res.name);
        setInitialContent(res.content);
        setHeadings(extractHeadings(res.content));
        setIsDirty(false);
      }
    } catch (err) {
      console.error('Error opening file:', err);
    }
  }, []);

  // Handle Select File from Tree
  const handleSelectFile = useCallback(async (path: string, name: string) => {
    if (path === currentFilePath) return;
    if (isDirty) {
      const confirmLeave = window.confirm('当前文档有未保存的更改，确认切换吗？');
      if (!confirmLeave) return;
    }

    try {
      const fileContent = await fileSystem.readFile(path);
      setCurrentFilePath(path);
      setCurrentFileName(name);
      setInitialContent(fileContent);
      setHeadings(extractHeadings(fileContent));
      setIsDirty(false);
    } catch (err) {
      console.error('Failed to read file:', path, err);
    }
  }, [currentFilePath, isDirty]);

  // Handle New File
  const handleNewFile = useCallback(async (parentFolder?: string) => {
    const targetFolder = parentFolder || (currentFilePath ? currentFilePath.substring(0, currentFilePath.lastIndexOf('/')) : '/');
    const fileName = window.prompt('请输入新 Markdown 文档名称:', '未命名.md');
    if (!fileName) return;

    try {
      const created = await fileSystem.createFile(targetFolder, fileName);
      if (created) {
        setCurrentFilePath(created.path);
        setCurrentFileName(created.name);
        const newContent = await fileSystem.readFile(created.path);
        setInitialContent(newContent);
        setHeadings(extractHeadings(newContent));
        setIsDirty(false);

        const updatedFolder = await fileSystem.openFolder();
        if (updatedFolder) {
          setFileTree(updatedFolder.tree);
        }
      }
    } catch (err) {
      console.error('Failed to create file:', err);
    }
  }, [currentFilePath]);

  // Handle Clicking on an Outline Heading
  const handleSelectHeading = useCallback((heading: HeadingItem) => {
    const paper = document.querySelector('.milkdown-container');
    if (!paper) return;

    const headingElements = paper.querySelectorAll('h1, h2, h3, h4, h5, h6');
    for (let i = 0; i < headingElements.length; i++) {
      const el = headingElements[i];
      if (el.textContent?.trim().toLowerCase().includes(heading.text.toLowerCase())) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
    }
  }, []);

  // Debounced handler to update outline only when typing pauses
  const handleDebouncedContentChange = useCallback((latestMarkdown: string) => {
    setHeadings(extractHeadings(latestMarkdown));
  }, []);

  // Lightweight immediate change handler just for dirty indicator
  const handleDocChange = useCallback(() => {
    setIsDirty(true);
  }, []);

  // Bind Native Menu actions from Electron
  useEffect(() => {
    if (window.electronAPI?.onMenuAction) {
      const unsubscribe = window.electronAPI.onMenuAction((action) => {
        switch (action) {
          case 'new-file':
            handleNewFile();
            break;
          case 'open-file':
            handleOpenFile();
            break;
          case 'open-folder':
            handleOpenFolder();
            break;
          case 'save-file':
            handleSave();
            break;
          case 'toggle-sidebar':
            setSidebarOpen((prev) => !prev);
            break;
          case 'toggle-outline':
            setSidebarOpen(true);
            setSidebarTab((prev) => (prev === 'outline' ? 'files' : 'outline'));
            break;
        }
      });
      return () => unsubscribe();
    }
  }, [handleNewFile, handleOpenFile, handleOpenFolder, handleSave]);

  return (
    <div className="typora-app-container">
      <Header
        currentFileName={currentFileName}
        isDirty={isDirty}
        isSaving={isSaving}
        sidebarOpen={sidebarOpen}
        activeSidebarTab={sidebarTab}
        currentTheme={theme}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        onSetSidebarTab={(tab) => setSidebarTab(tab)}
        onOpenFolder={handleOpenFolder}
        onOpenFile={handleOpenFile}
        onNewFile={() => handleNewFile()}
        onSave={handleSave}
        onSelectTheme={(t) => setTheme(t)}
      />

      <div className="typora-body-layout">
        {sidebarOpen && (
          <aside className="sidebar-container">
            {sidebarTab === 'files' ? (
              <FileTree
                items={fileTree}
                activeFilePath={currentFilePath}
                onSelectFile={handleSelectFile}
                onCreateFile={(parent) => handleNewFile(parent)}
              />
            ) : (
              <Outline headings={headings} onSelectHeading={handleSelectHeading} />
            )}
          </aside>
        )}

        <main className="editor-main-area">
          <MarkdownEditor
            ref={editorRef}
            initialContent={initialContent}
            theme={theme}
            onDocChange={handleDocChange}
            onDebouncedChange={handleDebouncedContentChange}
            onSaveShortcut={handleSave}
          />
        </main>
      </div>
    </div>
  );
};

export default App;
