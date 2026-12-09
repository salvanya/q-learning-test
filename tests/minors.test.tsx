import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MazeView } from '../src/ui/MazeView';
import { MAZE } from '../src/domain/maze';
import { TrainingScreen } from '../src/training/TrainingScreen';
import { initTraining, type TrainingState } from '../src/training/trainingMachine';

const id = (name: string) => MAZE.states.find((s) => s.name === name)!.id;
const q = MAZE.states.map((st) => (st.id === MAZE.exitId ? [0, 0, 0, 0] : [0.5, 0.1, -0.2, -1]));

describe('minor: robot teleports instead of sliding through walls', () => {
  it('a jump of more than one cell is marked as a teleport', () => {
    const { rerender } = render(<MazeView maze={MAZE} robot={id('S5')} size="mini" />);
    expect(screen.getByTestId('robot-sprite')).toHaveAttribute('data-teleport', 'false');
    rerender(<MazeView maze={MAZE} robot={MAZE.startId} size="mini" />);
    expect(screen.getByTestId('robot-sprite')).toHaveAttribute('data-teleport', 'true');
  });
  it('a one-cell move is not a teleport', () => {
    const { rerender } = render(<MazeView maze={MAZE} robot={id('S13')} size="mini" />);
    rerender(<MazeView maze={MAZE} robot={id('S18')} size="mini" />);
    expect(screen.getByTestId('robot-sprite')).toHaveAttribute('data-teleport', 'false');
  });
});

describe('minor: maze walls are drawn between cells', () => {
  it('draws the outer wall with a single gap in front of the exit', () => {
    render(<MazeView maze={MAZE} robot={MAZE.startId} size="large" />);
    expect(document.querySelectorAll('[data-cell]')).toHaveLength(25);
    expect(document.querySelectorAll('[data-exit-gap]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-wall]').length).toBeGreaterThan(20);
  });
});

describe('minor: keyboard drag', () => {
  it('Space on a focused chip starts a drag in the equation phase', () => {
    const st: TrainingState = { ...initTraining(q), phase: 'equation', a: 'down', sNext: id('S18'), reward: -1, mode: 'explore' };
    render(<TrainingScreen initialState={st} />);
    const chip = document.querySelector('[data-param="alpha"]') as HTMLElement;
    chip.focus();
    act(() => {
      fireEvent.keyDown(chip, { code: 'Space', key: ' ' });
    });
    expect(document.querySelector('.drag-ghost')).not.toBeNull();
  });
});

describe('minor: ε modal follows the agent panel on resize', () => {
  it('re-measures the modal top when the window resizes', () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ bottom: 200 } as DOMRect);
    render(<TrainingScreen initialState={{ ...initTraining(q), phase: 'epsilon' }} />);
    const backdrop = () => document.querySelector('.modal-backdrop') as HTMLElement;
    expect(backdrop().style.top).toBe('200px');
    spy.mockReturnValue({ bottom: 260 } as DOMRect);
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(backdrop().style.top).toBe('260px');
    spy.mockRestore();
  });
});
