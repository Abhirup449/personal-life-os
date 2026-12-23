import React, {
  useRef,
  useEffect,
  useCallback,
  useState,
  useMemo,
} from 'react';
import {
  NotePage,
  ToolMode,
  PenStyle,
  EraserMode,
  Stroke,
  TextBox,
  ShapeObject,
  TableObject,
  TableCell,
  MindMapNode,
  MindMapConnector,
  MindMapShape,
  Point,
  CanvasTransform,
  StudyTape,
  StickyNote,
  CanvasMode,
} from '../types';
import { generateId } from '../notesStorage';
import {
  renderStroke,
  renderTextBox,
  renderShape,
  renderPageTemplate,
  renderTable,
  renderMindMapNode,
  renderMindMapConnector,
  renderStudyTape,
  renderStickyNote,
} from './strokeRenderer';
import {
  hitTestStroke,
  hitTestTextBox,
  hitTestShape,
  recognizeShape,
  snapToShape,
} from './lassoTool';
import {
  Trash2,
  Palette,
  X,
  Target,
  ZoomIn,
  ZoomOut,
  Plus,
  ArrowRight,
  Move,
  Table as TableIcon,
  Network,
  Ruler,
  RotateCw,
  Wand2,
  StickyNote as StickyNoteIcon,
  Eye,
  EyeOff,
} from 'lucide-react';

interface NoteCanvasProps {
  page: NotePage;
  tool: ToolMode;
  penStyle: PenStyle;
  color: string;
  strokeWidth: number;
  opacity: number;
  eraserMode: EraserMode;
  mindMapShape?: MindMapShape;
  canvasMode?: CanvasMode;
  rulerActive?: boolean;
  tapeColor?: string;
  onAddStroke: (stroke: Stroke) => void;
  onAddTextBox: (box: TextBox) => void;
  onAddShape: (shape: ShapeObject) => void;
  onAddTable?: (table: TableObject) => void;
  onUpdateTable?: (tableId: string, patch: Partial<TableObject>) => void;
  onRemoveTable?: (tableId: string) => void;
  onAddMindMapNode?: (node: MindMapNode) => void;
  onUpdateMindMapNode?: (nodeId: string, patch: Partial<MindMapNode>) => void;
  onRemoveMindMapNode?: (nodeId: string) => void;
  onAddMindMapConnector?: (connector: MindMapConnector) => void;
  onRemoveMindMapConnector?: (connectorId: string) => void;
  onAddTape?: (tape: StudyTape) => void;
  onToggleTape?: (tapeId: string) => void;
  onRemoveTape?: (tapeId: string) => void;
  onAddStickyNote?: (note: StickyNote) => void;
  onUpdateStickyNote?: (noteId: string, patch: Partial<StickyNote>) => void;
  onRemoveStickyNote?: (noteId: string) => void;
  onEraseStrokes: (ids: string[]) => void;
  onErasePixels: (region: { x: number; y: number; radius: number }) => void;
  onEraseTextBoxes?: (ids: string[]) => void;
  onEraseShapes?: (ids: string[]) => void;
  onMoveSelection?: (
    selection: { strokes: string[]; textBoxes: string[]; shapes: string[] },
    dx: number,
    dy: number
  ) => void;
  onChangeSelectionColor?: (
    selection: { strokes: string[]; textBoxes: string[]; shapes: string[] },
    color: string
  ) => void;
  onDeleteSelection?: (
    selection: { strokes: string[]; textBoxes: string[]; shapes: string[] }
  ) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectContent?: (selection: {
    strokes: string[];
    textBoxes: string[];
    shapes: string[];
  }) => void;
  readOnly?: boolean;
}

const MIN_SCALE = 0.25;
const MAX_SCALE = 4.0;

