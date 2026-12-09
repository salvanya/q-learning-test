import { describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { EpsilonModal } from '../src/training/EpsilonModal';

describe('EpsilonModal', () => {
  it('never reveals the experience number nor relates ε to it', () => {
    render(<EpsilonModal phase="epsilon" n={693} onConfirm={() => {}} onRolled={() => {}} />);
    const dialog = screen.getByRole('dialog', { name: 'Elegir épsilon' });
    const text = dialog.textContent ?? '';
    expect(text).not.toContain('693');
    expect(text.toLowerCase().replace(/experiencias/g, '')).not.toContain('experiencia');
  });

  it('accepts comma input and confirms it; empty disables Confirmar', () => {
    const onConfirm = vi.fn();
    render(<EpsilonModal phase="epsilon" n={693} onConfirm={onConfirm} onRolled={() => {}} />);
    const confirm = screen.getByRole('button', { name: 'Confirmar' });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText('ε'), { target: { value: '0,5' } });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith(0.5);
    fireEvent.change(screen.getByLabelText('ε'), { target: { value: 'abc' } });
    expect(confirm).toBeDisabled();
  });

  it('is closed outside the epsilon/dice phases', () => {
    render(<EpsilonModal phase="idle" n={693} onConfirm={() => {}} onRolled={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
