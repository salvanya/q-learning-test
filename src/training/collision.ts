import { pointerWithin, type CollisionDetection } from '@dnd-kit/core';

/**
 * The drop target is whatever is under the pointer. dnd-kit's default (rectIntersection) uses the
 * dragged element's full box, so a wide chip aimed at one slot could land on its neighbour.
 * Releasing over empty space targets nothing (the drop is ignored).
 */
export const pointerFirst: CollisionDetection = (args) => pointerWithin(args);

/** The enabled drop target under a viewport point (the drag ghost and other non-targets are skipped). */
export function dropTargetAt(x: number, y: number): string | null {
  for (const el of document.elementsFromPoint(x, y)) {
    const target = el.closest('[data-drop-id]');
    if (target) return target.getAttribute('data-drop-id');
  }
  return null;
}

/**
 * Where a finished drag landed. Pointer drops are resolved from the live DOM under the pointer:
 * the library's cached rectangles could be stale and send a drop to the neighbouring cell.
 * Keyboard drops have no pointer, so they keep the library's target.
 */
export function resolveDropId(e: {
  activatorEvent: Event | null;
  delta: { x: number; y: number };
  over: { id: string | number } | null;
}): string | null {
  const ae = e.activatorEvent;
  if (ae && 'clientX' in ae && typeof document.elementsFromPoint === 'function') {
    const p = ae as MouseEvent;
    return dropTargetAt(p.clientX + e.delta.x, p.clientY + e.delta.y);
  }
  return e.over ? String(e.over.id) : null;
}
