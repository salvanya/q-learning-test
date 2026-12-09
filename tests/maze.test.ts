import { describe, expect, it } from 'vitest';
import { MAZE, step, ACTIONS } from '../src/domain/maze';

const id = (name: string) => MAZE.states.find((s) => s.name === name)!.id;

describe('maze', () => {
  it('has 19 states, exit S4 and start S10 at the center', () => {
    expect(MAZE.states.length).toBe(19);
    expect(MAZE.states[MAZE.exitId].name).toBe('S4');
    const start = MAZE.states[MAZE.startId];
    expect(start.name).toBe('S10');
    expect([start.r, start.c]).toEqual([2, 2]);
    expect(ACTIONS).toEqual(['up', 'down', 'left', 'right']);
  });

  it('moves to a free neighbour with reward -1', () => {
    expect(step(MAZE, id('S10'), 'up')).toEqual({ next: id('S6'), reward: -1, bumped: false, terminal: false });
  });

  it('bumps into a wall: stays, reward -5', () => {
    expect(step(MAZE, id('S10'), 'left')).toEqual({ next: id('S10'), reward: -5, bumped: true, terminal: false });
  });

  it('bumps into the border: stays, reward -5', () => {
    expect(step(MAZE, id('S1'), 'up')).toEqual({ next: id('S1'), reward: -5, bumped: true, terminal: false });
  });

  it('reaches the exit with reward +10', () => {
    expect(step(MAZE, id('S8'), 'up')).toEqual({ next: id('S4'), reward: 10, bumped: false, terminal: true });
  });

  it('idAt returns null for walls', () => {
    expect(MAZE.idAt(0, 3)).toBeNull();
    expect(MAZE.idAt(2, 2)).toBe(id('S10'));
  });
});
