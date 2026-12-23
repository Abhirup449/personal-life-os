import React, { useState, useMemo, useRef } from 'react';
import {
  Plus,
  FolderPlus,
  Search,
  Pin,
  MoreHorizontal,
  Folder,
  Pencil,
  Trash2,
  Palette,
  FolderOpen,
  BookOpen,
  ArrowUpDown,
  ChevronRight,
  Home,
  Tablet,
  FileUp,
  Sparkles,
} from 'lucide-react';
import { Notebook, NoteFolder } from '../types';
import { Button } from '../../../components/common/Button';
import { usePointerSpotlight } from '../../../lib/motion/transitions';

type SortMode = 'name' | 'updatedAt' | 'createdAt';

interface NotebookLibraryProps {
  notebooks: Notebook[];
  folders: NoteFolder[];
  onOpenNotebook: (id: string) => void;
  onCreateNotebook: (title: string, color: string, folderId?: string) => void;
  onCreateWhiteboard?: (title: string, color: string, folderId?: string) => void;
  onImportDocument?: (file: File) => Promise<string | void>;
  onDeleteNotebook: (id: string) => void;
  onUpdateNotebook: (id: string, patch: Partial<Notebook>) => void;
  onCreateFolder: (name: string, color: string, parentId?: string) => void;
  onDeleteFolder: (id: string) => void;
  onUpdateFolder: (id: string, patch: { name?: string; color?: string }) => void;
}

const COVER_COLORS = [
  '#38BDF8', '#0284C7', '#34D399', '#10B981', '#F59E0B',
  '#F97316', '#EF4444', '#EC4899', '#64748B', '#1E293B',
];

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface NotebookCardProps {
  notebook: Notebook;
  onOpen: () => void;
  onRename: () => void;
  onDelete: () => void;
  onChangeColor: (color: string) => void;
  onPin: () => void;
  onMoveToFolder: () => void;
}

