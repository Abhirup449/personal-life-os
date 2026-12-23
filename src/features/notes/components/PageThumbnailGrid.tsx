import React, { useState, useMemo } from 'react';
import {
  X,
  Plus,
  Star,
  Copy,
  Trash2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Upload,
  LayoutGrid,
} from 'lucide-react';
import { NotePage, PageTemplate } from '../types';

interface PageThumbnailGridProps {
  pages: NotePage[];
  activePageIndex: number;
  notebookTitle: string;
  onSelectPage: (index: number) => void;
  onAddPage: () => void;
  onDuplicatePage: (index: number) => void;
  onDeletePage: (index: number) => void;
  onMovePage: (from: number, to: number) => void;
  onToggleBookmark: (index: number) => void;
  onImportPdf: () => void;
  onClose: () => void;
}

export const PageThumbnailGrid: React.FC<PageThumbnailGridProps> = ({
  pages,
  activePageIndex,
  notebookTitle,
  onSelectPage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onToggleBookmark,
  onImportPdf,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | 'bookmarked' | 'pdf'>('all');

  const bookmarkedCount = useMemo(
    () => pages.filter((p) => p.bookmarked).length,
    [pages]
  );
  const pdfCount = useMemo(
    () => pages.filter((p) => p.backgroundImage || p.pdfDocumentName).length,
    [pages]
  );

  const filteredPages = useMemo(() => {
    return pages
      .map((p, index) => ({ page: p, originalIndex: index }))
      .filter(({ page }) => {
        if (filter === 'bookmarked') return !!page.bookmarked;
        if (filter === 'pdf') return !!(page.backgroundImage || page.pdfDocumentName);
        return true;
      });
  }, [pages, filter]);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col select-none animate-in fade-in duration-150">
      {/* Header */}
      <header className="h-16 border-b border-dark-border/80 px-6 flex items-center justify-between shrink-0 bg-dark-surface/90">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-brand-accent/15 border border-brand-accent/30 flex items-center justify-center text-brand-accent">
            <LayoutGrid className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{notebookTitle}</span>
              <span className="text-xs text-dark-muted font-normal">
                ({pages.length} {pages.length === 1 ? 'page' : 'pages'})
              </span>
            </h2>
            <p className="text-[11px] text-dark-muted">Page Manager & Outline</p>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center rounded-xl bg-dark-card border border-dark-border p-1 text-xs">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg font-medium transition-colors ${
              filter === 'all'
                ? 'bg-brand-accent text-dark-bg font-bold shadow-sm'
                : 'text-dark-muted hover:text-white'
            }`}
          >
            All ({pages.length})
          </button>
          <button
            onClick={() => setFilter('bookmarked')}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg font-medium transition-colors ${
              filter === 'bookmarked'
                ? 'bg-amber-400 text-dark-bg font-bold shadow-sm'
                : 'text-dark-muted hover:text-white'
            }`}
          >
            <Star className="w-3 h-3 fill-current" />
            <span>Bookmarked ({bookmarkedCount})</span>
          </button>
          <button
            onClick={() => setFilter('pdf')}
            className={`flex items-center gap-1 px-3 py-1 rounded-lg font-medium transition-colors ${
              filter === 'pdf'
                ? 'bg-cyan-400 text-dark-bg font-bold shadow-sm'
                : 'text-dark-muted hover:text-white'
            }`}
          >
            <FileText className="w-3 h-3" />
            <span>PDF Pages ({pdfCount})</span>
          </button>
        </div>

        {/* Actions & Close */}
        <div className="flex items-center gap-2">
          <button
            onClick={onImportPdf}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-xs font-semibold transition-colors"
            title="Import PDF or Images"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import PDF</span>
          </button>

          <button
            onClick={onAddPage}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-accent hover:bg-brand-accent/90 text-dark-bg text-xs font-bold transition-all shadow-glow-sm"
            title="Add blank note page"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Page</span>
          </button>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-dark-muted hover:text-white hover:bg-dark-card border border-dark-border/40 transition-colors"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Pages Grid Viewport */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8">
        <div className="max-w-6xl mx-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
          {filteredPages.map(({ page, originalIndex }) => {
            const isActive = originalIndex === activePageIndex;

            return (
              <div
                key={page.id}
                className={`group relative flex flex-col rounded-2xl p-2 transition-all border ${
                  isActive
                    ? 'border-brand-accent bg-brand-accent/10 shadow-glow-sm'
                    : 'border-dark-border/60 bg-dark-card/60 hover:border-dark-border hover:bg-dark-card'
                }`}
              >
                {/* Thumbnail Preview Area */}
                <div
                  onClick={() => {
                    onSelectPage(originalIndex);
                    onClose();
                  }}
                  className="w-full aspect-[3/4] rounded-xl overflow-hidden bg-white relative cursor-pointer shadow-md flex flex-col justify-between p-2 select-none"
                  style={{
                    backgroundColor:
                      page.paperColor === 'sepia'
                        ? '#fcf8ee'
                        : page.paperColor === 'black'
                        ? '#14161f'
                        : '#ffffff',
                  }}
                >
                  {/* Background Image Preview (if PDF/Image) */}
                  {page.backgroundImage ? (
                    <img
                      src={page.backgroundImage}
                      alt={`Page ${originalIndex + 1}`}
                      className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                    />
                  ) : (
                    /* Minimal Template Representation */
                    <div className="absolute inset-0 p-3 opacity-30 flex flex-col justify-around pointer-events-none">
                      {page.template === 'ruled' &&
                        Array.from({ length: 8 }).map((_, i) => (
                          <div key={i} className="w-full h-px bg-slate-400" />
                        ))}
                      {page.template === 'grid' && (
                        <div className="w-full h-full border border-slate-300 grid grid-cols-4 grid-rows-6">
                          {Array.from({ length: 24 }).map((_, i) => (
                            <div key={i} className="border border-slate-200" />
                          ))}
                        </div>
                      )}
                      {page.template === 'cornell' && (
                        <div className="w-full h-full border-l border-red-300 pl-2">
                          <div className="w-full h-px bg-slate-300 mt-2" />
                          <div className="w-full h-px bg-slate-300 mt-4" />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Strokes & Annotation Count Indicator */}
                  <div className="absolute bottom-2 left-2 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-xs text-[9px] font-mono text-white/90">
                    {page.strokes.length} strokes
                  </div>

                  {/* Bookmark Star Toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmark(originalIndex);
                    }}
                    className={`absolute top-2 right-2 p-1.5 rounded-lg transition-transform active:scale-90 ${
                      page.bookmarked
                        ? 'text-amber-400 bg-black/40'
                        : 'text-slate-400/60 hover:text-amber-400 opacity-0 group-hover:opacity-100 bg-black/20'
                    }`}
                    title={page.bookmarked ? 'Remove Bookmark' : 'Bookmark Page'}
                  >
                    <Star className={`w-3.5 h-3.5 ${page.bookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>

                {/* Footer Info & Action Bar */}
                <div className="mt-2 flex items-center justify-between text-xs px-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span
                      className={`font-bold text-[11px] ${
                        isActive ? 'text-brand-accent' : 'text-white'
                      }`}
                    >
                      {originalIndex + 1}
                    </span>
                    <span className="text-[10px] text-dark-muted truncate capitalize">
                      {page.pdfPageNumber ? `PDF p.${page.pdfPageNumber}` : page.template}
                    </span>
                  </div>

                  {/* Quick Card Controls */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {/* Move Left */}
                    {originalIndex > 0 && (
                      <button
                        onClick={() => onMovePage(originalIndex, originalIndex - 1)}
                        className="p-1 hover:text-white text-dark-muted rounded"
                        title="Move Page Backward"
                      >
                        <ChevronLeft className="w-3 h-3" />
                      </button>
                    )}

                    {/* Move Right */}
                    {originalIndex < pages.length - 1 && (
                      <button
                        onClick={() => onMovePage(originalIndex, originalIndex + 1)}
                        className="p-1 hover:text-white text-dark-muted rounded"
                        title="Move Page Forward"
                      >
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}

                    {/* Duplicate */}
                    <button
                      onClick={() => onDuplicatePage(originalIndex)}
                      className="p-1 hover:text-white text-dark-muted rounded"
                      title="Duplicate Page"
                    >
                      <Copy className="w-3 h-3" />
                    </button>

                    {/* Delete */}
                    {pages.length > 1 && (
                      <button
                        onClick={() => onDeletePage(originalIndex)}
                        className="p-1 hover:text-red-400 text-dark-muted rounded"
                        title="Delete Page"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
