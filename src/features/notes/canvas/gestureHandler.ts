import { CanvasTransform, Point } from '../types';

export interface GestureCallbacks {
  onDrawStart: (point: Point, pointerId: number) => void;
  onDrawMove: (point: Point, pointerId: number) => void;
  onDrawEnd: (pointerId: number) => void;
  onPinchZoom: (scale: number, centerX: number, centerY: number) => void;
  onPan: (dx: number, dy: number) => void;
  onUndo: () => void;
  onRedo: () => void;
}

interface ActivePointer {
  id: number;
  type: string;
  x: number;
  y: number;
  pressure: number;
}

export function createGestureHandler(
  callbacks: GestureCallbacks,
  getTransform: () => CanvasTransform,
  canvasEl: () => HTMLCanvasElement | null
) {
  const activePointers = new Map<number, ActivePointer>();
  let stylusActive = false;
  let lastPinchDist = 0;
  let lastPinchCenterX = 0;
  let lastPinchCenterY = 0;
  let threeFingerTapTimer: ReturnType<typeof setTimeout> | null = null;
  let twoFingerPanLast: { x: number; y: number } | null = null;

  function toCanvasPoint(clientX: number, clientY: number, pressure: number): Point {
    const canvas = canvasEl();
    if (!canvas) return { x: clientX, y: clientY, pressure };
    const rect = canvas.getBoundingClientRect();
    const transform = getTransform();
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;
    return {
      x: (screenX - transform.translateX) / transform.scale,
      y: (screenY - transform.translateY) / transform.scale,
      pressure: pressure > 0 ? pressure : 0.5,
    };
  }

  function getPinchInfo(p1: ActivePointer, p2: ActivePointer) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const cx = (p1.x + p2.x) / 2;
    const cy = (p1.y + p2.y) / 2;
    return { dist, cx, cy };
  }

  const onPointerDown = (e: PointerEvent) => {
    const isStylusEvent = e.pointerType === 'pen';
    const isTouchEvent = e.pointerType === 'touch';
    const isMouseEvent = e.pointerType === 'mouse';

    if (isStylusEvent) {
      stylusActive = true;
    }

    activePointers.set(e.pointerId, {
      id: e.pointerId,
      type: e.pointerType,
      x: e.clientX,
      y: e.clientY,
      pressure: e.pressure,
    });

    const touchPointers = [...activePointers.values()].filter(
      (p) => p.type === 'touch'
    );
    const touchCount = touchPointers.length;

    // 3-finger tap → undo
    if (touchCount === 3) {
      if (threeFingerTapTimer) clearTimeout(threeFingerTapTimer);
      threeFingerTapTimer = setTimeout(() => {
        callbacks.onUndo();
      }, 150);
      return;
    }

    // 2-finger → pinch/pan (not drawing)
    if (touchCount === 2) {
      const [p1, p2] = touchPointers;
      const info = getPinchInfo(p1, p2);
      lastPinchDist = info.dist;
      lastPinchCenterX = info.cx;
      lastPinchCenterY = info.cy;
      twoFingerPanLast = { x: info.cx, y: info.cy };
      return;
    }

    // Palm rejection: if stylus is active, ignore touch events
    if (stylusActive && isTouchEvent) return;

    if (!isStylusEvent && !isMouseEvent && !isTouchEvent) return;

    const point = toCanvasPoint(e.clientX, e.clientY, e.pressure);
    callbacks.onDrawStart(point, e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!activePointers.has(e.pointerId)) return;

    activePointers.set(e.pointerId, {
      id: e.pointerId,
      type: e.pointerType,
      x: e.clientX,
      y: e.clientY,
      pressure: e.pressure,
    });

    const touchPointers = [...activePointers.values()].filter(
      (p) => p.type === 'touch'
    );
    const touchCount = touchPointers.length;

    if (touchCount === 2) {
      const [p1, p2] = touchPointers;
      const info = getPinchInfo(p1, p2);

      if (lastPinchDist > 0) {
        const scaleDelta = info.dist / lastPinchDist;
        callbacks.onPinchZoom(scaleDelta, info.cx, info.cy);
      }

      if (twoFingerPanLast) {
        const dx = info.cx - twoFingerPanLast.x;
        const dy = info.cy - twoFingerPanLast.y;
        callbacks.onPan(dx, dy);
      }

      lastPinchDist = info.dist;
      lastPinchCenterX = info.cx;
      lastPinchCenterY = info.cy;
      twoFingerPanLast = { x: info.cx, y: info.cy };
      return;
    }

    if (touchCount === 3) return;

    const pointer = activePointers.get(e.pointerId)!;

    // Palm rejection
    if (stylusActive && pointer.type === 'touch') return;

    const point = toCanvasPoint(e.clientX, e.clientY, e.pressure);
    callbacks.onDrawMove(point, e.pointerId);
  };

  const onPointerUp = (e: PointerEvent) => {
    const pointer = activePointers.get(e.pointerId);
    activePointers.delete(e.pointerId);

    if (e.pointerType === 'pen') {
      // stylus is gone if no more pen pointers
      const hasPen = [...activePointers.values()].some(
        (p) => p.type === 'pen'
      );
      if (!hasPen) stylusActive = false;
    }

    const touchPointers = [...activePointers.values()].filter(
      (p) => p.type === 'touch'
    );

    if (touchPointers.length < 2) {
      twoFingerPanLast = null;
      lastPinchDist = 0;
    }

    if (pointer && stylusActive && pointer.type === 'touch') return;

    callbacks.onDrawEnd(e.pointerId);
  };

  const onPointerCancel = (e: PointerEvent) => {
    activePointers.delete(e.pointerId);
    callbacks.onDrawEnd(e.pointerId);
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}
