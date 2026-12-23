/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  loadNotesState,
  saveNotesState,
  createNotebook,
  createFolder,
  createPage,
} from '../features/notes/notesStorage';
import {
  hitTestStroke,
  recognizeShape,
  snapToShape,
} from '../features/notes/canvas/lassoTool';
import { renderStroke } from '../features/notes/canvas/strokeRenderer';
import { Stroke, Point } from '../features/notes/types';

describe('GoodNotes Storage Layer', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    } else {
      const store: Record<string, string> = {};
      (globalThis as any).localStorage = {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => { store[k] = String(v); },
        removeItem: (k: string) => { delete store[k]; },
        clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
      };
    }
  });

  it('loads sample notebook on first launch', () => {
    const state = loadNotesState();
    expect(state.notebooks.length).toBeGreaterThan(0);
    expect(state.notebooks[0].title).toBe('My First Notebook');
    expect(state.notebooks[0].pages.length).toBeGreaterThan(0);
  });

  it('creates a new notebook with default pages', () => {
    const notebook = createNotebook('Biology 101', '#3DF5C6');
    expect(notebook.title).toBe('Biology 101');
    expect(notebook.color).toBe('#3DF5C6');
    expect(notebook.pages.length).toBe(1);
    expect(notebook.pages[0].template).toBe('ruled');
  });

  it('creates folders and persists updated state', () => {
    const folder = createFolder('Semester 1', '#36D6F6');
    expect(folder.name).toBe('Semester 1');

    const state = loadNotesState();
    state.folders.push(folder);
    saveNotesState(state);

    const reloaded = loadNotesState();
    expect(reloaded.folders.some((f) => f.id === folder.id)).toBe(true);
  });

  it('creates note pages with different GoodNotes templates', () => {
    const ruledPage = createPage('ruled');
    const cornellPage = createPage('cornell');
    const gridPage = createPage('grid');

    expect(ruledPage.template).toBe('ruled');
    expect(cornellPage.template).toBe('cornell');
    expect(gridPage.template).toBe('grid');
  });
});

