import {
  Stroke,
  TextBox,
  ShapeObject,
  CanvasTransform,
  PageTemplate,
  PaperColor,
  TableObject,
  MindMapNode,
  MindMapConnector,
  StudyTape,
  StickyNote,
} from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function applyTransform(
  ctx: CanvasRenderingContext2D,
  transform: CanvasTransform
) {
  ctx.setTransform(
    transform.scale,
    0,
    0,
    transform.scale,
    transform.translateX,
    transform.translateY
  );
}

function resetTransform(ctx: CanvasRenderingContext2D) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// ─── Stroke Rendering ─────────────────────────────────────────────────────────

export function renderStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Stroke,
  transform: CanvasTransform
): void {
  if (stroke.points.length < 2) return;

  ctx.save();
  applyTransform(ctx, transform);

  if (stroke.isHighlighter) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.45;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'bevel';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = stroke.opacity;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }

  ctx.strokeStyle = stroke.color;

  if (stroke.isHighlighter) {
    // Highlighter is broad and uniform
    ctx.beginPath();
    ctx.lineWidth = Math.max(20, stroke.width * 2.5);
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let i = 1; i < stroke.points.length - 1; i++) {
      const mx = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
      const my = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
      ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, mx, my);
    }
    const last = stroke.points[stroke.points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  } else {
    switch (stroke.penStyle) {
      case 'fountain':
        renderFountainPen(ctx, stroke);
        break;
      case 'brush':
        renderBrushPen(ctx, stroke);
        break;
      case 'ballpoint':
      default:
        renderBallpointPen(ctx, stroke);
        break;
    }
  }

  if (stroke.tool === 'pencil') {
    renderPencilOverlay(ctx, stroke);
  }

  ctx.restore();
}

function renderBallpointPen(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  ctx.beginPath();
  ctx.lineWidth = stroke.width;
  ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
  for (let i = 1; i < stroke.points.length - 1; i++) {
    const mx = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
    const my = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
    ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, mx, my);
  }
  const last = stroke.points[stroke.points.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function renderFountainPen(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const pts = stroke.points;
  if (pts.length < 2) return;

  if (pts.length === 2) {
    const pAvg = (pts[0].pressure + pts[1].pressure) / 2;
    const w = Math.max(0.6, stroke.width * (0.45 + pAvg * 0.75));
    ctx.beginPath();
    ctx.lineWidth = w;
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.stroke();
    return;
  }

  // Smooth midpoint quadratic curves with stable local pressure thickness
  const m0x = (pts[0].x + pts[1].x) / 2;
  const m0y = (pts[0].y + pts[1].y) / 2;
  const w0 = Math.max(0.6, stroke.width * (0.45 + pts[0].pressure * 0.75) * 0.7);
  ctx.beginPath();
  ctx.lineWidth = w0;
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(m0x, m0y);
  ctx.stroke();

  let prevMx = m0x;
  let prevMy = m0y;

  for (let i = 1; i < pts.length - 1; i++) {
    const nextMx = (pts[i].x + pts[i + 1].x) / 2;
    const nextMy = (pts[i].y + pts[i + 1].y) / 2;
    const width = Math.max(0.6, stroke.width * (0.45 + pts[i].pressure * 0.75));

    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.moveTo(prevMx, prevMy);
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, nextMx, nextMy);
    ctx.stroke();

    prevMx = nextMx;
    prevMy = nextMy;
  }

  const lastPt = pts[pts.length - 1];
  const wLast = Math.max(0.6, stroke.width * (0.45 + lastPt.pressure * 0.75));
  ctx.beginPath();
  ctx.lineWidth = wLast;
  ctx.moveTo(prevMx, prevMy);
  ctx.lineTo(lastPt.x, lastPt.y);
  ctx.stroke();
}

