export type ToolMode =
  | 'pen'
  | 'pencil'
  | 'highlighter'
  | 'eraser'
  | 'lasso'
  | 'text'
  | 'shape'
  | 'table'
  | 'mindmap'
  | 'tape'
  | 'laser'
  | 'stickynote'
  | 'ruler'
  | 'select';
export type PenStyle = 'fountain' | 'ballpoint' | 'brush';
export type EraserMode = 'stroke' | 'pixel';
export type ShapeType = 'line' | 'arrow' | 'rectangle' | 'circle' | 'triangle';
export type PaperColor = 'white' | 'sepia' | 'black';
export type CanvasMode = 'page' | 'whiteboard';

export interface Point {
  x: number;
  y: number;
  pressure: number;
}

export interface Stroke {
  id: string;
  points: Point[];
  color: string;
  width: number;
  opacity: number;
  tool: ToolMode;
  penStyle: PenStyle;
  isHighlighter: boolean;
  timestamp: number;
}

export interface TextBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  content: string;
  fontSize: number;
  fontFamily: string;
  color: string;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
}

export interface ShapeObject {
  id: string;
  type: ShapeType;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  filled: boolean;
  fillColor: string;
}

// ─── Table Structure ────────────────────────────────────────────────────────
export interface TableCell {
  id: string;
  row: number;
  col: number;
  content: string;
}

export interface TableObject {
  id: string;
  x: number;
  y: number;
  rows: number;
  cols: number;
  colWidths: number[];
  rowHeights: number[];
  cells: TableCell[];
  headerBg?: string;
  borderColor?: string;
  borderWidth?: number;
}

// ─── Mind Map Structure ─────────────────────────────────────────────────────
export type MindMapShape = 'box' | 'circle' | 'pill' | 'diamond';

export interface MindMapNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: MindMapShape;
  title: string;
  color: string;
  bgColor: string;
  textColor: string;
  parentId?: string | null;
}

export type ConnectorStyle = 'curved' | 'straight' | 'step';

export interface MindMapConnector {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  label?: string;
  color: string;
  width: number;
  style: ConnectorStyle;
  arrowEnd?: boolean;
}

// ─── GoodNotes 6 Study Tape ────────────────────────────────────────────────
export interface StudyTape {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  revealed: boolean;
}

// ─── GoodNotes 6 Sticky Notes ──────────────────────────────────────────────
export interface StickyNote {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  content: string;
  rotation?: number;
}

// ─── GoodNotes 6 Voice Memo / Audio Recording ──────────────────────────────
export interface AudioMemo {
  id: string;
  title: string;
  duration: number; // in seconds
  dataUrl?: string; // base64 or audio blob URL
  timestamp: number;
}

export interface NotePage {
  id: string;
  strokes: Stroke[];
  textBoxes: TextBox[];
  shapes: ShapeObject[];
  tables?: TableObject[];
  mindMapNodes?: MindMapNode[];
  mindMapConnectors?: MindMapConnector[];
  tapes?: StudyTape[];
  stickyNotes?: StickyNote[];
  template: PageTemplate;
  paperColor?: PaperColor;
  width: number;
  height: number;
  backgroundImage?: string; // Data URL for imported PDF / slides / worksheet
  pdfPageNumber?: number;
  pdfDocumentName?: string;
  bookmarked?: boolean;
}

export type PageTemplate = 'blank' | 'ruled' | 'grid' | 'dotted' | 'cornell' | 'isometric';

export interface Notebook {
  id: string;
  title: string;
  color: string;
  icon: string;
  folderId: string | null;
  pages: NotePage[];
  canvasMode?: CanvasMode; // 'page' (standard A4) or 'whiteboard' (infinite continuous canvas)
  audioMemos?: AudioMemo[];
  createdAt: number;
  updatedAt: number;
  coverStyle: 'solid' | 'gradient';
  pinned: boolean;
  tags: string[];
}

export interface NoteFolder {
  id: string;
  name: string;
  color: string;
  parentId: string | null;
  createdAt: number;
}

export interface NotesState {
  notebooks: Notebook[];
  folders: NoteFolder[];
  activeNotebookId: string | null;
  activePageIndex: number;
}

export interface SelectionBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CanvasTransform {
  scale: number;
  translateX: number;
  translateY: number;
}
