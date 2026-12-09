import { describe, expect, it } from 'vitest';
import { MAZE, step, ACTIONS, canMove } from '../src/domain/maze';

const id = (name: string) => MAZE.states.find((s) => s.name === name)!.id;

describe('maze (walls between cells)', () => {
  it('has 25 states, exit S5 at the top-right corner and start S13 at the center', () => {
    expect(MAZE.states.length).toBe(25);
    expect(MAZE.states[MAZE.exitId].name).toBe('S5');
    const start = MAZE.states[MAZE.startId];
    expect(start.name).toBe('S13');
    expect([start.r, start.c]).toEqual([2, 2]);
    expect(ACTIONS).toEqual(['up', 'down', 'left', 'right']);
  });

  it('every cell is a state (idAt never null inside the grid)', () => {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) expect(MAZE.idAt(r, c)).not.toBeNull();
    expect(MAZE.idAt(-1, 0)).toBeNull();
  });

  it('moves through an opening with reward -1', () => {
    expect(step(MAZE, id('S13'), 'up')).toEqual({ next: id('S8'), reward: -1, bumped: false, terminal: false });
    expect(step(MAZE, id('S13'), 'down')).toEqual({ next: id('S18'), reward: -1, bumped: false, terminal: false });
  });

  it('bumps into an inner wall: stays, reward -5', () => {
    expect(canMove(MAZE, id('S13'), 'right')).toBe(false);
    expect(step(MAZE, id('S13'), 'right')).toEqual({ next: id('S13'), reward: -5, bumped: true, terminal: false });
  });

  it('bumps into the outer wall: stays, reward -5', () => {
    expect(step(MAZE, id('S1'), 'up')).toEqual({ next: id('S1'), reward: -5, bumped: true, terminal: false });
    expect(step(MAZE, id('S21'), 'left')).toEqual({ next: id('S21'), reward: -5, bumped: true, terminal: false });
  });

  it('reaches the exit with reward +10', () => {
    expect(step(MAZE, id('S4'), 'right')).toEqual({ next: id('S5'), reward: 10, bumped: false, terminal: true });
  });

  it('the outer wall is open only in front of the exit', () => {
    expect(MAZE.exitOpening).toEqual('up');
    const borderOpenings: string[] = [];
    for (const st of MAZE.states) {
      for (const a of ACTIONS) {
        const out = (a === 'up' && st.r === 0) || (a === 'down' && st.r === 4) || (a === 'left' && st.c === 0) || (a === 'right' && st.c === 4);
        if (out && MAZE.wallOpen(st.r, st.c, a)) borderOpenings.push(`${st.name}:${a}`);
      }
    }
    expect(borderOpenings).toEqual(['S5:up']);
  });
});
