import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { ACTIONS, type Action } from '../domain/maze';
import { fmt } from '../domain/qlearning';
import { MSG } from '../domain/messages';
import { dragId, parseDragId, type Slot } from '../domain/dragRules';
import type { TrainingEvent, TrainingState } from './trainingMachine';

/** Maps a finished drag (active id, id of what it was dropped on) to a machine event. */
export function routeDrop(activeId: string, overId: string | null): TrainingEvent | null {
  if (!overId) return null;
  const src = parseDragId(activeId);
  const [kind, a, b] = overId.split(':');
  if (kind === 'slot') return src.kind === 'newQ' ? null : { type: 'dropSlot', slot: a as Slot, src };
  if (kind === 'cell' && src.kind === 'newQ') {
    const s = Number(a);
    if (!Number.isInteger(s) || !ACTIONS.includes(b as Action)) return null;
    return { type: 'dropNewQ', s, a: b as Action };
  }
  return null;
}

const SLOT_ROLE: Record<Slot, string> = { q: 'action', alpha: 'alpha', gamma: 'gamma', reward: 'reward', maxNext: 'next' };

function SlotBox({ slot, copy, value, children, active }: { slot: Slot; copy: number; value?: number; children: ReactNode; active: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: `slot:${slot}:${copy}`, disabled: !active || value !== undefined });
  const filled = value !== undefined;
  return (
    <span
      ref={setNodeRef}
      data-slot={slot}
      data-drop-id={active && !filled ? `slot:${slot}:${copy}` : undefined}
      className={`slot slot-${SLOT_ROLE[slot]}${filled ? ' is-filled' : ''}${isOver ? ' is-over' : ''}${active && !filled ? ' is-open' : ''}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={filled ? 'v' : 's'}
          className="slot-content"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={{ type: 'spring', stiffness: 500, damping: 26 }}
        >
          {filled ? fmt(value) : children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function NewQChip({ value, draggable }: { value: number; draggable: boolean }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: dragId({ kind: 'newQ' }), disabled: !draggable });
  return (
    <motion.div
      ref={setNodeRef}
      {...(draggable ? { ...attributes, ...listeners } : {})}
      className={`newq${draggable ? ' is-draggable' : ''}${isDragging ? ' is-dragging' : ''}`}
      initial={{ scale: 0.5, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
    >
      Q nuevo = <strong>{fmt(value)}</strong>
    </motion.div>
  );
}

const QSA = (
  <>
    Q(<i>s</i>,<i>a</i>)
  </>
);

export function Equation({ st }: { st: TrainingState }) {
  const reduce = useReducedMotion();
  const active = st.phase === 'equation';
  const placing = st.phase === 'placeNewQ';
  const callout = active ? MSG.dragValues : placing ? MSG.dragNewQ : null;
  const v = st.slots;

  return (
    <section className={`panel equation${active || placing ? ' is-active' : ''}`} aria-label="Ecuación de actualización">
      <h2 className="panel-title">Actualización de Q</h2>
      {(active || placing) && (
        <motion.span
          className="equation-glow"
          aria-hidden="true"
          animate={reduce ? { opacity: 1 } : { opacity: [0.35, 1, 0.35] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <AnimatePresence mode="wait">
        {callout && (
          <motion.div
            key={callout}
            className="callout"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
          >
            {callout}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="eq" role="math">
        <span className="eq-lhs">{QSA}</span>
        <span className="eq-op">←</span>
        <SlotBox slot="q" copy={1} value={v.q} active={active}>
          {QSA}
        </SlotBox>
        <span className="eq-op">+</span>
        <SlotBox slot="alpha" copy={1} value={v.alpha} active={active}>
          α
        </SlotBox>
        <span className="eq-op">·</span>
        <span className="eq-br">[</span>
        <SlotBox slot="reward" copy={1} value={v.reward} active={active}>
          r
        </SlotBox>
        <span className="eq-op">+</span>
        <SlotBox slot="gamma" copy={1} value={v.gamma} active={active}>
          γ
        </SlotBox>
        <span className="eq-op">·</span>
        <SlotBox slot="maxNext" copy={1} value={v.maxNext} active={active}>
          <span className="eq-max">
            <span>max</span>
            <sub>a′</sub>
          </span>
          Q(<i>s′</i>,<i>a′</i>)
        </SlotBox>
        <span className="eq-op">−</span>
        <SlotBox slot="q" copy={2} value={v.q} active={active}>
          {QSA}
        </SlotBox>
        <span className="eq-br">]</span>
      </div>
      <div className="eq-result">
        {st.newQ !== undefined && (
          <>
            <span className="eq-equals">
              = {fmt(st.slots.q!)} + {fmt(st.slots.alpha!)} · [ {fmt(st.slots.reward!)} + {fmt(st.slots.gamma!)} · {fmt(st.slots.maxNext!)} − {fmt(st.slots.q!)} ]
            </span>
            <NewQChip value={st.newQ} draggable={placing} />
          </>
        )}
      </div>
    </section>
  );
}
