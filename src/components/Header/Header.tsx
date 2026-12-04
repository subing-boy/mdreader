import React from 'react';
import { 
  FolderOpen, 
  FileText, 
  Save, 
  Plus, 
  PanelLeftClose, 
  PanelLeftOpen, 
  ListTree, 
  Moon, 
  Sun, 
  BookOpen 
} from 'lucide-react';
import './header.css';

interface HeaderProps {
  currentFileName: string | null;
  isDirty: boolean;
  isSaving: boolean;
  sidebarOpen: boolean;
  activeSidebarTab: 'files' | 'outline';
  currentTheme: 'github' | 'night' | 'newsprint';
  onToggleSidebar: () => void;
  onSetSidebarTab: (tab: 'files' | 'outline') => void;
  onOpenFolder: () => void;
  onOpenFile: () => void;
  onNewFile: () => void;
  onSave: () => void;
  onSelectTheme: (theme: 'github' | 'night' | 'newsprint') => void;
}

export const Header = React.memo<HeaderProps>(({
  currentFileName,
  isDirty,
  isSaving,
  sidebarOpen,
  activeSidebarTab,
  currentTheme,
  onToggleSidebar,
  onSetSidebarTab,
  onOpenFolder,
  onOpenFile,
  onNewFile,
  onSave,
  onSelectTheme,
}) => {
  return (
    <header className="typora-header">
      <div className="header-left">
        <button 
          className="icon-btn" 
          onClick={onToggleSidebar} 
          title={sidebarOpen ? "折叠侧边栏 (Ctrl+Shift+L)" : "展开侧边栏"}
        >
          {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </button>

        {sidebarOpen && (
          <div className="tab-group">
            <button
              className={`tab-btn ${activeSidebarTab === 'files' ? 'active' : ''}`}
              onClick={() => onSetSidebarTab('files')}
              title="文件树"
            >
              <FolderOpen size={15} />
              <span>文件</span>
            </button>
            <button
              className={`tab-btn ${activeSidebarTab === 'outline' ? 'active' : ''}`}
              onClick={() => onSetSidebarTab('outline')}
              title="大纲目录"
            >
              <ListTree size={15} />
              <span>大纲</span>
            </button>
          </div>
        )}

        <div className="header-actions">
          <button className="text-btn" onClick={onOpenFolder} title="打开本地文件夹">
            <FolderOpen size={15} />
            <span>打开文件夹</span>
          </button>
          <button className="text-btn" onClick={onOpenFile} title="打开 Markdown 文件">
            <FileText size={15} />
            <span>打开文件</span>
          </button>
          <button className="text-btn" onClick={onNewFile} title="新建 Markdown 文件">
            <Plus size={15} />
            <span>新建</span>
          </button>
        </div>
      </div>

      <div className="header-center">
        <span className="document-title">
          {currentFileName || '未打开文档'}
          {isDirty && <span className="dirty-dot" title="有未保存的修改">•</span>}
        </span>
      </div>

      <div className="header-right">
        <button 
          className={`save-btn ${isDirty ? 'dirty' : ''}`} 
          onClick={onSave} 
          disabled={isSaving || !currentFileName}
          title="保存文档 (Ctrl/Cmd + S)"
        >
          <Save size={15} />
          <span>{isSaving ? '正在保存...' : isDirty ? '保存 *' : '已保存'}</span>
        </button>

        <div className="theme-selector">
          <button
            className={`theme-chip ${currentTheme === 'github' ? 'active' : ''}`}
            onClick={() => onSelectTheme('github')}
            title="经典 Github 白"
          >
            <Sun size={14} />
          </button>
          <button
            className={`theme-chip ${currentTheme === 'newsprint' ? 'active' : ''}`}
            onClick={() => onSelectTheme('newsprint')}
            title="Newsprint 护眼纸质"
          >
            <BookOpen size={14} />
          </button>
          <button
            className={`theme-chip ${currentTheme === 'night' ? 'active' : ''}`}
            onClick={() => onSelectTheme('night')}
            title="Night 暗夜黑"
          >
            <Moon size={14} />
          </button>
        </div>
      </div>
    </header>
  );
});

Header.displayName = 'Header';
