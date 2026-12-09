import { fmt } from './qlearning';

export const MSG = {
  epsilonWrong: 'El épsilon debe corresponder al número de experiencia actual.',
  ok: '¡Correcto!',
  exploitWrong: (name: string) => `Al explotar se elige la acción de mayor Q en la fila de ${name}.`,
  slotWrong: 'Ese valor no va ahí.',
  cellWrong: 'Esa no es la celda que corresponde.',
  exitReached: '¡Llegó a la salida! El robot vuelve al inicio.',
  dragValues: 'Arrastrá los valores para calcular',
  dragNewQ: 'Arrastralo a la celda que corresponde',
  dice: (roll: number, eps: number, mode: 'explore' | 'exploit') =>
    mode === 'explore'
      ? `${fmt(roll)} < ε = ${fmt(eps)} → Se explora`
      : `${fmt(roll)} ≥ ε = ${fmt(eps)} → Se explota`,
} as const;
