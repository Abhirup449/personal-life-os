import React, { useState, useRef } from 'react';
import {
  Pen,
  Pencil,
  Highlighter,
  Eraser,
  Lasso,
  Type,
  Shapes,
  Table as TableIcon,
  Network,
  Undo2,
  Redo2,
  ChevronLeft,
  ChevronRight,
  PlusSquare,
  MoreHorizontal,
  Download,
  SlidersHorizontal,
  Circle,
  CheckCircle,
  ChevronDown,
  Bookmark,
  Wand2,
  StickyNote,
  Ruler,
  Eye,
  EyeOff,
} from 'lucide-react';
import { ToolMode, PenStyle, EraserMode, MindMapShape } from '../types';

interface NoteToolbarProps {
  tool: ToolMode;
  penStyle: PenStyle;
  color: string;
  strokeWidth: number;
  opacity: number;
  eraserMode: EraserMode;
  mindMapShape?: MindMapShape;
  tapeColor?: string;
  rulerActive?: boolean;
  currentPage: number;
  totalPages: number;
  canUndo: boolean;
  canRedo: boolean;
  onToolChange: (tool: ToolMode) => void;
  onPenStyleChange: (style: PenStyle) => void;
  onColorChange: (color: string) => void;
  onStrokeWidthChange: (w: number) => void;
  onOpacityChange: (o: number) => void;
  onEraserModeChange: (mode: EraserMode) => void;
  onMindMapShapeChange?: (shape: MindMapShape) => void;
  onTapeColorChange?: (color: string) => void;
  onToggleRuler?: () => void;
  onRevealAllTapes?: (revealed: boolean) => void;
  onUndo: () => void;
  onRedo: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onAddPage: () => void;
  onExport: (format: 'png' | 'pdf') => void;
}

const PRESET_COLORS = [
  '#000000', '#ffffff', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#3b82f6', '#2CD9AC', '#ec4899', '#6b7280',
  '#92400e', '#06b6d4',
];

const ToolBtn: React.FC<{
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
}> = ({ active, onClick, children, title }) => (
  <button
    title={title}
    onClick={onClick}
    className={`relative p-2 rounded-lg transition-all duration-150 ${
      active
        ? 'bg-brand-accent/20 text-brand-accent shadow-[0_0_8px_rgba(61,245,198,0.4)]'
        : 'text-dark-muted hover:text-white hover:bg-dark-card/80'
    }`}
  >
    {children}
  </button>
);

