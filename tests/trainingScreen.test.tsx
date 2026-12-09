import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { TrainingScreen } from '../src/training/TrainingScreen';
import { initTraining } from '../src/training/trainingMachine';
import { MAZE } from '../src/domain/maze';

const q = MAZE.states.map((st) => (st.id === MAZE.exitId ? [0, 0, 0, 0] : [0.5, 0.1, -0.2, -1]));

describe('TrainingScreen', () => {
  it('shows the initial robot data', () => {
    render(<TrainingScreen initialState={initTraining(q)} />);
    const panel = screen.getByRole('region', { name: 'Agente' });
    expect(within(panel).getAllByText('S10').length).toBeGreaterThan(0);
    expect(within(panel).getByText('693')).toBeInTheDocument();
    expect(within(panel).getByText('α')).toBeInTheDocument();
    expect(within(panel).getByText('γ')).toBeInTheDocument();
    expect(screen.getByTestId('row-S10')).toHaveAttribute('data-role', 'state');
  });

  it('opens the epsilon dialog from "Elegir acción"', () => {
    render(<TrainingScreen initialState={initTraining(q)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Elegir acción' }));
    expect(screen.getByRole('dialog', { name: 'Elegir épsilon' })).toBeInTheDocument();
  });

  it('choosing a column in explore mode shows the arrow next to the robot', () => {
    const st = { ...initTraining(q), phase: 'chooseAction' as const, mode: 'explore' as const, roll: 0.1 };
    render(<TrainingScreen initialState={st} />);
    const cells = within(screen.getByTestId('row-S3')).getAllByRole('cell');
    fireEvent.click(cells[4]); // right
    const panel = screen.getByRole('region', { name: 'Agente' });
    expect(within(panel).getByLabelText('Derecha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Realizar experiencia/ })).toBeInTheDocument();
  });

  it('MDP tuple is collapsible', () => {
    render(<TrainingScreen initialState={initTraining(q)} />);
    const toggle = screen.getByRole('button', { name: /MDP/ });
    const before = toggle.getAttribute('aria-expanded');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).not.toBe(before);
  });
});
