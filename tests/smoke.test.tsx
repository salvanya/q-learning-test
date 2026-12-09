import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../src/App';

describe('App shell', () => {
  it('shows both tabs and the reset button', () => {
    render(<App />);
    expect(screen.getByRole('tab', { name: 'Entrenamiento' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Explotación' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reiniciar/ })).toBeInTheDocument();
  });

  it('selects the Explotación tab on click', () => {
    render(<App />);
    const tab = screen.getByRole('tab', { name: 'Explotación' });
    fireEvent.click(tab);
    expect(tab).toHaveAttribute('aria-selected', 'true');
  });
});
