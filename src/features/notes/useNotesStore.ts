import { useState, useEffect, useCallback, useRef } from 'react';
import {
  NotesState,
  Notebook,
  NoteFolder,
  NotePage,
  Stroke,
  TextBox,
  ShapeObject,
  PageTemplate,
  PaperColor,
  CanvasMode,
  StudyTape,
  StickyNote,
  AudioMemo,
  TableObject,
  MindMapNode,
  MindMapConnector,
} from './types';
import {
  loadNotesState,
  saveNotesState,
  createNotebook,
  createFolder,
  createPage,
  generateId,
} from './notesStorage';

const MAX_UNDO = 50;

interface UndoFrame {
  notebooks: Notebook[];
}

export function useNotesStore() {
  const [state, setStateRaw] = useState<NotesState>(loadNotesState);
  const undoStack = useRef<UndoFrame[]>([]);
  const redoStack = useRef<UndoFrame[]>([]);

  // Persist to localStorage with 300ms debounce to prevent I/O blocking during drawing/erasing
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveNotesState(state);
    }, 300);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [state]);

  // Ensure any pending state is saved immediately before page unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      saveNotesState(state);
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [state]);

  // Push to undo stack before any mutating change
  const pushUndo = useCallback((notebooks: Notebook[]) => {
    undoStack.current = [
      ...undoStack.current.slice(-MAX_UNDO + 1),
      { notebooks: JSON.parse(JSON.stringify(notebooks)) },
    ];
    redoStack.current = [];
  }, []);

  const setState = useCallback(
    (updater: (prev: NotesState) => NotesState, trackUndo = false) => {
      setStateRaw((prev) => {
        if (trackUndo) {
          pushUndo(prev.notebooks);
        }
        const next = updater(prev);
        return next;
      });
    },
    [pushUndo]
  );

  // ─── Notebook CRUD ─────────────────────────────────────────────────────────

  const addNotebook = useCallback(
    (title: string, color: string, folderId?: string, canvasMode: CanvasMode = 'page') => {
      const nb = createNotebook(title, color, folderId, canvasMode);
      setState((prev) => ({
        ...prev,
        notebooks: [...prev.notebooks, nb],
        activeNotebookId: nb.id,
        activePageIndex: 0,
      }));
      return nb.id;
    },
    [setState]
  );

  const createNotebookWithPages = useCallback(
    (title: string, pages: NotePage[], color: string = '#3DF5C6', folderId?: string) => {
      const nb = createNotebook(title, color, folderId);
      nb.pages = pages.length > 0 ? pages : [createPage('ruled')];
      setState((prev) => ({
        ...prev,
        notebooks: [...prev.notebooks, nb],
        activeNotebookId: nb.id,
        activePageIndex: 0,
      }));
      return nb.id;
    },
    [setState]
  );

  const appendPagesToNotebook = useCallback(
    (notebookId: string, pages: NotePage[]) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          return {
            ...nb,
            pages: [...nb.pages, ...pages],
            updatedAt: Date.now(),
          };
        }),
      }));
    },
    [setState]
  );

  const changeCanvasMode = useCallback(
    (notebookId: string, canvasMode: CanvasMode) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) =>
          nb.id === notebookId ? { ...nb, canvasMode, updatedAt: Date.now() } : nb
        ),
      }));
    },
    [setState]
  );

  const deleteNotebook = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.filter((nb) => nb.id !== id),
        activeNotebookId:
          prev.activeNotebookId === id ? null : prev.activeNotebookId,
        activePageIndex: 0,
      }));
    },
    [setState]
  );

  const updateNotebook = useCallback(
    (id: string, patch: Partial<Omit<Notebook, 'id' | 'pages'>>) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) =>
          nb.id === id ? { ...nb, ...patch, updatedAt: Date.now() } : nb
        ),
      }));
    },
    [setState]
  );

  const setActiveNotebook = useCallback(
    (id: string | null) => {
      setState((prev) => ({
        ...prev,
        activeNotebookId: id,
        activePageIndex: 0,
      }));
    },
    [setState]
  );

  // ─── Folder CRUD ───────────────────────────────────────────────────────────

  const addFolder = useCallback(
    (name: string, color: string, parentId?: string) => {
      const folder = createFolder(name, color, parentId);
      setState((prev) => ({
        ...prev,
        folders: [...prev.folders, folder],
      }));
      return folder.id;
    },
    [setState]
  );

  const deleteFolder = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        folders: prev.folders.filter((f) => f.id !== id),
        notebooks: prev.notebooks.map((nb) =>
          nb.folderId === id ? { ...nb, folderId: null } : nb
        ),
      }));
    },
    [setState]
  );

  const updateFolder = useCallback(
    (id: string, patch: Partial<Omit<NoteFolder, 'id'>>) => {
      setState((prev) => ({
        ...prev,
        folders: prev.folders.map((f) =>
          f.id === id ? { ...f, ...patch } : f
        ),
      }));
    },
    [setState]
  );

  // ─── Page CRUD ─────────────────────────────────────────────────────────────

  const addPage = useCallback(
    (notebookId: string, template: PageTemplate = 'ruled') => {
      const page = createPage(template);
      setState((prev) => {
        const notebooks = prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          return {
            ...nb,
            pages: [...nb.pages, page],
            updatedAt: Date.now(),
          };
        });
        const nb = notebooks.find((n) => n.id === notebookId);
        const newIndex = nb ? nb.pages.length - 1 : prev.activePageIndex;
        return {
          ...prev,
          notebooks,
          activePageIndex: newIndex,
        };
      });
    },
    [setState]
  );

  const deletePage = useCallback(
    (notebookId: string, pageIndex: number) => {
      setState((prev) => {
        const notebooks = prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          if (nb.pages.length <= 1) return nb; // keep at least one page
          const pages = nb.pages.filter((_, i) => i !== pageIndex);
          return { ...nb, pages, updatedAt: Date.now() };
        });
        const nb = notebooks.find((n) => n.id === notebookId);
        const maxIndex = nb ? nb.pages.length - 1 : 0;
        return {
          ...prev,
          notebooks,
          activePageIndex: Math.min(prev.activePageIndex, maxIndex),
        };
      });
    },
    [setState]
  );

  const duplicatePage = useCallback(
    (notebookId: string, pageIndex: number) => {
      setState((prev) => {
        const notebooks = prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          const source = nb.pages[pageIndex];
          if (!source) return nb;
          const clone: NotePage = {
            ...JSON.parse(JSON.stringify(source)),
            id: generateId(),
          };
          const pages = [
            ...nb.pages.slice(0, pageIndex + 1),
            clone,
            ...nb.pages.slice(pageIndex + 1),
          ];
          return { ...nb, pages, updatedAt: Date.now() };
        });
        return { ...prev, notebooks, activePageIndex: pageIndex + 1 };
      });
    },
    [setState]
  );

  const movePage = useCallback(
    (notebookId: string, fromIndex: number, toIndex: number) => {
      setState((prev) => {
        const notebooks = prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          const pages = [...nb.pages];
          const [moved] = pages.splice(fromIndex, 1);
          pages.splice(toIndex, 0, moved);
          return { ...nb, pages, updatedAt: Date.now() };
        });
        return { ...prev, notebooks, activePageIndex: toIndex };
      });
    },
    [setState]
  );

  const changePageTemplate = useCallback(
    (notebookId: string, pageIndex: number, template: PageTemplate) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          const pages = nb.pages.map((p, i) =>
            i === pageIndex ? { ...p, template } : p
          );
          return { ...nb, pages, updatedAt: Date.now() };
        }),
      }));
    },
    [setState]
  );

  const changePaperColor = useCallback(
    (notebookId: string, pageIndex: number, paperColor: PaperColor) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          const pages = nb.pages.map((p, i) =>
            i === pageIndex ? { ...p, paperColor } : p
          );
          return { ...nb, pages, updatedAt: Date.now() };
        }),
      }));
    },
    [setState]
  );

  const toggleBookmark = useCallback(
    (notebookId: string, pageIndex: number) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          const pages = nb.pages.map((p, i) =>
            i === pageIndex ? { ...p, bookmarked: !p.bookmarked } : p
          );
          return { ...nb, pages, updatedAt: Date.now() };
        }),
      }));
    },
    [setState]
  );

  const setActivePage = useCallback(
    (index: number) => {
      setState((prev) => ({ ...prev, activePageIndex: index }));
    },
    [setState]
  );

  // ─── Stroke / TextBox / Shape mutations ────────────────────────────────────

  const addStroke = useCallback(
    (notebookId: string, pageIndex: number, stroke: Stroke) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return { ...p, strokes: [...p.strokes, stroke] };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const removeStrokes = useCallback(
    (notebookId: string, pageIndex: number, strokeIds: string[]) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                strokes: p.strokes.filter((s) => !strokeIds.includes(s.id)),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const addTextBox = useCallback(
    (notebookId: string, pageIndex: number, box: TextBox) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return { ...p, textBoxes: [...p.textBoxes, box] };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const removeTextBox = useCallback(
    (notebookId: string, pageIndex: number, id: string) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                textBoxes: p.textBoxes.filter((tb) => tb.id !== id),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const addShape = useCallback(
    (notebookId: string, pageIndex: number, shape: ShapeObject) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return { ...p, shapes: [...p.shapes, shape] };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const removeShape = useCallback(
    (notebookId: string, pageIndex: number, id: string) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                shapes: p.shapes.filter((s) => s.id !== id),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  // ─── Table Operations ──────────────────────────────────────────────────────

  const addTable = useCallback(
    (notebookId: string, pageIndex: number, table: TableObject) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                tables: [...(p.tables || []), table],
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const updateTable = useCallback(
    (notebookId: string, pageIndex: number, tableId: string, patch: Partial<TableObject>) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                tables: (p.tables || []).map((t) => (t.id === tableId ? { ...t, ...patch } : t)),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const removeTable = useCallback(
    (notebookId: string, pageIndex: number, tableId: string) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                tables: (p.tables || []).filter((t) => t.id !== tableId),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  // ─── Mind Map Operations ───────────────────────────────────────────────────

  const addMindMapNode = useCallback(
    (notebookId: string, pageIndex: number, node: MindMapNode) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                mindMapNodes: [...(p.mindMapNodes || []), node],
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const updateMindMapNode = useCallback(
    (notebookId: string, pageIndex: number, nodeId: string, patch: Partial<MindMapNode>) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                mindMapNodes: (p.mindMapNodes || []).map((n) => (n.id === nodeId ? { ...n, ...patch } : n)),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const removeMindMapNode = useCallback(
    (notebookId: string, pageIndex: number, nodeId: string) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                mindMapNodes: (p.mindMapNodes || []).filter((n) => n.id !== nodeId),
                mindMapConnectors: (p.mindMapConnectors || []).filter(
                  (c) => c.fromNodeId !== nodeId && c.toNodeId !== nodeId
                ),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const addMindMapConnector = useCallback(
    (notebookId: string, pageIndex: number, connector: MindMapConnector) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                mindMapConnectors: [...(p.mindMapConnectors || []), connector],
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const removeMindMapConnector = useCallback(
    (notebookId: string, pageIndex: number, connectorId: string) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                mindMapConnectors: (p.mindMapConnectors || []).filter((c) => c.id !== connectorId),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  // ─── Lasso Selection Operations ───────────────────────────────────────────

  const moveItems = useCallback(
    (
      notebookId: string,
      pageIndex: number,
      selection: { strokes: string[]; textBoxes: string[]; shapes: string[] },
      dx: number,
      dy: number
    ) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                strokes: p.strokes.map((s) =>
                  selection.strokes.includes(s.id)
                    ? {
                        ...s,
                        points: s.points.map((pt) => ({
                          ...pt,
                          x: pt.x + dx,
                          y: pt.y + dy,
                        })),
                      }
                    : s
                ),
                textBoxes: p.textBoxes.map((tb) =>
                  selection.textBoxes.includes(tb.id)
                    ? { ...tb, x: tb.x + dx, y: tb.y + dy }
                    : tb
                ),
                shapes: p.shapes.map((sh) =>
                  selection.shapes.includes(sh.id)
                    ? {
                        ...sh,
                        x1: sh.x1 + dx,
                        y1: sh.y1 + dy,
                        x2: sh.x2 + dx,
                        y2: sh.y2 + dy,
                      }
                    : sh
                ),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const changeItemsColor = useCallback(
    (
      notebookId: string,
      pageIndex: number,
      selection: { strokes: string[]; textBoxes: string[]; shapes: string[] },
      color: string
    ) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                strokes: p.strokes.map((s) =>
                  selection.strokes.includes(s.id) ? { ...s, color } : s
                ),
                textBoxes: p.textBoxes.map((tb) =>
                  selection.textBoxes.includes(tb.id) ? { ...tb, color } : tb
                ),
                shapes: p.shapes.map((sh) =>
                  selection.shapes.includes(sh.id) ? { ...sh, color } : sh
                ),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const deleteItems = useCallback(
    (
      notebookId: string,
      pageIndex: number,
      selection: { strokes: string[]; textBoxes: string[]; shapes: string[] }
    ) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                strokes: p.strokes.filter((s) => !selection.strokes.includes(s.id)),
                textBoxes: p.textBoxes.filter((tb) => !selection.textBoxes.includes(tb.id)),
                shapes: p.shapes.filter((sh) => !selection.shapes.includes(sh.id)),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  // ─── GoodNotes 6 Study Tape Operations ────────────────────────────────────

  const addTape = useCallback(
    (notebookId: string, pageIndex: number, tape: StudyTape) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return { ...p, tapes: [...(p.tapes || []), tape] };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const toggleTape = useCallback(
    (notebookId: string, pageIndex: number, tapeId: string) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          const pages = nb.pages.map((p, i) => {
            if (i !== pageIndex) return p;
            return {
              ...p,
              tapes: (p.tapes || []).map((t) =>
                t.id === tapeId ? { ...t, revealed: !t.revealed } : t
              ),
            };
          });
          return { ...nb, pages, updatedAt: Date.now() };
        }),
      }));
    },
    [setState]
  );

  const revealAllTapes = useCallback(
    (notebookId: string, pageIndex: number, revealed: boolean) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          const pages = nb.pages.map((p, i) => {
            if (i !== pageIndex) return p;
            return {
              ...p,
              tapes: (p.tapes || []).map((t) => ({ ...t, revealed })),
            };
          });
          return { ...nb, pages, updatedAt: Date.now() };
        }),
      }));
    },
    [setState]
  );

  const removeTape = useCallback(
    (notebookId: string, pageIndex: number, tapeId: string) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                tapes: (p.tapes || []).filter((t) => t.id !== tapeId),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  // ─── GoodNotes 6 Sticky Notes Operations ──────────────────────────────────

  const addStickyNote = useCallback(
    (notebookId: string, pageIndex: number, note: StickyNote) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return { ...p, stickyNotes: [...(p.stickyNotes || []), note] };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  const updateStickyNote = useCallback(
    (notebookId: string, pageIndex: number, noteId: string, patch: Partial<StickyNote>) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) => {
          if (nb.id !== notebookId) return nb;
          const pages = nb.pages.map((p, i) => {
            if (i !== pageIndex) return p;
            return {
              ...p,
              stickyNotes: (p.stickyNotes || []).map((sn) =>
                sn.id === noteId ? { ...sn, ...patch } : sn
              ),
            };
          });
          return { ...nb, pages, updatedAt: Date.now() };
        }),
      }));
    },
    [setState]
  );

  const removeStickyNote = useCallback(
    (notebookId: string, pageIndex: number, noteId: string) => {
      setState(
        (prev) => ({
          ...prev,
          notebooks: prev.notebooks.map((nb) => {
            if (nb.id !== notebookId) return nb;
            const pages = nb.pages.map((p, i) => {
              if (i !== pageIndex) return p;
              return {
                ...p,
                stickyNotes: (p.stickyNotes || []).filter((sn) => sn.id !== noteId),
              };
            });
            return { ...nb, pages, updatedAt: Date.now() };
          }),
        }),
        true
      );
    },
    [setState]
  );

  // ─── GoodNotes 6 Audio Recording Operations ───────────────────────────────

  const addAudioMemo = useCallback(
    (notebookId: string, memo: AudioMemo) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) =>
          nb.id === notebookId
            ? { ...nb, audioMemos: [...(nb.audioMemos || []), memo], updatedAt: Date.now() }
            : nb
        ),
      }));
    },
    [setState]
  );

  const deleteAudioMemo = useCallback(
    (notebookId: string, memoId: string) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((nb) =>
          nb.id === notebookId
            ? { ...nb, audioMemos: (nb.audioMemos || []).filter((m) => m.id !== memoId), updatedAt: Date.now() }
            : nb
        ),
      }));
    },
    [setState]
  );

  // ─── Undo / Redo ───────────────────────────────────────────────────────────

  const undo = useCallback(() => {
    const frame = undoStack.current.pop();
    if (!frame) return;
    setStateRaw((prev) => {
      redoStack.current = [
        ...redoStack.current,
        { notebooks: JSON.parse(JSON.stringify(prev.notebooks)) },
      ];
      return { ...prev, notebooks: frame.notebooks };
    });
  }, []);

  const redo = useCallback(() => {
    const frame = redoStack.current.pop();
    if (!frame) return;
    setStateRaw((prev) => {
      undoStack.current = [
        ...undoStack.current,
        { notebooks: JSON.parse(JSON.stringify(prev.notebooks)) },
      ];
      return { ...prev, notebooks: frame.notebooks };
    });
  }, []);

  const canUndo = undoStack.current.length > 0;
  const canRedo = redoStack.current.length > 0;

  // ─── Derived helpers ───────────────────────────────────────────────────────

  const activeNotebook = state.notebooks.find(
    (nb) => nb.id === state.activeNotebookId
  ) ?? null;

  const activePage: NotePage | null =
    activeNotebook?.pages[state.activePageIndex] ?? null;

  return {
    // state
    notebooks: state.notebooks,
    folders: state.folders,
    activeNotebookId: state.activeNotebookId,
    activePageIndex: state.activePageIndex,
    activeNotebook,
    activePage,
    canUndo,
    canRedo,

    // notebook ops
    addNotebook,
    createNotebookWithPages,
    appendPagesToNotebook,
    changeCanvasMode,
    deleteNotebook,
    updateNotebook,
    setActiveNotebook,

    // folder ops
    addFolder,
    deleteFolder,
    updateFolder,

    // page ops
    addPage,
    deletePage,
    duplicatePage,
    movePage,
    changePageTemplate,
    changePaperColor,
    toggleBookmark,
    setActivePage,

    // drawing ops
    addStroke,
    removeStrokes,
    addTextBox,
    removeTextBox,
    addShape,
    removeShape,

    // study tape ops
    addTape,
    toggleTape,
    revealAllTapes,
    removeTape,

    // sticky note ops
    addStickyNote,
    updateStickyNote,
    removeStickyNote,

    // audio memo ops
    addAudioMemo,
    deleteAudioMemo,

    // table ops
    addTable,
    updateTable,
    removeTable,

    // mind map ops
    addMindMapNode,
    updateMindMapNode,
    removeMindMapNode,
    addMindMapConnector,
    removeMindMapConnector,

    // lasso ops
    moveItems,
    changeItemsColor,
    deleteItems,

    // undo/redo
    undo,
    redo,
  };
}
