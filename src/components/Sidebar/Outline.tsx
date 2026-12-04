import React from 'react';
import { HeadingItem } from '../../types/electron';
import { Hash } from 'lucide-react';

interface OutlineProps {
  headings: HeadingItem[];
  onSelectHeading: (heading: HeadingItem) => void;
}

export const Outline = React.memo<OutlineProps>(({ headings, onSelectHeading }) => {
  if (headings.length === 0) {
    return (
      <div className="sidebar-empty">
        <p>暂无大纲</p>
        <span>在文档中添加标题（如 # 标题）即可在此展示目录结构</span>
      </div>
    );
  }

  return (
    <div className="outline-container">
      {headings.map((heading) => (
        <div
          key={heading.id}
          className={`outline-item level-${heading.level}`}
          style={{ paddingLeft: `${(heading.level - 1) * 14 + 14}px` }}
          onClick={() => onSelectHeading(heading)}
          title={heading.text}
        >
          <Hash size={12} className="heading-icon" />
          <span className="heading-text">{heading.text}</span>
        </div>
      ))}
    </div>
  );
});

Outline.displayName = 'Outline';
