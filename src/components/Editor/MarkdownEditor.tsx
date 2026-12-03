import React, { useEffect, useRef } from 'react';
import { Crepe } from '@milkdown/crepe';
import { replaceAll } from '@milkdown/utils';
import '@milkdown/crepe/theme/frame.css';
import './editor.css';

interface MarkdownEditorProps {
  content: string;
  theme: 'github' | 'night' | 'newsprint';
  onChange: (markdown: string) => void;
  onSaveShortcut?: () => void;
}

export const MarkdownEditor: React.FC<MarkdownEditorProps> = ({
  content,
  theme,
  onChange,
  onSaveShortcut,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const crepeRef = useRef<Crepe | null>(null);
  const isInternalChangeRef = useRef(false);
  const lastLoadedContentRef = useRef<string>('');

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize Milkdown Crepe Editor
    const crepe = new Crepe({
      root: containerRef.current,
      defaultValue: content,
    });

    crepe.on((listener) => {
      listener.markdownUpdated((_ctx, markdown, prevMarkdown) => {
        if (markdown !== prevMarkdown) {
          isInternalChangeRef.current = true;
          onChange(markdown);
        }
      });
    });

    crepe.create().then(() => {
      crepeRef.current = crepe;
      lastLoadedContentRef.current = content;
    });

    return () => {
      crepe.destroy().then(() => {
        crepeRef.current = null;
      });
    };
  }, []); // Run once on mount

  // Handle external content change (e.g. when opening a new file)
  useEffect(() => {
    if (!crepeRef.current) return;

    if (isInternalChangeRef.current) {
      isInternalChangeRef.current = false;
      return;
    }

    if (content !== lastLoadedContentRef.current) {
      lastLoadedContentRef.current = content;
      try {
        crepeRef.current.editor.action(replaceAll(content));
      } catch (err) {
        console.error('Failed to replace editor content:', err);
      }
    }
  }, [content]);

  // Handle global shortcuts inside editor (Ctrl+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (onSaveShortcut) {
          onSaveShortcut();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSaveShortcut]);

  return (
    <div className={`editor-wrapper theme-${theme}`}>
      <div className="typora-paper">
        <div ref={containerRef} className="milkdown-container" />
      </div>
    </div>
  );
};
