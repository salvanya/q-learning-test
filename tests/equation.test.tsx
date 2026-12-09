import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { dragId, type DragSource } from '../src/domain/dragRules';
import { Equation, routeDrop } from '../src/training/Equation';
import { initTraining } from '../src/training/trainingMachine';
import { MAZE } from '../src/domain/maze';

const cell: DragSource = { kind: 'cell', s: 3, a: 'up' };

describe('routeDrop', () => {
  it('routes any source onto an equation slot', () => {
    expect(routeDrop(dragId(cell), 'slot:alpha')).toEqual({ type: 'dropSlot', slot: 'alpha', src: cell });
    expect(routeDrop(dragId({ kind: 'param', param: 'gamma' }), 'slot:q')).toEqual({
      type: 'dropSlot', slot: 'q', src: { kind: 'param', param: 'gamma' },
    });
  });
  it('routes the new Q chip onto a table cell', () => {
    expect(routeDrop(dragId({ kind: 'newQ' }), 'cell:3:up')).toEqual({ type: 'dropNewQ', s: 3, a: 'up' });
  });
  it('ignores cells for other sources, and drops outside any target', () => {
    expect(routeDrop(dragId(cell), 'cell:3:up')).toBeNull();
    expect(routeDrop(dragId(cell), null)).toBeNull();
    expect(routeDrop(dragId({ kind: 'newQ' }), 'slot:q')).toBeNull();
  });
});

describe('Equation', () => {
  it('renders the Q(s,a) slot in both positions', () => {
    const q = MAZE.states.map(() => [0, 0, 0, 0]);
    const st = { ...initTraining(q), phase: 'equation' as const, a: 'up' as const, sNext: 5, reward: -1 };
    render(
      <DndContext>
        <Equation st={st} />
      </DndContext>,
    );
    expect(document.querySelectorAll('[data-slot="q"]')).toHaveLength(2);
    expect(screen.getByText('Arrastrá los valores para calcular')).toBeInTheDocument();
  });
});
