import { describe, expect, it } from 'vitest';
import { MAZE } from '../src/domain/maze';
import {
  isSlotDropValid, slotValue, isNewQTargetValid, dragId, parseDragId,
  type DragSource, type StepCtx,
} from '../src/domain/dragRules';

const id = (name: string) => MAZE.states.find((s) => s.name === name)!.id;
const s = id('S10');
const sNext = id('S6');
const s2 = id('S1');

function makeCtx(): StepCtx {
  const q = MAZE.states.map(() => [0, 0, 0, 0]);
  q[s] = [0.3, -0.5, -1, 0.1];        // (s, up) = 0.3
  q[s2] = [-1, 0.3, -0.2, 0.9];       // (s2, down) = 0.3 too; (s2, right) = 0.9
  q[sNext] = [0.1, 0.9, 0.9, -1];     // tie at down/left
  return { q, s, a: 'up', sNext, reward: -1 };
}

const cell = (st: number, a: 'up' | 'down' | 'left' | 'right'): DragSource => ({ kind: 'cell', s: st, a });

describe('slot validation by origin', () => {
  const ctx = makeCtx();
  it('q slot accepts only cell(s,a)', () => {
    expect(isSlotDropValid('q', cell(s, 'up'), ctx)).toBe(true);
    expect(isSlotDropValid('q', cell(s2, 'down'), ctx)).toBe(false); // same value, wrong origin
    expect(isSlotDropValid('q', { kind: 'rowHeader', s }, ctx)).toBe(false);
    expect(isSlotDropValid('q', { kind: 'colHeader', a: 'up' }, ctx)).toBe(false);
  });
  it('param slots accept only their own chip', () => {
    expect(isSlotDropValid('alpha', { kind: 'param', param: 'alpha' }, ctx)).toBe(true);
    expect(isSlotDropValid('alpha', { kind: 'param', param: 'gamma' }, ctx)).toBe(false);
    expect(isSlotDropValid('gamma', { kind: 'param', param: 'gamma' }, ctx)).toBe(true);
    expect(isSlotDropValid('reward', { kind: 'param', param: 'reward' }, ctx)).toBe(true);
    expect(isSlotDropValid('reward', { kind: 'param', param: 'experience' }, ctx)).toBe(false);
    expect(isSlotDropValid('alpha', cell(s, 'up'), ctx)).toBe(false);
  });
  it('maxNext accepts any max cell of row sNext only', () => {
    expect(isSlotDropValid('maxNext', cell(sNext, 'down'), ctx)).toBe(true);
    expect(isSlotDropValid('maxNext', cell(sNext, 'left'), ctx)).toBe(true);
    expect(isSlotDropValid('maxNext', cell(sNext, 'up'), ctx)).toBe(false);
    expect(isSlotDropValid('maxNext', cell(s2, 'right'), ctx)).toBe(false); // 0.9 elsewhere
    expect(isSlotDropValid('maxNext', { kind: 'param', param: 'nextState' }, ctx)).toBe(false);
  });
  it('returns slot values', () => {
    expect(slotValue('alpha', { kind: 'param', param: 'alpha' }, ctx)).toBe(0.1);
    expect(slotValue('gamma', { kind: 'param', param: 'gamma' }, ctx)).toBe(0.9);
    expect(slotValue('reward', { kind: 'param', param: 'reward' }, ctx)).toBe(-1);
    expect(slotValue('q', cell(s, 'up'), ctx)).toBe(0.3);
    expect(slotValue('maxNext', cell(sNext, 'down'), ctx)).toBe(0.9);
  });
});

describe('new Q target', () => {
  const ctx = makeCtx();
  it('accepts only (s,a)', () => {
    expect(isNewQTargetValid({ s, a: 'up' }, ctx)).toBe(true);
    expect(isNewQTargetValid({ s, a: 'down' }, ctx)).toBe(false);
    expect(isNewQTargetValid({ s: sNext, a: 'up' }, ctx)).toBe(false);
  });
});

describe('drag ids', () => {
  it('round-trips every source kind', () => {
    const sources: DragSource[] = [
      cell(3, 'left'),
      { kind: 'rowHeader', s: 12 },
      { kind: 'colHeader', a: 'right' },
      { kind: 'param', param: 'nextState' },
      { kind: 'newQ' },
    ];
    for (const src of sources) expect(parseDragId(dragId(src))).toEqual(src);
  });
});
