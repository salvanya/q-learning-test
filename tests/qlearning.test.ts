import { describe, expect, it } from 'vitest';
import { MAZE } from '../src/domain/maze';
import {
  epsilon, isEpsilonAccepted, round2, fmt, parseDecimal, rollDice, decide,
  maxIndices, qUpdate, randomQTable, solveQStar, INITIAL_EXPERIENCE,
} from '../src/domain/qlearning';

const id = (name: string) => MAZE.states.find((s) => s.name === name)!.id;
const UP = 0, DOWN = 1, RIGHT = 3;

function seeded(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

describe('epsilon', () => {
  it('is ~0.5 at the initial experience', () => {
    expect(INITIAL_EXPERIENCE).toBe(693);
    expect(round2(epsilon(693))).toBe(0.5);
  });
  it('accepts within ±0.01 only', () => {
    expect(isEpsilonAccepted(0.505, 693)).toBe(true);
    expect(isEpsilonAccepted(0.5, 693)).toBe(true);
    expect(isEpsilonAccepted(0.515, 693)).toBe(false);
    expect(isEpsilonAccepted(1, 693)).toBe(false);
  });
});

describe('format / parse', () => {
  it('formats with comma and 2 decimals', () => {
    expect(fmt(0.4)).toBe('0,40');
    expect(fmt(-1.234)).toBe('-1,23');
    expect(fmt(-0.001)).toBe('0,00');
    expect(fmt(10)).toBe('10,00');
  });
  it('parses comma or dot, rejects empty and garbage', () => {
    expect(parseDecimal('0,5')).toBe(0.5);
    expect(parseDecimal('0.5')).toBe(0.5);
    expect(parseDecimal(' 0,25 ')).toBe(0.25);
    expect(parseDecimal('')).toBeNull();
    expect(parseDecimal('abc')).toBeNull();
    expect(parseDecimal('0,5x')).toBeNull();
  });
});

describe('dice', () => {
  it('rolls with 2 decimals', () => {
    expect(rollDice((() => { const v = [0.9, 0.46]; let i = 0; return () => v[i++]; })(), 0.5)).toBe(0.73);
    expect(rollDice(() => 0.999999, 0.5)).toBe(0.99);
  });
  it('explores below rounded epsilon, exploits at or above', () => {
    expect(decide(0.49, 693)).toBe('explore');
    expect(decide(0.5, 693)).toBe('exploit');
  });
});

describe('q update', () => {
  it('applies the update rule and rounds', () => {
    expect(qUpdate({ q: 0.5, alpha: 0.1, r: -1, gamma: 0.9, maxNext: 0.8 })).toBe(0.42);
  });
  it('finds all max indices', () => {
    expect(maxIndices([1, 3, 3, 0])).toEqual([1, 2]);
    expect(maxIndices([0, 0, 0, 0])).toEqual([0, 1, 2, 3]);
  });
});

describe('randomQTable', () => {
  it('builds a 25x4 table in [-2,1], 2 decimals, exit zeros, unique row max', () => {
    const q = randomQTable(MAZE, seeded(42));
    expect(q.length).toBe(25);
    q.forEach((row, s) => {
      expect(row.length).toBe(4);
      if (s === MAZE.exitId) {
        expect(row).toEqual([0, 0, 0, 0]);
        return;
      }
      row.forEach((v) => {
        expect(v).toBeGreaterThanOrEqual(-2);
        expect(v).toBeLessThanOrEqual(1);
        expect(round2(v)).toBe(v);
      });
      expect(maxIndices(row).length).toBe(1);
    });
  });
  it('re-rolls a row whose max is tied', () => {
    // first 4 draws give the same value -> tie, must re-roll that row
    let calls = 0;
    const base = seeded(7);
    const rand = () => (calls++ < 4 ? 0.9 : base());
    const q = randomQTable(MAZE, rand);
    const firstRow = q[0];
    expect(maxIndices(firstRow).length).toBe(1);
  });
});

describe('solveQStar', () => {
  const q = solveQStar(MAZE, 0.9);
  it('matches hand-computed values', () => {
    expect(q[id('S4')][RIGHT]).toBeCloseTo(10, 3);
    expect(q[id('S9')][UP]).toBeCloseTo(8, 3);
    expect(q[id('S13')][DOWN]).toBeCloseTo(1.8098, 3);
    expect(q[id('S13')][RIGHT]).toBeCloseTo(-3.3712, 3);
    expect(q[MAZE.exitId]).toEqual([0, 0, 0, 0]);
    expect(maxIndices(q[id('S13')])).toEqual([DOWN]);
  });
});