describe('GoodNotes Canvas Tools', () => {
  it('correctly detects strokes inside lasso selection polygon', () => {
    const stroke: Stroke = {
      id: 'stroke-1',
      points: [
        { x: 50, y: 50, pressure: 0.5 },
        { x: 60, y: 60, pressure: 0.5 },
      ],
      color: '#000000',
      width: 2,
      opacity: 1,
      tool: 'pen',
      penStyle: 'ballpoint',
      isHighlighter: false,
      timestamp: Date.now(),
    };

    const lassoSurrounding: Point[] = [
      { x: 0, y: 0, pressure: 0.5 },
      { x: 100, y: 0, pressure: 0.5 },
      { x: 100, y: 100, pressure: 0.5 },
      { x: 0, y: 100, pressure: 0.5 },
    ];

    const lassoOutside: Point[] = [
      { x: 200, y: 200, pressure: 0.5 },
      { x: 300, y: 200, pressure: 0.5 },
      { x: 300, y: 300, pressure: 0.5 },
      { x: 200, y: 300, pressure: 0.5 },
    ];

    expect(hitTestStroke(stroke, lassoSurrounding)).toBe(true);
    expect(hitTestStroke(stroke, lassoOutside)).toBe(false);
  });

  it('recognizes hand-drawn straight lines and snaps them', () => {
    const linePoints: Point[] = [
      { x: 10, y: 10, pressure: 0.5 },
      { x: 50, y: 50, pressure: 0.5 },
      { x: 100, y: 100, pressure: 0.5 },
      { x: 150, y: 150, pressure: 0.5 },
      { x: 200, y: 200, pressure: 0.5 },
    ];

    const shapeType = recognizeShape(linePoints);
    expect(shapeType).toBe('line');

    const snapped = snapToShape(linePoints, 'line');
    expect(snapped.type).toBe('line');
    expect(snapped.x1).toBe(10);
    expect(snapped.y1).toBe(10);
    expect(snapped.x2).toBe(200);
    expect(snapped.y2).toBe(200);
  });

  it('preserves start and end point direction for arrows', () => {
    const arrowPoints: Point[] = [
      { x: 300, y: 50, pressure: 0.5 },
      { x: 200, y: 150, pressure: 0.5 },
      { x: 100, y: 250, pressure: 0.5 },
      { x: 50, y: 300, pressure: 0.5 },
    ];
    const snapped = snapToShape(arrowPoints, 'arrow');
    expect(snapped.x1).toBe(300);
    expect(snapped.y1).toBe(50);
    expect(snapped.x2).toBe(50);
    expect(snapped.y2).toBe(300);
  });

  it('supports table structures with cells, rows and columns', () => {
    const page = createPage('ruled');
    expect(page.tables).toBeDefined();
    expect(Array.isArray(page.tables)).toBe(true);

    // Verify creating and updating table
    page.tables!.push({
      id: 'table-1',
      x: 50,
      y: 100,
      rows: 2,
      cols: 2,
      colWidths: [100, 100],
      rowHeights: [36, 36],
      cells: [
        { id: 'c1', row: 0, col: 0, content: 'Name' },
        { id: 'c2', row: 0, col: 1, content: 'Score' },
        { id: 'c3', row: 1, col: 0, content: 'Alice' },
        { id: 'c4', row: 1, col: 1, content: '95' },
      ],
      headerBg: 'rgba(61, 245, 198, 0.2)',
      borderColor: '#94a3b8',
      borderWidth: 1.5,
    });

    expect(page.tables!.length).toBe(1);
    expect(page.tables![0].cells.find((c) => c.row === 1 && c.col === 0)?.content).toBe('Alice');
  });

  it('supports mind map nodes and smart connectors', () => {
    const page = createPage('ruled');
    expect(page.mindMapNodes).toBeDefined();
    expect(page.mindMapConnectors).toBeDefined();

    page.mindMapNodes!.push({
      id: 'node-root',
      x: 200,
      y: 200,
      width: 140,
      height: 60,
      shape: 'box',
      title: 'Main Topic',
      color: '#3DF5C6',
      bgColor: 'rgba(30, 41, 59, 0.95)',
      textColor: '#ffffff',
    });

    page.mindMapNodes!.push({
      id: 'node-child',
      x: 400,
      y: 200,
      width: 140,
      height: 60,
      shape: 'circle',
      title: 'Sub Topic',
      color: '#3DF5C6',
      bgColor: 'rgba(30, 41, 59, 0.95)',
      textColor: '#ffffff',
      parentId: 'node-root',
    });

    page.mindMapConnectors!.push({
      id: 'conn-1',
      fromNodeId: 'node-root',
      toNodeId: 'node-child',
      color: '#3DF5C6',
      width: 2.5,
      style: 'curved',
      arrowEnd: true,
    });

    expect(page.mindMapNodes!.length).toBe(2);
    expect(page.mindMapConnectors!.length).toBe(1);
    expect(page.mindMapConnectors![0].fromNodeId).toBe('node-root');
    expect(page.mindMapConnectors![0].toNodeId).toBe('node-child');
  });

  it('renders strokes across fountain, ballpoint, and brush styles without errors', () => {
    const mockCtx = {
      save: () => {},
      restore: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      quadraticCurveTo: () => {},
      bezierCurveTo: () => {},
      stroke: () => {},
      fill: () => {},
      arc: () => {},
      setTransform: () => {},
      setLineDash: () => {},
      clearRect: () => {},
      fillRect: () => {},
    } as unknown as CanvasRenderingContext2D;

    const strokeFountain: Stroke = {
      id: 's-fountain',
      points: [
        { x: 10, y: 10, pressure: 0.2 },
        { x: 25, y: 30, pressure: 0.6 },
        { x: 50, y: 80, pressure: 0.8 },
        { x: 75, y: 100, pressure: 0.4 },
      ],
      color: '#1a1a2e',
      width: 3,
      opacity: 1,
      tool: 'pen',
      penStyle: 'fountain',
      isHighlighter: false,
      timestamp: Date.now(),
    };

    const strokeBallpoint: Stroke = {
      ...strokeFountain,
      id: 's-ballpoint',
      penStyle: 'ballpoint',
    };

    const strokeBrush: Stroke = {
      ...strokeFountain,
      id: 's-brush',
      penStyle: 'brush',
    };

    const strokeHighlighter: Stroke = {
      ...strokeFountain,
      id: 's-highlighter',
      tool: 'highlighter',
      isHighlighter: true,
      color: '#facc15',
    };

    const transform = { scale: 1, translateX: 0, translateY: 0 };

    expect(() => {
      renderStroke(mockCtx, strokeFountain, transform);
      renderStroke(mockCtx, strokeBallpoint, transform);
      renderStroke(mockCtx, strokeBrush, transform);
      renderStroke(mockCtx, strokeHighlighter, transform);
    }).not.toThrow();
  });

  it('supports GoodNotes 6 Study Tape operations and active recall toggle', () => {
    const page = createPage('ruled');
    expect(page.tapes).toBeDefined();
    expect(page.tapes!.length).toBe(0);

    const tape = {
      id: 'tape-1',
      x: 100,
      y: 200,
      width: 150,
      height: 35,
      color: '#3DF5C6',
      revealed: false,
    };

    page.tapes!.push(tape);
    expect(page.tapes!.length).toBe(1);
    expect(page.tapes![0].revealed).toBe(false);

    // Toggle tape (tap to reveal for active recall)
    page.tapes![0].revealed = true;
    expect(page.tapes![0].revealed).toBe(true);

    // Cover all tape for quiz mode
    page.tapes!.forEach((t) => (t.revealed = false));
    expect(page.tapes![0].revealed).toBe(false);
  });

  it('supports GoodNotes 6 Sticky Notes with customizable pastel colors and content', () => {
    const page = createPage('ruled');
    expect(page.stickyNotes).toBeDefined();

    const note = {
      id: 'sn-1',
      x: 50,
      y: 80,
      width: 180,
      height: 160,
      color: '#fef08a',
      content: 'Important formula:\nE = mc^2',
    };

    page.stickyNotes!.push(note);
    expect(page.stickyNotes!.length).toBe(1);
    expect(page.stickyNotes![0].content).toContain('E = mc^2');

    // Update note content and color to pastel mint
    page.stickyNotes![0].color = '#bbf7d0';
    page.stickyNotes![0].content += '\nRemember for exam';
    expect(page.stickyNotes![0].color).toBe('#bbf7d0');
    expect(page.stickyNotes![0].content).toContain('Remember for exam');
  });

  it('supports GoodNotes 6 Canvas Mode and Paper Color themes', () => {
    const whiteboardNb = createNotebook('Brainstorm Board', '#36D6F6', undefined, 'whiteboard');
    expect(whiteboardNb.canvasMode).toBe('whiteboard');

    const standardNb = createNotebook('Lecture Notes', '#3DF5C6', undefined, 'page');
    expect(standardNb.canvasMode).toBe('page');

    // Paper colors: white, sepia, black
    const page = standardNb.pages[0];
    page.paperColor = 'sepia';
    expect(page.paperColor).toBe('sepia');
    page.paperColor = 'black';
    expect(page.paperColor).toBe('black');
  });

  it('supports GoodNotes 6 Lecture Audio Memos', () => {
    const notebook = createNotebook('Physics Lecture', '#3b82f6');
    expect(notebook.audioMemos).toBeDefined();

    const memo = {
      id: 'memo-1',
      title: 'Quantum Mechanics Part 1',
      duration: 185,
      timestamp: Date.now(),
    };

    notebook.audioMemos!.push(memo);
    expect(notebook.audioMemos!.length).toBe(1);
    expect(notebook.audioMemos![0].duration).toBe(185);
  });
});