function renderBrushPen(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const pts = stroke.points;
  if (pts.length < 2) return;

  if (pts.length === 2) {
    const pAvg = (pts[0].pressure + pts[1].pressure) / 2;
    const w = Math.max(0.8, stroke.width * (0.3 + pAvg * 1.6));
    ctx.beginPath();
    ctx.lineWidth = w;
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.stroke();
    return;
  }

  const m0x = (pts[0].x + pts[1].x) / 2;
  const m0y = (pts[0].y + pts[1].y) / 2;
  const w0 = Math.max(0.8, stroke.width * (0.3 + pts[0].pressure * 1.6) * 0.6);
  ctx.beginPath();
  ctx.lineWidth = w0;
  ctx.moveTo(pts[0].x, pts[0].y);
  ctx.lineTo(m0x, m0y);
  ctx.stroke();

  let prevMx = m0x;
  let prevMy = m0y;

  for (let i = 1; i < pts.length - 1; i++) {
    const nextMx = (pts[i].x + pts[i + 1].x) / 2;
    const nextMy = (pts[i].y + pts[i + 1].y) / 2;
    const width = Math.max(0.8, stroke.width * (0.3 + pts[i].pressure * 1.6));

    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.moveTo(prevMx, prevMy);
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, nextMx, nextMy);
    ctx.stroke();

    prevMx = nextMx;
    prevMy = nextMy;
  }

  const lastPt = pts[pts.length - 1];
  const wLast = Math.max(0.8, stroke.width * (0.3 + lastPt.pressure * 1.6));
  ctx.beginPath();
  ctx.lineWidth = wLast;
  ctx.moveTo(prevMx, prevMy);
  ctx.lineTo(lastPt.x, lastPt.y);
  ctx.stroke();
}

function renderPencilOverlay(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const pts = stroke.points;
  if (pts.length < 2) return;
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = Math.max(1, stroke.width * 0.7);
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();
  ctx.restore();
}

// ─── Text Box Rendering ──────────────────────────────────────────────────────

export function renderTextBox(
  ctx: CanvasRenderingContext2D,
  textBox: TextBox,
  transform: CanvasTransform
): void {
  ctx.save();
  applyTransform(ctx, transform);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  const style = `${textBox.italic ? 'italic ' : ''}${textBox.bold ? 'bold ' : ''}${textBox.fontSize}px ${textBox.fontFamily}`;
  ctx.font = style;
  ctx.fillStyle = textBox.color;
  ctx.textBaseline = 'top';
  ctx.textAlign = textBox.align;

  const lines = textBox.content.split('\n');
  const lineHeight = textBox.fontSize * 1.4;
  let xOffset = textBox.x;
  if (textBox.align === 'center') xOffset = textBox.x + textBox.width / 2;
  if (textBox.align === 'right') xOffset = textBox.x + textBox.width;

  lines.forEach((line, idx) => {
    ctx.fillText(line, xOffset, textBox.y + idx * lineHeight, textBox.width);
  });

  ctx.restore();
}

// ─── Shape Rendering ─────────────────────────────────────────────────────────

