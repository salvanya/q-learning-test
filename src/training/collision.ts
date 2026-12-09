import { pointerWithin, type CollisionDetection } from '@dnd-kit/core';

/**
 * The drop target is whatever is under the pointer. dnd-kit's default (rectIntersection) uses the
 * dragged element's full box, so a wide chip aimed at one slot could land on its neighbour.
 * Releasing over empty space targets nothing (the drop is ignored).
 */
export const pointerFirst: CollisionDetection = (args) => pointerWithin(args);
