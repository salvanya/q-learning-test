import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { rollDice } from '../src/domain/qlearning';
import { MAZE } from '../src/domain/maze';
import { TrainingScreen } from '../src/training/TrainingScreen';
import { EpsilonModal } from '../src/training/EpsilonModal';
import { initTraining, type TrainingState } from '../src/training/trainingMachine';

const id = (name: string) => MAZE.states.find((s) => s.name === name)!.id;
const q = MAZE.states.map((st) => (st.id === MAZE.exitId ? [0, 0, 0, 0] : [0.5, 0.1, -0.2, -1]));
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[i++];
};
/** Deterministic uniform generator so the frequency test never flakes. */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe('dice: 75 % exploit, 25 % explore', () => {
  it('the first draw picks the side, the second the number inside it', () => {
    expect(rollDice(seq(0.1, 0.5), 0.5)).toBe(0.25); // explore: [0, 0.50)
    expect(rollDice(seq(0.3, 0), 0.5)).toBe(0.5); // exploit: [0.50, 1)
    expect(rollDice(seq(0.3, 0.999), 0.5)).toBe(0.99);
  });

  it('explores about a quarter of the time, whatever ε is', () => {
    for (const eps of [0.5, 0.9, 0.1]) {
      const rand = lcg(eps * 1000);
      let explore = 0;
      const N = 20000;
      for (let i = 0; i < N; i++) if (rollDice(rand, eps) < eps) explore++;
      expect(explore / N).toBeGreaterThan(0.23);
      expect(explore / N).toBeLessThan(0.27);
    }
  });

  it('stays consistent when one side is empty', () => {
    expect(rollDice(seq(0.1, 0.4), 0)).toBeGreaterThanOrEqual(0); // ε = 0: always exploit
    expect(rollDice(seq(0.9, 0.4), 1)).toBeLessThan(1); // ε = 1: always explore
  });
});

describe('layout: environment, MDP, agent and update', () => {
  it('the maze lives in Entorno and the variables in Agente', () => {
    render(<TrainingScreen initialState={initTraining(q)} />);
    const env = screen.getByRole('region', { name: 'Entorno' });
    const agent = screen.getByRole('region', { name: 'Agente' });
    expect(within(env).getByRole('img', { name: 'Laberinto' })).toBeInTheDocument();
    expect(agent.querySelector('[data-param="alpha"]')).not.toBeNull();
    expect(env.querySelector('[data-param]')).toBeNull();
  });

  it('α, γ and experience have their own colour classes', () => {
    render(<TrainingScreen initialState={initTraining(q)} />);
    const cls = (p: string) => (document.querySelector(`[data-param="${p}"]`) as HTMLElement).className;
    expect(cls('alpha')).toContain('chip-alpha');
    expect(cls('gamma')).toContain('chip-gamma');
    expect(cls('experience')).toContain('chip-exp');
    expect(document.querySelector('[data-slot="alpha"]')).toHaveClass('slot-alpha');
    expect(document.querySelector('[data-slot="gamma"]')).toHaveClass('slot-gamma');
  });
});

