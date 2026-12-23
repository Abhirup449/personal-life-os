import { Point, ShapeType, ShapeObject, Stroke, TextBox } from '../types';
import { generateId } from '../notesStorage';

// ─── Point-in-polygon (ray casting) ──────────────────────────────────────────

function pointInPolygon(px: number, py: number, polygon: { x: number; y: number }[]): boolean {
  let inside = false;
  const n = polygon.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

// ─── Hit testing ─────────────────────────────────────────────────────────────

export function hitTestStroke(stroke: Stroke, lassoPoints: Point[]): boolean {
  const polygon = lassoPoints.map((p) => ({ x: p.x, y: p.y }));
  return stroke.points.some((pt) => pointInPolygon(pt.x, pt.y, polygon));
}

export function hitTestTextBox(textBox: TextBox, lassoPoints: Point[]): boolean {
  const polygon = lassoPoints.map((p) => ({ x: p.x, y: p.y }));
  // Test the 4 corners of the text box
  const corners = [
    { x: textBox.x, y: textBox.y },
    { x: textBox.x + textBox.width, y: textBox.y },
    { x: textBox.x + textBox.width, y: textBox.y + textBox.height },
    { x: textBox.x, y: textBox.y + textBox.height },
  ];
  return corners.some((c) => pointInPolygon(c.x, c.y, polygon));
}

export function hitTestShape(shape: ShapeObject, lassoPoints: Point[]): boolean {
  const polygon = lassoPoints.map((p) => ({ x: p.x, y: p.y }));
  const testPoints = [
    { x: shape.x1, y: shape.y1 },
    { x: shape.x2, y: shape.y2 },
    { x: (shape.x1 + shape.x2) / 2, y: (shape.y1 + shape.y2) / 2 },
  ];
  return testPoints.some((pt) => pointInPolygon(pt.x, pt.y, polygon));
}

// ─── Shape recognition ───────────────────────────────────────────────────────

function distanceBetween(a: Point, b: Point): number {
  return Math.sqrt((b.x - a.x) ** 2 + (b.y - a.y) ** 2);
}

function totalPathLength(points: Point[]): number {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += distanceBetween(points[i - 1], points[i]);
  }
  return len;
}

function centroid(points: Point[]): { x: number; y: number } {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

export function recognizeShape(points: Point[]): ShapeType | null {
  if (points.length < 4) return null;

  const start = points[0];
  const end = points[points.length - 1];
  const totalLen = totalPathLength(points);
  const directDist = distanceBetween(start, end);

  // Detect line: direct distance is > 85% of total path length
  if (directDist / totalLen > 0.85) {
    return 'line';
  }

  // Detect circle: check if all points are roughly equidistant from centroid
  const c = centroid(points);
  const dists = points.map((p) => distanceBetween(p, { x: c.x, y: c.y, pressure: 0 }));
  const avgDist = dists.reduce((a, b) => a + b, 0) / dists.length;
  const variance =
    dists.reduce((a, b) => a + (b - avgDist) ** 2, 0) / dists.length;
  const stdDev = Math.sqrt(variance);

  if (stdDev / avgDist < 0.22) {
    return 'circle';
  }

  // Detect polygon corners using angle changes
  const corners = detectCorners(points);

  if (corners === 4) return 'rectangle';
  if (corners === 3) return 'triangle';

  return null;
}

function detectCorners(points: Point[]): number {
  if (points.length < 6) return 0;
  const step = Math.max(1, Math.floor(points.length / 20));
  let cornerCount = 0;
  let lastAngle: number | null = null;

  for (let i = step; i < points.length - step; i += step) {
    const dx1 = points[i].x - points[i - step].x;
    const dy1 = points[i].y - points[i - step].y;
    const dx2 = points[i + step].x - points[i].x;
    const dy2 = points[i + step].y - points[i].y;

    const angle1 = Math.atan2(dy1, dx1);
    const angle2 = Math.atan2(dy2, dx2);
    let angleDiff = Math.abs(angle2 - angle1);
    if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;

    if (angleDiff > 0.8) {
      // ~45 degrees
      if (lastAngle === null || Math.abs(i - (lastAngle || 0)) > step * 3) {
        cornerCount++;
        lastAngle = i;
      }
    }
  }

  return cornerCount;
}

// ─── Snap to shape ────────────────────────────────────────────────────────────

export function snapToShape(points: Point[], type: ShapeType): ShapeObject {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  const start = points[0];
  const end = points[points.length - 1];

  let x1 = minX;
  let y1 = minY;
  let x2 = maxX;
  let y2 = maxY;

  if (type === 'line' || type === 'arrow') {
    x1 = start ? start.x : minX;
    y1 = start ? start.y : minY;
    x2 = end ? end.x : maxX;
    y2 = end ? end.y : maxY;
  }

  return {
    id: generateId(),
    type,
    x1,
    y1,
    x2,
    y2,
    color: '#1a1a2e',
    width: 2,
    filled: false,
    fillColor: 'transparent',
  };
}
