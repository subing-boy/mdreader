import React, { useState } from 'react';
import { ChevronRight, ChevronDown, Folder, FolderOpen, FileText, Plus } from 'lucide-react';
import { FileItem } from '../../types/electron';

interface FileTreeProps {
  items: FileItem[];
  activeFilePath: string | null;
  onSelectFile: (path: string, name: string) => void;
  onCreateFile?: (parentPath: string) => void;
}

interface FileTreeItemProps {
  item: FileItem;
  level: number;
  activeFilePath: string | null;
  onSelectFile: (path: string, name: string) => void;
  onCreateFile?: (parentPath: string) => void;
}

const FileTreeItem: React.FC<FileTreeItemProps> = ({
  item,
  level,
  activeFilePath,
  onSelectFile,
  onCreateFile,
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const isActive = activeFilePath === item.path;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.isDirectory) {
      setIsOpen(!isOpen);
    } else {
      onSelectFile(item.path, item.name);
    }
  };

  const handleNewFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onCreateFile && item.isDirectory) {
      onCreateFile(item.path);
    }
  };

  return (
    <div className="file-tree-node">
      <div
        className={`file-tree-item ${isActive ? 'active' : ''}`}
        style={{ paddingLeft: `${level * 16 + 12}px` }}
        onClick={handleClick}
        title={item.path}
      >
        <span className="item-icon-box">
          {item.isDirectory ? (
            <>
              {isOpen ? <ChevronDown size={14} className="chevron" /> : <ChevronRight size={14} className="chevron" />}
              {isOpen ? <FolderOpen size={16} className="folder-icon" /> : <Folder size={16} className="folder-icon" />}
            </>
          ) : (
            <FileText size={15} className="file-icon" />
          )}
        </span>
        <span className="item-label">{item.name}</span>

        {item.isDirectory && onCreateFile && (
          <button className="add-file-action" onClick={handleNewFile} title="在当前文件夹新建文档">
            <Plus size={12} />
          </button>
        )}
      </div>

      {item.isDirectory && isOpen && item.children && item.children.length > 0 && (
        <div className="file-tree-children">
          {item.children.map((child) => (
            <FileTreeItem
              key={child.path}
              item={child}
              level={level + 1}
              activeFilePath={activeFilePath}
              onSelectFile={onSelectFile}
              onCreateFile={onCreateFile}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const FileTree = React.memo<FileTreeProps>(({
  items,
  activeFilePath,
  onSelectFile,
  onCreateFile,
}) => {
  if (items.length === 0) {
    return (
      <div className="sidebar-empty">
        <p>暂无文件</p>
        <span>请点击上方“打开文件夹”加载本地 Markdown</span>
      </div>
    );
  }

  return (
    <div className="file-tree-container">
      {items.map((item) => (
        <FileTreeItem
          key={item.path}
          item={item}
          level={0}
          activeFilePath={activeFilePath}
          onSelectFile={onSelectFile}
          onCreateFile={onCreateFile}
        />
      ))}
    </div>
  );
});

FileTree.displayName = 'FileTree';
