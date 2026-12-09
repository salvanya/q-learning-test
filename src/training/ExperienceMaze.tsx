import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MAZE } from '../domain/maze';
import { MazeView } from '../ui/MazeView';
import type { TrainingState } from './trainingMachine';

/** Delay before the robot starts moving inside the enlarged maze. */
export const MOVE_DELAY_MS = 550;

/** The enlarged maze shown while the agent performs the experience. */
function ActingMaze({ st }: { st: TrainingState }) {
  const reduce = useReducedMotion();
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setMoved(true), reduce ? 0 : MOVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [reduce]);
  const bump = moved && st.bumped && st.a ? { key: 1, a: st.a } : undefined;
  const robot = moved && st.sNext !== undefined ? st.sNext : st.s;
  return (
    <MazeView
      maze={MAZE}
      robot={robot}
      highlight={st.s}
      highlightNext={moved ? st.sNext : undefined}
      size="large"
      showNames
      bump={bump}
    />
  );
}

/**
 * Mini maze in the agent panel. During 'acting' it grows into a centred overlay (shared layout
 * animation), shows the move, and shrinks back. During 'advancing' the mini robot walks to s′.
 */
export function ExperienceMaze({ st }: { st: TrainingState }) {
  const acting = st.phase === 'acting';
  const showNext = ['equation', 'placeNewQ', 'advancing'].includes(st.phase);
  const robot = st.phase === 'advancing' && st.sNext !== undefined ? st.sNext : st.s;
  return (
    <>
      <div className="maze-mini-slot">
        {!acting && (
          <motion.div layoutId="experience-maze" className="maze-box" transition={{ type: 'spring', stiffness: 260, damping: 30 }}>
            <MazeView
              maze={MAZE}
              robot={robot}
              highlight={st.s}
              highlightNext={showNext ? st.sNext : undefined}
              size="mini"
              showNames
            />
          </motion.div>
        )}
      </div>
      {createPortal(
        <AnimatePresence>
          {acting && (
            <motion.div
              key="acting"
              className="acting-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                layoutId="experience-maze"
                className="maze-box maze-box-big"
                transition={{ type: 'spring', stiffness: 260, damping: 30 }}
              >
                <ActingMaze st={st} />
              </motion.div>
              <motion.p className="acting-caption" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                El agente interactúa con el entorno…
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
