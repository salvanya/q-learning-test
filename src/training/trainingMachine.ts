import { ACTIONS, MAZE, step, type Action } from '../domain/maze';
import {
  ALPHA, GAMMA, INITIAL_EXPERIENCE, decide, epsilon, isEpsilonAccepted, maxIndices, qUpdate, round2,
  type QTable,
} from '../domain/qlearning';
import { MSG } from '../domain/messages';
import { SLOTS, isNewQTargetValid, isSlotDropValid, slotValue, type DragSource, type Slot, type StepCtx } from '../domain/dragRules';

export type Phase =
  | 'idle' | 'epsilon' | 'dice' | 'chooseAction' | 'readyToAct' | 'acting' | 'equation' | 'placeNewQ' | 'advancing';

export interface Feedback {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

export interface TrainingState {
  q: QTable;
  s: number;
  experience: number;
  phase: Phase;
  roll?: number;
  mode?: 'explore' | 'exploit';
  a?: Action;
  sNext?: number;
  reward?: number;
  bumped?: boolean;
  terminal?: boolean;
  slots: Partial<Record<Slot, number>>;
  newQ?: number;
  feedback?: Feedback;
  /** Monotonic counter so equal consecutive messages still re-trigger. */
  feedbackSeq: number;
}

export type TrainingEvent =
  | { type: 'openChooser' }
  | { type: 'cancelChooser' }
  | { type: 'confirmEpsilon'; value: number }
  | { type: 'rolled'; roll: number }
  | { type: 'chooseAction'; a: Action }
  | { type: 'act' }
  | { type: 'actDone' }
  | { type: 'dropSlot'; slot: Slot; src: DragSource }
  | { type: 'dropNewQ'; s: number; a: Action }
  | { type: 'advanceDone' };

export function initTraining(q: QTable): TrainingState {
  return { q, s: MAZE.startId, experience: INITIAL_EXPERIENCE, phase: 'idle', slots: {}, feedbackSeq: 0 };
}

function say(st: TrainingState, kind: Feedback['kind'], text: string): TrainingState {
  const id = st.feedbackSeq + 1;
  return { ...st, feedbackSeq: id, feedback: { id, kind, text } };
}

export function stepCtx(st: TrainingState): StepCtx | null {
  if (st.a === undefined || st.sNext === undefined || st.reward === undefined) return null;
  return { q: st.q, s: st.s, a: st.a, sNext: st.sNext, reward: st.reward };
}

export function trainingReducer(st: TrainingState, ev: TrainingEvent): TrainingState {
  switch (ev.type) {
    case 'openChooser':
      return st.phase === 'idle' ? { ...st, phase: 'epsilon' } : st;

    case 'cancelChooser':
      return st.phase === 'epsilon' ? { ...st, phase: 'idle' } : st;

    case 'confirmEpsilon':
      if (st.phase !== 'epsilon') return st;
      if (!isEpsilonAccepted(ev.value, st.experience)) return say(st, 'error', MSG.epsilonWrong);
      return say({ ...st, phase: 'dice' }, 'success', MSG.ok);

    case 'rolled': {
      if (st.phase !== 'dice') return st;
      const mode = decide(ev.roll, st.experience);
      const next = { ...st, phase: 'chooseAction' as const, roll: ev.roll, mode };
      return say(next, 'info', MSG.dice(ev.roll, round2(epsilon(st.experience)), mode));
    }

    case 'chooseAction': {
      if (st.phase !== 'chooseAction') return st;
      if (st.mode === 'exploit' && !maxIndices(st.q[st.s]).includes(ACTIONS.indexOf(ev.a))) {
        return say(st, 'error', MSG.exploitWrong(MAZE.states[st.s].name));
      }
      return say({ ...st, phase: 'readyToAct', a: ev.a }, 'success', MSG.ok);
    }

    case 'act': {
      if (st.phase !== 'readyToAct' || st.a === undefined) return st;
      const t = step(MAZE, st.s, st.a);
      return { ...st, phase: 'acting', sNext: t.next, reward: t.reward, bumped: t.bumped, terminal: t.terminal };
    }

    case 'actDone':
      return st.phase === 'acting' ? say({ ...st, phase: 'equation' }, 'info', MSG.dragValues) : st;

    case 'dropSlot': {
      const ctx = stepCtx(st);
      if (st.phase !== 'equation' || !ctx || st.slots[ev.slot] !== undefined) return st;
      if (!isSlotDropValid(ev.slot, ev.src, ctx)) return say(st, 'error', MSG.slotWrong);
      const slots = { ...st.slots, [ev.slot]: slotValue(ev.slot, ev.src, ctx) };
      const filled = SLOTS.every((k) => slots[k] !== undefined);
      if (!filled) return say({ ...st, slots }, 'success', MSG.ok);
      const newQ = qUpdate({ q: slots.q!, alpha: ALPHA, r: slots.reward!, gamma: GAMMA, maxNext: slots.maxNext! });
      // the green tick for the 5th drop; the 'Arrastralo…' callout lives on the equation card
      return say({ ...st, slots, newQ, phase: 'placeNewQ' }, 'success', MSG.ok);
    }

    case 'dropNewQ': {
      const ctx = stepCtx(st);
      if (st.phase !== 'placeNewQ' || !ctx || st.newQ === undefined) return st;
      if (!isNewQTargetValid({ s: ev.s, a: ev.a }, ctx)) return say(st, 'error', MSG.cellWrong);
      const q = st.q.map((row, i) => (i === ev.s ? row.map((v, j) => (j === ACTIONS.indexOf(ev.a) ? st.newQ! : v)) : row));
      return say({ ...st, q, experience: st.experience + 1, phase: 'advancing' }, 'success', MSG.ok);
    }

    case 'advanceDone': {
      if (st.phase !== 'advancing' || st.sNext === undefined) return st;
      const s = st.terminal ? MAZE.startId : st.sNext;
      const cleared: TrainingState = {
        q: st.q, s, experience: st.experience, phase: 'idle', slots: {},
        feedback: st.feedback, feedbackSeq: st.feedbackSeq,
      };
      return st.terminal ? say(cleared, 'info', MSG.exitReached) : cleared;
    }
  }
}
