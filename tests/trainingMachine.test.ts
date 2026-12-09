import { describe, expect, it } from 'vitest';
import { MAZE, type Action } from '../src/domain/maze';
import { qUpdate, type QTable } from '../src/domain/qlearning';
import { MSG } from '../src/domain/messages';
import type { DragSource, Slot } from '../src/domain/dragRules';
import { initTraining, trainingReducer, type TrainingEvent, type TrainingState } from '../src/training/trainingMachine';

const id = (name: string) => MAZE.states.find((s) => s.name === name)!.id;

function table(overrides: Record<string, number[]> = {}): QTable {
  const q = MAZE.states.map((st) => (st.id === MAZE.exitId ? [0, 0, 0, 0] : [-0.5, -0.6, -0.7, -0.8]));
  for (const [name, row] of Object.entries(overrides)) q[id(name)] = row;
  return q;
}

function run(st: TrainingState, ...evs: TrainingEvent[]) {
  return evs.reduce(trainingReducer, st);
}

const cell = (s: number, a: Action): DragSource => ({ kind: 'cell', s, a });
const param = (p: 'alpha' | 'gamma' | 'reward'): DragSource => ({ kind: 'param', param: p });
const drop = (slot: Slot, src: DragSource): TrainingEvent => ({ type: 'dropSlot', slot, src });

/** Moves from idle to 'equation' with the given roll and action. */
function toEquation(st: TrainingState, roll: number, a: Action) {
  return run(st, { type: 'openChooser' }, { type: 'confirmEpsilon', value: 0.5 }, { type: 'rolled', roll },
    { type: 'chooseAction', a }, { type: 'act' }, { type: 'actDone' });
}

