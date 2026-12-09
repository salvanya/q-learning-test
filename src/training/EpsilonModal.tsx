import type { Phase } from './trainingMachine';

export function EpsilonModal(p: { phase: Phase; onConfirm: (eps: number) => void; onRolled: (roll: number) => void }) {
  if (p.phase !== 'epsilon' && p.phase !== 'dice') return null;
  return (
    <div className="modal-backdrop">
      <div role="dialog" aria-modal="true" aria-labelledby="eps-title" className="modal">
        <h2 id="eps-title">Elegir épsilon</h2>
      </div>
    </div>
  );
}