describe('interaction: the environment hands back s′ and r', () => {
  afterEach(() => vi.useRealTimers());
  const ready: TrainingState = { ...initTraining(q), phase: 'readyToAct', a: 'down', mode: 'explore', roll: 0.1 };

  it('the button reads Interactuar', () => {
    render(<TrainingScreen initialState={ready} />);
    expect(screen.getByRole('button', { name: /Interactuar/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Realizar experiencia/ })).toBeNull();
  });

  it('s′ and r appear in the environment, then move to the agent panel', () => {
    vi.useFakeTimers();
    render(<TrainingScreen initialState={ready} />);
    fireEvent.click(screen.getByRole('button', { name: /Interactuar/ }));
    const env = screen.getByRole('region', { name: 'Entorno' });
    expect(within(env).queryByTestId('env-next')).toBeNull();
    act(() => vi.advanceTimersByTime(1500));
    expect(within(env).getByTestId('env-next')).toHaveTextContent('S18');
    expect(within(env).getByTestId('env-reward')).toHaveTextContent('-1,00');
    act(() => vi.advanceTimersByTime(3000));
    expect(within(env).queryByTestId('env-next')).toBeNull();
    const agent = screen.getByRole('region', { name: 'Agente' });
    expect(agent.querySelector('[data-param="nextState"]')).toHaveTextContent('S18');
    expect(agent.querySelector('[data-param="reward"]')).toHaveTextContent('-1,00');
  });

  it('after interacting the robot stays in s′ while the update is computed', () => {
    const st: TrainingState = { ...ready, phase: 'equation', sNext: id('S18'), reward: -1 };
    render(<TrainingScreen initialState={st} />);
    expect(screen.getByTestId('robot-sprite')).toHaveAttribute('data-at', 'S18');
  });
});

describe('ε chooser leaves the agent and MDP visible', () => {
  it('backdrop spans from the given top to the given right inset', () => {
    render(<EpsilonModal phase="epsilon" n={693} area={{ top: 54, right: 333 }} onConfirm={() => {}} onRolled={() => {}} />);
    const backdrop = document.querySelector('.modal-backdrop') as HTMLElement;
    expect(backdrop.style.top).toBe('54px');
    expect(backdrop.style.right).toBe('333px');
  });

  it('is measured from the screen and the agent panel, also on resize', () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top: 54, left: 700 } as DOMRect);
    render(<TrainingScreen initialState={{ ...initTraining(q), phase: 'epsilon' }} />);
    const backdrop = () => document.querySelector('.modal-backdrop') as HTMLElement;
    expect(backdrop().style.top).toBe('54px');
    expect(backdrop().style.right).toBe(`${window.innerWidth - 700 + 9}px`);
    spy.mockReturnValue({ top: 54, left: 800 } as DOMRect);
    act(() => {
      window.dispatchEvent(new Event('resize'));
    });
    expect(backdrop().style.right).toBe(`${window.innerWidth - 800 + 9}px`);
    spy.mockRestore();
  });
});

describe('drops land where the pointer is', () => {
  afterEach(() => {
    delete (document as { elementsFromPoint?: unknown }).elementsFromPoint;
  });

  it('a pointer drop uses the enabled drop target under the pointer, skipping the drag ghost', async () => {
    const { resolveDropId } = await import('../src/training/collision');
    const ghost = document.createElement('div');
    const cell = document.createElement('div');
    cell.setAttribute('data-drop-id', 'cell:12:down');
    const inner = document.createElement('span');
    cell.appendChild(inner);
    document.elementsFromPoint = vi.fn(() => [ghost, inner, cell, document.body]);
    const activatorEvent = new MouseEvent('pointerdown', { clientX: 500, clientY: 600 });
    const id = resolveDropId({ activatorEvent, delta: { x: -400, y: -230 }, over: { id: 'cell:13:left' } });
    expect(id).toBe('cell:12:down');
    expect(document.elementsFromPoint).toHaveBeenCalledWith(100, 370);
  });

  it('a pointer drop on nothing is no drop, even if the cached rects disagree', async () => {
    const { resolveDropId } = await import('../src/training/collision');
    document.elementsFromPoint = vi.fn(() => [document.body]);
    const activatorEvent = new MouseEvent('pointerdown', { clientX: 1, clientY: 1 });
    expect(resolveDropId({ activatorEvent, delta: { x: 0, y: 0 }, over: { id: 'cell:13:left' } })).toBeNull();
  });

  it('a keyboard drop keeps the library target', async () => {
    const { resolveDropId } = await import('../src/training/collision');
    const activatorEvent = new KeyboardEvent('keydown', { code: 'Space' });
    expect(resolveDropId({ activatorEvent, delta: { x: 0, y: 0 }, over: { id: 'slot:alpha:1' } })).toBe('slot:alpha:1');
  });
});
