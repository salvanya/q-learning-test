import { describe, expect, it, vi, afterEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App';
import { pointerFirst } from '../src/training/collision';
import { EpsilonModal } from '../src/training/EpsilonModal';
import { initTraining, trainingReducer } from '../src/training/trainingMachine';
import { QTable } from '../src/ui/QTable';
import { MAZE } from '../src/domain/maze';

const rect = (left: number, top: number, width: number, height: number) => ({
  left, top, width, height, right: left + width, bottom: top + height,
});

describe('fix: drop target follows the pointer', () => {
  it('picks the droppable under the pointer even if the dragged box overlaps a neighbour more', () => {
    const droppableRects = new Map([
      ['slot:reward:1', rect(100, 0, 46, 40)],
      ['slot:gamma:1', rect(160, 0, 46, 40)],
    ]);
    const droppableContainers = [...droppableRects.keys()].map((id) => ({ id, rect: { current: droppableRects.get(id) } }));
    const hits = pointerFirst({
      active: { id: 'drag:param:reward' },
      collisionRect: rect(110, 0, 160, 40), // big chip: covers gamma fully, reward partly
      droppableRects,
      droppableContainers,
      pointerCoordinates: { x: 120, y: 20 }, // pointer on reward
    } as never);
    expect(hits[0].id).toBe('slot:reward:1');
  });
});

describe('fix: the ε chooser can be cancelled and does not hide the header', () => {
  it('cancelChooser returns to idle from the epsilon phase only', () => {
    const q = MAZE.states.map(() => [0, 0, 0, 0]);
    const open = trainingReducer(initTraining(q), { type: 'openChooser' });
    expect(trainingReducer(open, { type: 'cancelChooser' }).phase).toBe('idle');
    const dice = trainingReducer(open, { type: 'confirmEpsilon', value: 0.5 });
    expect(trainingReducer(dice, { type: 'cancelChooser' })).toBe(dice);
  });

  it('modal has a Cancelar button and its backdrop starts below the agent panel', () => {
    const onCancel = vi.fn();
    render(<EpsilonModal phase="epsilon" n={693} area={{ top: 300, right: 0 }} onConfirm={() => {}} onRolled={() => {}} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalled();
    const backdrop = document.querySelector('.modal-backdrop') as HTMLElement;
    expect(backdrop.style.top).toBe('300px');
  });
});

describe('fix: switching tabs keeps the training session', () => {
  it('table values survive a round trip to Explotación', () => {
    render(<App />);
    const trainingRow = () =>
      within(screen.getByRole('tabpanel', { name: 'Entrenamiento', hidden: true })).getByTestId('row-S1').textContent;
    const before = trainingRow();
    fireEvent.click(screen.getByRole('tab', { name: 'Explotación' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Entrenamiento' }));
    expect(trainingRow()).toBe(before);
  });
});

describe('fix: miss feedback does not depend on animation', () => {
  afterEach(() => vi.useRealTimers());
  it('marks the missed row with a static class for a while', () => {
    vi.useFakeTimers();
    const q = MAZE.states.map(() => [0.1, 0.2, 0.3, 0.4]);
    const s10 = MAZE.startId;
    const { rerender } = render(<QTable q={q} />);
    rerender(<QTable q={q} missFlash={{ s: s10, key: 1 }} />);
    expect(screen.getByTestId('row-S13')).toHaveClass('is-miss');
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByTestId('row-S13')).not.toHaveClass('is-miss');
    expect(within(screen.getByTestId('row-S13')).getAllByRole('cell').length).toBe(5);
  });
});