export const NoteToolbar: React.FC<NoteToolbarProps> = ({
  tool,
  penStyle,
  color,
  strokeWidth,
  opacity,
  eraserMode,
  mindMapShape = 'box',
  tapeColor = '#3DF5C6',
  rulerActive = false,
  currentPage,
  totalPages,
  canUndo,
  canRedo,
  onToolChange,
  onPenStyleChange,
  onColorChange,
  onStrokeWidthChange,
  onOpacityChange,
  onEraserModeChange,
  onMindMapShapeChange,
  onTapeColorChange,
  onToggleRuler,
  onRevealAllTapes,
  onUndo,
  onRedo,
  onPrevPage,
  onNextPage,
  onAddPage,
  onExport,
}) => {
  const [showPenMenu, setShowPenMenu] = useState(false);
  const [showEraserMenu, setShowEraserMenu] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showWidthPanel, setShowWidthPanel] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showMindMapMenu, setShowMindMapMenu] = useState(false);
  const [showTapeMenu, setShowTapeMenu] = useState(false);
  const colorInputRef = useRef<HTMLInputElement>(null);

  const handlePenClick = () => {
    if (tool === 'pen') {
      setShowPenMenu((v) => !v);
    } else {
      onToolChange('pen');
    }
  };

  const handleEraserClick = () => {
    if (tool === 'eraser') {
      setShowEraserMenu((v) => !v);
    } else {
      onToolChange('eraser');
    }
  };

  return (
    <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-dark-surface/95 backdrop-blur-md border border-dark-border/80 rounded-2xl px-3 py-2 shadow-xl">

      {/* Undo / Redo */}
      <ToolBtn onClick={onUndo} title="Undo (Ctrl+Z)" active={false}>
        <Undo2 className={`w-4 h-4 ${!canUndo ? 'opacity-30' : ''}`} />
      </ToolBtn>
      <ToolBtn onClick={onRedo} title="Redo (Ctrl+Y)" active={false}>
        <Redo2 className={`w-4 h-4 ${!canRedo ? 'opacity-30' : ''}`} />
      </ToolBtn>

      <div className="w-px h-6 bg-dark-border/60 mx-1" />

      {/* Pen */}
      <div className="relative">
        <ToolBtn active={tool === 'pen'} onClick={handlePenClick} title="Pen">
          <Pen className="w-4 h-4" />
        </ToolBtn>
        {showPenMenu && (
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-dark-card border border-dark-border rounded-xl shadow-xl p-2 flex flex-col gap-1 min-w-[130px] z-50">
            {(['fountain', 'ballpoint', 'brush'] as PenStyle[]).map((style) => (
              <button
                key={style}
                onClick={() => {
                  onPenStyleChange(style);
                  setShowPenMenu(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs text-left flex items-center gap-2 transition-all ${
                  penStyle === style
                    ? 'bg-brand-accent/20 text-brand-accent'
                    : 'text-dark-muted hover:text-white hover:bg-dark-card/70'
                }`}
              >
                {penStyle === style ? (
                  <CheckCircle className="w-3 h-3" />
                ) : (
                  <Circle className="w-3 h-3" />
                )}
                {style.charAt(0).toUpperCase() + style.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Pencil */}
      <ToolBtn active={tool === 'pencil'} onClick={() => onToolChange('pencil')} title="Pencil">
        <Pencil className="w-4 h-4" />
      </ToolBtn>

      {/* Highlighter */}
      <ToolBtn
        active={tool === 'highlighter'}
        onClick={() => onToolChange('highlighter')}
        title="Highlighter"
      >
        <Highlighter className="w-4 h-4" />
      </ToolBtn>

      {/* Eraser */}
      <div className="relative">
        <ToolBtn active={tool === 'eraser'} onClick={handleEraserClick} title="Eraser">
          <Eraser className="w-4 h-4" />
        </ToolBtn>
        {showEraserMenu && (
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-dark-card border border-dark-border rounded-xl shadow-xl p-2 flex flex-col gap-1 min-w-[130px] z-50">
            {(['stroke', 'pixel'] as EraserMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  onEraserModeChange(mode);
                  setShowEraserMenu(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs text-left flex items-center gap-2 transition-all ${
                  eraserMode === mode
                    ? 'bg-brand-accent/20 text-brand-accent'
                    : 'text-dark-muted hover:text-white hover:bg-dark-card/70'
                }`}
              >
                {eraserMode === mode ? (
                  <CheckCircle className="w-3 h-3" />
                ) : (
                  <Circle className="w-3 h-3" />
                )}
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lasso */}
      <ToolBtn active={tool === 'lasso'} onClick={() => onToolChange('lasso')} title="Lasso Select">
        <Lasso className="w-4 h-4" />
      </ToolBtn>

      {/* Text */}
      <ToolBtn active={tool === 'text'} onClick={() => onToolChange('text')} title="Text">
        <Type className="w-4 h-4" />
      </ToolBtn>

      {/* Shape */}
      <ToolBtn active={tool === 'shape'} onClick={() => onToolChange('shape')} title="Shape">
        <Shapes className="w-4 h-4" />
      </ToolBtn>

      {/* Table */}
      <ToolBtn active={tool === 'table'} onClick={() => onToolChange('table')} title="Insert Table (Rows & Columns)">
        <TableIcon className="w-4 h-4" />
      </ToolBtn>

      {/* Mind Map */}
      <div className="relative">
        <ToolBtn
          active={tool === 'mindmap'}
          onClick={() => {
            if (tool === 'mindmap') {
              setShowMindMapMenu((v) => !v);
            } else {
              onToolChange('mindmap');
            }
          }}
          title="Mind Map (Box, Circle & Smart Connectors)"
        >
          <Network className="w-4 h-4" />
        </ToolBtn>
        {showMindMapMenu && (
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-dark-card border border-dark-border rounded-xl shadow-xl p-2 flex flex-col gap-1 min-w-[130px] z-50">
            <button
              onClick={() => {
                onMindMapShapeChange?.('box');
                setShowMindMapMenu(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs text-left flex items-center gap-2 transition-all ${
                mindMapShape === 'box' ? 'bg-brand-accent/20 text-brand-accent' : 'text-dark-muted hover:text-white hover:bg-dark-card/70'
              }`}
            >
              <div className="w-3.5 h-3.5 border-2 border-current rounded-xs" />
              <span>Box Node</span>
            </button>
            <button
              onClick={() => {
                onMindMapShapeChange?.('circle');
                setShowMindMapMenu(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs text-left flex items-center gap-2 transition-all ${
                mindMapShape === 'circle' ? 'bg-brand-accent/20 text-brand-accent' : 'text-dark-muted hover:text-white hover:bg-dark-card/70'
              }`}
            >
              <div className="w-3.5 h-3.5 border-2 border-current rounded-full" />
              <span>Circle Node</span>
            </button>
            <button
              onClick={() => {
                onMindMapShapeChange?.('pill');
                setShowMindMapMenu(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs text-left flex items-center gap-2 transition-all ${
                mindMapShape === 'pill' ? 'bg-brand-accent/20 text-brand-accent' : 'text-dark-muted hover:text-white hover:bg-dark-card/70'
              }`}
            >
              <div className="w-4 h-2.5 border-2 border-current rounded-full" />
              <span>Pill Node</span>
            </button>
          </div>
        )}
      </div>

      {/* GoodNotes 6 Study Tape */}
      <div className="relative">
        <ToolBtn
          active={tool === 'tape'}
          onClick={() => {
            if (tool === 'tape') {
              setShowTapeMenu((v) => !v);
            } else {
              onToolChange('tape');
            }
          }}
          title="Study Tape (Washi tape for Active Recall testing)"
        >
          <Bookmark className="w-4 h-4" />
        </ToolBtn>
        {showTapeMenu && (
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-dark-card border border-dark-border rounded-xl shadow-xl p-3 flex flex-col gap-2 min-w-[170px] z-50">
            <span className="text-[11px] font-semibold text-dark-muted uppercase tracking-wider">
              Tape Color
            </span>
            <div className="flex items-center gap-2">
              {[
                { name: 'Mint', hex: '#3DF5C6' },
                { name: 'Coral', hex: '#ff7675' },
                { name: 'Yellow', hex: '#ffeaa7' },
                { name: 'Lavender', hex: '#a29bfe' },
              ].map((c) => (
                <button
                  key={c.hex}
                  onClick={() => {
                    onTapeColorChange?.(c.hex);
                    setShowTapeMenu(false);
                  }}
                  className={`w-6 h-6 rounded-md border-2 transition-transform hover:scale-110 ${
                    tapeColor === c.hex ? 'border-white scale-110 shadow-md' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                />
              ))}
            </div>

            <div className="w-full h-px bg-dark-border/60 my-1" />

            <span className="text-[11px] font-semibold text-dark-muted uppercase tracking-wider">
              Study Mode
            </span>
            <button
              onClick={() => {
                onRevealAllTapes?.(true);
                setShowTapeMenu(false);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs text-left flex items-center gap-2 text-dark-muted hover:text-white hover:bg-dark-card/70 transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span>Reveal All Tape</span>
            </button>
            <button
              onClick={() => {
                onRevealAllTapes?.(false);
                setShowTapeMenu(false);
              }}
              className="px-2.5 py-1.5 rounded-lg text-xs text-left flex items-center gap-2 text-dark-muted hover:text-white hover:bg-dark-card/70 transition-colors"
            >
              <EyeOff className="w-3.5 h-3.5 text-amber-400" />
              <span>Cover All Tape</span>
            </button>
          </div>
        )}
      </div>

      {/* GoodNotes 6 Presentation Laser Pointer */}
      <ToolBtn
        active={tool === 'laser'}
        onClick={() => onToolChange('laser')}
        title="Laser Pointer (Fading beam for presentations)"
      >
        <Wand2 className="w-4 h-4 text-pink-400" />
      </ToolBtn>

      {/* GoodNotes 6 Sticky Note */}
      <ToolBtn
        active={tool === 'stickynote'}
        onClick={() => onToolChange('stickynote')}
        title="Sticky Note (Post-it with text & colors)"
      >
        <StickyNote className="w-4 h-4 text-amber-300" />
      </ToolBtn>

      {/* GoodNotes 6 Acrylic Geometry Ruler */}
      <ToolBtn
        active={rulerActive}
        onClick={() => onToggleRuler?.()}
        title="Acrylic Ruler (Rotatable straightedge with millimeter snap)"
      >
        <Ruler className={`w-4 h-4 ${rulerActive ? 'text-brand-accent' : ''}`} />
      </ToolBtn>

      <div className="w-px h-6 bg-dark-border/60 mx-1" />

      {/* Color palette */}
      <div className="relative">
        <button
          onClick={() => setShowColorPicker((v) => !v)}
          className="w-7 h-7 rounded-full border-2 border-dark-border shadow-inner transition-transform hover:scale-110"
          style={{ background: color }}
          title="Color"
        />
        {showColorPicker && (
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-dark-card border border-dark-border rounded-xl shadow-xl p-3 z-50 min-w-[180px]">
            <div className="grid grid-cols-6 gap-1.5 mb-2">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    onColorChange(c);
                    setShowColorPicker(false);
                  }}
                  className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 ${
                    color === c ? 'border-brand-accent scale-110' : 'border-dark-border/60'
                  }`}
                  style={{ background: c }}
                  title={c}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-dark-muted">Custom</span>
              <input
                ref={colorInputRef}
                type="color"
                value={color}
                onChange={(e) => onColorChange(e.target.value)}
                className="w-8 h-7 rounded cursor-pointer border border-dark-border bg-transparent"
              />
            </div>
          </div>
        )}
      </div>

      {/* Width slider toggle */}
      <div className="relative">
        <ToolBtn onClick={() => setShowWidthPanel((v) => !v)} title="Stroke Width & Opacity">
          <SlidersHorizontal className="w-4 h-4" />
        </ToolBtn>
        {showWidthPanel && (
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-dark-card border border-dark-border rounded-xl shadow-xl p-4 z-50 min-w-[200px] flex flex-col gap-3">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-xs text-dark-muted">Width</span>
                <span className="text-xs text-white font-mono">{strokeWidth}px</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                value={strokeWidth}
                onChange={(e) => onStrokeWidthChange(Number(e.target.value))}
                className="w-full accent-brand-accent"
              />
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-xs text-dark-muted">Opacity</span>
                <span className="text-xs text-white font-mono">
                  {Math.round(opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                value={Math.round(opacity * 100)}
                onChange={(e) => onOpacityChange(Number(e.target.value) / 100)}
                className="w-full accent-brand-accent"
              />
            </div>
          </div>
        )}
      </div>

      <div className="w-px h-6 bg-dark-border/60 mx-1" />

      {/* Page navigation */}
      <ToolBtn onClick={onPrevPage} title="Previous Page">
        <ChevronLeft className={`w-4 h-4 ${currentPage <= 0 ? 'opacity-30' : ''}`} />
      </ToolBtn>

      <span className="text-xs text-dark-muted font-mono select-none min-w-[40px] text-center">
        {currentPage + 1}/{totalPages}
      </span>

      <ToolBtn onClick={onNextPage} title="Next Page">
        <ChevronRight
          className={`w-4 h-4 ${currentPage >= totalPages - 1 ? 'opacity-30' : ''}`}
        />
      </ToolBtn>

      <ToolBtn onClick={onAddPage} title="Add Page">
        <PlusSquare className="w-4 h-4" />
      </ToolBtn>

      <div className="w-px h-6 bg-dark-border/60 mx-1" />

      {/* More menu */}
      <div className="relative">
        <ToolBtn onClick={() => setShowMoreMenu((v) => !v)} title="More">
          <MoreHorizontal className="w-4 h-4" />
        </ToolBtn>
        {showMoreMenu && (
          <div className="absolute top-full mt-2 right-0 bg-dark-card border border-dark-border rounded-xl shadow-xl p-2 z-50 min-w-[150px] flex flex-col gap-1">
            <button
              onClick={() => {
                onExport('png');
                setShowMoreMenu(false);
              }}
              className="px-3 py-2 rounded-lg text-xs text-left text-dark-muted hover:text-white hover:bg-dark-card/70 flex items-center gap-2"
            >
              <Download className="w-3 h-3" />
              Export as PNG
            </button>
            <button
              onClick={() => {
                onExport('pdf');
                setShowMoreMenu(false);
              }}
              className="px-3 py-2 rounded-lg text-xs text-left text-dark-muted hover:text-white hover:bg-dark-card/70 flex items-center gap-2"
            >
              <Download className="w-3 h-3" />
              Export as PDF
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
