import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Plus, Copy, Trash2, ChevronUp, ChevronDown, Layout } from 'lucide-react';
import { NotePage, PageTemplate } from '../types';
import {
  renderStroke,
  renderShape,
  renderTextBox,
  renderPageTemplate,
} from '../canvas/strokeRenderer';

interface PageNavigatorProps {
  pages: NotePage[];
  activeIndex: number;
  notebookId: string;
  onSelectPage: (index: number) => void;
  onAddPage: () => void;
  onDuplicatePage: (index: number) => void;
  onDeletePage: (index: number) => void;
  onMovePage: (from: number, to: number) => void;
  onChangeTemplate: (index: number, template: PageTemplate) => void;
}

const THUMB_W = 60;
const THUMB_H = 85;

function renderPageThumb(canvas: HTMLCanvasElement, page: NotePage) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  canvas.width = THUMB_W * dpr;
  canvas.height = THUMB_H * dpr;
  canvas.style.width = `${THUMB_W}px`;
  canvas.style.height = `${THUMB_H}px`;

  const scaleX = (THUMB_W * dpr) / page.width;
  const scaleY = (THUMB_H * dpr) / page.height;
  const scale = Math.min(scaleX, scaleY);

  const transform = { scale, translateX: 0, translateY: 0 };

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  renderPageTemplate(ctx, page.template, page.width, page.height, transform);
  page.strokes.forEach((s) => renderStroke(ctx, s, transform));
  page.textBoxes.forEach((tb) => renderTextBox(ctx, tb, transform));
  page.shapes.forEach((sh) => renderShape(ctx, sh, transform));
}

const TEMPLATES: PageTemplate[] = ['blank', 'ruled', 'grid', 'dotted', 'cornell', 'isometric'];

interface ContextMenu {
  index: number;
  x: number;
  y: number;
}

const PageThumb: React.FC<{
  page: NotePage;
  index: number;
  isActive: boolean;
  onSelect: () => void;
  onLongPress: (e: React.MouseEvent | React.TouchEvent, index: number) => void;
}> = ({ page, index, isActive, onSelect, onLongPress }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (canvasRef.current) {
      renderPageThumb(canvasRef.current, page);
    }
  }, [page]);

  const handleMouseDown = (e: React.MouseEvent) => {
    longPressTimer.current = setTimeout(() => {
      onLongPress(e, index);
    }, 500);
  };

  const handleMouseUp = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
  };

  return (
    <button
      onClick={onSelect}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all ${
        isActive
          ? 'bg-brand-accent/10 ring-2 ring-brand-accent'
          : 'hover:bg-dark-card/60'
      }`}
    >
      <canvas
        ref={canvasRef}
        className="rounded-lg shadow-md"
        style={{ width: THUMB_W, height: THUMB_H }}
      />
      <span className="text-[10px] text-dark-muted font-mono">{index + 1}</span>
    </button>
  );
};

export const PageNavigator: React.FC<PageNavigatorProps> = ({
  pages,
  activeIndex,
  notebookId,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onChangeTemplate,
}) => {
  const [contextMenu, setContextMenu] = useState<ContextMenu | null>(null);
  const [showTemplateFor, setShowTemplateFor] = useState<number | null>(null);

  const handleLongPress = useCallback(
    (e: React.MouseEvent | React.TouchEvent, index: number) => {
      e.preventDefault();
      const rect = (e.target as HTMLElement).getBoundingClientRect();
      setContextMenu({ index, x: rect.right + 4, y: rect.top });
    },
    []
  );

  const closeMenu = () => {
    setContextMenu(null);
    setShowTemplateFor(null);
  };

  return (
    <div className="relative flex flex-col items-center gap-2 py-3 px-1 h-full overflow-y-auto bg-dark-surface/80 border-r border-dark-border/60 w-20 flex-shrink-0">
      {pages.map((page, idx) => (
        <PageThumb
          key={page.id}
          page={page}
          index={idx}
          isActive={idx === activeIndex}
          onSelect={() => onSelectPage(idx)}
          onLongPress={handleLongPress}
        />
      ))}

      {/* Add page button */}
      <button
        onClick={onAddPage}
        className="mt-2 w-14 h-10 flex items-center justify-center rounded-xl border-2 border-dashed border-dark-border/60 text-dark-muted hover:text-brand-accent hover:border-brand-accent/60 transition-all"
        title="Add page"
      >
        <Plus className="w-4 h-4" />
      </button>

      {/* Context menu */}
      {contextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={closeMenu}
          />
          <div
            className="fixed z-50 bg-dark-card border border-dark-border rounded-xl shadow-2xl overflow-hidden min-w-[170px]"
            style={{ left: contextMenu.x, top: contextMenu.y }}
          >
            <button
              onClick={() => {
                onDuplicatePage(contextMenu.index);
                closeMenu();
              }}
              className="w-full px-4 py-2.5 text-xs text-left text-dark-muted hover:text-white hover:bg-dark-surface flex items-center gap-2"
            >
              <Copy className="w-3 h-3" /> Duplicate Page
            </button>
            <button
              onClick={() => {
                if (contextMenu.index > 0)
                  onMovePage(contextMenu.index, contextMenu.index - 1);
                closeMenu();
              }}
              className="w-full px-4 py-2.5 text-xs text-left text-dark-muted hover:text-white hover:bg-dark-surface flex items-center gap-2"
            >
              <ChevronUp className="w-3 h-3" /> Move Up
            </button>
            <button
              onClick={() => {
                onMovePage(contextMenu.index, contextMenu.index + 1);
                closeMenu();
              }}
              className="w-full px-4 py-2.5 text-xs text-left text-dark-muted hover:text-white hover:bg-dark-surface flex items-center gap-2"
            >
              <ChevronDown className="w-3 h-3" /> Move Down
            </button>
            <button
              onClick={() => setShowTemplateFor(contextMenu.index)}
              className="w-full px-4 py-2.5 text-xs text-left text-dark-muted hover:text-white hover:bg-dark-surface flex items-center gap-2"
            >
              <Layout className="w-3 h-3" /> Change Template
            </button>
            <div className="h-px bg-dark-border/60" />
            <button
              onClick={() => {
                onDeletePage(contextMenu.index);
                closeMenu();
              }}
              className="w-full px-4 py-2.5 text-xs text-left text-red-400 hover:text-red-300 hover:bg-dark-surface flex items-center gap-2"
            >
              <Trash2 className="w-3 h-3" /> Delete Page
            </button>
          </div>
        </>
      )}

      {/* Template submenu */}
      {showTemplateFor !== null && (
        <>
          <div className="fixed inset-0 z-50" onClick={closeMenu} />
          <div
            className="fixed z-50 bg-dark-card border border-dark-border rounded-xl shadow-2xl overflow-hidden min-w-[140px]"
            style={{ left: (contextMenu?.x ?? 80) + 175, top: contextMenu?.y ?? 0 }}
          >
            {TEMPLATES.map((tmpl) => (
              <button
                key={tmpl}
                onClick={() => {
                  onChangeTemplate(showTemplateFor, tmpl);
                  closeMenu();
                }}
                className="w-full px-4 py-2 text-xs text-left text-dark-muted hover:text-white hover:bg-dark-surface capitalize"
              >
                {tmpl}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
