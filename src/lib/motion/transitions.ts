import React, { useCallback } from 'react';

/**
 * Native View Transitions API helper with graceful instant fallback
 * and strict prefers-reduced-motion guard.
 */
export function transitionView(updateDom: () => void): void {
  if (typeof document === 'undefined') {
    updateDom();
    return;
  }

  const prefersReduced =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (!prefersReduced && typeof doc.startViewTransition === 'function') {
    try {
      doc.startViewTransition(updateDom);
    } catch {
      updateDom();
    }
  } else {
    updateDom();
  }
}

/**
 * Pointer-tracking radial spotlight binder for `.tactile-card` surfaces.
 * Automatically inert on coarse touch pointers via CSS `@media (hover: hover) and (pointer: fine)`.
 */
export function usePointerSpotlight<T extends HTMLElement = HTMLDivElement>() {
  const onPointerMove = useCallback((e: React.PointerEvent<T>) => {
    if (e.pointerType === 'touch') return;
    const target = e.currentTarget;
    const rect = target.getBoundingClientRect();
    target.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    target.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  return { onPointerMove };
}

/**
 * Checks whether the user prefers reduced motion.
 */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
