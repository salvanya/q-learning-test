import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

const ITEMS: { sym: string; def: string; note: string }[] = [
  { sym: 'S', def: '{S1, S2, …, S19}', note: 'cada casilla libre del laberinto' },
  { sym: 'A', def: '{↑, ↓, ←, →}', note: 'arriba, abajo, izquierda, derecha' },
  { sym: 'P', def: 'P(s′ | s, a) = 1', note: 'determinista: si choca contra una pared, s′ = s' },
  { sym: 'R', def: '−1 por paso · −5 si choca · +10 en la salida 🏁', note: 'recompensa al ejecutar a en s' },
  { sym: 'γ', def: '0,9', note: 'factor de descuento' },
];

export function MdpTuple({ defaultOpen }: { defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="card mdp">
      <button type="button" className="mdp-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="mdp-title">
          MDP = ⟨<b>S</b>, <b>A</b>, <b>P</b>, <b>R</b>, <b>γ</b>⟩
        </span>
        <motion.span className="mdp-caret" animate={{ rotate: open ? 90 : 0 }} aria-hidden="true">
          ▸
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.dl
            className="mdp-list"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          >
            {ITEMS.map((it) => (
              <div key={it.sym} className="mdp-item">
                <dt>{it.sym}</dt>
                <dd>
                  <span className="mdp-def">{it.def}</span>
                  <span className="mdp-note">{it.note}</span>
                </dd>
              </div>
            ))}
          </motion.dl>
        )}
      </AnimatePresence>
    </section>
  );
}
