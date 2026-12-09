import { ACTIONS, step, type Maze } from './maze';

export const ALPHA = 0.1;
export const GAMMA = 0.9;
export const INITIAL_EXPERIENCE = 693;
export const EPS_TOLERANCE = 0.01;
export const EPS_DECAY = 0.999;
export const EPS_X_MAX = 5000;

export type QTable = number[][];

export function epsilon(n: number): number {
  return EPS_DECAY ** n;
}

export function isEpsilonAccepted(chosen: number, n: number): boolean {
  // small epsilon guards float noise right at the boundary
  return Math.abs(chosen - epsilon(n)) <= EPS_TOLERANCE + 1e-9;
}

export function round2(x: number): number {
  const v = Math.round(x * 100) / 100;
  return Object.is(v, -0) ? 0 : v;
}

export function fmt(x: number): string {
  return round2(x).toFixed(2).replace('.', ',');
}

export function parseDecimal(text: string): number | null {
  const t = text.trim().replace(',', '.');
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

/** Share of dice rolls that land on the explore side, whatever ε is. */
export const EXPLORE_RATE = 0.25;

/**
 * Rolls a hundredth in [0, 1) that explores (roll < ε) EXPLORE_RATE of the time.
 * The first draw picks the side, the second a uniform number inside it, so the
 * shown comparison against ε is always truthful.
 */
export function rollDice(rand: () => number, eps: number): number {
  const cut = Math.min(100, Math.max(0, Math.round(eps * 100)));
  const explore = cut === 100 || (cut > 0 && rand() < EXPLORE_RATE);
  const [lo, size] = explore ? [0, cut] : [cut, 100 - cut];
  return (lo + Math.min(size - 1, Math.floor(rand() * size))) / 100;
}

export function decide(roll: number, n: number): 'explore' | 'exploit' {
  return roll < round2(epsilon(n)) ? 'explore' : 'exploit';
}

export function maxIndices(row: number[]): number[] {
  const max = Math.max(...row);
  return row.flatMap((v, i) => (v === max ? [i] : []));
}

export function qUpdate(p: { q: number; alpha: number; r: number; gamma: number; maxNext: number }): number {
  return round2(p.q + p.alpha * (p.r + p.gamma * p.maxNext - p.q));
}

/** Early-training table: random values in [-2, 1], unique max per row, exit row at 0. */
export function randomQTable(m: Maze, rand: () => number): QTable {
  return m.states.map((st) => {
    if (st.id === m.exitId) return ACTIONS.map(() => 0);
    for (;;) {
      const row = ACTIONS.map(() => round2(-2 + rand() * 3));
      if (maxIndices(row).length === 1) return row;
    }
  });
}

/** Converged Q* by value iteration on the deterministic MDP. Exit is terminal (value 0). */
export function solveQStar(m: Maze, gamma: number): QTable {
  const q: QTable = m.states.map(() => ACTIONS.map(() => 0));
  for (let iter = 0; iter < 10_000; iter++) {
    let delta = 0;
    for (const st of m.states) {
      if (st.id === m.exitId) continue;
      ACTIONS.forEach((a, ai) => {
        const t = step(m, st.id, a);
        const future = t.terminal ? 0 : Math.max(...q[t.next]);
        const v = t.reward + gamma * future;
        delta = Math.max(delta, Math.abs(v - q[st.id][ai]));
        q[st.id][ai] = v;
      });
    }
    if (delta < 1e-9) break;
  }
  return q;
}
