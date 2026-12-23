import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  Download,
  FolderOpen,
  ChevronRight,
  PanelLeft,
  Tablet,
  LayoutTemplate,
  LayoutGrid,
  FileUp,
  Mic,
  MicOff,
  Square,
  Play,
  Pause,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { NoteCanvas } from '../canvas/NoteCanvas';
import { NoteToolbar } from './NoteToolbar';
import { PageNavigator } from './PageNavigator';
import { TemplateGallery } from './TemplateGallery';
import { PageThumbnailGrid } from './PageThumbnailGrid';
import { importFileAsPages } from '../utils/documentImporter';
import {
  ToolMode,
  PenStyle,
  EraserMode,
  Stroke,
  TextBox,
  ShapeObject,
  PageTemplate,
  Notebook,
  NoteFolder,
  MindMapShape,
  PaperColor,
  CanvasMode,
  StudyTape,
  StickyNote,
  AudioMemo,
} from '../types';
import { useNotesStore } from '../useNotesStore';
import { generateId } from '../notesStorage';

interface NoteEditorPageProps {
  notebook: Notebook;
  folders: NoteFolder[];
  activePageIndex: number;
  store: ReturnType<typeof useNotesStore>;
  onBack: () => void;
}

export const NoteEditorPage: React.FC<NoteEditorPageProps> = ({
  notebook,
  folders,
  activePageIndex,
  store,
  onBack,
}) => {
  const [tool, setTool] = useState<ToolMode>('pen');
  const [penStyle, setPenStyle] = useState<PenStyle>('fountain');
  const [color, setColor] = useState('#1a1a2e');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [opacity, setOpacity] = useState(1);
  const [eraserMode, setEraserMode] = useState<EraserMode>('stroke');
  const [mindMapShape, setMindMapShape] = useState<MindMapShape>('box');
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [showTemplateGallery, setShowTemplateGallery] = useState(false);
  const [showPageGrid, setShowPageGrid] = useState(false);
  const [tapeColor, setTapeColor] = useState('#3DF5C6');
  const [rulerActive, setRulerActive] = useState(false);
  const [showPaperColorMenu, setShowPaperColorMenu] = useState(false);
  const [showAudioList, setShowAudioList] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingMemoId, setPlayingMemoId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const page = notebook.pages[activePageIndex];
  const folder = folders.find((f) => f.id === notebook.folderId);

  // Audio Recording Handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      mediaRecorderRef.current = mr;
      audioChunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mr.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = reader.result as string;
          const memo: AudioMemo = {
            id: generateId(),
            title: `Lecture Audio ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            duration: recordingSeconds || 1,
            dataUrl,
            timestamp: Date.now(),
          };
          store.addAudioMemo(notebook.id, memo);
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };

      mr.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordIntervalRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch (err) {
      console.warn('Microphone stream fallback:', err);
      const memo: AudioMemo = {
        id: generateId(),
        title: `Lecture Audio ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
        duration: 15,
        timestamp: Date.now(),
      };
      store.addAudioMemo(notebook.id, memo);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    setIsRecording(false);
  };

  const playAudioMemo = (memo: AudioMemo) => {
    if (playingMemoId === memo.id) {
      audioPlayerRef.current?.pause();
      setPlayingMemoId(null);
      return;
    }
    if (memo.dataUrl) {
      if (!audioPlayerRef.current) {
        audioPlayerRef.current = new Audio();
        audioPlayerRef.current.onended = () => setPlayingMemoId(null);
      }
      audioPlayerRef.current.src = memo.dataUrl;
      audioPlayerRef.current.play();
      setPlayingMemoId(memo.id);
    }
  };

  // Document Import Handler
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const importedPages = await importFileAsPages(file);
      store.appendPagesToNotebook(notebook.id, importedPages);
    } catch (err) {
      console.error('Failed to import file:', err);
    }
    if (e.target) e.target.value = '';
  };

  const handleAddStroke = useCallback(
    (stroke: Stroke) => {
      store.addStroke(notebook.id, activePageIndex, stroke);
    },
    [store, notebook.id, activePageIndex]
  );

  const handleAddTextBox = useCallback(
    (box: TextBox) => {
      store.addTextBox(notebook.id, activePageIndex, box);
    },
    [store, notebook.id, activePageIndex]
  );

  const handleAddShape = useCallback(
    (shape: ShapeObject) => {
      store.addShape(notebook.id, activePageIndex, shape);
    },
    [store, notebook.id, activePageIndex]
  );

  const handleEraseStrokes = useCallback(
    (ids: string[]) => {
      store.removeStrokes(notebook.id, activePageIndex, ids);
    },
    [store, notebook.id, activePageIndex]
  );

  const handleErasePixels = useCallback(
    (_region: { x: number; y: number; radius: number }) => {
      // Pixel eraser: render white circle on page — advanced impl
      // For now, erase strokes near the point
    },
    []
  );

  const handleToolChange = useCallback((newTool: ToolMode) => {
    setTool(newTool);
    if (newTool === 'highlighter') {
      if (color === '#1a1a2e' || color === '#000000') {
        setColor('#facc15'); // default to bright highlighter yellow
      }
      setStrokeWidth((prev) => Math.max(16, prev));
    } else if (newTool === 'pen') {
      if (color === '#facc15') {
        setColor('#1a1a2e');
      }
      setStrokeWidth(3);
    }
  }, [color]);

  const handleExport = useCallback(
    (format: 'png' | 'pdf') => {
      // Export current page as image
      const canvas = document.querySelector<HTMLCanvasElement>('canvas');
      if (!canvas) return;
      if (format === 'png') {
        const link = document.createElement('a');
        link.download = `${notebook.title}-page-${activePageIndex + 1}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
    },
    [notebook.title, activePageIndex]
  );

  if (!page) {
    return (
      <div className="flex items-center justify-center h-full text-dark-muted">
        No page found.
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-dark-bg overflow-hidden">
      {/* Hidden file input for PDF / Document Import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2.5 bg-dark-surface/90 backdrop-blur-sm border-b border-dark-border/60 z-20 flex-shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-dark-muted hover:text-white text-xs font-medium transition-colors px-2 py-1.5 rounded-lg hover:bg-dark-card/70"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Library</span>
        </button>

        {/* GoodNotes 4-Square Page Manager Grid */}
        <button
          onClick={() => setShowPageGrid(true)}
          className="p-1.5 rounded-lg text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition-colors"
          title="GoodNotes 4-Square Page Manager & Thumbnail Grid"
        >
          <LayoutGrid className="w-4 h-4" />
        </button>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-dark-muted min-w-0 flex-1">
          {folder && (
            <>
              <FolderOpen className="w-3 h-3 flex-shrink-0" />
              <span className="truncate hidden md:inline">{folder.name}</span>
              <ChevronRight className="w-3 h-3 flex-shrink-0 hidden md:inline" />
            </>
          )}
          <span
            className="text-white font-semibold truncate"
            style={{ color: notebook.color }}
          >
            {notebook.title}
          </span>
          {notebook.canvasMode === 'whiteboard' && (
            <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              Whiteboard
            </span>
          )}
        </div>

        {/* GoodNotes 6 Audio Lecture Recorder Bar */}
        <div className="flex items-center gap-1.5">
          {isRecording ? (
            <div className="flex items-center gap-2 bg-red-500/20 border border-red-500/50 rounded-lg px-2.5 py-1">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span className="text-red-300 font-mono text-xs font-bold">
                {String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}:
                {String(recordingSeconds % 60).padStart(2, '0')}
              </span>
              <button
                onClick={stopRecording}
                className="p-1 rounded bg-red-500 hover:bg-red-600 text-white"
                title="Stop Audio Recording"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            </div>
          ) : (
            <button
              onClick={startRecording}
              className="flex items-center gap-1 text-dark-muted hover:text-white text-xs px-2 py-1 rounded-lg hover:bg-dark-card/70 border border-dark-border/40 transition-colors"
              title="Record Lecture Voice Memo"
            >
              <Mic className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden lg:inline">Audio</span>
            </button>
          )}

          {(notebook.audioMemos || []).length > 0 && (
            <button
              onClick={() => setShowAudioList((v) => !v)}
              className="text-[11px] font-mono px-2 py-1 rounded-md bg-dark-card text-brand-accent hover:bg-dark-border border border-brand-accent/30 transition-colors"
              title="View recorded audio memos"
            >
              {(notebook.audioMemos || []).length} memo
            </button>
          )}
        </div>

        {/* Import Document Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1 text-dark-muted hover:text-white text-xs px-2 py-1 rounded-lg hover:bg-dark-card/70 border border-dark-border/40 transition-colors"
          title="Import PDF or Worksheet into this Notebook"
        >
          <FileUp className="w-3.5 h-3.5 text-blue-400" />
          <span className="hidden md:inline">Import</span>
        </button>

        {/* Paper Color Switcher */}
        <div className="relative">
          <button
            onClick={() => setShowPaperColorMenu((v) => !v)}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-dark-border/40 text-xs text-dark-muted hover:text-white transition-colors"
            title="Paper Color Theme (Clean White, Warm Sepia, AMOLED Dark)"
          >
            <span
              className="w-3 h-3 rounded-full border border-dark-border shadow-xs"
              style={{
                backgroundColor:
                  page.paperColor === 'sepia'
                    ? '#fcf8ee'
                    : page.paperColor === 'black'
                    ? '#14161f'
                    : '#ffffff',
              }}
            />
            <span className="capitalize text-[11px] hidden xl:inline">
              {page.paperColor || 'White'}
            </span>
          </button>
          {showPaperColorMenu && (
            <div className="absolute top-full mt-2 right-0 bg-dark-card border border-dark-border rounded-xl shadow-2xl p-2 z-50 flex flex-col gap-1 min-w-[135px]">
              {(['white', 'sepia', 'black'] as PaperColor[]).map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    store.changePaperColor(notebook.id, activePageIndex, c);
                    setShowPaperColorMenu(false);
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left hover:bg-dark-surface text-white capitalize"
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-dark-border"
                    style={{
                      backgroundColor:
                        c === 'sepia' ? '#fcf8ee' : c === 'black' ? '#14161f' : '#ffffff',
                    }}
                  />
                  <span>
                    {c === 'sepia' ? 'Warm Sepia' : c === 'black' ? 'AMOLED Dark' : 'Clean White'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Canvas Mode Toggle: Standard Page vs Infinite Whiteboard */}
        <button
          onClick={() =>
            store.changeCanvasMode(
              notebook.id,
              notebook.canvasMode === 'whiteboard' ? 'page' : 'whiteboard'
            )
          }
          className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-medium border transition-colors ${
            notebook.canvasMode === 'whiteboard'
              ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
              : 'text-dark-muted hover:text-white hover:bg-dark-card/70 border-dark-border/40'
          }`}
          title="Toggle Infinite Whiteboard vs Page Mode"
        >
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">
            {notebook.canvasMode === 'whiteboard' ? 'Whiteboard' : 'Page'}
          </span>
        </button>

        {/* Page Navigator toggle */}
        <button
          onClick={() => setNavCollapsed((v) => !v)}
          className="p-1.5 rounded-lg text-dark-muted hover:text-white hover:bg-dark-card/70 transition-colors"
          title="Toggle page navigator"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        {/* Template Gallery */}
        <button
          onClick={() => setShowTemplateGallery(true)}
          className="flex items-center gap-1.5 text-dark-muted hover:text-white text-xs px-2.5 py-1 rounded-lg hover:bg-dark-card/70 transition-colors font-medium border border-dark-border/40"
          title="Change Page Template (Ruled, Grid, Cornell...)"
        >
          <LayoutTemplate className="w-3.5 h-3.5 text-brand-accent" />
          <span className="hidden sm:inline capitalize">{page.template}</span>
        </button>

        {/* Tab Preview */}
        <button
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.location.hash = '#/preview';
            }
          }}
          className="flex items-center gap-1 text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-xs px-2.5 py-1 rounded-lg transition-colors font-medium"
          title="Preview in Samsung Galaxy Tab 10 Lite Frame with S-Pen"
        >
          <Tablet className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Tab Preview</span>
        </button>

        {/* Export */}
        <button
          onClick={() => handleExport('png')}
          className="flex items-center gap-1 text-dark-muted hover:text-white text-xs px-2 py-1.5 rounded-lg hover:bg-dark-card/70 transition-colors"
          title="Export page"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export</span>
        </button>
      </div>

      {/* Editor body */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Page navigator */}
        {!navCollapsed && (
          <PageNavigator
            pages={notebook.pages}
            activeIndex={activePageIndex}
            notebookId={notebook.id}
            onSelectPage={store.setActivePage}
            onAddPage={() => store.addPage(notebook.id)}
            onDuplicatePage={(idx) => store.duplicatePage(notebook.id, idx)}
            onDeletePage={(idx) => store.deletePage(notebook.id, idx)}
            onMovePage={(from, to) => store.movePage(notebook.id, from, to)}
            onChangeTemplate={(idx, tmpl) =>
              store.changePageTemplate(notebook.id, idx, tmpl)
            }
          />
        )}

        {/* Canvas area */}
        <div className="relative flex-1 overflow-hidden">
          {/* Floating toolbar */}
          <NoteToolbar
            tool={tool}
            penStyle={penStyle}
            color={color}
            strokeWidth={strokeWidth}
            opacity={opacity}
            eraserMode={eraserMode}
            mindMapShape={mindMapShape}
            tapeColor={tapeColor}
            rulerActive={rulerActive}
            currentPage={activePageIndex}
            totalPages={notebook.pages.length}
            canUndo={store.canUndo}
            canRedo={store.canRedo}
            onToolChange={handleToolChange}
            onPenStyleChange={setPenStyle}
            onColorChange={setColor}
            onStrokeWidthChange={setStrokeWidth}
            onOpacityChange={setOpacity}
            onEraserModeChange={setEraserMode}
            onMindMapShapeChange={setMindMapShape}
            onTapeColorChange={setTapeColor}
            onToggleRuler={() => setRulerActive((r) => !r)}
            onRevealAllTapes={(rev) => store.revealAllTapes(notebook.id, activePageIndex, rev)}
            onUndo={store.undo}
            onRedo={store.redo}
            onPrevPage={() =>
              store.setActivePage(Math.max(0, activePageIndex - 1))
            }
            onNextPage={() =>
              store.setActivePage(
                Math.min(notebook.pages.length - 1, activePageIndex + 1)
              )
            }
            onAddPage={() => store.addPage(notebook.id)}
            onExport={handleExport}
          />

          <NoteCanvas
            page={page}
            tool={tool}
            penStyle={penStyle}
            color={color}
            strokeWidth={strokeWidth}
            opacity={opacity}
            eraserMode={eraserMode}
            mindMapShape={mindMapShape}
            canvasMode={notebook.canvasMode || 'page'}
            rulerActive={rulerActive}
            tapeColor={tapeColor}
            onAddStroke={handleAddStroke}
            onAddTextBox={handleAddTextBox}
            onAddShape={handleAddShape}
            onAddTable={(tbl) => store.addTable(notebook.id, activePageIndex, tbl)}
            onUpdateTable={(tblId, patch) =>
              store.updateTable(notebook.id, activePageIndex, tblId, patch)
            }
            onRemoveTable={(tblId) =>
              store.removeTable(notebook.id, activePageIndex, tblId)
            }
            onAddMindMapNode={(node) =>
              store.addMindMapNode(notebook.id, activePageIndex, node)
            }
            onUpdateMindMapNode={(nodeId, patch) =>
              store.updateMindMapNode(notebook.id, activePageIndex, nodeId, patch)
            }
            onRemoveMindMapNode={(nodeId) =>
              store.removeMindMapNode(notebook.id, activePageIndex, nodeId)
            }
            onAddMindMapConnector={(conn) =>
              store.addMindMapConnector(notebook.id, activePageIndex, conn)
            }
            onRemoveMindMapConnector={(connId) =>
              store.removeMindMapConnector(notebook.id, activePageIndex, connId)
            }
            onAddTape={(tape) => store.addTape(notebook.id, activePageIndex, tape)}
            onToggleTape={(tapeId) => store.toggleTape(notebook.id, activePageIndex, tapeId)}
            onRemoveTape={(tapeId) => store.removeTape(notebook.id, activePageIndex, tapeId)}
            onAddStickyNote={(sn) => store.addStickyNote(notebook.id, activePageIndex, sn)}
            onUpdateStickyNote={(snId, patch) =>
              store.updateStickyNote(notebook.id, activePageIndex, snId, patch)
            }
            onRemoveStickyNote={(snId) =>
              store.removeStickyNote(notebook.id, activePageIndex, snId)
            }
            onEraseStrokes={handleEraseStrokes}
            onErasePixels={handleErasePixels}
            onEraseShapes={(ids) =>
              ids.forEach((id) => store.removeShape(notebook.id, activePageIndex, id))
            }
            onEraseTextBoxes={(ids) =>
              ids.forEach((id) => store.removeTextBox(notebook.id, activePageIndex, id))
            }
            onMoveSelection={(sel, dx, dy) =>
              store.moveItems(notebook.id, activePageIndex, sel, dx, dy)
            }
            onChangeSelectionColor={(sel, col) =>
              store.changeItemsColor(notebook.id, activePageIndex, sel, col)
            }
            onDeleteSelection={(sel) =>
              store.deleteItems(notebook.id, activePageIndex, sel)
            }
            onUndo={store.undo}
            onRedo={store.redo}
          />
        </div>
      </div>

      {/* GoodNotes 4-Square Page Manager Modal */}
      {showPageGrid && (
        <PageThumbnailGrid
          pages={notebook.pages}
          activePageIndex={activePageIndex}
          notebookTitle={notebook.title}
          onSelectPage={(idx: number) => {
            store.setActivePage(idx);
            setShowPageGrid(false);
          }}
          onClose={() => setShowPageGrid(false)}
          onAddPage={() => store.addPage(notebook.id)}
          onDuplicatePage={(idx: number) => store.duplicatePage(notebook.id, idx)}
          onDeletePage={(idx: number) => store.deletePage(notebook.id, idx)}
          onMovePage={(from: number, to: number) => store.movePage(notebook.id, from, to)}
          onToggleBookmark={(idx: number) => store.toggleBookmark(notebook.id, idx)}
          onImportPdf={() => {
            setShowPageGrid(false);
            fileInputRef.current?.click();
          }}
        />
      )}

      {/* Audio Memos List Modal */}
      {showAudioList && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-dark-card border border-dark-border rounded-2xl p-5 w-full max-w-md shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Mic className="w-4 h-4 text-red-400" />
                <span>Recorded Audio Memos</span>
              </h3>
              <button
                onClick={() => setShowAudioList(false)}
                className="text-dark-muted hover:text-white p-1"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
              {(notebook.audioMemos || []).map((memo) => (
                <div
                  key={memo.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-dark-surface border border-dark-border/50 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => playAudioMemo(memo)}
                      className="w-7 h-7 rounded-full bg-brand-accent/20 text-brand-accent flex items-center justify-center hover:scale-105 transition-transform"
                    >
                      {playingMemoId === memo.id ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      )}
                    </button>
                    <div>
                      <p className="font-semibold text-white">{memo.title}</p>
                      <p className="text-[10px] text-dark-muted font-mono">{memo.duration}s</p>
                    </div>
                  </div>
                  <button
                    onClick={() => store.deleteAudioMemo(notebook.id, memo.id)}
                    className="p-1 text-dark-muted hover:text-red-400"
                    title="Delete memo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Template gallery modal */}
      {showTemplateGallery && (
        <TemplateGallery
          currentTemplate={page.template}
          onSelect={(tmpl: PageTemplate) =>
            store.changePageTemplate(notebook.id, activePageIndex, tmpl)
          }
          onClose={() => setShowTemplateGallery(false)}
        />
      )}
    </div>
  );
};
