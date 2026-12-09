import { useEffect, useState, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { MAZE } from '../domain/maze';
import { fmt } from '../domain/qlearning';
import { MazeView } from '../ui/MazeView';
import type { TrainingState } from './trainingMachine';

/** Delay before the robot starts moving once the student presses Interactuar. */
export const MOVE_DELAY_MS = 450;
/** When the environment hands back s′ and r (after the robot has landed). */
export const EMIT_MS = 1050;

const PAD = 0.18; // must match MazeView's viewBox padding
const SPAN = MAZE.cols + 2 * PAD;
const pct = (v: number) => `${((PAD + v) / SPAN) * 100}%`;

export const FLY = { type: 'spring' as const, stiffness: 170, damping: 24 };

/** A chip as the environment hands it over; it flies into the matching chip of the agent panel. */
function Token(p: { id: 'flow-next' | 'flow-reward'; testId: string; className: string; label: string; value: string; delay: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div layoutId={p.id} transition={reduce ? { duration: 0 } : FLY} className="env-token">
      <motion.div
        data-testid={p.testId}
        className={`chip ${p.className}`}
        initial={reduce ? false : { opacity: 0, scale: 0.2 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 18, delay: reduce ? 0 : p.delay }}
      >
        <span className="chip-label">{p.label}</span>
        <strong>{p.value}</strong>
      </motion.div>
    </motion.div>
  );
}

/**
 * The environment: the maze with the robot. On Interactuar the robot moves in place, the environment
 * emits s′ and r next to it, and when the step ends both chips fly to the agent panel.
 */
export function EnvironmentPanel({ st }: { st: TrainingState }) {
  const reduce = useReducedMotion();
  const acting = st.phase === 'acting';
  const [stage, setStage] = useState<'wait' | 'moved' | 'emitted'>('wait');
  useEffect(() => {
    if (!acting) {
      setStage('wait');
      return;
    }
    const t1 = setTimeout(() => setStage('moved'), reduce ? 0 : MOVE_DELAY_MS);
    const t2 = setTimeout(() => setStage('emitted'), reduce ? 0 : EMIT_MS);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [acting, reduce]);

  const after = ['equation', 'placeNewQ', 'advancing'].includes(st.phase);
  const moved = (acting && stage !== 'wait') || after;
  const robot = moved && st.sNext !== undefined ? st.sNext : st.s;
  const bump = acting && moved && st.bumped && st.a ? { key: st.experience, a: st.a } : undefined;
  const emitted = acting && stage === 'emitted' && st.sNext !== undefined && st.reward !== undefined;

  const cell = MAZE.states[robot];
  const below = cell.r <= 1;
  const bubble: CSSProperties = {
    left: pct(cell.c + 0.5),
    top: below ? pct(cell.r + 0.92) : pct(cell.r + 0.08),
    translate: `${cell.c === 0 ? '-18%' : cell.c === MAZE.cols - 1 ? '-82%' : '-50%'} ${below ? '0' : '-100%'}`,
  };

  return (
    <section className="panel env" aria-label="Entorno">
      <h2 className="panel-title">Entorno</h2>
      <div className="env-stage">
        <MazeView
          maze={MAZE}
          robot={robot}
          highlight={st.s}
          highlightNext={moved ? st.sNext : undefined}
          size="large"
          showNames
          bump={bump}
        />
        {emitted && (
          <>
            <motion.span
              className="env-ring"
              style={{ left: pct(cell.c + 0.5), top: pct(cell.r + 0.5) }}
              initial={{ scale: 0.2, opacity: 0.9 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.7, ease: 'easeOut' }}
            />
            <div className="env-bubble" style={bubble}>
              <span className="env-caption">El entorno devuelve</span>
              <Token id="flow-next" testId="env-next" className="chip-next" label="Estado siguiente" value={MAZE.states[st.sNext!].name} delay={0} />
              <Token id="flow-reward" testId="env-reward" className="chip-reward" label="Recompensa" value={fmt(st.reward!)} delay={0.18} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
