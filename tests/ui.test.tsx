import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { QTable } from '../src/ui/QTable';
import { MazeView } from '../src/ui/MazeView';
import { FeedbackLayer } from '../src/ui/Feedback';
import { MAZE } from '../src/domain/maze';

const q = MAZE.states.map(() => [0.1, 0.2, 0.3, 0.4]);
const id = (name: string) => MAZE.states.find((s) => s.name === name)!.id;

describe('QTable', () => {
  it('renders 25 rows plus header with arrows', () => {
    render(<QTable q={q} />);
    expect(screen.getAllByRole('row')).toHaveLength(26);
    for (const label of ['Arriba', 'Abajo', 'Izquierda', 'Derecha']) expect(screen.getByLabelText(label)).toBeInTheDocument();
    expect(within(screen.getByTestId('row-S5')).getByLabelText('salida')).toBeInTheDocument();
  });

  it('marks the current row and reports column clicks from any cell', () => {
    const onColumnClick = vi.fn();
    render(<QTable q={q} currentRow={id('S13')} columnsClickable onColumnClick={onColumnClick} />);
    const row = screen.getByTestId('row-S13');
    expect(row).toHaveAttribute('data-role', 'state');
    const cells = within(row).getAllByRole('cell');
    fireEvent.click(cells[3]); // header cell + up, down, left -> index 3 is 'left'
    expect(onColumnClick).toHaveBeenCalledWith('left');
  });

  it('marks a row that is both current and next', () => {
    render(<QTable q={q} currentRow={id('S13')} nextRow={id('S13')} />);
    expect(screen.getByTestId('row-S13')).toHaveAttribute('data-role', 'both');
  });
});

describe('MazeView', () => {
  it('shows state names in mini mode', () => {
    render(<MazeView maze={MAZE} robot={MAZE.startId} size="mini" showNames />);
    expect(screen.getByText('S13')).toBeInTheDocument();
    expect(screen.getByTestId('robot')).toBeInTheDocument();
  });
});

describe('FeedbackLayer', () => {
  it('shows an error as an alert', () => {
    render(<FeedbackLayer feedback={{ id: 1, kind: 'error', text: 'Ese valor no va ahí.' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Ese valor no va ahí.');
  });
});
