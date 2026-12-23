import {
  NotesState,
  Notebook,
  NoteFolder,
  NotePage,
  PageTemplate,
  PaperColor,
  CanvasMode,
  Stroke,
  Point,
} from './types';

const STORAGE_KEY = 'notes_state';

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return (
    Math.random().toString(36).substring(2, 9) +
    Date.now().toString(36)
  );
}

export function createPage(
  template: PageTemplate = 'ruled',
  paperColor: PaperColor = 'white',
  width = 794,
  height = 1123,
  backgroundImage?: string
): NotePage {
  return {
    id: generateId(),
    strokes: [],
    textBoxes: [],
    shapes: [],
    tables: [],
    mindMapNodes: [],
    mindMapConnectors: [],
    tapes: [],
    stickyNotes: [],
    template,
    paperColor,
    width,
    height,
    backgroundImage,
    bookmarked: false,
  };
}

export function createNotebook(
  title: string,
  color: string = '#3DF5C6',
  folderId?: string,
  canvasMode: CanvasMode = 'page'
): Notebook {
  const now = Date.now();
  return {
    id: generateId(),
    title,
    color,
    icon: canvasMode === 'whiteboard' ? '📋' : '📓',
    folderId: folderId ?? null,
    canvasMode,
    audioMemos: [],
    pages: [createPage('ruled', 'white', canvasMode === 'whiteboard' ? 2400 : 794, canvasMode === 'whiteboard' ? 1600 : 1123)],
    createdAt: now,
    updatedAt: now,
    coverStyle: 'solid',
    pinned: false,
    tags: [],
  };
}

export function createFolder(
  name: string,
  color: string = '#36D6F6',
  parentId?: string
): NoteFolder {
  return {
    id: generateId(),
    name,
    color,
    parentId: parentId ?? null,
    createdAt: Date.now(),
  };
}

function makeSampleStrokes(): Stroke[] {
  const makePoint = (x: number, y: number, pressure: number): Point => ({
    x,
    y,
    pressure,
  });

  const stroke1: Stroke = {
    id: generateId(),
    points: [
      makePoint(80, 80, 0.4),
      makePoint(120, 75, 0.5),
      makePoint(160, 80, 0.6),
      makePoint(200, 75, 0.5),
      makePoint(240, 80, 0.4),
    ],
    color: '#1a1a2e',
    width: 3,
    opacity: 1,
    tool: 'pen',
    penStyle: 'fountain',
    isHighlighter: false,
    timestamp: Date.now() - 5000,
  };

  const stroke2: Stroke = {
    id: generateId(),
    points: [
      makePoint(80, 130, 0.5),
      makePoint(120, 128, 0.55),
      makePoint(160, 130, 0.6),
      makePoint(200, 128, 0.55),
      makePoint(240, 130, 0.5),
      makePoint(280, 128, 0.5),
    ],
    color: '#3DF5C6',
    width: 8,
    opacity: 0.4,
    tool: 'highlighter',
    penStyle: 'ballpoint',
    isHighlighter: true,
    timestamp: Date.now() - 4000,
  };

  const stroke3: Stroke = {
    id: generateId(),
    points: [
      makePoint(80, 200, 0.3),
      makePoint(90, 220, 0.5),
      makePoint(110, 250, 0.7),
      makePoint(130, 270, 0.8),
      makePoint(150, 280, 0.6),
      makePoint(170, 260, 0.5),
      makePoint(180, 240, 0.4),
    ],
    color: '#3b82f6',
    width: 2,
    opacity: 0.9,
    tool: 'pen',
    penStyle: 'ballpoint',
    isHighlighter: false,
    timestamp: Date.now() - 3000,
  };

  return [stroke1, stroke2, stroke3];
}

export const SAMPLE_NOTEBOOK: Notebook = (() => {
  const page = createPage('ruled');
  page.strokes = makeSampleStrokes();
  const now = Date.now();
  return {
    id: generateId(),
    title: 'My First Notebook',
    color: '#3DF5C6',
    icon: '📓',
    folderId: null,
    pages: [page],
    createdAt: now,
    updatedAt: now,
    coverStyle: 'solid',
    pinned: false,
    tags: ['welcome'],
  };
})();

const DEFAULT_STATE: NotesState = {
  notebooks: [SAMPLE_NOTEBOOK],
  folders: [],
  activeNotebookId: null,
  activePageIndex: 0,
};

export function loadNotesState(): NotesState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as NotesState;
    return parsed;
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveNotesState(state: NotesState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('[NotesStorage] Failed to save notes state:', e);
  }
}