export const NoteCanvas: React.FC<NoteCanvasProps> = ({
  page,
  tool,
  penStyle,
  color,
  strokeWidth,
  opacity,
  eraserMode,
  mindMapShape = 'box',
  canvasMode = 'page',
  rulerActive = false,
  tapeColor = '#3DF5C6',
  onAddStroke,
  onAddTextBox,
  onAddShape,
  onAddTable,
  onUpdateTable,
  onRemoveTable,
  onAddMindMapNode,
  onUpdateMindMapNode,
  onRemoveMindMapNode,
  onAddMindMapConnector,
  onRemoveMindMapConnector,
  onAddTape,
  onToggleTape,
  onRemoveTape,
  onAddStickyNote,
  onUpdateStickyNote,
  onRemoveStickyNote,
  onEraseStrokes,
  onErasePixels,
  onEraseTextBoxes,
  onEraseShapes,
  onMoveSelection,
  onChangeSelectionColor,
  onDeleteSelection,
  onUndo,
  onRedo,
  onSelectContent,
  readOnly = false,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [transform, setTransform] = useState<CanvasTransform>({
    scale: 0.85,
    translateX: 80,
    translateY: 40,
  });

  const [sPenDetected, setSPenDetected] = useState(false);

  // Live props in refs to guarantee ZERO stale closures
  const toolRef = useRef(tool);
  toolRef.current = tool;
  const colorRef = useRef(color);
  colorRef.current = color;
  const strokeWidthRef = useRef(strokeWidth);
  strokeWidthRef.current = strokeWidth;
  const opacityRef = useRef(opacity);
  opacityRef.current = opacity;
  const penStyleRef = useRef(penStyle);
  penStyleRef.current = penStyle;
  const eraserModeRef = useRef(eraserMode);
  eraserModeRef.current = eraserMode;
  const pageRef = useRef(page);
  pageRef.current = page;
  const transformRef = useRef(transform);
  transformRef.current = transform;
  const mindMapShapeRef = useRef(mindMapShape);
  mindMapShapeRef.current = mindMapShape;
  const canvasModeRef = useRef(canvasMode);
  canvasModeRef.current = canvasMode;
  const tapeColorRef = useRef(tapeColor);
  tapeColorRef.current = tapeColor;
  const rulerActiveRef = useRef(rulerActive);
  rulerActiveRef.current = rulerActive;

  // Drawing state
  const currentStrokeRef = useRef<Point[]>([]);
  const activePointerIdRef = useRef<number | null>(null);
  const isDrawingRef = useRef(false);

  // High-performance DOM reticle ref (Zero React re-renders)
  const eraserReticleRef = useRef<HTMLDivElement>(null);
  const erasedInDragRef = useRef<Set<string>>(new Set());
  const rafIdRef = useRef<number | null>(null);

  // Background Image Cache
  const bgImageRef = useRef<HTMLImageElement | null>(null);

  // Study Tape live dragging
  const tapeDragStartRef = useRef<Point | null>(null);

  // GoodNotes 6 Presentation Laser Pointer state
  interface LaserPoint {
    x: number;
    y: number;
    time: number;
  }
  const laserPointsRef = useRef<LaserPoint[]>([]);
  const laserRafRef = useRef<number | null>(null);

  // GoodNotes 6 Acrylic Geometry Ruler state
  const [ruler, setRuler] = useState<{
    x: number;
    y: number;
    angle: number;
    length: number;
    thickness: number;
  }>({
    x: page.width / 2,
    y: page.height / 2,
    angle: 0,
    length: 520,
    thickness: 82,
  });
  const rulerRef = useRef(ruler);
  rulerRef.current = ruler;

  // Snap ink points to ruler straight edge when ruler is active
  const snapPointToRuler = useCallback((pt: Point): Point => {
    if (!rulerActiveRef.current) return pt;
    const r = rulerRef.current;
    const rad = (r.angle * Math.PI) / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const vx = -Math.sin(rad);
    const vy = Math.cos(rad);

    // Top edge center
    const edgeCenterX = r.x - (r.thickness / 2) * vx;
    const edgeCenterY = r.y - (r.thickness / 2) * vy;

    const halfLen = r.length / 2;
    const p1x = edgeCenterX - halfLen * ux;
    const p1y = edgeCenterY - halfLen * uy;
    const p2x = edgeCenterX + halfLen * ux;
    const p2y = edgeCenterY + halfLen * uy;

    const dx = p2x - p1x;
    const dy = p2y - p1y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return pt;

    const t = ((pt.x - p1x) * dx + (pt.y - p1y) * dy) / lenSq;
    if (t < -0.05 || t > 1.05) return pt;

    const clampT = Math.max(0, Math.min(1, t));
    const projX = p1x + clampT * dx;
    const projY = p1y + clampT * dy;
    const dist = Math.hypot(pt.x - projX, pt.y - projY);

    if (dist < 32) {
      return { ...pt, x: projX, y: projY };
    }
    return pt;
  }, []);

  const handleRulerBodyPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = ruler.x;
    const initY = ruler.y;
    const curScale = transformRef.current.scale;

    const handlePointerMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / curScale;
      const dy = (ev.clientY - startY) / curScale;
      setRuler((prev) => ({ ...prev, x: initX + dx, y: initY + dy }));
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  const handleRulerRotatePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const curTransform = transformRef.current;
    const centerScreenX = rect.left + ruler.x * curTransform.scale + curTransform.translateX;
    const centerScreenY = rect.top + ruler.y * curTransform.scale + curTransform.translateY;

    const handlePointerMove = (ev: PointerEvent) => {
      const angleRad = Math.atan2(ev.clientY - centerScreenY, ev.clientX - centerScreenX);
      let angleDeg = Math.round((angleRad * 180) / Math.PI);
      [0, 45, 90, 135, 180, -45, -90, -135, -180].forEach((snap) => {
        if (Math.abs(angleDeg - snap) <= 3) angleDeg = snap;
      });
      setRuler((prev) => ({ ...prev, angle: angleDeg }));
    };

    const handlePointerUp = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
  };

  // Sticky Note drag start handler
  const handleStickyNoteDragStart = (e: React.PointerEvent, note: StickyNote) => {
    e.stopPropagation();
    const startX = e.clientX;
    const startY = e.clientY;
    const initX = note.x;
    const initY = note.y;
    const curScale = transformRef.current.scale;

    const handleMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / curScale;
      const dy = (ev.clientY - startY) / curScale;
      onUpdateStickyNote?.(note.id, { x: Math.round(initX + dx), y: Math.round(initY + dy) });
    };

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  // Lasso state
  const lassoPointsRef = useRef<Point[]>([]);
  const [selectedItems, setSelectedItems] = useState<{
    strokes: string[];
    textBoxes: string[];
    shapes: string[];
  } | null>(null);
  const [isDraggingSelection, setIsDraggingSelection] = useState(false);
  const dragStartPosRef = useRef<{ x: number; y: number } | null>(null);

  // Text insertion state
  const [textPos, setTextPos] = useState<{ x: number; y: number } | null>(null);
  const [textContent, setTextContent] = useState('');
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  // Table active cell editor & dragging state
  const [activeCellEdit, setActiveCellEdit] = useState<{
    tableId: string;
    row: number;
    col: number;
    text: string;
  } | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [isDraggingTable, setIsDraggingTable] = useState<string | null>(null);
  const tableDragStartRef = useRef<{ startX: number; startY: number; initialTableX: number; initialTableY: number } | null>(null);
  const [isResizingCol, setIsResizingCol] = useState<{
    tableId: string;
    colIndex: number;
    startX: number;
    initialWidth: number;
  } | null>(null);

  // Mind map active node & dragging state
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [nodeEditText, setNodeEditText] = useState('');
  const [connectingFromNodeId, setConnectingFromNodeId] = useState<string | null>(null);
  const [isDraggingNode, setIsDraggingNode] = useState<string | null>(null);
  const nodeDragStartRef = useRef<{ startX: number; startY: number; initialNodeX: number; initialNodeY: number } | null>(null);

  // Multi-touch tracking
  const activePointersMap = useRef(new Map<number, { id: number; type: string; x: number; y: number }>());
  const lastPinchDistRef = useRef(0);
  const lastPinchCenterRef = useRef<{ x: number; y: number } | null>(null);

  // ─── Automatic Page Centering ──────────────────────────────────────────
  const centerPage = useCallback(
    (customScale?: number) => {
      const container = containerRef.current;
      if (!container) return;
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (cw <= 0 || ch <= 0) return;

      const padX = 48;
      const padY = 48;
      const fitScale = Math.min((cw - padX * 2) / page.width, (ch - padY * 2) / page.height, 1.25);
      const targetScale = customScale !== undefined ? customScale : Math.max(0.4, fitScale);

      const tx = (cw - page.width * targetScale) / 2;
      const ty = Math.max(36, (ch - page.height * targetScale) / 2);

      setTransform({
        scale: targetScale,
        translateX: tx,
        translateY: ty,
      });
    },
    [page.width, page.height]
  );

  // Auto-center on initial mount and when page changes
  useEffect(() => {
    centerPage();
  }, [page.id, centerPage]);

  // ─── Coordinate transform ───────────────────────────────────────────────
  const toCanvasPoint = useCallback((clientX: number, clientY: number, pressure: number): Point => {
    const container = containerRef.current;
    if (!container) return { x: clientX, y: clientY, pressure: pressure > 0 ? pressure : 0.5 };
    const rect = container.getBoundingClientRect();
    const curTransform = transformRef.current;
    // Account for outer CSS scaling (e.g. Samsung Tab Simulator)
    const scaleFactorX = container.clientWidth / (rect.width || 1);
    const scaleFactorY = container.clientHeight / (rect.height || 1);
    const screenX = (clientX - rect.left) * scaleFactorX;
    const screenY = (clientY - rect.top) * scaleFactorY;
    return {
      x: (screenX - curTransform.translateX) / curTransform.scale,
      y: (screenY - curTransform.translateY) / curTransform.scale,
      pressure: pressure > 0 ? pressure : 0.5,
    };
  }, []);

  // ─── Sizing with DPR ───────────────────────────────────────────────────
  const resizeCanvases = useCallback(() => {
    const container = containerRef.current;
    const bg = bgCanvasRef.current;
    const fg = fgCanvasRef.current;
    if (!container || !bg || !fg) return;

    const dpr = window.devicePixelRatio || 1;
    const w = container.clientWidth;
    const h = container.clientHeight;

    bg.width = w * dpr;
    bg.height = h * dpr;
    bg.style.width = `${w}px`;
    bg.style.height = `${h}px`;

    fg.width = w * dpr;
    fg.height = h * dpr;
    fg.style.width = `${w}px`;
    fg.style.height = `${h}px`;
  }, []);

  useEffect(() => {
    resizeCanvases();
    const ro = new ResizeObserver(resizeCanvases);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [resizeCanvases]);

  // ─── Background image loading & caching ────────────────────────────────
  useEffect(() => {
    if (!page.backgroundImage) {
      bgImageRef.current = null;
      renderBackground();
      return;
    }
    const img = new Image();
    img.onload = () => {
      bgImageRef.current = img;
      renderBackground();
    };
    img.src = page.backgroundImage;
  }, [page.backgroundImage, page.id]);

  // ─── Background canvas render ──────────────────────────────────────────
  const renderBackground = useCallback(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const curTransform = transformRef.current;
    const scaledTransform: CanvasTransform = {
      scale: curTransform.scale * dpr,
      translateX: curTransform.translateX * dpr,
      translateY: curTransform.translateY * dpr,
    };

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw page drop shadow & sheet backing (in standard page mode)
    if (canvasModeRef.current !== 'whiteboard') {
      ctx.save();
      ctx.setTransform(
        scaledTransform.scale,
        0,
        0,
        scaledTransform.scale,
        scaledTransform.translateX,
        scaledTransform.translateY
      );
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 24 / curTransform.scale;
      ctx.shadowOffsetY = 10 / curTransform.scale;
      let sheetColor = '#ffffff';
      if (page.paperColor === 'sepia') sheetColor = '#fcf8ee';
      else if (page.paperColor === 'black') sheetColor = '#14161f';
      ctx.fillStyle = sheetColor;
      ctx.fillRect(0, 0, page.width, page.height);
      ctx.restore();
    }

    // 2. Render template ruled lines / grid / cornell / background image
    renderPageTemplate(
      ctx,
      page.template,
      page.width,
      page.height,
      scaledTransform,
      page.paperColor || 'white',
      bgImageRef.current
    );

    // In infinite whiteboard mode, tile subtle grid across entire canvas viewport
    if (canvasModeRef.current === 'whiteboard') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      const spacing = 40 * curTransform.scale * dpr;
      const ox = (curTransform.translateX * dpr) % spacing;
      const oy = (curTransform.translateY * dpr) % spacing;
      ctx.beginPath();
      for (let x = ox; x < canvas.width; x += spacing) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
      }
      for (let y = oy; y < canvas.height; y += spacing) {
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 3. Render strokes, text boxes, and shapes
    page.strokes.forEach((stroke) => renderStroke(ctx, stroke, scaledTransform));
    page.textBoxes.forEach((tb) => renderTextBox(ctx, tb, scaledTransform));
    page.shapes.forEach((shape) => renderShape(ctx, shape, scaledTransform));

    // 4. Render tables
    (page.tables || []).forEach((tbl) => renderTable(ctx, tbl, scaledTransform));

    // 5. Render mind map connectors & nodes
    const nodes = page.mindMapNodes || [];
    (page.mindMapConnectors || []).forEach((conn) =>
      renderMindMapConnector(ctx, conn, nodes, scaledTransform)
    );
    nodes.forEach((node) => renderMindMapNode(ctx, node, scaledTransform));

    // 6. Render GoodNotes 6 Study Tape
    (page.tapes || []).forEach((tape) => renderStudyTape(ctx, tape, scaledTransform));

    // 7. Render GoodNotes 6 Sticky Notes
    (page.stickyNotes || []).forEach((note) => renderStickyNote(ctx, note, scaledTransform));
  }, [page, transform]);

  useEffect(() => {
    renderBackground();
  }, [renderBackground]);

  // ─── Laser Animation Frame Loop ────────────────────────────────────────
  const renderLaserFrame = useCallback(() => {
    const canvas = fgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const now = performance.now();
    laserPointsRef.current = laserPointsRef.current.filter((p) => now - p.time < 1100);
    const pts = laserPointsRef.current;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (pts.length > 1) {
      const dpr = window.devicePixelRatio || 1;
      const curTransform = transformRef.current;
      const scaledTransform: CanvasTransform = {
        scale: curTransform.scale * dpr,
        translateX: curTransform.translateX * dpr,
        translateY: curTransform.translateY * dpr,
      };

      ctx.save();
      ctx.setTransform(
        scaledTransform.scale,
        0,
        0,
        scaledTransform.scale,
        scaledTransform.translateX,
        scaledTransform.translateY
      );

      for (let i = 1; i < pts.length; i++) {
        const p1 = pts[i - 1];
        const p2 = pts[i];
        const age = now - p2.time;
        const progress = 1 - Math.min(1, age / 1100);

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.strokeStyle = `rgba(255, 45, 85, ${progress * 0.95})`;
        ctx.shadowColor = '#ff2d55';
        ctx.shadowBlur = 14 / curTransform.scale;
        ctx.lineWidth = (6 * progress + 2) / curTransform.scale;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      const last = pts[pts.length - 1];
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ff2d55';
      ctx.shadowBlur = 18 / curTransform.scale;
      ctx.beginPath();
      ctx.arc(last.x, last.y, 4 / curTransform.scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      laserRafRef.current = requestAnimationFrame(renderLaserFrame);
    } else {
      laserRafRef.current = null;
    }
  }, []);

  // ─── Foreground canvas render ──────────────────────────────────────────
  const clearForeground = useCallback(() => {
    const canvas = fgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const renderLiveStroke = useCallback(() => {
    const canvas = fgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const curTransform = transformRef.current;
    const scaledTransform: CanvasTransform = {
      scale: curTransform.scale * dpr,
      translateX: curTransform.translateX * dpr,
      translateY: curTransform.translateY * dpr,
    };

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const pts = currentStrokeRef.current;
    const curTool = toolRef.current;
    const curColor = colorRef.current;
    const curWidth = strokeWidthRef.current;
    const curOpacity = opacityRef.current;
    const curPenStyle = penStyleRef.current;

    // 1. Lasso outline
    if (curTool === 'lasso' && pts.length > 1) {
      ctx.save();
      ctx.setTransform(
        scaledTransform.scale,
        0,
        0,
        scaledTransform.scale,
        scaledTransform.translateX,
        scaledTransform.translateY
      );
      ctx.setLineDash([6 / curTransform.scale, 4 / curTransform.scale]);
      ctx.strokeStyle = '#3DF5C6';
      ctx.fillStyle = 'rgba(61, 245, 198, 0.12)';
      ctx.lineWidth = 2 / curTransform.scale;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      pts.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 2. Study Tape live drag preview
    if (curTool === 'tape' && tapeDragStartRef.current && pts.length > 0) {
      const start = tapeDragStartRef.current;
      const cur = pts[pts.length - 1];
      const x = Math.min(start.x, cur.x);
      const y = Math.min(start.y, cur.y);
      const w = Math.abs(cur.x - start.x);
      const h = Math.abs(cur.y - start.y);
      ctx.save();
      ctx.setTransform(
        scaledTransform.scale,
        0,
        0,
        scaledTransform.scale,
        scaledTransform.translateX,
        scaledTransform.translateY
      );
      ctx.fillStyle = tapeColorRef.current || '#3DF5C6';
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 2 / curTransform.scale;
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
      return;
    }

    if (pts.length < 2) return;

    // 3. Regular pen / pencil / highlighter / shape
    const liveStroke: Stroke = {
      id: 'live',
      points: pts,
      color: curTool === 'highlighter' && curColor === '#000000' ? '#FACC15' : curColor,
      width: curTool === 'highlighter' ? Math.max(22, curWidth * 3) : curWidth,
      opacity: curTool === 'highlighter' ? 0.4 : curOpacity,
      tool: curTool,
      penStyle: curPenStyle,
      isHighlighter: curTool === 'highlighter',
      timestamp: Date.now(),
    };

    renderStroke(ctx, liveStroke, scaledTransform);
  }, []);

  // ─── Throttled Live Render RAF ──────────────────────────────────────────
  const scheduleLiveRender = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      renderLiveStroke();
    });
  }, [renderLiveStroke]);

  // ─── Eraser execution helper (with swipe deduplication) ────────────────
  const executeEraseAt = useCallback((point: Point) => {
    const curPage = pageRef.current;
    const curWidth = strokeWidthRef.current;
    const radius = Math.max(18, curWidth * 4);

    // Erase strokes
    const strokesToErase = curPage.strokes
      .filter((s) => !erasedInDragRef.current.has(s.id) && s.points.some((sp) => Math.hypot(sp.x - point.x, sp.y - point.y) < radius))
      .map((s) => s.id);

    if (strokesToErase.length > 0) {
      strokesToErase.forEach((id) => erasedInDragRef.current.add(id));
      onEraseStrokes(strokesToErase);
    }

    // Erase shapes
    if (onEraseShapes) {
      const shapesToErase = curPage.shapes
        .filter((sh) => {
          if (erasedInDragRef.current.has(sh.id)) return false;
          const centerX = (sh.x1 + sh.x2) / 2;
          const centerY = (sh.y1 + sh.y2) / 2;
          return Math.hypot(centerX - point.x, centerY - point.y) < radius * 1.5;
        })
        .map((sh) => sh.id);

      if (shapesToErase.length > 0) {
        shapesToErase.forEach((id) => erasedInDragRef.current.add(id));
        onEraseShapes(shapesToErase);
      }
    }

    // Erase text boxes
    if (onEraseTextBoxes) {
      const textsToErase = curPage.textBoxes
        .filter((tb) => {
          if (erasedInDragRef.current.has(tb.id)) return false;
          return (
            point.x >= tb.x - radius &&
            point.x <= tb.x + tb.width + radius &&
            point.y >= tb.y - radius &&
            point.y <= tb.y + tb.height + radius
          );
        })
        .map((tb) => tb.id);

      if (textsToErase.length > 0) {
        textsToErase.forEach((id) => erasedInDragRef.current.add(id));
        onEraseTextBoxes(textsToErase);
      }
    }

    // Erase Study Tape strips
    if (onRemoveTape && curPage.tapes) {
      const tapesToErase = curPage.tapes
        .filter((t) => {
          if (erasedInDragRef.current.has(t.id)) return false;
          return (
            point.x >= t.x - radius &&
            point.x <= t.x + t.width + radius &&
            point.y >= t.y - radius &&
            point.y <= t.y + t.height + radius
          );
        })
        .map((t) => t.id);

      if (tapesToErase.length > 0) {
        tapesToErase.forEach((id) => erasedInDragRef.current.add(id));
        tapesToErase.forEach((id) => onRemoveTape(id));
      }
    }

    // Erase Sticky Notes
    if (onRemoveStickyNote && curPage.stickyNotes) {
      const notesToErase = curPage.stickyNotes
        .filter((n) => {
          if (erasedInDragRef.current.has(n.id)) return false;
          return (
            point.x >= n.x - radius &&
            point.x <= n.x + n.width + radius &&
            point.y >= n.y - radius &&
            point.y <= n.y + n.height + radius
          );
        })
        .map((n) => n.id);

      if (notesToErase.length > 0) {
        notesToErase.forEach((id) => erasedInDragRef.current.add(id));
        notesToErase.forEach((id) => onRemoveStickyNote(id));
      }
    }
  }, [onEraseStrokes, onEraseShapes, onEraseTextBoxes, onRemoveTape, onRemoveStickyNote]);

  // ─── Pointer Event Handlers ────────────────────────────────────────────
  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (readOnly) return;

    if (e.pointerType === 'pen') {
      setSPenDetected(true);
    }

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}

    activePointersMap.current.set(e.pointerId, {
      id: e.pointerId,
      type: e.pointerType,
      x: e.clientX,
      y: e.clientY,
    });

    const pointers = [...activePointersMap.current.values()];

    // 2-finger gesture → pan & zoom
    if (pointers.length === 2) {
      isDrawingRef.current = false;
      currentStrokeRef.current = [];
      clearForeground();
      const [p1, p2] = pointers;
      lastPinchDistRef.current = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      lastPinchCenterRef.current = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      return;
    }

    // 3-finger tap → undo
    if (pointers.length === 3) {
      isDrawingRef.current = false;
      clearForeground();
      onUndo();
      return;
    }

    const curTool = toolRef.current;
    const pt = toCanvasPoint(e.clientX, e.clientY, e.pressure);

    activePointerIdRef.current = e.pointerId;
    isDrawingRef.current = true;

    // Study Tape Tap-to-Reveal: Clicking an existing tape toggles active recall cover
    if (curTool !== 'eraser' && curTool !== 'lasso' && curTool !== 'tape') {
      const clickedTape = (pageRef.current.tapes || []).find(
        (t) => pt.x >= t.x && pt.x <= t.x + t.width && pt.y >= t.y && pt.y <= t.y + t.height
      );
      if (clickedTape) {
        onToggleTape?.(clickedTape.id);
        return;
      }
    }

    // 1. GoodNotes 6 Study Tape Creation Tool
    if (curTool === 'tape') {
      tapeDragStartRef.current = pt;
      currentStrokeRef.current = [pt];
      return;
    }

    // 2. GoodNotes 6 Presentation Laser Pointer Tool
    if (curTool === 'laser') {
      laserPointsRef.current = [{ x: pt.x, y: pt.y, time: performance.now() }];
      if (!laserRafRef.current) {
        laserRafRef.current = requestAnimationFrame(renderLaserFrame);
      }
      return;
    }

    // 3. GoodNotes 6 Sticky Note Tool
    if (curTool === 'stickynote') {
      const newNote: StickyNote = {
        id: generateId(),
        x: Math.round(pt.x - 90),
        y: Math.round(pt.y - 75),
        width: 180,
        height: 150,
        color: '#fef08a',
        content: 'New sticky note\n• Write thoughts here',
      };
      onAddStickyNote?.(newNote);
      return;
    }

    // 4. Table Tool: Click to insert table
    if (curTool === 'table') {
      const newTable: TableObject = {
        id: generateId(),
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        rows: 3,
        cols: 3,
        colWidths: [110, 110, 110],
        rowHeights: [36, 36, 36],
        cells: [
          { id: generateId(), row: 0, col: 0, content: 'Header 1' },
          { id: generateId(), row: 0, col: 1, content: 'Header 2' },
          { id: generateId(), row: 0, col: 2, content: 'Header 3' },
          { id: generateId(), row: 1, col: 0, content: 'Item 1' },
          { id: generateId(), row: 1, col: 1, content: '10' },
          { id: generateId(), row: 1, col: 2, content: 'Complete' },
          { id: generateId(), row: 2, col: 0, content: 'Item 2' },
          { id: generateId(), row: 2, col: 1, content: '25' },
          { id: generateId(), row: 2, col: 2, content: 'Pending' },
        ],
        headerBg: 'rgba(61, 245, 198, 0.2)',
        borderColor: '#94a3b8',
        borderWidth: 1.5,
      };
      onAddTable?.(newTable);
      setSelectedTableId(newTable.id);
      return;
    }

    // 5. Mind Map Tool: Click to insert node
    if (curTool === 'mindmap') {
      const isFirst = (pageRef.current.mindMapNodes || []).length === 0;
      const newNode: MindMapNode = {
        id: generateId(),
        x: Math.round(pt.x - 70),
        y: Math.round(pt.y - 30),
        width: 140,
        height: 60,
        shape: mindMapShapeRef.current || 'box',
        title: isFirst ? 'Central Topic' : 'New Idea',
        color: colorRef.current === '#000000' || colorRef.current === '#1a1a2e' ? '#3DF5C6' : colorRef.current,
        bgColor: 'rgba(30, 41, 59, 0.95)',
        textColor: '#ffffff',
      };
      onAddMindMapNode?.(newNode);
      setSelectedNodeId(newNode.id);
      return;
    }

    // 6. Text Tool
    if (curTool === 'text') {
      setTextPos({ x: Math.round(pt.x), y: Math.round(pt.y) });
      setTextContent('');
      setTimeout(() => textAreaRef.current?.focus(), 60);
      return;
    }

    // 7. Eraser Tool
    if (curTool === 'eraser') {
      erasedInDragRef.current.clear();
      if (eraserReticleRef.current) {
        eraserReticleRef.current.style.display = 'block';
        eraserReticleRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }
      executeEraseAt(pt);
      return;
    }

    // 8. Lasso Tool
    if (curTool === 'lasso') {
      setSelectedItems(null);
      lassoPointsRef.current = [pt];
      currentStrokeRef.current = [pt];
      return;
    }

    // 9. Pen / Pencil / Highlighter with optional Ruler Snapping
    const snappedPt = snapPointToRuler(pt);
    currentStrokeRef.current = [snappedPt];
  }, [
    readOnly,
    toCanvasPoint,
    clearForeground,
    onUndo,
    executeEraseAt,
    onAddTable,
    onAddMindMapNode,
    onAddStickyNote,
    onToggleTape,
    renderLaserFrame,
    snapPointToRuler,
  ]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();

    if (activePointersMap.current.has(e.pointerId)) {
      activePointersMap.current.set(e.pointerId, {
        id: e.pointerId,
        type: e.pointerType,
        x: e.clientX,
        y: e.clientY,
      });
    }

    const pointers = [...activePointersMap.current.values()];

    // 2-finger pinch-to-zoom and pan
    if (pointers.length === 2) {
      const [p1, p2] = pointers;
      const currentDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const currentCenter = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

      if (lastPinchDistRef.current > 0 && lastPinchCenterRef.current) {
        const scaleDelta = currentDist / lastPinchDistRef.current;
        const dx = currentCenter.x - lastPinchCenterRef.current.x;
        const dy = currentCenter.y - lastPinchCenterRef.current.y;

        setTransform((prev) => {
          const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * scaleDelta));
          const ratio = newScale / prev.scale;
          return {
            scale: newScale,
            translateX: currentCenter.x - ratio * (currentCenter.x - prev.translateX) + dx,
            translateY: currentCenter.y - ratio * (currentCenter.y - prev.translateY) + dy,
          };
        });
      }

      lastPinchDistRef.current = currentDist;
      lastPinchCenterRef.current = currentCenter;
      return;
    }

    if (!isDrawingRef.current) return;
    if (activePointerIdRef.current !== e.pointerId) return;

    const curTool = toolRef.current;
    const pt = toCanvasPoint(e.clientX, e.clientY, e.pressure);

    // Eraser on drag
    if (curTool === 'eraser') {
      if (eraserReticleRef.current) {
        eraserReticleRef.current.style.display = 'block';
        eraserReticleRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) translate(-50%, -50%)`;
      }
      executeEraseAt(pt);
      return;
    }

    // Laser pointer trailing beam
    if (curTool === 'laser') {
      laserPointsRef.current.push({ x: pt.x, y: pt.y, time: performance.now() });
      if (!laserRafRef.current) {
        laserRafRef.current = requestAnimationFrame(renderLaserFrame);
      }
      return;
    }

    // Study Tape live rectangle
    if (curTool === 'tape') {
      currentStrokeRef.current = [tapeDragStartRef.current || pt, pt];
      scheduleLiveRender();
      return;
    }

    // Inking or Lasso (with Ruler edge snapping)
    const snappedPt = snapPointToRuler(pt);
    currentStrokeRef.current.push(snappedPt);
    if (curTool === 'lasso') {
      lassoPointsRef.current.push(pt);
    }

    scheduleLiveRender();
  }, [toCanvasPoint, executeEraseAt, scheduleLiveRender, renderLaserFrame, snapPointToRuler]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}

    activePointersMap.current.delete(e.pointerId);

    if (activePointersMap.current.size < 2) {
      lastPinchDistRef.current = 0;
      lastPinchCenterRef.current = null;
    }

    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    isDrawingRef.current = false;
    if (eraserReticleRef.current) {
      eraserReticleRef.current.style.display = 'none';
    }
    erasedInDragRef.current.clear();
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const curTool = toolRef.current;
    const curColor = colorRef.current;
    const curWidth = strokeWidthRef.current;
    const curOpacity = opacityRef.current;
    const curPenStyle = penStyleRef.current;
    const curPage = pageRef.current;

    // Laser does not create permanent strokes
    if (curTool === 'laser') {
      return;
    }

    // Study Tape creation commit
    if (curTool === 'tape') {
      const start = tapeDragStartRef.current;
      tapeDragStartRef.current = null;
      clearForeground();
      if (start) {
        const pt = toCanvasPoint(e.clientX, e.clientY, e.pressure);
        const x = Math.min(start.x, pt.x);
        const y = Math.min(start.y, pt.y);
        const w = Math.abs(pt.x - start.x);
        const h = Math.abs(pt.y - start.y);
        if (w > 16 && h > 8) {
          onAddTape?.({
            id: generateId(),
            x: Math.round(x),
            y: Math.round(y),
            width: Math.round(w),
            height: Math.round(h),
            color: tapeColorRef.current || '#3DF5C6',
            revealed: false,
          });
        }
      }
      return;
    }

    if (
      curTool === 'text' ||
      curTool === 'eraser' ||
      curTool === 'table' ||
      curTool === 'mindmap' ||
      curTool === 'stickynote'
    ) {
      clearForeground();
      return;
    }

    const pts = currentStrokeRef.current;
    currentStrokeRef.current = [];
    clearForeground();

    if (pts.length < 2) return;

    // 1. Lasso Tool selection finish
    if (curTool === 'lasso') {
      const lassoPts = lassoPointsRef.current;
      lassoPointsRef.current = [];

      const selectedStrokes = curPage.strokes
        .filter((s) => hitTestStroke(s, lassoPts))
        .map((s) => s.id);
      const selectedTextBoxes = curPage.textBoxes
        .filter((tb) => hitTestTextBox(tb, lassoPts))
        .map((tb) => tb.id);
      const selectedShapes = curPage.shapes
        .filter((sh) => hitTestShape(sh, lassoPts))
        .map((sh) => sh.id);

      const hasSelection =
        selectedStrokes.length > 0 ||
        selectedTextBoxes.length > 0 ||
        selectedShapes.length > 0;

      if (hasSelection) {
        const selectionData = {
          strokes: selectedStrokes,
          textBoxes: selectedTextBoxes,
          shapes: selectedShapes,
        };
        setSelectedItems(selectionData);
        onSelectContent?.(selectionData);
      } else {
        setSelectedItems(null);
      }
      return;
    }

    // 2. Shape Auto-Snap Tool
    if (curTool === 'shape') {
      const detected = recognizeShape(pts);
      if (detected) {
        const snapped = snapToShape(pts, detected);
        snapped.color = curColor;
        snapped.width = curWidth;
        onAddShape(snapped);
      } else {
        const stroke: Stroke = {
          id: generateId(),
          points: pts,
          color: curColor,
          width: curWidth,
          opacity: curOpacity,
          tool: 'shape',
          penStyle: 'ballpoint',
          isHighlighter: false,
          timestamp: Date.now(),
        };
        onAddStroke(stroke);
      }
      return;
    }

    // 3. Regular Stroke (Pen, Pencil, Highlighter)
    const newStroke: Stroke = {
      id: generateId(),
      points: pts,
      color: curTool === 'highlighter' && curColor === '#000000' ? '#FACC15' : curColor,
      width: curTool === 'highlighter' ? Math.max(22, curWidth * 3) : curWidth,
      opacity: curTool === 'highlighter' ? 0.4 : curOpacity,
      tool: curTool,
      penStyle: curPenStyle,
      isHighlighter: curTool === 'highlighter',
      timestamp: Date.now(),
    };

    onAddStroke(newStroke);
  }, [
    clearForeground,
    onAddStroke,
    onAddShape,
    onSelectContent,
    toCanvasPoint,
    onAddTape,
  ]);

  // ─── Mouse Wheel Zoom (keeps center aligned) ───────────────────────────
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const delta = e.deltaY > 0 ? 0.92 : 1.08;

    setTransform((prev) => {
      const newScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, prev.scale * delta));
      const ratio = newScale / prev.scale;
      return {
        scale: newScale,
        translateX: cx - ratio * (cx - prev.translateX),
        translateY: cy - ratio * (cy - prev.translateY),
      };
    });
  }, []);

  // ─── Text Box Commit ───────────────────────────────────────────────────
  const commitTextBox = useCallback(() => {
    if (!textPos || !textContent.trim()) {
      setTextPos(null);
      setTextContent('');
      return;
    }
    const box: TextBox = {
      id: generateId(),
      x: textPos.x,
      y: textPos.y,
      width: 220,
      height: 80,
      content: textContent,
      fontSize: 18,
      fontFamily: 'Inter, system-ui, sans-serif',
      color: colorRef.current,
      bold: false,
      italic: false,
      align: 'left',
    };
    onAddTextBox(box);
    setTextPos(null);
    setTextContent('');
  }, [textPos, textContent, onAddTextBox]);

  const textScreenPos = useMemo(() => {
    if (!textPos) return null;
    return {
      x: textPos.x * transform.scale + transform.translateX,
      y: textPos.y * transform.scale + transform.translateY,
    };
  }, [textPos, transform]);

  // ─── Lasso Selection Bounding Box & Actions ─────────────────────────────
  const selectionBounds = useMemo(() => {
    if (!selectedItems) return null;
    const curPage = page;
    const pts: { x: number; y: number }[] = [];

    curPage.strokes
      .filter((s) => selectedItems.strokes.includes(s.id))
      .forEach((s) => s.points.forEach((p) => pts.push({ x: p.x, y: p.y })));

    curPage.textBoxes
      .filter((tb) => selectedItems.textBoxes.includes(tb.id))
      .forEach((tb) => {
        pts.push({ x: tb.x, y: tb.y });
        pts.push({ x: tb.x + tb.width, y: tb.y + tb.height });
      });

    curPage.shapes
      .filter((sh) => selectedItems.shapes.includes(sh.id))
      .forEach((sh) => {
        pts.push({ x: sh.x1, y: sh.y1 });
        pts.push({ x: sh.x2, y: sh.y2 });
      });

    if (pts.length === 0) return null;

    const minX = Math.min(...pts.map((p) => p.x));
    const maxX = Math.max(...pts.map((p) => p.x));
    const minY = Math.min(...pts.map((p) => p.y));
    const maxY = Math.max(...pts.map((p) => p.y));

    const pad = 12;
    return {
      x: (minX - pad) * transform.scale + transform.translateX,
      y: (minY - pad) * transform.scale + transform.translateY,
      width: (maxX - minX + pad * 2) * transform.scale,
      height: (maxY - minY + pad * 2) * transform.scale,
    };
  }, [selectedItems, page, transform]);

  const handleSelectionDragStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    setIsDraggingSelection(true);
    dragStartPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleSelectionDragMove = (e: React.PointerEvent) => {
    if (!isDraggingSelection || !dragStartPosRef.current || !selectedItems) return;
    const dx = (e.clientX - dragStartPosRef.current.x) / transform.scale;
    const dy = (e.clientY - dragStartPosRef.current.y) / transform.scale;
    if (Math.hypot(dx, dy) >= 2) {
      onMoveSelection?.(selectedItems, dx, dy);
      dragStartPosRef.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handleSelectionDragEnd = () => {
    setIsDraggingSelection(false);
    dragStartPosRef.current = null;
  };

  // ─── Table Helper Handlers ─────────────────────────────────────────────
  const handleAddTableRow = (tableId: string) => {
    const tbl = (page.tables || []).find((t) => t.id === tableId);
    if (!tbl) return;
    const newRowIndex = tbl.rows;
    const newCells: TableCell[] = [];
    for (let c = 0; c < tbl.cols; c++) {
      newCells.push({ id: generateId(), row: newRowIndex, col: c, content: '' });
    }
    onUpdateTable?.(tableId, {
      rows: tbl.rows + 1,
      rowHeights: [...tbl.rowHeights, 36],
      cells: [...tbl.cells, ...newCells],
    });
  };

  const handleAddTableCol = (tableId: string) => {
    const tbl = (page.tables || []).find((t) => t.id === tableId);
    if (!tbl) return;
    const newColIndex = tbl.cols;
    const newCells: TableCell[] = [];
    for (let r = 0; r < tbl.rows; r++) {
      newCells.push({ id: generateId(), row: r, col: newColIndex, content: r === 0 ? `Col ${newColIndex + 1}` : '' });
    }
    onUpdateTable?.(tableId, {
      cols: tbl.cols + 1,
      colWidths: [...tbl.colWidths, 100],
      cells: [...tbl.cells, ...newCells],
    });
  };

  const handleRemoveTableRow = (tableId: string) => {
    const tbl = (page.tables || []).find((t) => t.id === tableId);
    if (!tbl || tbl.rows <= 1) return;
    const targetRow = tbl.rows - 1;
    onUpdateTable?.(tableId, {
      rows: tbl.rows - 1,
      rowHeights: tbl.rowHeights.slice(0, targetRow),
      cells: tbl.cells.filter((c) => c.row !== targetRow),
    });
  };

  const handleRemoveTableCol = (tableId: string) => {
    const tbl = (page.tables || []).find((t) => t.id === tableId);
    if (!tbl || tbl.cols <= 1) return;
    const targetCol = tbl.cols - 1;
    onUpdateTable?.(tableId, {
      cols: tbl.cols - 1,
      colWidths: tbl.colWidths.slice(0, targetCol),
      cells: tbl.cells.filter((c) => c.col !== targetCol),
    });
  };

  const handleColResizeStart = (e: React.PointerEvent, tbl: TableObject, colIndex: number) => {
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    setIsResizingCol({
      tableId: tbl.id,
      colIndex,
      startX: e.clientX,
      initialWidth: tbl.colWidths[colIndex] || 100,
    });
  };

  const handleColResizeMove = (e: React.PointerEvent) => {
    if (!isResizingCol) return;
    const dx = (e.clientX - isResizingCol.startX) / transform.scale;
    const newWidth = Math.max(45, Math.round(isResizingCol.initialWidth + dx));
    const tbl = (page.tables || []).find((t) => t.id === isResizingCol.tableId);
    if (!tbl) return;
    const newWidths = [...tbl.colWidths];
    newWidths[isResizingCol.colIndex] = newWidth;
    onUpdateTable?.(tbl.id, { colWidths: newWidths });
  };

  const handleColResizeEnd = (e: React.PointerEvent) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setIsResizingCol(null);
  };

  // ─── Mind Map Quick Branching ──────────────────────────────────────────
  const handleCreateBranch = (fromNode: MindMapNode, direction: 'top' | 'right' | 'bottom' | 'left') => {
    const offset = 180;
    let newX = fromNode.x;
    let newY = fromNode.y;

    if (direction === 'right') {
      newX = fromNode.x + fromNode.width + offset;
      newY = fromNode.y;
    } else if (direction === 'bottom') {
      newX = fromNode.x;
      newY = fromNode.y + fromNode.height + offset * 0.8;
    } else if (direction === 'left') {
      newX = Math.max(20, fromNode.x - offset - fromNode.width);
      newY = fromNode.y;
    } else {
      newX = fromNode.x;
      newY = Math.max(20, fromNode.y - offset * 0.8 - fromNode.height);
    }

    const newNode: MindMapNode = {
      id: generateId(),
      x: newX,
      y: newY,
      width: fromNode.width,
      height: fromNode.height,
      shape: fromNode.shape,
      title: 'Branch',
      color: fromNode.color,
      bgColor: fromNode.bgColor,
      textColor: fromNode.textColor,
      parentId: fromNode.id,
    };

    const newConnector: MindMapConnector = {
      id: generateId(),
      fromNodeId: fromNode.id,
      toNodeId: newNode.id,
      color: fromNode.color,
      width: 2.5,
      style: 'curved',
      arrowEnd: true,
    };

    onAddMindMapNode?.(newNode);
    onAddMindMapConnector?.(newConnector);
    setSelectedNodeId(newNode.id);
  };

  // ─── Table Drag Handlers ───────────────────────────────────────────────
  const handleTableDragStart = (e: React.PointerEvent, tbl: TableObject) => {
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    setIsDraggingTable(tbl.id);
    tableDragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialTableX: tbl.x,
      initialTableY: tbl.y,
    };
  };

  const handleTableDragMove = (e: React.PointerEvent, tbl: TableObject) => {
    if (isDraggingTable !== tbl.id || !tableDragStartRef.current) return;
    const dx = (e.clientX - tableDragStartRef.current.startX) / transform.scale;
    const dy = (e.clientY - tableDragStartRef.current.startY) / transform.scale;
    if (Math.hypot(dx, dy) >= 1) {
      onUpdateTable?.(tbl.id, {
        x: Math.round(tableDragStartRef.current.initialTableX + dx),
        y: Math.round(tableDragStartRef.current.initialTableY + dy),
      });
    }
  };

  const handleTableDragEnd = (e: React.PointerEvent) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setIsDraggingTable(null);
    tableDragStartRef.current = null;
  };

  // ─── Mind Map Node Drag Handlers ───────────────────────────────────────
  const handleNodePointerDown = (e: React.PointerEvent, node: MindMapNode) => {
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
    setSelectedNodeId(node.id);
    setIsDraggingNode(node.id);
    nodeDragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialNodeX: node.x,
      initialNodeY: node.y,
    };
  };

  const handleNodePointerMove = (e: React.PointerEvent, node: MindMapNode) => {
    if (isDraggingNode !== node.id || !nodeDragStartRef.current) return;
    const dx = (e.clientX - nodeDragStartRef.current.startX) / transform.scale;
    const dy = (e.clientY - nodeDragStartRef.current.startY) / transform.scale;
    if (Math.hypot(dx, dy) >= 1) {
      onUpdateMindMapNode?.(node.id, {
        x: Math.round(nodeDragStartRef.current.initialNodeX + dx),
        y: Math.round(nodeDragStartRef.current.initialNodeY + dy),
      });
    }
  };

  const handleNodePointerUp = (e: React.PointerEvent) => {
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    setIsDraggingNode(null);
    nodeDragStartRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      className="relative w-full h-full overflow-hidden bg-[#12141a] select-none"
      style={{ touchAction: 'none' }}
    >
      {/* 1. Background Canvas (Template + Committed page content) */}
      <canvas
        ref={bgCanvasRef}
        className="absolute inset-0"
        style={{ touchAction: 'none', pointerEvents: 'none' }}
      />

      {/* 2. Foreground Canvas (Live strokes & interactions) */}
      <canvas
        ref={fgCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          if (toolRef.current === 'eraser' && eraserReticleRef.current) {
            eraserReticleRef.current.style.display = 'none';
          }
        }}
        className="absolute inset-0"
        style={{
          touchAction: 'none',
          cursor:
            tool === 'eraser'
              ? 'none'
              : tool === 'text'
              ? 'text'
              : tool === 'table'
              ? 'cell'
              : tool === 'mindmap'
              ? 'pointer'
              : 'crosshair',
        }}
      />

      {/* 3. Eraser Circular Cursor Reticle (Zero-rerender DOM node) */}
      <div
        ref={eraserReticleRef}
        className="fixed pointer-events-none rounded-full border-2 border-red-400 bg-red-400/20 z-50 shadow-lg"
        style={{
          display: 'none',
          width: Math.max(36, strokeWidth * 6),
          height: Math.max(36, strokeWidth * 6),
          left: 0,
          top: 0,
          willChange: 'transform',
        }}
      />

      {/* 4. Text Tool Floating Input Box */}
      {textPos && textScreenPos && (
        <div
          style={{
            position: 'absolute',
            left: textScreenPos.x,
            top: textScreenPos.y,
            zIndex: 40,
          }}
          className="animate-in fade-in zoom-in-95 duration-100"
        >
          <textarea
            ref={textAreaRef}
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            onBlur={commitTextBox}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setTextPos(null);
                setTextContent('');
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                commitTextBox();
              }
            }}
            style={{
              minWidth: 200,
              minHeight: 50,
              fontSize: 18 * transform.scale,
              color: color,
            }}
            className="bg-white/95 text-slate-900 border-2 border-dashed border-cyan-400 rounded-xl p-3 shadow-2xl outline-none resize-both font-sans"
            placeholder="Type note here (Enter to save)..."
            autoFocus
          />
        </div>
      )}

      {/* 5. Lasso Selection Overlay with Move & Actions Toolbar */}
      {selectionBounds && selectedItems && (
        <div
          onPointerDown={handleSelectionDragStart}
          onPointerMove={handleSelectionDragMove}
          onPointerUp={handleSelectionDragEnd}
          style={{
            position: 'absolute',
            left: selectionBounds.x,
            top: selectionBounds.y,
            width: selectionBounds.width,
            height: selectionBounds.height,
            zIndex: 35,
          }}
          className="border-2 border-dashed border-cyan-400 bg-cyan-400/10 rounded-xl cursor-move shadow-glow-cyan"
        >
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute -top-11 left-1/2 -translate-x-1/2 bg-dark-surface/95 border border-cyan-400/50 rounded-xl px-2 py-1 flex items-center gap-1.5 shadow-2xl backdrop-blur-md text-xs z-40 text-white"
          >
            <button
              onClick={() => onChangeSelectionColor?.(selectedItems, '#3DF5C6')}
              className="p-1 hover:bg-dark-card rounded text-cyan-400"
              title="Recolor Mint"
            >
              <Palette className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDeleteSelection?.(selectedItems)}
              className="p-1 hover:bg-red-500/20 rounded text-red-400"
              title="Delete Selected"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-3.5 bg-dark-border" />
            <button
              onClick={() => setSelectedItems(null)}
              className="p-1 hover:bg-dark-card rounded text-dark-muted hover:text-white"
              title="Deselect"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 6. Interactive Tables Overlay */}
      {(page.tables || []).map((tbl) => {
        const totalW = tbl.colWidths.reduce((a, b) => a + b, 0);
        const totalH = tbl.rowHeights.reduce((a, b) => a + b, 0);
        const screenX = tbl.x * transform.scale + transform.translateX;
        const screenY = tbl.y * transform.scale + transform.translateY;
        const isSelected = selectedTableId === tbl.id;

        return (
          <div
            key={tbl.id}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTableId(tbl.id);
            }}
            style={{
              position: 'absolute',
              left: screenX,
              top: screenY,
              width: totalW * transform.scale,
              height: totalH * transform.scale,
              zIndex: isSelected ? 30 : 15,
              pointerEvents: isSelected || tool === 'table' || tool === 'select' || tool === 'lasso' ? 'auto' : 'none',
            }}
            className={`cursor-pointer ${isSelected ? 'ring-2 ring-cyan-400/80 rounded-lg shadow-xl' : ''}`}
          >
            {/* Table Floating Action Bar when selected */}
            {isSelected && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute -top-11 left-0 bg-dark-surface/95 border border-dark-border rounded-xl px-2.5 py-1.5 flex items-center gap-2 text-xs shadow-xl backdrop-blur-md text-white z-40"
              >
                <div
                  onPointerDown={(e) => handleTableDragStart(e, tbl)}
                  onPointerMove={(e) => handleTableDragMove(e, tbl)}
                  onPointerUp={handleTableDragEnd}
                  className="flex items-center gap-1 font-semibold text-cyan-400 cursor-grab active:cursor-grabbing px-1.5 py-0.5 rounded hover:bg-dark-card"
                  title="Drag table to reposition"
                >
                  <Move className="w-3.5 h-3.5" />
                  <span>Table ({tbl.rows}×{tbl.cols})</span>
                </div>
                <div className="w-px h-3.5 bg-dark-border" />
                <button
                  onClick={() => handleAddTableRow(tbl.id)}
                  className="px-2 py-0.5 rounded bg-dark-card hover:bg-dark-border text-white text-[11px] font-medium"
                  title="Add row at bottom"
                >
                  + Row
                </button>
                <button
                  onClick={() => handleRemoveTableRow(tbl.id)}
                  disabled={tbl.rows <= 1}
                  className="px-2 py-0.5 rounded bg-dark-card hover:bg-dark-border text-white text-[11px] font-medium disabled:opacity-40"
                  title="Remove bottom row"
                >
                  - Row
                </button>
                <div className="w-px h-3.5 bg-dark-border" />
                <button
                  onClick={() => handleAddTableCol(tbl.id)}
                  className="px-2 py-0.5 rounded bg-dark-card hover:bg-dark-border text-white text-[11px] font-medium"
                  title="Add column at right"
                >
                  + Col
                </button>
                <button
                  onClick={() => handleRemoveTableCol(tbl.id)}
                  disabled={tbl.cols <= 1}
                  className="px-2 py-0.5 rounded bg-dark-card hover:bg-dark-border text-white text-[11px] font-medium disabled:opacity-40"
                  title="Remove right column"
                >
                  - Col
                </button>
                <div className="w-px h-3.5 bg-dark-border" />
                {/* Header color presets */}
                <div className="flex items-center gap-1">
                  {[
                    { bg: 'rgba(61, 245, 198, 0.25)', color: '#3df5c6' },
                    { bg: 'rgba(56, 189, 248, 0.25)', color: '#38bdf8' },
                    { bg: 'rgba(251, 113, 133, 0.25)', color: '#fb7185' },
                    { bg: 'rgba(251, 191, 36, 0.25)', color: '#fbbf24' },
                  ].map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() => onUpdateTable?.(tbl.id, { headerBg: preset.bg })}
                      className="w-3.5 h-3.5 rounded-full border border-white/20 transition-transform hover:scale-125"
                      style={{ backgroundColor: preset.color }}
                      title="Set Header Color"
                    />
                  ))}
                </div>
                <div className="w-px h-3.5 bg-dark-border" />
                <button
                  onClick={() => {
                    onRemoveTable?.(tbl.id);
                    setSelectedTableId(null);
                    setActiveCellEdit(null);
                  }}
                  className="p-1 hover:bg-red-500/20 text-red-400 rounded"
                  title="Delete Table"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
                <button
                  onClick={() => setSelectedTableId(null)}
                  className="p-1 hover:bg-dark-card text-dark-muted rounded"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Column Resizing Handles along Table Header */}
            {isSelected && (
              <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                {tbl.colWidths.map((w, cIdx) => {
                  let colStartX = 0;
                  for (let i = 0; i < cIdx; i++) colStartX += tbl.colWidths[i] || 100;
                  const colDividerX = (colStartX + w) * transform.scale;
                  return (
                    <div
                      key={`col-resize-${cIdx}`}
                      onPointerDown={(e) => handleColResizeStart(e, tbl, cIdx)}
                      onPointerMove={handleColResizeMove}
                      onPointerUp={handleColResizeEnd}
                      style={{
                        position: 'absolute',
                        left: colDividerX - 7,
                        top: -6,
                        width: 14,
                        height: (tbl.rowHeights[0] || 36) * transform.scale + 12,
                        cursor: 'col-resize',
                        zIndex: 45,
                        pointerEvents: 'auto',
                      }}
                      className="flex items-center justify-center group"
                      title="Drag to resize column"
                    >
                      <div className="w-1.5 h-full bg-cyan-400/80 rounded-full group-hover:bg-cyan-300 group-hover:scale-x-125 transition-all shadow-md" />
                    </div>
                  );
                })}
              </div>
            )}

            {/* Clickable Grid Cells for inline text editing */}
            <div className="w-full h-full relative">
              {tbl.cells.map((cell) => {
                let cellX = 0;
                for (let c = 0; c < cell.col; c++) cellX += tbl.colWidths[c] || 100;
                let cellY = 0;
                for (let r = 0; r < cell.row; r++) cellY += tbl.rowHeights[r] || 36;
                const cellW = (tbl.colWidths[cell.col] || 100) * transform.scale;
                const cellH = (tbl.rowHeights[cell.row] || 36) * transform.scale;

                const isEditing =
                  activeCellEdit?.tableId === tbl.id &&
                  activeCellEdit.row === cell.row &&
                  activeCellEdit.col === cell.col;

                return (
                  <div
                    key={cell.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTableId(tbl.id);
                      setActiveCellEdit({
                        tableId: tbl.id,
                        row: cell.row,
                        col: cell.col,
                        text: cell.content,
                      });
                    }}
                    style={{
                      position: 'absolute',
                      left: cellX * transform.scale,
                      top: cellY * transform.scale,
                      width: cellW,
                      height: cellH,
                    }}
                    className="hover:bg-cyan-500/10 flex items-center px-2 select-text"
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        value={activeCellEdit.text}
                        onChange={(e) =>
                          setActiveCellEdit({ ...activeCellEdit, text: e.target.value })
                        }
                        onBlur={() => {
                          const updatedCells = tbl.cells.map((c) =>
                            c.row === cell.row && c.col === cell.col
                              ? { ...c, content: activeCellEdit.text }
                              : c
                          );
                          onUpdateTable?.(tbl.id, { cells: updatedCells });
                          setActiveCellEdit(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const updatedCells = tbl.cells.map((c) =>
                              c.row === cell.row && c.col === cell.col
                                ? { ...c, content: activeCellEdit.text }
                                : c
                            );
                            onUpdateTable?.(tbl.id, { cells: updatedCells });
                            setActiveCellEdit(null);
                          }
                        }}
                        className="w-full h-full bg-white text-slate-900 px-1 font-sans text-xs outline-none border border-cyan-400 rounded"
                        autoFocus
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* 7. Interactive Mind Map Nodes Overlay */}
      {(page.mindMapNodes || []).map((node) => {
        const screenX = node.x * transform.scale + transform.translateX;
        const screenY = node.y * transform.scale + transform.translateY;
        const isSelected = selectedNodeId === node.id;
        const isEditing = editingNodeId === node.id;

        return (
          <div
            key={node.id}
            onPointerDown={(e) => {
              if (tool === 'mindmap' || isSelected) {
                handleNodePointerDown(e, node);
              }
            }}
            onPointerMove={(e) => {
              if (tool === 'mindmap' || isSelected) {
                handleNodePointerMove(e, node);
              }
            }}
            onPointerUp={handleNodePointerUp}
            onClick={() => {
              if (connectingFromNodeId && connectingFromNodeId !== node.id) {
                // Connect the two nodes
                onAddMindMapConnector?.({
                  id: generateId(),
                  fromNodeId: connectingFromNodeId,
                  toNodeId: node.id,
                  color: node.color,
                  width: 2.5,
                  style: 'curved',
                  arrowEnd: true,
                });
                setConnectingFromNodeId(null);
              } else {
                setSelectedNodeId(node.id);
              }
            }}
            onDoubleClick={() => {
              setEditingNodeId(node.id);
              setNodeEditText(node.title);
            }}
            style={{
              position: 'absolute',
              left: screenX,
              top: screenY,
              width: node.width * transform.scale,
              height: node.height * transform.scale,
              zIndex: isSelected ? 32 : 18,
              pointerEvents: isSelected || tool === 'mindmap' ? 'auto' : 'none',
              cursor: isDraggingNode === node.id ? 'grabbing' : (tool === 'mindmap' ? 'grab' : 'pointer'),
            }}
            className="group select-none"
          >
            {/* Inline Title Editor */}
            {isEditing ? (
              <input
                type="text"
                value={nodeEditText}
                onChange={(e) => setNodeEditText(e.target.value)}
                onBlur={() => {
                  onUpdateMindMapNode?.(node.id, { title: nodeEditText });
                  setEditingNodeId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onUpdateMindMapNode?.(node.id, { title: nodeEditText });
                    setEditingNodeId(null);
                  }
                }}
                className="w-full h-full bg-dark-surface text-center font-bold text-xs text-white border-2 border-cyan-400 rounded-xl outline-none"
                autoFocus
              />
            ) : null}

            {/* Quick Branch Handles (+ buttons on Top, Right, Bottom, Left) */}
            {(isSelected || tool === 'mindmap') && (
              <>
                {/* Right branch */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCreateBranch(node, 'right');
                  }}
                  className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-brand-accent text-dark-bg font-bold flex items-center justify-center text-xs shadow-md hover:scale-110 transition-transform z-30"
                  title="Branch Right"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>

                {/* Bottom branch */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCreateBranch(node, 'bottom');
                  }}
                  className="absolute left-1/2 -bottom-3 -translate-x-1/2 w-6 h-6 rounded-full bg-brand-accent text-dark-bg font-bold flex items-center justify-center text-xs shadow-md hover:scale-110 transition-transform z-30"
                  title="Branch Down"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>

                {/* Left branch */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCreateBranch(node, 'left');
                  }}
                  className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-brand-accent text-dark-bg font-bold flex items-center justify-center text-xs shadow-md hover:scale-110 transition-transform z-30"
                  title="Branch Left"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>

                {/* Top branch */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCreateBranch(node, 'top');
                  }}
                  className="absolute left-1/2 -top-3 -translate-x-1/2 w-6 h-6 rounded-full bg-brand-accent text-dark-bg font-bold flex items-center justify-center text-xs shadow-md hover:scale-110 transition-transform z-30"
                  title="Branch Up"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* Node Selection Menu */}
            {isSelected && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute -top-10 left-1/2 -translate-x-1/2 bg-dark-surface/95 border border-cyan-400/50 rounded-xl px-2 py-1 flex items-center gap-2 text-xs shadow-xl backdrop-blur-md text-white z-40 whitespace-nowrap"
              >
                <button
                  onClick={() => setConnectingFromNodeId(node.id)}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium flex items-center gap-1 ${
                    connectingFromNodeId === node.id ? 'bg-cyan-400 text-dark-bg' : 'bg-dark-card hover:bg-dark-border text-cyan-300'
                  }`}
                  title="Click another node to connect with arrow"
                >
                  <ArrowRight className="w-3 h-3" />
                  <span>Connect</span>
                </button>
                <button
                  onClick={() => {
                    setEditingNodeId(node.id);
                    setNodeEditText(node.title);
                  }}
                  className="px-2 py-0.5 rounded bg-dark-card hover:bg-dark-border text-white text-[11px]"
                >
                  Rename
                </button>
                <button
                  onClick={() => onRemoveMindMapNode?.(node.id)}
                  className="p-1 hover:bg-red-500/20 text-red-400 rounded"
                  title="Delete Node"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        );
      })}

      {/* 8. Connecting Banner for Mind Map */}
      {connectingFromNodeId && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-cyan-500/95 text-dark-bg font-bold px-4 py-2 rounded-2xl shadow-glow-cyan text-xs flex items-center gap-2.5 z-50 animate-in fade-in slide-in-from-top-2 select-none">
          <span>Click any target node to link with arrow</span>
          <button
            onClick={() => setConnectingFromNodeId(null)}
            className="px-2 py-0.5 rounded-lg bg-black/25 hover:bg-black/40 text-white text-[11px] font-semibold"
          >
            Cancel
          </button>
        </div>
      )}

      {/* 9. Interactive Sticky Notes Overlays */}
      {(page.stickyNotes || []).map((note) => {
        const sx = note.x * transform.scale + transform.translateX;
        const sy = note.y * transform.scale + transform.translateY;
        const sw = note.width * transform.scale;
        const sh = note.height * transform.scale;

        return (
          <div
            key={note.id}
            style={{
              position: 'absolute',
              left: sx,
              top: sy,
              width: Math.max(160, sw),
              minHeight: Math.max(140, sh),
              backgroundColor: note.color,
            }}
            className="rounded-lg shadow-xl border border-black/10 flex flex-col overflow-hidden z-25 group"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Washi Tape Drag Grip */}
            <div
              className="h-6 w-full bg-black/10 hover:bg-black/15 flex items-center justify-between px-2 cursor-grab active:cursor-grabbing select-none"
              onPointerDown={(e) => handleStickyNoteDragStart(e, note)}
            >
              <div className="w-10 h-2 bg-white/60 rounded-xs mx-auto" />
              <button
                onClick={() => onRemoveStickyNote?.(note.id)}
                className="text-black/50 hover:text-red-600 p-0.5 rounded transition-colors"
                title="Delete Sticky Note"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {/* Editable Text Area */}
            <textarea
              value={note.content}
              onChange={(e) => onUpdateStickyNote?.(note.id, { content: e.target.value })}
              placeholder="Write a note..."
              className="flex-1 w-full p-2.5 bg-transparent resize-none outline-none font-sans text-xs text-gray-800 placeholder-gray-500/70"
            />

            {/* Color pills on hover */}
            <div className="h-6 px-2 pb-1.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {['#fef08a', '#bbf7d0', '#fecdd3', '#bae6fd', '#e9d5ff'].map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdateStickyNote?.(note.id, { color: c })}
                  className={`w-3.5 h-3.5 rounded-full border ${
                    note.color === c ? 'border-black/60 scale-110' : 'border-black/20'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        );
      })}

      {/* 10. GoodNotes 6 Acrylic Geometry Ruler Overlay */}
      {rulerActive && (
        <div
          style={{
            position: 'absolute',
            left: ruler.x * transform.scale + transform.translateX,
            top: ruler.y * transform.scale + transform.translateY,
            width: ruler.length * transform.scale,
            height: ruler.thickness * transform.scale,
            transform: `translate(-50%, -50%) rotate(${ruler.angle}deg)`,
            transformOrigin: 'center center',
            pointerEvents: 'auto',
          }}
          className="select-none z-30 flex flex-col justify-between rounded-xl bg-white/30 backdrop-blur-xl border border-white/50 shadow-[0_12px_40px_rgba(0,0,0,0.35)] cursor-move transition-shadow hover:shadow-[0_16px_50px_rgba(61,245,198,0.25)]"
          onPointerDown={handleRulerBodyPointerDown}
        >
          {/* Top Straight Edge Ticks */}
          <div className="w-full h-5 flex justify-between items-start px-2 border-b border-black/15 pointer-events-none">
            {Array.from({ length: 21 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center">
                <div className={`w-px bg-black/60 ${i % 5 === 0 ? 'h-3.5 bg-black/90' : 'h-2'}`} />
                {i % 5 === 0 && (
                  <span className="text-[9px] font-mono font-bold text-black/80 -mt-0.5">{i}</span>
                )}
              </div>
            ))}
          </div>

          {/* Center Info & Rotation Dial */}
          <div className="flex items-center justify-between px-5 pointer-events-none">
            <div className="flex items-center gap-1.5 text-black/85 font-mono text-[11px] font-bold bg-white/60 px-2 py-0.5 rounded-md shadow-xs">
              <Ruler className="w-3.5 h-3.5 text-cyan-600" />
              <span>{Math.round(ruler.angle)}°</span>
            </div>

            <div className="flex items-center gap-1 text-[11px] font-medium text-black/70 bg-black/5 px-2 py-0.5 rounded">
              <span>Snaps ink to edge</span>
            </div>

            {/* Rotation Handle */}
            <div
              onPointerDown={handleRulerRotatePointerDown}
              className="pointer-events-auto p-1.5 rounded-full bg-white/90 hover:bg-cyan-400 text-black shadow-md cursor-grab active:cursor-grabbing hover:scale-110 transition-transform"
              title="Drag to rotate ruler"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Bottom Edge Ticks */}
          <div className="w-full h-3 flex justify-between items-end px-2 border-t border-black/10 pointer-events-none">
            {Array.from({ length: 21 }).map((_, i) => (
              <div key={i} className={`w-px bg-black/40 ${i % 5 === 0 ? 'h-2.5' : 'h-1.5'}`} />
            ))}
          </div>
        </div>
      )}

      {/* 11. Floating Page Zoom & Center Dock (Solves "page not coming to center after zoom") */}
      <div className="absolute bottom-5 right-5 z-40 flex items-center gap-1.5 bg-dark-surface/90 border border-dark-border/80 backdrop-blur-md rounded-2xl px-2.5 py-1.5 shadow-2xl text-xs text-white">
        {/* Zoom Out */}
        <button
          onClick={() => {
            const container = containerRef.current;
            if (!container) return;
            const cx = container.clientWidth / 2;
            const cy = container.clientHeight / 2;
            setTransform((prev) => {
              const newScale = Math.max(MIN_SCALE, prev.scale * 0.85);
              const ratio = newScale / prev.scale;
              return {
                scale: newScale,
                translateX: cx - ratio * (cx - prev.translateX),
                translateY: cy - ratio * (cy - prev.translateY),
              };
            });
          }}
          className="p-1.5 rounded-lg text-dark-muted hover:text-white hover:bg-dark-card transition-colors"
          title="Zoom Out"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        {/* Center Page Button (Instant 1-click Center & Fit) */}
        <button
          onClick={() => centerPage()}
          className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-brand-accent/15 hover:bg-brand-accent/25 text-brand-accent border border-brand-accent/30 font-semibold transition-all shadow-glow-sm"
          title={canvasMode === 'whiteboard' ? 'Reset Whiteboard View' : 'Center page in viewport & fit'}
        >
          <Target className="w-3.5 h-3.5" />
          <span>{canvasMode === 'whiteboard' ? 'Reset View' : 'Center Page'}</span>
        </button>

        {/* Current Zoom Percentage */}
        <button
          onClick={() => centerPage(1.0)}
          className="px-2 py-1 rounded-lg text-dark-muted hover:text-white font-mono text-[11px] hover:bg-dark-card transition-colors"
          title="Reset to 100%"
        >
          {Math.round(transform.scale * 100)}%
        </button>

        {/* Zoom In */}
        <button
          onClick={() => {
            const container = containerRef.current;
            if (!container) return;
            const cx = container.clientWidth / 2;
            const cy = container.clientHeight / 2;
            setTransform((prev) => {
              const newScale = Math.min(MAX_SCALE, prev.scale * 1.15);
              const ratio = newScale / prev.scale;
              return {
                scale: newScale,
                translateX: cx - ratio * (cx - prev.translateX),
                translateY: cy - ratio * (cy - prev.translateY),
              };
            });
          }}
          className="p-1.5 rounded-lg text-dark-muted hover:text-white hover:bg-dark-card transition-colors"
          title="Zoom In"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
      </div>

      {/* 12. Active S-Pen Indicator */}
      {sPenDetected && (
        <div className="absolute top-3 left-4 bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-xs font-bold px-3 py-1 rounded-full shadow-glow-cyan select-none pointer-events-none z-10 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
          <span>S-Pen Active</span>
        </div>
      )}
    </div>
  );
};
