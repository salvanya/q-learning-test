import { useCallback, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { parseDecimal } from '../domain/qlearning';
import { EpsilonChart, FULL_DOMAIN, fmtEps, zoomDomain, type Domain } from './EpsilonChart';
import { Dice } from './Dice';
import type { Phase } from './trainingMachine';

export function EpsilonModal(p: {
  phase: Phase;
  n: number;
  /** Viewport region the modal may cover: from `top` down, up to `right` px from the right edge (agent panel stays visible). */
  area?: { top: number; right: number };
  onConfirm: (eps: number) => void;
  onRolled: (roll: number) => void;
  onCancel?: () => void;
}) {
  const open = p.phase === 'epsilon' || p.phase === 'dice';
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          style={{ top: `${Math.round(p.area?.top ?? 0)}px`, right: `${Math.round(p.area?.right ?? 0)}px` } as CSSProperties}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="eps-title"
            className="modal modal-eps"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
          >
            <EpsilonBody {...p} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function EpsilonBody(p: {
  phase: Phase;
  n: number;
  area?: { top: number; right: number };
  onConfirm: (eps: number) => void;
  onRolled: (roll: number) => void;
  onCancel?: () => void;
}) {
  const [domain, setDomain] = useState<Domain>(FULL_DOMAIN);
  const [text, setText] = useState('');
  const value = parseDecimal(text);
  const valid = value !== null && value >= 0 && value <= 1;
  const onSelect = useCallback((eps: number) => setText(fmtEps(eps)), []);
  const zoomCenter = (f: number) => setDomain((d) => zoomDomain(d, (d[0] + d[1]) / 2, f));

  return (
    <>
      <div className="modal-head">
        <h2 id="eps-title">Elegir épsilon</h2>
        <div className="zoom" role="group" aria-label="Zoom" title="También: rueda del mouse para zoom, arrastrar para desplazar">
          <button type="button" className="btn btn-ghost btn-sq" onClick={() => zoomCenter(0.6)} aria-label="Acercar">
            +
          </button>
          <button type="button" className="btn btn-ghost btn-sq" onClick={() => zoomCenter(1 / 0.6)} aria-label="Alejar">
            −
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setDomain(FULL_DOMAIN)}>
            Ver todo
          </button>
        </div>
        <form
          className="eps-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (valid && p.phase === 'epsilon') p.onConfirm(value!);
          }}
        >
          <label className="eps-field">
            <span className="eps-label">ε</span>
            <input
              aria-label="ε"
              inputMode="decimal"
              autoComplete="off"
              value={text}
              placeholder="0,000"
              disabled={p.phase !== 'epsilon'}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <button type="button" className="btn btn-ghost" disabled={p.phase !== 'epsilon'} onClick={p.onCancel}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={!valid || p.phase !== 'epsilon'}>
            Confirmar
          </button>
        </form>
      </div>
      <div className="eps-stage">
        <EpsilonChart domain={domain} onDomain={setDomain} selected={valid ? value : null} onSelect={onSelect} />
        {p.phase === 'dice' && (
          <motion.div className="dice-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Dice n={p.n} onDone={p.onRolled} />
          </motion.div>
        )}
      </div>
    </>
  );
}