describe('training machine', () => {
  it('starts at S13, experience 693, idle', () => {
    const st = initTraining(table());
    expect(st.s).toBe(id('S13'));
    expect(st.experience).toBe(693);
    expect(st.phase).toBe('idle');
  });

  it('runs the happy path (exploit) end to end', () => {
    const q = table({ S13: [0.4, -0.2, -1, -1.5], S8: [0.2, -0.3, 0.8, -0.1] });
    let st = run(initTraining(q), { type: 'openChooser' });
    expect(st.phase).toBe('epsilon');
    st = run(st, { type: 'confirmEpsilon', value: 0.5 });
    expect(st.phase).toBe('dice');
    expect(st.feedback?.kind).toBe('success');
    st = run(st, { type: 'rolled', roll: 0.9 });
    expect(st.mode).toBe('exploit');
    expect(st.feedback).toMatchObject({ kind: 'info', text: MSG.dice(0.9, 0.5, 'exploit') });
    expect(st.phase).toBe('chooseAction');
    st = run(st, { type: 'chooseAction', a: 'up' }, { type: 'act' });
    expect(st.phase).toBe('acting');
    expect(st.sNext).toBe(id('S8'));
    expect(st.reward).toBe(-1);
    st = run(st, { type: 'actDone' });
    expect(st.phase).toBe('equation');
    expect(st.feedback?.text).toBe(MSG.dragValues);
    const s = id('S13');
    st = run(st, drop('q', cell(s, 'up')), drop('alpha', param('alpha')), drop('reward', param('reward')),
      drop('gamma', param('gamma')), drop('maxNext', cell(id('S8'), 'left')));
    const expected = qUpdate({ q: 0.4, alpha: 0.1, r: -1, gamma: 0.9, maxNext: 0.8 });
    expect(st.newQ).toBe(expected);
    expect(st.phase).toBe('placeNewQ');
    // the 5th correct drop also gets its green tick; the callout lives on the equation card
    expect(st.feedback).toMatchObject({ kind: 'success', text: MSG.ok });
    st = run(st, { type: 'dropNewQ', s, a: 'up' });
    expect(st.q[s][0]).toBe(expected);
    expect(st.experience).toBe(694);
    expect(st.phase).toBe('advancing');
    st = run(st, { type: 'advanceDone' });
    expect(st.s).toBe(id('S8'));
    expect(st.phase).toBe('idle');
    expect(st.a).toBeUndefined();
    expect(st.slots).toEqual({});
  });

  it('rejects a wrong epsilon and stays', () => {
    const st = run(initTraining(table()), { type: 'openChooser' }, { type: 'confirmEpsilon', value: 0.9 });
    expect(st.phase).toBe('epsilon');
    expect(st.feedback).toMatchObject({ kind: 'error', text: MSG.epsilonWrong });
  });

  it('exploit requires the max action; explore accepts any', () => {
    const q = table({ S13: [0.4, -0.2, -1, -1.5] });
    const base = run(initTraining(q), { type: 'openChooser' }, { type: 'confirmEpsilon', value: 0.5 });
    const exploit = run(base, { type: 'rolled', roll: 0.8 }, { type: 'chooseAction', a: 'down' });
    expect(exploit.phase).toBe('chooseAction');
    expect(exploit.feedback).toMatchObject({ kind: 'error', text: MSG.exploitWrong('S13') });
    const explore = run(base, { type: 'rolled', roll: 0.1 }, { type: 'chooseAction', a: 'down' });
    expect(explore.mode).toBe('explore');
    expect(explore.phase).toBe('readyToAct');
    expect(explore.a).toBe('down');
  });

  it('accepts any tied max when exploiting', () => {
    const q = table({ S13: [0.5, 0.5, -1, -1] });
    const base = run(initTraining(q), { type: 'openChooser' }, { type: 'confirmEpsilon', value: 0.5 },
      { type: 'rolled', roll: 0.8 });
    expect(run(base, { type: 'chooseAction', a: 'up' }).phase).toBe('readyToAct');
    expect(run(base, { type: 'chooseAction', a: 'down' }).phase).toBe('readyToAct');
  });

  it('bump: s′ = s, maxNext from the same row before update, robot stays', () => {
    const s = id('S13');
    const q = table({ S13: [0.4, 0.9, -1, -1.5] });
    let st = toEquation(initTraining(q), 0.1, 'right');
    expect(st.sNext).toBe(s);
    expect(st.reward).toBe(-5);
    expect(st.bumped).toBe(true);
    st = run(st, drop('q', cell(s, 'right')), drop('alpha', param('alpha')), drop('reward', param('reward')),
      drop('gamma', param('gamma')), drop('maxNext', cell(s, 'down')));
    expect(st.newQ).toBe(qUpdate({ q: -1.5, alpha: 0.1, r: -5, gamma: 0.9, maxNext: 0.9 }));
    st = run(st, { type: 'dropNewQ', s, a: 'right' }, { type: 'advanceDone' });
    expect(st.s).toBe(s);
  });

  it('exit: any cell of the exit row is a valid max, then back to start', () => {
    const s8 = id('S4');
    const start: TrainingState = { ...initTraining(table()), s: s8 };
    let st = toEquation(start, 0.1, 'right');
    expect(st.sNext).toBe(MAZE.exitId);
    expect(st.reward).toBe(10);
    st = run(st, drop('q', cell(s8, 'right')), drop('alpha', param('alpha')), drop('reward', param('reward')),
      drop('gamma', param('gamma')), drop('maxNext', cell(MAZE.exitId, 'right')));
    expect(st.phase).toBe('placeNewQ');
    st = run(st, { type: 'dropNewQ', s: s8, a: 'right' }, { type: 'advanceDone' });
    expect(st.s).toBe(MAZE.startId);
    expect(st.feedback).toMatchObject({ kind: 'info', text: MSG.exitReached });
  });

  it('rejects a same-valued cell from another row in the Q slot', () => {
    const q = table({ S13: [0.3, -0.2, -1, -1.5], S1: [0.3, -1, -1, -1] });
    let st = toEquation(initTraining(q), 0.1, 'up');
    st = run(st, drop('q', cell(id('S1'), 'up')));
    expect(st.feedback).toMatchObject({ kind: 'error', text: MSG.slotWrong });
    expect(st.slots.q).toBeUndefined();
  });

  it('rejects the new Q in a wrong cell', () => {
    const s = id('S13');
    let st = toEquation(initTraining(table()), 0.1, 'up');
    st = run(st, drop('q', cell(s, 'up')), drop('alpha', param('alpha')), drop('reward', param('reward')),
      drop('gamma', param('gamma')), drop('maxNext', cell(id('S8'), 'up')));
    st = run(st, { type: 'dropNewQ', s, a: 'down' });
    expect(st.phase).toBe('placeNewQ');
    expect(st.feedback).toMatchObject({ kind: 'error', text: MSG.cellWrong });
  });

  it('ignores events out of phase', () => {
    const st = initTraining(table());
    expect(trainingReducer(st, { type: 'act' })).toBe(st);
  });

  it('feedback ids increase', () => {
    const a = run(initTraining(table()), { type: 'openChooser' }, { type: 'confirmEpsilon', value: 0.9 });
    const b = run(a, { type: 'confirmEpsilon', value: 0.9 });
    expect(b.feedback!.id).toBeGreaterThan(a.feedback!.id);
  });
});
