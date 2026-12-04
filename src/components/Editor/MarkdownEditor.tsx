import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { Crepe } from '@milkdown/crepe';
import { replaceAll } from '@milkdown/utils';
import '@milkdown/crepe/theme/frame.css';
import './editor.css';

export interface MarkdownEditorRef {
  getMarkdown: () => string;
}

interface MarkdownEditorProps {
  initialContent: string;
  theme: 'github' | 'night' | 'newsprint';
  onDocChange?: () => void;
  onDebouncedChange?: (markdown: string) => void;
  onSaveShortcut?: () => void;
}

export const MarkdownEditor = forwardRef<MarkdownEditorRef, MarkdownEditorProps>(({
  initialContent,
  theme,
  onDocChange,
  onDebouncedChange,
  onSaveShortcut,
}, ref) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const crepeRef = useRef<Crepe | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLoadedContentRef = useRef<string>('');

  useImperativeHandle(ref, () => ({
    getMarkdown: () => {
      if (crepeRef.current) {
        return crepeRef.current.getMarkdown();
      }
      return lastLoadedContentRef.current;
    },
  }), []);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize Milkdown Crepe Editor with P0 feature pruning
    const crepe = new Crepe({
      root: containerRef.current,
      defaultValue: initialContent,
      features: {
        [Crepe.Feature.AI]: false,
        [Crepe.Feature.Latex]: false,
        [Crepe.Feature.CodeMirror]: false,
      },
    });

    crepe.on((listener) => {
      listener.markdownUpdated((_ctx, markdown, prevMarkdown) => {
        if (markdown !== prevMarkdown) {
          lastLoadedContentRef.current = markdown;
          if (onDocChange) {
            onDocChange();
          }

          if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
          }
          debounceTimerRef.current = setTimeout(() => {
            if (onDebouncedChange) {
              onDebouncedChange(markdown);
            }
          }, 350);
        }
      });
    });

    crepe.create().then(() => {
      crepeRef.current = crepe;
      lastLoadedContentRef.current = initialContent;
    });

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      crepe.destroy().then(() => {
        crepeRef.current = null;
      });
    };
  }, []);

  // Update editor content when external document changes
  useEffect(() => {
    if (!crepeRef.current) return;

    if (initialContent !== lastLoadedContentRef.current) {
      lastLoadedContentRef.current = initialContent;
      try {
        crepeRef.current.editor.action(replaceAll(initialContent));
      } catch (err) {
        console.error('Failed to replace editor content:', err);
      }
    }
  }, [initialContent]);

  // Handle Ctrl+S inside editor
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
});

MarkdownEditor.displayName = 'MarkdownEditor';