const NotebookCard: React.FC<NotebookCardProps> = ({
  notebook,
  onOpen,
  onRename,
  onDelete,
  onChangeColor,
  onPin,
  onMoveToFolder,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const spotlight = usePointerSpotlight<HTMLButtonElement>();

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={onOpen}
        onPointerMove={spotlight.onPointerMove}
        className="w-full flex flex-col tactile-card rounded-2xl overflow-hidden text-left hover:border-accent/45 hover:-translate-y-0.5 transition-all"
      >
        {/* Cover */}
        <div
          className="w-full h-28 flex items-center justify-center text-4xl relative border-b border-hairline"
          style={{ background: notebook.color }}
        >
          <span>{notebook.icon}</span>
          {notebook.pinned && (
            <div className="absolute top-2.5 right-2.5 text-white/90 drop-shadow">
              <Pin className="w-3.5 h-3.5 fill-current" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-3.5 w-full">
          <div className="flex items-center gap-1.5 justify-between">
            <p className="text-xs font-semibold text-ink-primary truncate flex-1">
              {notebook.title}
            </p>
            {notebook.canvasMode === 'whiteboard' && (
              <span className="text-[9px] font-mono uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-accent-soft text-accent border border-accent-border">
                Board
              </span>
            )}
            {notebook.pages.some((p) => p.backgroundImage) && (
              <span className="text-[9px] font-mono uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-surface-subtle text-ink-body border border-hairline">
                PDF
              </span>
            )}
          </div>
          <p className="text-[10px] font-mono text-ink-muted mt-1">
            {notebook.pages.length} {notebook.pages.length === 1 ? 'page' : 'pages'} ·{' '}
            {formatDate(notebook.updatedAt)}
          </p>
        </div>
      </button>

      {/* Context menu button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setShowMenu((v) => !v);
        }}
        aria-label={`More options for ${notebook.title}`}
        className="absolute top-2.5 left-2.5 p-1.5 rounded-lg bg-black/40 text-white/80 hover:text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
      >
        <MoreHorizontal className="w-3.5 h-3.5" />
      </button>

      {showMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => {
              setShowMenu(false);
              setShowColorPicker(false);
            }}
          />
          <div className="absolute top-9 left-0 z-50 bg-surface-elevated border border-hairline-strong rounded-xl shadow-2xl overflow-hidden min-w-[168px]">
            <button
              type="button"
              onClick={() => {
                onRename();
                setShowMenu(false);
              }}
              className="w-full px-4 py-2.5 text-xs text-left text-ink-muted hover:text-ink-primary hover:bg-surface-subtle flex items-center gap-2"
            >
              <Pencil className="w-3 h-3" /> Rename
            </button>
            <button
              type="button"
              onClick={() => {
                onPin();
                setShowMenu(false);
              }}
              className="w-full px-4 py-2.5 text-xs text-left text-ink-muted hover:text-ink-primary hover:bg-surface-subtle flex items-center gap-2"
            >
              <Pin className="w-3 h-3" /> {notebook.pinned ? 'Unpin' : 'Pin'}
            </button>
            <button
              type="button"
              onClick={() => setShowColorPicker((v) => !v)}
              className="w-full px-4 py-2.5 text-xs text-left text-ink-muted hover:text-ink-primary hover:bg-surface-subtle flex items-center gap-2"
            >
              <Palette className="w-3 h-3" /> Change Color
            </button>
            {showColorPicker && (
              <div className="px-3 pb-2.5 grid grid-cols-5 gap-1.5">
                {COVER_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      onChangeColor(c);
                      setShowMenu(false);
                      setShowColorPicker(false);
                    }}
                    className="w-6 h-6 rounded-full border border-hairline-strong hover:scale-110 transition-transform"
                    style={{ background: c }}
                  />
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                onMoveToFolder();
                setShowMenu(false);
              }}
              className="w-full px-4 py-2.5 text-xs text-left text-ink-muted hover:text-ink-primary hover:bg-surface-subtle flex items-center gap-2"
            >
              <FolderOpen className="w-3 h-3" /> Move to Folder
            </button>
            <div className="h-px bg-hairline" />
            <button
              type="button"
              onClick={() => {
                onDelete();
                setShowMenu(false);
              }}
              className="w-full px-4 py-2.5 text-xs text-left text-status-negative hover:bg-status-negative/10 flex items-center gap-2"
            >
              <Trash2 className="w-3 h-3" /> Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export const NotebookLibrary: React.FC<NotebookLibraryProps> = ({
  notebooks,
  folders,
  onOpenNotebook,
  onCreateNotebook,
  onCreateWhiteboard,
  onImportDocument,
  onDeleteNotebook,
  onUpdateNotebook,
  onCreateFolder,
}) => {
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('updatedAt');
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [showNewNotebook, setShowNewNotebook] = useState(false);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newColor, setNewColor] = useState('#38BDF8');
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await onImportDocument?.(file);
    } catch (err) {
      console.error('Import failed:', err);
    }
    if (e.target) e.target.value = '';
  };

  const currentFolderPath = useMemo(() => {
    const path: NoteFolder[] = [];
    let fid = activeFolderId;
    while (fid) {
      const f = folders.find((x) => x.id === fid);
      if (!f) break;
      path.unshift(f);
      fid = f.parentId;
    }
    return path;
  }, [activeFolderId, folders]);

  const subFolders = folders.filter((f) => f.parentId === activeFolderId);

  const visibleNotebooks = useMemo(() => {
    return notebooks
      .filter((nb) => {
        const matchFolder = nb.folderId === activeFolderId;
        const matchSearch = nb.title.toLowerCase().includes(search.toLowerCase());
        return matchFolder && matchSearch;
      })
      .sort((a, b) => {
        if (sortMode === 'name') return a.title.localeCompare(b.title);
        if (sortMode === 'updatedAt') return b.updatedAt - a.updatedAt;
        return b.createdAt - a.createdAt;
      });
  }, [notebooks, activeFolderId, search, sortMode]);

  const pinnedNotebooks = visibleNotebooks.filter((nb) => nb.pinned);
  const unpinnedNotebooks = visibleNotebooks.filter((nb) => !nb.pinned);

  const handleCreateNotebook = () => {
    if (!newTitle.trim()) return;
    onCreateNotebook(newTitle.trim(), newColor, activeFolderId ?? undefined);
    setNewTitle('');
    setNewColor('#38BDF8');
    setShowNewNotebook(false);
  };

  const handleCreateFolder = () => {
    if (!newTitle.trim()) return;
    onCreateFolder(newTitle.trim(), newColor, activeFolderId ?? undefined);
    setNewTitle('');
    setNewColor('#38BDF8');
    setShowNewFolder(false);
  };

  const handleRename = (id: string) => {
    if (!renameValue.trim()) return;
    onUpdateNotebook(id, { title: renameValue.trim() });
    setRenameId(null);
    setRenameValue('');
  };

  return (
    <div className="flex flex-col h-full bg-surface-canvas text-ink-primary">
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp"
        onChange={handleFileImport}
        className="hidden"
      />

      {/* Header */}
      <div className="px-6 lg:px-10 pt-6 pb-4 flex-shrink-0 border-b border-hairline">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">
              11 / Handwritten Canvas
            </span>
            <h1 className="text-2xl font-bold text-ink-primary tracking-tight flex items-center gap-2 mt-0.5">
              <BookOpen className="w-5 h-5 text-accent" />
              <span>Notes Studio</span>
            </h1>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              icon={<FileUp className="w-3.5 h-3.5 text-accent" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Import PDF
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={<Sparkles className="w-3.5 h-3.5 text-accent" />}
              onClick={() => {
                if (onCreateWhiteboard) {
                  onCreateWhiteboard('Infinite Whiteboard', '#38BDF8', activeFolderId ?? undefined);
                } else {
                  onCreateNotebook('Infinite Whiteboard', '#38BDF8', activeFolderId ?? undefined);
                }
              }}
            >
              Whiteboard
            </Button>

            <Button
              variant="outline"
              size="sm"
              icon={<Tablet className="w-3.5 h-3.5 text-accent" />}
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.hash = '#/preview';
                }
              }}
            >
              Tab Preview
            </Button>

            <Button
              variant="ghost"
              size="sm"
              icon={<ArrowUpDown className="w-3.5 h-3.5" />}
              onClick={() =>
                setSortMode((m) =>
                  m === 'name' ? 'updatedAt' : m === 'updatedAt' ? 'createdAt' : 'name'
                )
              }
            >
              {sortMode === 'name' ? 'A–Z' : sortMode === 'updatedAt' ? 'Modified' : 'Created'}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={<FolderPlus className="w-3.5 h-3.5" />}
              onClick={() => {
                setShowNewFolder(true);
                setShowNewNotebook(false);
                setNewTitle('');
              }}
            >
              Folder
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notebooks…"
              className="w-full bg-surface-elevated border border-hairline-strong rounded-xl pl-9 pr-4 py-2 text-xs text-ink-primary placeholder-ink-faint outline-none focus:border-accent transition-colors"
            />
          </div>

          <div className="flex items-center gap-1 text-xs text-ink-muted flex-wrap">
            <button
              type="button"
              onClick={() => setActiveFolderId(null)}
              className="hover:text-ink-primary transition-colors flex items-center gap-1"
            >
              <Home className="w-3 h-3" />
              Library
            </button>
            {currentFolderPath.map((f) => (
              <React.Fragment key={f.id}>
                <ChevronRight className="w-3 h-3" />
                <button
                  type="button"
                  onClick={() => setActiveFolderId(f.id)}
                  className="hover:text-ink-primary transition-colors"
                >
                  {f.name}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 lg:px-10 py-6 pb-24">
        {(showNewNotebook || showNewFolder) && (
          <div className="mb-6 p-4 tactile-card border border-hairline-strong rounded-2xl flex flex-col gap-3 max-w-lg">
            <p className="text-xs font-semibold text-ink-primary">
              {showNewNotebook ? 'New Notebook' : 'New Folder'}
            </p>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={showNewNotebook ? 'Notebook title…' : 'Folder name…'}
              className="bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary placeholder-ink-faint outline-none focus:border-accent"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter')
                  showNewNotebook ? handleCreateNotebook() : handleCreateFolder();
                if (e.key === 'Escape') {
                  setShowNewNotebook(false);
                  setShowNewFolder(false);
                }
              }}
            />
            <div className="flex items-center gap-2 flex-wrap">
              {COVER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewColor(c)}
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                    newColor === c ? 'border-ink-primary scale-110' : 'border-hairline'
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                onClick={showNewNotebook ? handleCreateNotebook : handleCreateFolder}
              >
                Create
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowNewNotebook(false);
                  setShowNewFolder(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {subFolders.length > 0 && (
          <div className="mb-6">
            <p className="text-[10px] font-mono font-semibold text-ink-faint uppercase tracking-[0.14em] mb-2.5">
              Folders
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {subFolders.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFolderId(f.id)}
                  className="flex items-center gap-2.5 p-3 tactile-card hover:border-accent/45 text-left"
                >
                  <Folder className="w-5 h-5 flex-shrink-0" style={{ color: f.color }} />
                  <span className="text-xs font-medium text-ink-primary truncate">{f.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {pinnedNotebooks.length > 0 && (
          <div className="mb-6">
            <p className="text-[10px] font-mono font-semibold text-ink-faint uppercase tracking-[0.14em] mb-2.5 flex items-center gap-1">
              <Pin className="w-3 h-3" /> Pinned
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {pinnedNotebooks.map((nb) => (
                <NotebookCard
                  key={nb.id}
                  notebook={nb}
                  onOpen={() => onOpenNotebook(nb.id)}
                  onRename={() => {
                    setRenameId(nb.id);
                    setRenameValue(nb.title);
                  }}
                  onDelete={() => onDeleteNotebook(nb.id)}
                  onChangeColor={(c) => onUpdateNotebook(nb.id, { color: c })}
                  onPin={() => onUpdateNotebook(nb.id, { pinned: !nb.pinned })}
                  onMoveToFolder={() => {}}
                />
              ))}
            </div>
          </div>
        )}

        {unpinnedNotebooks.length > 0 ? (
          <div>
            {pinnedNotebooks.length > 0 && (
              <p className="text-[10px] font-mono font-semibold text-ink-faint uppercase tracking-[0.14em] mb-2.5">
                All Notebooks
              </p>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {unpinnedNotebooks.map((nb) => (
                <NotebookCard
                  key={nb.id}
                  notebook={nb}
                  onOpen={() => onOpenNotebook(nb.id)}
                  onRename={() => {
                    setRenameId(nb.id);
                    setRenameValue(nb.title);
                  }}
                  onDelete={() => onDeleteNotebook(nb.id)}
                  onChangeColor={(c) => onUpdateNotebook(nb.id, { color: c })}
                  onPin={() => onUpdateNotebook(nb.id, { pinned: !nb.pinned })}
                  onMoveToFolder={() => {}}
                />
              ))}
            </div>
          </div>
        ) : (
          !showNewNotebook && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-surface-subtle border border-hairline flex items-center justify-center text-accent mb-4">
                <BookOpen className="w-7 h-7" />
              </div>
              <p className="text-ink-primary font-semibold mb-1">No notebooks yet</p>
              <p className="text-ink-muted text-xs mb-4">
                Create your first notebook or infinite whiteboard to start writing.
              </p>
              <Button
                variant="primary"
                size="sm"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={() => {
                  setShowNewNotebook(true);
                  setShowNewFolder(false);
                  setNewTitle('');
                }}
              >
                New Notebook
              </Button>
            </div>
          )
        )}
      </div>

      {/* Rename Modal */}
      {renameId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="tactile-card bg-surface-elevated border border-hairline-strong rounded-2xl p-5 shadow-2xl w-80">
            <p className="text-sm font-bold text-ink-primary mb-3">Rename Notebook</p>
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full bg-surface-subtle border border-hairline-strong rounded-xl px-3 py-2 text-xs text-ink-primary outline-none focus:border-accent mb-3"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRename(renameId);
                if (e.key === 'Escape') setRenameId(null);
              }}
            />
            <div className="flex gap-2">
              <Button
                variant="primary"
                size="sm"
                className="flex-1"
                onClick={() => handleRename(renameId)}
              >
                Rename
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setRenameId(null)}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Create Notebook FAB */}
      <button
        type="button"
        onClick={() => {
          setShowNewNotebook(true);
          setShowNewFolder(false);
          setNewTitle('');
        }}
        className="fixed bottom-6 right-6 w-12 h-12 rounded-full bg-accent text-accent-contrast flex items-center justify-center shadow-lg hover:scale-105 transition-transform z-20"
        title="New Notebook"
        aria-label="Create new notebook"
      >
        <Plus className="w-5 h-5" />
      </button>
    </div>
  );
};