export function renderShape(
  ctx: CanvasRenderingContext2D,
  shape: ShapeObject,
  transform: CanvasTransform
): void {
  ctx.save();
  applyTransform(ctx, transform);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = shape.color;
  ctx.lineWidth = shape.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (shape.filled) {
    ctx.fillStyle = shape.fillColor;
  }

  const x = Math.min(shape.x1, shape.x2);
  const y = Math.min(shape.y1, shape.y2);
  const w = Math.abs(shape.x2 - shape.x1);
  const h = Math.abs(shape.y2 - shape.y1);

  switch (shape.type) {
    case 'line': {
      ctx.beginPath();
      ctx.moveTo(shape.x1, shape.y1);
      ctx.lineTo(shape.x2, shape.y2);
      ctx.stroke();
      break;
    }
    case 'arrow': {
      ctx.beginPath();
      ctx.moveTo(shape.x1, shape.y1);
      ctx.lineTo(shape.x2, shape.y2);
      ctx.stroke();
      // Arrow head
      const angle = Math.atan2(shape.y2 - shape.y1, shape.x2 - shape.x1);
      const arrowLen = 15;
      ctx.beginPath();
      ctx.moveTo(shape.x2, shape.y2);
      ctx.lineTo(
        shape.x2 - arrowLen * Math.cos(angle - Math.PI / 6),
        shape.y2 - arrowLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.moveTo(shape.x2, shape.y2);
      ctx.lineTo(
        shape.x2 - arrowLen * Math.cos(angle + Math.PI / 6),
        shape.y2 - arrowLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.stroke();
      break;
    }
    case 'rectangle': {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      if (shape.filled) ctx.fill();
      ctx.stroke();
      break;
    }
    case 'circle': {
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      if (shape.filled) ctx.fill();
      ctx.stroke();
      break;
    }
    case 'triangle': {
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      if (shape.filled) ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

// ─── Table Rendering ──────────────────────────────────────────────────────────

export function renderTable(
  ctx: CanvasRenderingContext2D,
  table: TableObject,
  transform: CanvasTransform
): void {
  ctx.save();
  applyTransform(ctx, transform);

  const totalWidth = table.colWidths.reduce((a, b) => a + b, 0);
  const totalHeight = table.rowHeights.reduce((a, b) => a + b, 0);
  const borderColor = table.borderColor || '#94a3b8';
  const borderWidth = table.borderWidth || 1.5;

  // 1. Header background
  if (table.rows > 0 && table.rowHeights[0]) {
    ctx.fillStyle = table.headerBg || 'rgba(61, 245, 198, 0.18)';
    ctx.fillRect(table.x, table.y, totalWidth, table.rowHeights[0]);
  }

  // 2. Table background (clean white/semi-translucent)
  if (table.rows > 1) {
    const headerH = table.rowHeights[0] || 36;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillRect(table.x, table.y + headerH, totalWidth, totalHeight - headerH);
  }

  // 3. Draw grid lines
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderWidth;

  // Outer border
  ctx.strokeRect(table.x, table.y, totalWidth, totalHeight);

  // Horizontal row dividers
  let curY = table.y;
  for (let r = 0; r < table.rows - 1; r++) {
    curY += table.rowHeights[r] || 36;
    ctx.beginPath();
    ctx.moveTo(table.x, curY);
    ctx.lineTo(table.x + totalWidth, curY);
    ctx.stroke();
  }

  // Vertical column dividers
  let curX = table.x;
  for (let c = 0; c < table.cols - 1; c++) {
    curX += table.colWidths[c] || 100;
    ctx.beginPath();
    ctx.moveTo(curX, table.y);
    ctx.lineTo(curX, table.y + totalHeight);
    ctx.stroke();
  }

  // 4. Render cell texts
  ctx.textBaseline = 'middle';

  table.cells.forEach((cell) => {
    if (!cell.content) return;
    let cellX = table.x;
    for (let c = 0; c < cell.col; c++) cellX += table.colWidths[c] || 100;
    let cellY = table.y;
    for (let r = 0; r < cell.row; r++) cellY += table.rowHeights[r] || 36;
    const cellW = table.colWidths[cell.col] || 100;
    const cellH = table.rowHeights[cell.row] || 36;

    const isHeader = cell.row === 0;
    ctx.fillStyle = isHeader ? '#0f172a' : '#334155';
    ctx.font = isHeader ? 'bold 13px Inter, system-ui, sans-serif' : '13px Inter, system-ui, sans-serif';

    ctx.save();
    ctx.beginPath();
    ctx.rect(cellX + 2, cellY + 2, cellW - 4, cellH - 4);
    ctx.clip();
    ctx.fillText(cell.content, cellX + 10, cellY + cellH / 2);
    ctx.restore();
  });

  ctx.restore();
}

// ─── Mind Map Rendering ───────────────────────────────────────────────────────

export function renderMindMapConnector(
  ctx: CanvasRenderingContext2D,
  connector: MindMapConnector,
  nodes: MindMapNode[],
  transform: CanvasTransform
): void {
  const fromNode = nodes.find((n) => n.id === connector.fromNodeId);
  const toNode = nodes.find((n) => n.id === connector.toNodeId);
  if (!fromNode || !toNode) return;

  ctx.save();
  applyTransform(ctx, transform);

  const fromCenter = { x: fromNode.x + fromNode.width / 2, y: fromNode.y + fromNode.height / 2 };
  const toCenter = { x: toNode.x + toNode.width / 2, y: toNode.y + toNode.height / 2 };

  const dx = toCenter.x - fromCenter.x;
  const dy = toCenter.y - fromCenter.y;

  let startX = fromCenter.x;
  let startY = fromCenter.y;
  let endX = toCenter.x;
  let endY = toCenter.y;

  if (Math.abs(dx) > Math.abs(dy)) {
    startX = dx > 0 ? fromNode.x + fromNode.width : fromNode.x;
    endX = dx > 0 ? toNode.x : toNode.x + toNode.width;
  } else {
    startY = dy > 0 ? fromNode.y + fromNode.height : fromNode.y;
    endY = dy > 0 ? toNode.y : toNode.y + toNode.height;
  }

  ctx.strokeStyle = connector.color || '#3DF5C6';
  ctx.lineWidth = connector.width || 2.5;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(startX, startY);

  if (connector.style === 'curved') {
    const midX = (startX + endX) / 2;
    ctx.bezierCurveTo(midX, startY, midX, endY, endX, endY);
  } else if (connector.style === 'step') {
    const midX = (startX + endX) / 2;
    ctx.lineTo(midX, startY);
    ctx.lineTo(midX, endY);
    ctx.lineTo(endX, endY);
  } else {
    ctx.lineTo(endX, endY);
  }
  ctx.stroke();

  // Draw arrow head
  if (connector.arrowEnd !== false) {
    const angle = Math.atan2(endY - startY, endX - startX);
    const headLen = 10;
    ctx.fillStyle = connector.color || '#3DF5C6';
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - headLen * Math.cos(angle - Math.PI / 6), endY - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(endX - headLen * Math.cos(angle + Math.PI / 6), endY - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
  }

  // Label
  if (connector.label) {
    const mx = (startX + endX) / 2;
    const my = (startY + endY) / 2;
    ctx.font = '11px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(connector.label).width;

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(mx - textW / 2 - 6, my - 9, textW + 12, 18);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(connector.label, mx, my);
  }

  ctx.restore();
}

export function renderMindMapNode(
  ctx: CanvasRenderingContext2D,
  node: MindMapNode,
  transform: CanvasTransform
): void {
  ctx.save();
  applyTransform(ctx, transform);

  const x = node.x;
  const y = node.y;
  const w = node.width;
  const h = node.height;
  const r = 10;

  ctx.shadowColor = 'rgba(0,0,0,0.15)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  ctx.fillStyle = node.bgColor || 'rgba(30, 41, 59, 0.95)';
  ctx.strokeStyle = node.color || '#3DF5C6';
  ctx.lineWidth = 2.5;

  ctx.beginPath();
  if (node.shape === 'circle') {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (node.shape === 'pill') {
    const radius = h / 2;
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.arc(x + w - radius, y + radius, radius, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x + radius, y + h);
    ctx.arc(x + radius, y + radius, radius, Math.PI / 2, (3 * Math.PI) / 2);
    ctx.closePath();
  } else {
    // Box / rounded rect
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.stroke();

  // Render centered title text
  if (node.title) {
    ctx.fillStyle = node.textColor || '#ffffff';
    ctx.font = 'bold 13px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.title, x + w / 2, y + h / 2);
  }

  ctx.restore();
}

// ─── GoodNotes 6 Study Tape Rendering ────────────────────────────────────────

export function renderStudyTape(
  ctx: CanvasRenderingContext2D,
  tape: StudyTape,
  transform: CanvasTransform
): void {
  ctx.save();
  applyTransform(ctx, transform);

  const { x, y, width, height, color, revealed } = tape;
  const radius = 4;

  if (revealed) {
    // Revealed tape: translucent with dashed border and "Tap to hide" label
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);

    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, radius);
    } else {
      ctx.rect(x, y, width, height);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = '10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Tap to hide', x + width / 2, y + height / 2);
  } else {
    // Covered tape: vibrant washi study tape with diagonal stripe pattern
    ctx.save();
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, width, height, radius);
    } else {
      ctx.rect(x, y, width, height);
    }
    ctx.clip();

    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);

    // Diagonal decorative tape stripes
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 3;
    const step = 14;
    for (let lx = x - height; lx < x + width + height; lx += step) {
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx + height, y + height);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);
    ctx.restore();
  }

  ctx.restore();
}

// ─── GoodNotes 6 Sticky Note Rendering ──────────────────────────────────────

export function renderStickyNote(
  ctx: CanvasRenderingContext2D,
  note: StickyNote,
  transform: CanvasTransform
): void {
  ctx.save();
  applyTransform(ctx, transform);

  const { x, y, width, height, color, content } = note;

  // Drop shadow
  ctx.shadowColor = 'rgba(0,0,0,0.2)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;

  ctx.fillStyle = color;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, width, height, 4);
  } else {
    ctx.rect(x, y, width, height);
  }
  ctx.fill();

  ctx.shadowColor = 'transparent';

  // Subtle translucent tape bar at top
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(x + width / 4, y - 5, width / 2, 8);

  // Content text
  if (content) {
    ctx.fillStyle = '#1e293b';
    ctx.font = '13px Inter, system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const words = content.split('\n');
    let lineY = y + 12;
    words.forEach((line) => {
      ctx.fillText(line, x + 8, lineY);
      lineY += 17;
    });
  }

  ctx.restore();
}

