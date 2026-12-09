import { ACTIONS, type Action } from './maze';
import { ALPHA, GAMMA, maxIndices, type QTable } from './qlearning';

export type ParamKind = 'alpha' | 'gamma' | 'reward' | 'experience' | 'state' | 'nextState' | 'action';

export type DragSource =
  | { kind: 'cell'; s: number; a: Action }
  | { kind: 'rowHeader'; s: number }
  | { kind: 'colHeader'; a: Action }
  | { kind: 'param'; param: ParamKind }
  | { kind: 'newQ' };

export type Slot = 'q' | 'alpha' | 'reward' | 'gamma' | 'maxNext';
export const SLOTS: Slot[] = ['q', 'alpha', 'reward', 'gamma', 'maxNext'];

export interface StepCtx {
  q: QTable;
  s: number;
  a: Action;
  sNext: number;
  reward: number;
}

const PARAM_FOR_SLOT: Partial<Record<Slot, ParamKind>> = { alpha: 'alpha', gamma: 'gamma', reward: 'reward' };

export function isSlotDropValid(slot: Slot, src: DragSource, ctx: StepCtx): boolean {
  if (slot === 'q') return src.kind === 'cell' && src.s === ctx.s && src.a === ctx.a;
  if (slot === 'maxNext') {
    if (src.kind !== 'cell' || src.s !== ctx.sNext) return false;
    return maxIndices(ctx.q[ctx.sNext]).includes(ACTIONS.indexOf(src.a));
  }
  return src.kind === 'param' && src.param === PARAM_FOR_SLOT[slot];
}

export function slotValue(slot: Slot, src: DragSource, ctx: StepCtx): number {
  switch (slot) {
    case 'alpha':
      return ALPHA;
    case 'gamma':
      return GAMMA;
    case 'reward':
      return ctx.reward;
    case 'q':
    case 'maxNext':
      if (src.kind !== 'cell') throw new Error('slotValue on a non-cell source');
      return ctx.q[src.s][ACTIONS.indexOf(src.a)];
  }
}

export function isNewQTargetValid(target: { s: number; a: Action }, ctx: StepCtx): boolean {
  return target.s === ctx.s && target.a === ctx.a;
}

export function dragId(src: DragSource): string {
  switch (src.kind) {
    case 'cell':
      return `drag:cell:${src.s}:${src.a}`;
    case 'rowHeader':
      return `drag:row:${src.s}`;
    case 'colHeader':
      return `drag:col:${src.a}`;
    case 'param':
      return `drag:param:${src.param}`;
    case 'newQ':
      return 'drag:newQ';
  }
}

export function parseDragId(id: string): DragSource {
  const [, kind, x, y] = id.split(':');
  switch (kind) {
    case 'cell':
      return { kind: 'cell', s: Number(x), a: y as Action };
    case 'row':
      return { kind: 'rowHeader', s: Number(x) };
    case 'col':
      return { kind: 'colHeader', a: x as Action };
    case 'param':
      return { kind: 'param', param: x as ParamKind };
    case 'newQ':
      return { kind: 'newQ' };
    default:
      throw new Error(`Unknown drag id: ${id}`);
  }
}