// ─── Page Template Rendering ─────────────────────────────────────────────────

export function renderPageTemplate(
  ctx: CanvasRenderingContext2D,
  template: PageTemplate,
  width: number,
  height: number,
  transform: CanvasTransform,
  paperColor: PaperColor = 'white',
  bgImage?: HTMLImageElement | null
): void {
  ctx.save();
  applyTransform(ctx, transform);

  // Background sheet color
  let bgColor = '#ffffff';
  let lineColor = 'rgba(180,185,200,0.45)';
  let dotColor = 'rgba(150,155,175,0.5)';

  if (paperColor === 'sepia') {
    bgColor = '#fcf8ee';
    lineColor = 'rgba(195,175,150,0.5)';
    dotColor = 'rgba(180,155,130,0.6)';
  } else if (paperColor === 'black') {
    bgColor = '#14161f';
    lineColor = 'rgba(255,255,255,0.12)';
    dotColor = 'rgba(255,255,255,0.2)';
  }

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Draw background image (imported PDF page or image)
  if (bgImage && bgImage.complete) {
    ctx.drawImage(bgImage, 0, 0, width, height);
  }

  // Draw template lines only if no background image or if template is not blank
  if (!bgImage) {
    const spacing = 32;

    switch (template) {
      case 'blank':
        break;

      case 'ruled': {
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let y = spacing; y < height; y += spacing) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();
        break;
      }

      case 'grid': {
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        for (let y = spacing; y < height; y += spacing) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        for (let x = spacing; x < width; x += spacing) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
        ctx.stroke();
        break;
      }

      case 'dotted': {
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        for (let y = spacing; y < height; y += spacing) {
          for (let x = spacing; x < width; x += spacing) {
            ctx.moveTo(x + 1.2, y);
            ctx.arc(x, y, 1.2, 0, Math.PI * 2);
          }
        }
        ctx.fill();
        break;
      }

      case 'cornell': {
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let y = spacing; y < height; y += spacing) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();

        const colX = width * 0.25;
        const sumY = height * 0.8;
        ctx.strokeStyle = 'rgba(220,100,100,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(colX, 0);
        ctx.lineTo(colX, sumY);
        ctx.moveTo(0, sumY);
        ctx.lineTo(width, sumY);
        ctx.stroke();
        break;
      }

      case 'isometric': {
        const angle = Math.PI / 6; // 30°
        const step = 40;
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 0.6;
        ctx.beginPath();

        for (let x = -height; x < width + height; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x + height * Math.cos(angle) * 2, height);
        }
        for (let x = -height; x < width + height; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x - height * Math.cos(angle) * 2, height);
        }
        for (let y = step; y < height; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();
        break;
      }
    }
  }

  ctx.restore();
}
